"""文档解析服务：提取文本 → AI 分析 → 匹配知识点"""

import io
import os
import tempfile
import traceback

from backend.config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL, DEEPSEEK_MODEL
from backend.services.graph_service import build_graph


def extract_text(file_bytes: bytes, filename: str) -> str:
    """根据文件类型提取文本"""
    ext = os.path.splitext(filename)[1].lower()

    if ext == '.txt':
        return file_bytes.decode('utf-8', errors='replace')

    elif ext == '.pdf':
        try:
            from PyPDF2 import PdfReader
            reader = PdfReader(io.BytesIO(file_bytes))
            text = ''
            for page in reader.pages:
                t = page.extract_text()
                if t:
                    text += t + '\n'
            return text if text.strip() else '(PDF文本提取为空，可能是扫描件)'
        except Exception as e:
            return f'(PDF解析失败: {e})'

    elif ext in ('.docx', '.doc'):
        try:
            from docx import Document
            doc = Document(io.BytesIO(file_bytes))
            return '\n'.join(p.text for p in doc.paragraphs if p.text.strip())
        except Exception as e:
            return f'(Word解析失败: {e})'

    elif ext in ('.pptx', '.ppt'):
        try:
            from pptx import Presentation
            prs = Presentation(io.BytesIO(file_bytes))
            text = ''
            for slide in prs.slides:
                for shape in slide.shapes:
                    if shape.has_text_frame:
                        for para in shape.text_frame.paragraphs:
                            if para.text.strip():
                                text += para.text + '\n'
                text += '\n--- slide ---\n'
            return text if text.strip() else '(PPT文本提取为空)'
        except Exception as e:
            return f'(PPT解析失败: {e})'

    else:
        return f'(不支持的文件格式: {ext})'


def _build_knowledge_list() -> str:
    """构建知识点列表供 AI 匹配"""
    graph = build_graph()
    lines = []
    for n in graph.nodes:
        lines.append(f"  [{n.id}] {n.label} (depth={n.depth})")
    return '\n'.join(lines)


async def analyze_document(file_bytes: bytes, filename: str) -> dict:
    """分析文档：提取文本 → AI 匹配知识点"""
    text = extract_text(file_bytes, filename)

    # 截断过长文本（DeepSeek 上下文有限）
    max_chars = 8000
    if len(text) > max_chars:
        text = text[:max_chars] + '\n\n... (文档过长，已截断前8000字符)'

    knowledge_list = _build_knowledge_list()

    if not DEEPSEEK_API_KEY:
        return {
            "filename": filename,
            "error": "AI 未配置（缺少 DEEPSEEK_API_KEY）",
            "matches": [],
        }

    prompt = f"""你是一位"信号与系统"课程的知识图谱分析专家。下面是一份文档的文本内容，以及课程知识图谱中的全部知识点列表。

请分析文档中涉及了哪些知识图谱中的知识点，对每个匹配到的知识点给出：
1. 关联程度：高/中/低
2. 文档中讲了什么相关内容
3. 与知识点的具体对应关系

请严格按以下JSON格式返回（只返回JSON，不要其他文字）：
```json
{{
  "summary": "文档内容的一句话概括",
  "matches": [
    {{
      "nodeId": 数字,
      "relevance": "高/中/低",
      "docContent": "文档中讲的内容（原文摘录或概括）",
      "relationship": "与知识点的对应关系说明"
    }}
  ]
}}
```

【文档内容】
{text}

【知识图谱知识点列表】
{knowledge_list}"""

    try:
        import httpx
        from openai import AsyncOpenAI

        client = AsyncOpenAI(
            api_key=DEEPSEEK_API_KEY,
            base_url=DEEPSEEK_BASE_URL,
            timeout=httpx.Timeout(120.0, connect=15.0),
        )
        http_client = httpx.AsyncClient(trust_env=False, timeout=httpx.Timeout(120.0))
        client = AsyncOpenAI(
            api_key=DEEPSEEK_API_KEY,
            base_url=DEEPSEEK_BASE_URL,
            http_client=http_client,
            max_retries=1,
        )

        response = await client.chat.completions.create(
            model=DEEPSEEK_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=4000,
        )

        result_text = response.choices[0].message.content

        # 解析 JSON（去除可能的 markdown 代码块标记）
        result_text = result_text.strip()
        if result_text.startswith('```'):
            result_text = result_text.split('\n', 1)[1]
            if result_text.endswith('```'):
                result_text = result_text[:-3]
            result_text = result_text.strip()
            if result_text.startswith('json'):
                result_text = result_text[4:].strip()

        import json
        result = json.loads(result_text)

        # 补充节点标签
        graph = build_graph()
        label_map = {n.id: n.label for n in graph.nodes}
        for m in result.get("matches", []):
            nid = m.get("nodeId")
            if nid in label_map:
                m["nodeLabel"] = label_map[nid]

        result["filename"] = filename
        return result

    except Exception as e:
        traceback.print_exc()
        return {
            "filename": filename,
            "error": f"AI 分析失败: {str(e)}",
            "matches": [],
        }
