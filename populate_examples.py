"""批量填充知识点例题"""

import sys
sys.path.insert(0, '.')
from backend.services.examples_service import save_example

EXAMPLES = {
    1220: {"problem": "判断以下信号属于哪种类型：(1) $x(t) = \\sin(2\\pi t)$ (2) $x[n] = 2^n u[n]$ (3) $x(t) = e^{-t}\\sin(3t)u(t)$", "answer": "(1) 连续时间、周期信号、模拟信号\n(2) 离散时间、非周期、数字信号\n(3) 连续时间、非周期、模拟信号（指数衰减正弦）"},

    1224: {"problem": "利用冲激函数的筛选性化简：$\\int_{-\\infty}^{\\infty} (t^2 + 3t + 1) \\delta(t - 2) dt$", "answer": "由筛选性 $\\int x(t)\\delta(t-t_0)dt = x(t_0)$：\n代入 $t_0=2$，$x(2) = 2^2 + 3\\cdot 2 + 1 = 4 + 6 + 1 = 11$\n答案为 **11**"},

    1225: {"problem": "已知信号 $x(t) = \\mathrm{rect}(\\frac{t}{2})$，求 $y(t) = x(2t - 4)$", "answer": "先分析 $x(t)$：矩形脉冲，宽度为2（$-1 \\le t \\le 1$）。\n$y(t) = x(2(t-2))$\n先尺度压缩（$a=2$），再右移2。\n最终 $y(t)$ 为宽度1的矩形脉冲，中心在 $t=2$，即 $1.5 \\le t \\le 2.5$。"},

    1233: {"problem": "用三角函数集的前三项 $\\{1, \\cos t, \\sin t\\}$ 在 $[-\\pi, \\pi]$ 上近似 $x(t) = t$，求最佳近似系数。", "answer": "$c_0 = \\frac{\\int_{-\\pi}^{\\pi} t \\cdot 1 dt}{\\int_{-\\pi}^{\\pi} 1^2 dt} = 0$（奇函数在对称区间积分为0）\n$c_1 = \\frac{\\int_{-\\pi}^{\\pi} t\\cos t dt}{\\int_{-\\pi}^{\\pi} \\cos^2 t dt} = 0$\n$c_2 = \\frac{\\int_{-\\pi}^{\\pi} t\\sin t dt}{\\int_{-\\pi}^{\\pi} \\sin^2 t dt} = \\frac{2\\pi}{\\pi} = 2$\n近似：$\\hat{x}(t) \\approx 2\\sin t$"},

    1248: {"problem": "周期方波 $x(t)$ 周期 $T_0=4$，在一个周期内 $x(t) = \\begin{cases} 1, & 0<t<2 \\\\ -1, & 2<t<4 \\end{cases}$，求其复指数傅里叶级数系数 $F_n$。", "answer": "$\\omega_0 = \\frac{2\\pi}{4} = \\frac{\\pi}{2}$\n$F_n = \\frac{1}{4}\\int_0^4 x(t)e^{-jn\\pi t/2}dt$\n$= \\frac{1}{4}[\\int_0^2 e^{-jn\\pi t/2}dt - \\int_2^4 e^{-jn\\pi t/2}dt]$\n$= \\frac{1}{4}[\\frac{1-e^{-jn\\pi}}{jn\\pi/2} - \\frac{e^{-jn\\pi}-e^{-j2n\\pi}}{jn\\pi/2}]$\n当 $n$ 为奇数：$F_n = \\frac{2}{jn\\pi}$；当 $n$ 为偶数：$F_n = 0$"},

    1252: {"problem": "信号 $x(t) = t^3 + 2\\sin(3t)$ 是奇函数还是偶函数？其傅里叶级数有何特点？", "answer": "$t^3$ 是奇函数（$(-t)^3 = -t^3$），$\\sin(3t)$ 是奇函数。两奇函数之和仍是奇函数。\n傅里叶级数特点：所有 $a_n = 0$（余弦系数为0），只有正弦项 $b_n$ 非零。"},

    1274: {"problem": "求信号 $x(t) = e^{-2t}u(t)$ 的傅里叶变换 $F(\\omega)$。", "answer": "$F(\\omega) = \\int_{-\\infty}^{\\infty} e^{-2t}u(t) e^{-j\\omega t} dt = \\int_0^{\\infty} e^{-(2+j\\omega)t} dt$\n$= \\frac{1}{2+j\\omega} [-e^{-(2+j\\omega)t}]_0^{\\infty} = \\frac{1}{2+j\\omega}$\n幅度谱：$|F(\\omega)| = \\frac{1}{\\sqrt{4+\\omega^2}}$\n相位谱：$\\angle F(\\omega) = -\\arctan(\\frac{\\omega}{2})$"},

    1276: {"problem": "已知 $x(t) \\leftrightarrow F(\\omega)$，利用FT性质求 $y(t) = x(t-3) + x(t)e^{j5t}$ 的FT。", "answer": "用时移性质：$x(t-3) \\leftrightarrow F(\\omega)e^{-j3\\omega}$\n用频移性质：$x(t)e^{j5t} \\leftrightarrow F(\\omega-5)$\n由线性性质：$Y(\\omega) = F(\\omega)e^{-j3\\omega} + F(\\omega-5)$"},

    1259: {"problem": "求矩形脉冲 $x(t) = \\mathrm{rect}(\\frac{t}{\\tau})$（宽度 $\\tau$，高度1）的傅里叶变换。", "answer": "$x(t) = \\begin{cases}1, & |t| < \\tau/2 \\\\ 0, & |t| > \\tau/2\\end{cases}$\n$F(\\omega) = \\int_{-\\tau/2}^{\\tau/2} e^{-j\\omega t} dt = \\frac{e^{-j\\omega\\tau/2} - e^{j\\omega\\tau/2}}{-j\\omega}$\n$= \\tau \\cdot \\frac{\\sin(\\omega\\tau/2)}{\\omega\\tau/2} = \\tau \\cdot \\mathrm{sinc}(\\frac{\\omega\\tau}{2})$\n第一零点在 $|\\omega| = \\frac{2\\pi}{\\tau}$"},

    1288: {"problem": "求 $x(t) = e^{-3t}u(t)$ 的单边拉氏变换及其收敛域。", "answer": "$X(s) = \\int_{0^-}^{\\infty} e^{-3t}e^{-st} dt = \\int_{0^-}^{\\infty} e^{-(s+3)t} dt$\n$= \\frac{1}{s+3}$，收敛域 $\\mathrm{Re}\\{s\\} > -3$\n极点位于 $s = -3$，在左半平面。"},

    1302: {"problem": "利用拉氏变换表求 $x(t) = 2e^{-4t}u(t) + 3\\cos(2t)u(t)$ 的拉氏变换。", "answer": "$\\mathcal{L}\\{e^{-4t}u(t)\\} = \\frac{1}{s+4}$\n$\\mathcal{L}\\{\\cos(2t)u(t)\\} = \\frac{s}{s^2+4}$\n由线性性：$X(s) = \\frac{2}{s+4} + \\frac{3s}{s^2+4}$"},

    1619: {"problem": "已知 $\\mathcal{L}\\{x(t)\\} = X(s)$，且 $x(0^-) = 2$，利用微分性质求 $\\frac{dx}{dt}$ 的拉氏变换。", "answer": "$\\mathcal{L}\\{\\frac{dx}{dt}\\} = sX(s) - x(0^-)$\n$= sX(s) - 2$\n初始条件 $x(0^-)=2$ 自动包含在变换中。"},

    1620: {"problem": "已知 $X(s) = \\frac{2s+5}{s(s+2)}$，用初值定理和终值定理求 $x(0^+)$ 和 $x(\\infty)$。", "answer": "初值定理：$x(0^+) = \\lim_{s\\to\\infty} sX(s) = \\lim_{s\\to\\infty} \\frac{s(2s+5)}{s(s+2)} = \\lim_{s\\to\\infty} \\frac{2s+5}{s+2} = 2$\n终值定理：$x(\\infty) = \\lim_{s\\to 0} sX(s) = \\lim_{s\\to 0} \\frac{2s+5}{s+2} = \\frac{5}{2} = 2.5$\n（检查：极点 $s=0, s=-2$，$sX(s)$ 无极点在右半平面或虚轴（除原点），满足终值定理条件）"},

    1345: {"problem": "求微分方程 $\\frac{d^2y}{dt^2} + 5\\frac{dy}{dt} + 6y = 0$ 的齐次解形式。", "answer": "特征方程：$\\lambda^2 + 5\\lambda + 6 = 0$\n因式分解：$(\\lambda + 2)(\\lambda + 3) = 0$\n根：$\\lambda_1 = -2$，$\\lambda_2 = -3$（两个不同实根）\n$y_h(t) = C_1 e^{-2t} + C_2 e^{-3t}$\n系统稳定（两根均在左半平面）。"},

    1352: {"problem": "输入 $x(t) = 5\\cos(3t)$，系统方程为 $\\frac{dy}{dt} + 2y = x(t)$，求特解形式。", "answer": "输入是 $5\\cos(3t)$，设特解 $y_p(t) = A\\cos(3t) + B\\sin(3t)$\n代入：$(-3A\\sin(3t) + 3B\\cos(3t)) + 2(A\\cos(3t) + B\\sin(3t)) = 5\\cos(3t)$\n比较系数：$\\begin{cases} 3B + 2A = 5 \\\\ -3A + 2B = 0 \\end{cases}$\n解得：$A = \\frac{10}{13}, B = \\frac{15}{13}$\n$y_p(t) = \\frac{10}{13}\\cos(3t) + \\frac{15}{13}\\sin(3t)$"},

    1520: {"problem": "LTI系统的冲激响应 $h(t) = e^{-2t}u(t)$，输入 $x(t) = u(t)$，求阶跃响应。", "answer": "阶跃响应 $s(t) = \\int_{0^-}^{t} h(\\tau)d\\tau$\n$= \\int_0^t e^{-2\\tau} d\\tau = [-\\frac{1}{2}e^{-2\\tau}]_0^t$\n$= \\frac{1}{2}(1 - e^{-2t})u(t)$\n稳态值：$\\lim_{t\\to\\infty} s(t) = \\frac{1}{2}$"},

    1521: {"problem": "已知 $x(t) = e^{-t}u(t)$，$h(t) = e^{-2t}u(t)$，求 $y(t) = x(t) * h(t)$。", "answer": "$y(t) = \\int_0^t e^{-\\tau} \\cdot e^{-2(t-\\tau)} d\\tau$\n$= e^{-2t} \\int_0^t e^{\\tau} d\\tau = e^{-2t}[e^{\\tau}]_0^t$\n$= e^{-2t}(e^t - 1) = e^{-t} - e^{-2t}$，$t \\ge 0$\n验证：$y(0)=0$，$y(\\infty)=0$，中间有最大值。"},

    1534: {"problem": "用部分分式法求 $Y(s) = \\frac{3s+7}{s^2+5s+6}$ 的分解。", "answer": "$Y(s) = \\frac{3s+7}{(s+2)(s+3)}$\n设 $Y(s) = \\frac{A}{s+2} + \\frac{B}{s+3}$\n$A = (s+2)Y(s)|_{s=-2} = \\frac{3(-2)+7}{-2+3} = \\frac{1}{1} = 1$\n$B = (s+3)Y(s)|_{s=-3} = \\frac{3(-3)+7}{-3+2} = \\frac{-2}{-1} = 2$\n$Y(s) = \\frac{1}{s+2} + \\frac{2}{s+3}$\n$y(t) = (e^{-2t} + 2e^{-3t})u(t)$"},

    1541: {"problem": "判断系统 $H(s) = \\frac{s+1}{s^3 + 2s^2 + 2s + 1}$ 的稳定性。", "answer": "用劳斯判据：分母系数 $a_3=1, a_2=2, a_1=2, a_0=1$（全正，必要条件满足）\n劳斯表：\n$s^3: 1 \\quad 2$\n$s^2: 2 \\quad 1$\n$s^1: \\frac{2\\cdot 2 - 1\\cdot 1}{2} = \\frac{3}{2}$\n$s^0: 1$\n第一列全正（1, 2, 3/2, 1），系统**稳定**。"},

    1542: {"problem": "离散序列 $x[n] = \\{1, 3, 5, 2\\}$（$n=0,1,2,3$），写出其闭式表达式。", "answer": "$x[n] = \\delta[n] + 3\\delta[n-1] + 5\\delta[n-2] + 2\\delta[n-3]$\n或用阶跃序列表示：$x[n] = u[n] + 2u[n-1] + 2u[n-2] - 3u[n-3] + 2u[n-3]$"},

    1579: {"problem": "用图解法求 $x[n]=\\{1,2,1\\}$ 和 $h[n]=\\{1,1,1\\}$ 的卷积（$n=0$ 起始）。", "answer": "对位相乘求和法：\n$\\begin{array}{c|ccc} & 1 & 2 & 1 \\\\ \\hline 1 & 1 & 2 & 1 \\\\ 1 & & 1 & 2 & 1 \\\\ 1 & & & 1 & 2 & 1 \\\\ \\hline y & 1 & 3 & 4 & 3 & 1 \\end{array}$\n$y[n] = \\{1, 3, 4, 3, 1\\}$，$n = 0,1,2,3,4$"},

    1584: {"problem": "求 $x[n] = (\\frac{1}{2})^n u[n]$ 的z变换及其ROC。", "answer": "$X(z) = \\sum_{n=0}^{\\infty} (\\frac{1}{2})^n z^{-n} = \\sum_{n=0}^{\\infty} (\\frac{1}{2z})^n$\n$= \\frac{1}{1 - \\frac{1}{2z}} = \\frac{z}{z - \\frac{1}{2}}$，ROC：$|z| > \\frac{1}{2}$\n极点位于 $z=\\frac{1}{2}$，在单位圆内 → 序列稳定。"},

    1586: {"problem": "利用z变换表求 $x[n] = 3(\\frac{1}{4})^n u[n] + 2u[n]$ 的z变换。", "answer": "$\\mathcal{Z}\\{(\\frac{1}{4})^n u[n]\\} = \\frac{z}{z-\\frac{1}{4}}$\n$\\mathcal{Z}\\{u[n]\\} = \\frac{z}{z-1}$\n$X(z) = \\frac{3z}{z-\\frac{1}{4}} + \\frac{2z}{z-1}$，ROC：$|z| > 1$（取交集）"},

    1616: {"problem": "比较 DFT 和 FFT 的计算量：$N=1024$ 点时，DFT 需多少次复数乘法？基-2 FFT 需多少次？", "answer": "DFT：直接计算需 $N^2 = 1024^2 \\approx 10^6$ 次复数乘法。\n基-2 FFT：需 $\\frac{N}{2}\\log_2 N = 512 \\times 10 = 5120$ 次复数乘法。\n加速比：$\\frac{1024^2}{5120} = \\frac{1048576}{5120} \\approx 205$ 倍。\n这就是为什么FFT被称为20世纪最重要的算法之一。"},

    1615: {"problem": "对序列 $x[n] = \\{1, 2, 3, 4\\}$（$n=0,1,2,3$），计算其4点DFT $X[k]$。", "answer": "$W_4 = e^{-j2\\pi/4} = -j$\n$X[0] = 1+2+3+4 = 10$\n$X[1] = 1 + 2(-j) + 3(-1) + 4(j) = 1-2j-3+4j = -2+2j$\n$X[2] = 1 + 2(-1) + 3(1) + 4(-1) = 1-2+3-4 = -2$\n$X[3] = 1 + 2(j) + 3(-1) + 4(-j) = 1+2j-3-4j = -2-2j$\n（$X[1]$ 和 $X[3]$ 互为共轭对称，因为 $x[n]$ 为实数序列）"},

    1612: {"problem": "根据'域的周期性 ↔ 域的离散性'规律，判断：时域连续且频域也连续的变换是哪种？", "answer": "根据对照表：\n时域连续 + 频域连续 = **傅里叶变换 (FT)**（非周期信号）\n\n完整对照：\n| 时域 | 频域 | 变换 |\n|------|------|------|\n| 连续周期 | 离散非周期 | FS |\n| 连续非周期 | 连续非周期 | FT |\n| 离散周期 | 离散周期 | DFS |\n| 离散非周期 | 连续周期 | DTFT |"},

    1540: {"problem": "判断系统 $H(s) = \\frac{1}{s^2+2s+2}$ 是否稳定。", "answer": "分母 $s^2+2s+2=0$ → $s = -1 \\pm j$\n两极点均在左半平面（实部为 $-1 < 0$），系统**渐进稳定**。\n且为BIBO稳定。"},

    1284: {"problem": "求 $x(t) = \\cos(100\\pi t)$ 的傅里叶变换。", "answer": "$x(t) = \\cos(100\\pi t) = \\frac{1}{2}(e^{j100\\pi t} + e^{-j100\\pi t})$\n已知 $1 \\leftrightarrow 2\\pi\\delta(\\omega)$，由频移性质：\n$e^{j100\\pi t} \\leftrightarrow 2\\pi\\delta(\\omega-100\\pi)$\n$F(\\omega) = \\pi\\delta(\\omega-100\\pi) + \\pi\\delta(\\omega+100\\pi)$\n频谱为位于 $\\pm 100\\pi$ 的一对冲激，强度为 $\\pi$。"},

    1601: {"problem": "用z变换求解差分方程 $y[n] - 0.5y[n-1] = x[n]$，其中 $x[n] = u[n]$，$y[-1] = 0$。", "answer": "取单边z变换：$Y(z) - 0.5(z^{-1}Y(z) + y[-1]) = X(z)$\n$y[-1]=0$，$X(z) = \\frac{z}{z-1}$\n$Y(z)(1 - 0.5z^{-1}) = \\frac{z}{z-1}$\n$Y(z) = \\frac{z}{z-1} \\cdot \\frac{z}{z-0.5} = \\frac{z^2}{(z-1)(z-0.5)}$\n部分分式展开得：$y[n] = (2 - 0.5^n)u[n]$\n稳态值：$\\lim_{n\\to\\infty} y[n] = 2$"},
}

def populate():
    saved = 0
    for nid, ex in EXAMPLES.items():
        save_example(nid, ex["problem"], ex["answer"])
        saved += 1
        print(f"  [OK] id={nid}")
    print(f"\n共填充 {saved} 道例题")

if __name__ == "__main__":
    populate()
