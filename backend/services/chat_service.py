"""AI 助教服务：通过 OpenAI 兼容接口连接 DeepSeek API"""

import traceback
import httpx
from openai import AsyncOpenAI

from backend.config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL, DEEPSEEK_MODEL
from backend.services.graph_service import build_graph

# 系统提示词：注入知识图谱结构，让 AI 能结合课程内容回答
SYSTEM_PROMPT = """你是一位"信号与系统"课程的 AI 助教。你熟悉以下知识图谱结构：

【课程章节】
1. 绪论 — 信号与系统的概念、信号描述与分类、常用信号、基本运算
2. 正交函数集与正交分解 — 正交函数集定义、完备性、均方误差准则下的近似分解
3. 连续周期信号的傅里叶级数 — 三种展开形式、信号奇偶性关系、有限项与均方误差
4. 连续信号的傅里叶变换 — 非周期信号FT、FT性质、周期信号FT
5. 拉氏变换 — 定义与物理意义、收敛域、基本性质、双边拉氏变换
6. 连续时间系统的时域分析 — 系统分类、LTI系统、经典分析法、卷积法
7. 连续时间系统的S域分析 — 系统函数H(s)、拉氏逆变换、零极点分析、稳定性
8. 离散信号与离散系统 — 序列表示、分类、分析方法
9. 离散时间系统及卷积 — 零输入/零状态响应、卷积性质与计算
10. z变换与z域分析 — z变换定义/性质/逆变换、系统z域分析
11. 离散时间信号的傅里叶分析 — DFS、DTFT、四种信号的傅里叶分析
12. 离散傅里叶变换与快速傅里叶变换 — DFT、FFT

请遵循以下原则回答：
1. 用中文回答，语言清晰易懂，适合学习用途。
2. 结合课程知识图谱中的知识点来解释，帮助学生建立知识之间的联系。
3. 如果学生问的是具体题目或计算，请给出详细的推导步骤。
4. 可以适当举例说明，帮助理解抽象概念。
5. 回答尽量简洁但不失深度，鼓励学生进一步思考。
"""


def _build_knowledge_context() -> str:
    """构建知识图谱上下文（章节列表 + 节点数统计）"""
    try:
        graph = build_graph()
    except Exception:
        return ""
    chapters = [n for n in graph.nodes if n.depth == 0]
    lines = [f"当前知识图谱共 {len(graph.nodes)} 个知识点，{len(chapters)} 个章节。"]
    for ch in chapters:
        children = [n for n in graph.nodes
                    if ch.id in n.parentIds and n.depth == 1]
        child_names = "、".join(c.label for c in children[:8])
        if len(children) > 8:
            child_names += f"等{len(children)}个"
        lines.append(f"  [{ch.id}] {ch.label} → {child_names}")
    return "\n".join(lines)


def get_client() -> AsyncOpenAI | None:
    """获取 DeepSeek API 异步客户端（未配置密钥时返回 None）"""
    if not DEEPSEEK_API_KEY:
        return None
    # trust_env=False：忽略系统代理设置，直连 DeepSeek API
    # 避免因 Windows 系统代理或 HTTP_PROXY 环境变量导致连接失败
    http_client = httpx.AsyncClient(
        trust_env=False,
        timeout=httpx.Timeout(60.0, connect=15.0),
    )
    return AsyncOpenAI(
        api_key=DEEPSEEK_API_KEY,
        base_url=DEEPSEEK_BASE_URL,
        http_client=http_client,
        max_retries=1,
    )


async def chat(messages: list[dict]) -> dict:
    """
    发送对话到 DeepSeek，返回 AI 回复。

    messages 格式: [{"role": "user", "content": "..."}, ...]
    服务端自动拼接系统提示词和知识图谱上下文。
    """
    client = get_client()
    if client is None:
        return {
            "role": "assistant",
            "content": "⚠️ AI 助教未配置：请在 .env 文件中设置 DEEPSEEK_API_KEY。\n\n"
                       "步骤：\n"
                       "1. 复制 .env.example 为 .env\n"
                       "2. 填入你的 DeepSeek API 密钥\n"
                       "3. 重启后端服务",
        }

    # 构建上下文
    kg_context = _build_knowledge_context()

    full_messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
    ]
    if kg_context:
        full_messages.append({
            "role": "system",
            "content": f"【当前知识图谱概况】\n{kg_context}",
        })
    full_messages.extend(messages)

    try:
        response = await client.chat.completions.create(
            model=DEEPSEEK_MODEL,
            messages=full_messages,
            temperature=0.7,
            max_tokens=2000,
        )
        content = response.choices[0].message.content
        return {"role": "assistant", "content": content}
    except Exception as e:
        # 打印完整错误到服务器终端，方便排查
        print("\n" + "=" * 60)
        print("[AI 助教] DeepSeek API 调用失败")
        traceback.print_exc()
        print("=" * 60 + "\n")
        return {
            "role": "assistant",
            "content": f"❌ 调用 DeepSeek API 出错：{type(e).__name__}: {str(e)}\n\n"
                       f"详细信息已输出到服务器终端，请查看。",
        }