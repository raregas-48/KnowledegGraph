"""利用 AI 知识为知识点之间批量建立跨章节关联"""

import sys, json
sys.path.insert(0, '.')

from backend.services.relation_service import create_relation
from backend.models.relation import CrossRelation, RelationType

# 所有跨关联关系列表
RELATIONS = [
    # ═══════════════════════════════════════════════════════
    # 前置知识 (prerequisite)
    # ═══════════════════════════════════════════════════════
    # 正交分解 → 傅里叶级数
    {"source": 1218, "target": 1254, "type": "prerequisite", "label": "正交分解是傅里叶级数的理论基础"},
    {"source": 1229, "target": 1254, "type": "prerequisite", "label": "正交函数集是理解傅里叶级数展开的前提"},
    {"source": 1233, "target": 1253, "type": "prerequisite", "label": "均方误差准则用于评估有限项傅里叶级数的近似质量"},

    # 傅里叶级数 → 傅里叶变换
    {"source": 1254, "target": 1267, "type": "prerequisite", "label": "傅里叶级数是理解傅里叶变换的必经之路"},
    {"source": 1248, "target": 1274, "type": "prerequisite", "label": "三种傅里叶级数形式是傅里叶变换对的前置"},
    {"source": 1267, "target": 1274, "type": "prerequisite", "label": "从FS到FT的过渡引出傅里叶变换对"},

    # 傅里叶变换 → 拉氏变换
    {"source": 1274, "target": 1288, "type": "prerequisite", "label": "傅里叶变换是拉氏变换在虚轴上的特例"},
    {"source": 1276, "target": 1306, "type": "prerequisite", "label": "FT性质是拉氏变换性质的基础"},

    # 信号 → 系统
    {"source": 1219, "target": 1320, "type": "prerequisite", "label": "先理解信号概念才能理解系统"},
    {"source": 1220, "target": 1330, "type": "prerequisite", "label": "信号分类知识是系统分类的基础"},

    # 时域 → S域
    {"source": 1344, "target": 1211, "type": "prerequisite", "label": "时域分析是S域分析的基础"},
    {"source": 1515, "target": 1527, "type": "prerequisite", "label": "卷积法是理解系统函数H(s)的前提"},
    {"source": 1520, "target": 1527, "type": "prerequisite", "label": "冲激响应h(t)的LT即为系统函数H(s)"},
    {"source": 1340, "target": 1528, "type": "prerequisite", "label": "LTI系统是系统函数概念的基础"},

    # 拉氏域 → 稳定性
    {"source": 1536, "target": 1540, "type": "prerequisite", "label": "零极点分布是分析稳定性的工具"},
    {"source": 1288, "target": 1536, "type": "prerequisite", "label": "拉氏变换是零极点分析的基础"},

    # 连续 → 离散
    {"source": 1320, "target": 1558, "type": "prerequisite", "label": "连续系统概念是离散系统的基础"},
    {"source": 1344, "target": 1566, "type": "prerequisite", "label": "连续时域分析方法是离散时域分析的前置"},
    {"source": 1515, "target": 1519, "type": "prerequisite", "label": "连续卷积是离散卷积的基础"},

    # 拉氏变换 → z变换
    {"source": 1288, "target": 1584, "type": "prerequisite", "label": "拉氏变换是z变换的连续域对应"},
    {"source": 1211, "target": 1600, "type": "prerequisite", "label": "S域分析是Z域分析的基础"},

    # FT → DTFT → DFT → FFT
    {"source": 1274, "target": 1611, "type": "prerequisite", "label": "连续FT是理解DTFT的前提"},
    {"source": 1611, "target": 1615, "type": "prerequisite", "label": "DTFT频域采样即得DFT"},
    {"source": 1615, "target": 1616, "type": "prerequisite", "label": "DFT是FFT算法的数学基础"},

    # ═══════════════════════════════════════════════════════
    # 对比关系 (compare)
    # ═══════════════════════════════════════════════════════
    # 连续 vs 离散信号
    {"source": 1220, "target": 1542, "type": "compare", "label": "连续信号分类 vs 离散信号表示，结构对称"},
    {"source": 1225, "target": 1554, "type": "compare", "label": "连续信号运算 vs 离散信号运算，一一对应"},
    {"source": 1224, "target": 1545, "type": "compare", "label": "连续常用信号 vs 离散典型信号"},

    # 连续 vs 离散系统
    {"source": 1331, "target": 1561, "type": "compare", "label": "连续系统分类 vs 离散系统分类，一一对称"},
    {"source": 1344, "target": 1566, "type": "compare", "label": "连续时域分析 vs 离散时域分析，方法对应"},
    {"source": 1337, "target": 1564, "type": "compare", "label": "连续线性系统 vs 离散线性系统"},
    {"source": 1338, "target": 1565, "type": "compare", "label": "连续时不变 vs 离散时不变"},
    {"source": 1335, "target": 1562, "type": "compare", "label": "连续因果 vs 离散因果"},
    {"source": 1336, "target": 1563, "type": "compare", "label": "连续稳定 vs 离散稳定"},

    # 连续 vs 离散卷积
    {"source": 1520, "target": 1573, "type": "compare", "label": "冲激响应h(t) vs 单位样值响应h[n]"},
    {"source": 1521, "target": 1574, "type": "compare", "label": "连续卷积引入 vs 离散卷积引入"},
    {"source": 1525, "target": 1524, "type": "compare", "label": "连续卷积性质 vs 离散卷积性质"},
    {"source": 1577, "target": 1521, "type": "compare", "label": "离散卷积计算 vs 连续卷积，方法各异"},

    # 拉氏变换 vs z变换
    {"source": 1288, "target": 1584, "type": "compare", "label": "拉氏变换定义 vs z变换定义"},
    {"source": 1296, "target": 1585, "type": "compare", "label": "s域收敛域 vs z域收敛域"},
    {"source": 1302, "target": 1586, "type": "compare", "label": "常用LT对 vs 常用ZT对"},
    {"source": 1534, "target": 1593, "type": "compare", "label": "s域部分分式 vs z域部分分式"},
    {"source": 1540, "target": 1608, "type": "compare", "label": "s域稳定性 vs z域稳定性，左半平面对单位圆内"},

    # 时域经典法 vs 卷积法
    {"source": 1344, "target": 1515, "type": "compare", "label": "经典法求完全响应 vs 卷积法求零状态响应"},

    # FT vs FS
    {"source": 1248, "target": 1274, "type": "compare", "label": "周期信号的FS vs 非周期信号的FT"},
    {"source": 1284, "target": 1259, "type": "compare", "label": "周期信号的FT vs 非周期信号的FT，冲激串对连续谱"},

    # 四种傅里叶分析
    {"source": 1274, "target": 1612, "type": "compare", "label": "连续FT是四种傅里叶分析的起点"},
    {"source": 1610, "target": 1611, "type": "compare", "label": "DFS（周期离散）vs DTFT（非周期连续）"},

    # 模拟 vs 数字滤波器（如果有的话）
    {"source": 1211, "target": 1600, "type": "compare", "label": "S域系统分析 vs Z域系统分析"},

    # ═══════════════════════════════════════════════════════
    # 扩展关系 (extends)
    # ═══════════════════════════════════════════════════════
    {"source": 1254, "target": 1267, "type": "extends", "label": "FS(T0有限)推广到FT(T0→∞)"},
    {"source": 1274, "target": 1288, "type": "extends", "label": "FT(jω)推广到LT(s=σ+jω)"},
    {"source": 1288, "target": 1316, "type": "extends", "label": "单边LT推广到双边LT"},
    {"source": 1288, "target": 1584, "type": "extends", "label": "LT(连续)离散化得ZT(离散)"},
    {"source": 1274, "target": 1611, "type": "extends", "label": "FT(连续时域)离散化得DTFT"},
    {"source": 1611, "target": 1615, "type": "extends", "label": "DTFT(无限长)截断得DFT(有限长)"},
    {"source": 1615, "target": 1616, "type": "extends", "label": "DFT加速为FFT"},

    # 系统分析层次扩展
    {"source": 1320, "target": 1340, "type": "extends", "label": "一般系统概念特化为LTI系统"},
    {"source": 1344, "target": 1527, "type": "extends", "label": "时域分析法扩展到S域分析法"},
    {"source": 1566, "target": 1600, "type": "extends", "label": "离散时域分析扩展到Z域分析"},

    # ═══════════════════════════════════════════════════════
    # 相关 (related)
    # ═══════════════════════════════════════════════════════
    # 数学工具链
    {"source": 1218, "target": 1229, "type": "related", "label": "正交分解的数学基础是正交函数集"},
    {"source": 1232, "target": 1233, "type": "related", "label": "完备性确保均方误差可趋于零"},
    {"source": 1230, "target": 1248, "type": "related", "label": "三角函数集/复指数集即傅里叶级数的基"},

    # 信号分析链
    {"source": 1253, "target": 1233, "type": "related", "label": "有限项FS的均方误差与正交分解的MSE同源"},
    {"source": 1252, "target": 1248, "type": "related", "label": "奇偶性可简化傅里叶级数系数的计算"},
    {"source": 1275, "target": 1296, "type": "related", "label": "FT存在条件与LT收敛域都涉及绝对可积"},

    # 傅里叶家族
    {"source": 1276, "target": 1284, "type": "related", "label": "FT性质同样适用于周期信号的FT"},
    {"source": 1287, "target": 1267, "type": "related", "label": "FS系数与FT频谱有直接对应关系"},

    # 拉氏变换相关
    {"source": 1291, "target": 1288, "type": "related", "label": "物理意义帮助理解拉氏变换的定义"},
    {"source": 1297, "target": 1296, "type": "related", "label": "收敛坐标决定收敛域边界"},
    {"source": 1301, "target": 1364, "type": "related", "label": "0-/0+问题与时域冲激匹配法直接相关"},
    {"source": 1619, "target": 1341, "type": "related", "label": "拉氏变换微分性质对应LTI系统的微分特性"},
    {"source": 1620, "target": 1541, "type": "related", "label": "终值定理可用于稳定性判断"},
    {"source": 1535, "target": 1534, "type": "related", "label": "部分分式分解后查表即得逆变换结果"},

    # 系统函数相关
    {"source": 1529, "target": 1528, "type": "related", "label": "H(s)的求法基于其定义"},
    {"source": 1530, "target": 1527, "type": "related", "label": "H(s)的核心应用就是求零状态响应"},
    {"source": 1538, "target": 1536, "type": "related", "label": "零极点位置直接决定h(t)波形"},
    {"source": 1539, "target": 1541, "type": "related", "label": "极点分布同时影响自由/受迫响应和稳定性"},

    # 离散信号与系统
    {"source": 1568, "target": 1569, "type": "related", "label": "迭代法和时域经典法互补"},
    {"source": 1579, "target": 1578, "type": "related", "label": "图解法和解析式法互为补充"},
    {"source": 1580, "target": 1578, "type": "related", "label": "对位相乘法是解析法的快捷实现"},
    {"source": 1576, "target": 1574, "type": "related", "label": "互联系统响应基于卷积原理"},

    # z变换相关
    {"source": 1622, "target": 1621, "type": "related", "label": "指数加权与位移性构成ZT的核心性质"},
    {"source": 1601, "target": 1602, "type": "related", "label": "差分方程求解需要系统函数H(z)"},
    {"source": 1603, "target": 1604, "type": "related", "label": "z=esTs是连续与离散的桥梁"},
    {"source": 1606, "target": 1607, "type": "related", "label": "零极点分布与ROC共同决定系统因果稳定性"},

    # 卷积体系
    {"source": 1521, "target": 1364, "type": "related", "label": "卷积引入与冲激匹配法都是时域分析核心"},
    {"source": 1526, "target": 1276, "type": "related", "label": "卷积的频域性质来源于FT的基本性质"},
    {"source": 1582, "target": 1566, "type": "related", "label": "对比总结帮助理解连续和离散的统一性"},

    # DFS/DFT 家族
    {"source": 1610, "target": 1248, "type": "related", "label": "DFS是FS的离散时域版本"},
    {"source": 1611, "target": 1274, "type": "related", "label": "DTFT是FT的离散时域对应"},
    {"source": 1612, "target": 1287, "type": "related", "label": "四种分析的核心规律：域的周期性↔离散性"},
]


def populate():
    saved = 0
    skipped = 0
    for rel in RELATIONS:
        try:
            cr = CrossRelation(
                sourceId=rel["source"],
                targetId=rel["target"],
                type=RelationType(rel["type"]),
                label=rel["label"],
            )
            create_relation(cr)
            saved += 1
            print(f"  [OK] {rel['source']} --[{rel['type']}]--> {rel['target']}: {rel['label'][:50]}")
        except Exception as e:
            skipped += 1
            print(f"  [SKIP] {rel['source']}->{rel['target']}: {e}")

    print(f"\n共创建 {saved} 条跨关联，跳过 {skipped} 条")


if __name__ == "__main__":
    populate()
