#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 12 页 .slide 源文件（可复跑）。内容口径统一来自 02-PPT页纲.md 与 06-量化指标表.md。"""
from pathlib import Path

OUT = Path(__file__).resolve().parent / "slides"
OUT.mkdir(exist_ok=True)

INK = "#081F5C"
BODY = "#20346B"
MUTED = "#737FA1"
ACCENT = "#334EAC"
SURFACE = "#ECECEC"
LINE = "#D4D7E0"
BG = "#F5F5F5"
WHITE = "#FFFFFF"


def head(kicker, title, dark=False):
    bg = "#041133" if dark else BG
    tc = WHITE if dark else INK
    kc = "#93B4E0" if dark else "#2A5E96"
    lc = "#334EAC" if dark else LINE
    return f"""<Slide style={{{{ width: 1280, height: 720, background: '{bg}', padding: 60, fontFamily: 'Microsoft YaHei', flexDirection: 'column' }}}}>
  <Box style={{{{ height: 88, flexDirection: 'column', gap: 10 }}}}>
    <Text style={{{{ fontSize: 14, color: '{kc}', fontWeight: 'bold' }}}}>{kicker}</Text>
    <Text style={{{{ fontSize: 36, fontWeight: 'bold', color: '{tc}', lineHeight: 1.2 }}}}>{title}</Text>
  </Box>
  <Box style={{{{ height: 1, background: '{lc}', marginBottom: 32 }}}} />
"""


FOOT = """  <Box style={{ position: 'absolute', top: 670, left: 60, width: 1160, height: 20 }}>
    <Text style={{ fontSize: 14, color: '#737FA1' }}>动漫 AI 助手平台 · 第十一届华为 ICT 大赛创新赛 · 赛题 1</Text>
  </Box>
</Slide>"""


def wrap(kicker, title, body, dark=False, footer=True):
    return head(kicker, title, dark) + body + (FOOT if footer else "</Slide>")


def card(title, lines, width, accent=False):
    bg = ACCENT if accent else SURFACE
    fg = WHITE if accent else INK
    sub = "#D8E0F5" if accent else BODY
    items = "".join(
        f"    <Text style={{{{ fontSize: 18, color: '{sub}', lineHeight: 1.55 }}}}>{t}</Text>\n"
        for t in lines
    )
    return f"""  <Box style={{{{ width: {width}, height: 440, background: '{bg}', padding: 28, flexDirection: 'column', gap: 16, borderRadius: 8 }}}}>
    <Text style={{{{ fontSize: 24, fontWeight: 'bold', color: '{fg}', lineHeight: 1.3 }}}}>{title}</Text>
{items}  </Box>
"""


def row(children, gap=24, height=440):
    return f"  <Box style={{{{ flexDirection: 'row', gap: {gap}, height: {height} }}}}>\n" + "".join(children) + "  </Box>\n"


pages = []

# 01 封面
pages.append(f"""<Slide style={{{{ width: 1280, height: 720, background: '#041133', padding: 60, fontFamily: 'Microsoft YaHei', flexDirection: 'column' }}}}>
  <Box style={{{{ height: 88 }}}}>
    <Text style={{{{ fontSize: 14, color: '#93B4E0', fontWeight: 'bold' }}}}>第十一届华为 ICT 大赛 · 中国创新赛 · 赛题 1</Text>
  </Box>
  <Box style={{{{ height: 480, justifyContent: 'center', flexDirection: 'column', gap: 28 }}}}>
    <Text style={{{{ fontSize: 88, fontWeight: 'bold', color: '{WHITE}', lineHeight: 1.15 }}}}>动漫 AI 助手平台</Text>
    <Text style={{{{ fontSize: 28, color: '#A3AFDA', lineHeight: 1.4 }}}}>Anime AI Assistant · 从一张截图到一次提醒</Text>
    <Text style={{{{ fontSize: 18, color: '#93B4E0', lineHeight: 1.5 }}}}>多模态识别 / 32 个工具编排 / 分级记忆 / 华为云 RDS · DCS · ECS</Text>
    <Text style={{{{ fontSize: 18, color: '#93B4E0', lineHeight: 1.5 }}}}>学校 / 队名 / 队长 / 指导教师：【待填】　·　2026 年 11 月</Text>
  </Box>
</Slide>""")

# 02 三栏非均分
pages.append(wrap("02 / 背景与价值", "三类真实需求，一个助手承接", row([
    card("01 内容识别", ["看到一张动漫截图，想知道出自哪部作品、角色是谁。", "识别结果要能接着追问，而不是一次性的查询。", "通用聊天助手只处理文本，这个入口是空的。"], 540, accent=True),
    card("02 追番管理", ["番剧更新、观影计划、提醒散落在多个应用。", "一句话就能在对话里创建结构化提醒。"], 340),
    card("03 出行规划", ["漫展查天气、查地点、查攻略要连着用好几个能力。", "需要同一次对话内连续调用。"], 232),
], gap=24)))

# 03 对比式
pages.append(wrap("03 / 差异化", "通用助手止步于文本，工具散落在多个 App", row([
    card("现有方案", ["文本对话不接收图片，识别需求被推给另一个 App。", "RAG 强依赖付费 embedding API，离线即失效。", "云上中间件抖动常常等于整个应用不可用。", "结论：单点能力齐全，但没有一条完整链路。"], 520),
    "  <Box style={{ width: 1, height: 440, background: '#D4D7E0' }} />\n",
    card("本作品", ["上传截图即完成角色与作品识别，结果成为对话上下文。", "三域知识库走离线检索，不消耗远端模型额度。", "Redis 不可用时健康检查标记 DEGRADED，服务继续。", "结论：把「看见 → 理解 → 行动」收进一次会话。"], 520, accent=True),
], gap=58)))

# 04 流程链
steps = [("01", "上传截图", "图片进入视觉编码"), ("02", "识别角色", "本地向量索引比对"), ("03", "检索推荐", "相似作品与资料"), ("04", "对话陪伴", "结果成为上下文"), ("05", "追番提醒", "一句话建结构化提醒"), ("06", "出行工具", "天气 / 搜索 / 生图")]
step_boxes = "".join(
    f"""  <Box style={{{{ width: 170, height: 440, background: '{SURFACE}', padding: 20, flexDirection: 'column', gap: 16, borderRadius: 8 }}}}>
    <Text style={{{{ fontSize: 14, color: '{ACCENT}', fontWeight: 'bold' }}}}>{n} →</Text>
    <Text style={{{{ fontSize: 22, fontWeight: 'bold', color: '{INK}', lineHeight: 1.3 }}}}>{t}</Text>
    <Text style={{{{ fontSize: 18, color: '{BODY}', lineHeight: 1.55 }}}}>{d}</Text>
  </Box>
""" for n, t, d in steps)
pages.append(wrap("04 / 作品总览", "从一张截图到一次提醒的完整链路",
                  f"  <Box style={{{{ flexDirection: 'row', gap: 28, height: 440 }}}}>\n{step_boxes}  </Box>\n"))

# 05 分层架构
layers = [
    ("前端", "9 个静态 HTML 页面 + 原生 JS，Spring Boot 直接托管，无需前端构建"),
    ("应用", "Java 21 / Spring Boot 3.5.14 / 11 个 Controller / 27 个 Service"),
    ("AI 层", "Spring AI 工具编排（32 个 @Tool）+ ONNX CLIP 视觉编码 + 离线知识检索"),
    ("数据层", "MySQL 8 持久化 + Redis 缓存 + 内存降级，共 13 个 Repository"),
    ("华为云", "cloud profile → RDS for MySQL / DCS for Redis，ECS 容器部署"),
]
layer_boxes = "".join(
    f"""    <Box style={{{{ flexDirection: 'row', gap: 20, alignItems: 'center', height: 76, background: '{SURFACE}', padding: 18, borderRadius: 8 }}}}>
      <Text style={{{{ fontSize: 20, fontWeight: 'bold', color: '{ACCENT}', width: 96 }}}}>{a}</Text>
      <Text style={{{{ fontSize: 18, color: '{BODY}', lineHeight: 1.5 }}}}>{b}</Text>
    </Box>
""" for a, b in layers)
pages.append(wrap("05 / 技术架构", "数据层切换云上，业务代码零改动", row([
    f"""  <Box style={{{{ width: 340, height: 440, background: '{ACCENT}', padding: 28, flexDirection: 'column', gap: 24, borderRadius: 8 }}}}>
    <Text style={{{{ fontSize: 24, fontWeight: 'bold', color: '{WHITE}', lineHeight: 1.3 }}}}>五层结构</Text>
    <Text style={{{{ fontSize: 18, color: '#D8E0F5', lineHeight: 1.6 }}}}>本地与云上的差异只落在最下面一层：连接串从 127.0.0.1 换成环境变量，业务类一行不改。</Text>
    <Text style={{{{ fontSize: 18, color: '#D8E0F5', lineHeight: 1.6 }}}}>3 套 Spring profile，native-http 与 cloud 叠加使用。</Text>
  </Box>
""",
    f"  <Box style={{{{ width: 796, height: 440, flexDirection: 'column', gap: 12 }}}}>\n{layer_boxes}  </Box>\n",
], gap=24)))

# 06 巨型数字
pages.append(wrap("06 / 创新点 ①", "图像驱动的对话入口", row([
    f"""  <Box style={{{{ width: 480, height: 440, flexDirection: 'column', justifyContent: 'center', gap: 8 }}}}>
    <Box style={{{{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}}}>
      <Text style={{{{ fontSize: 110, fontWeight: 'bold', color: '{ACCENT}', lineHeight: 1.1 }}}}>1</Text>
      <Text style={{{{ fontSize: 24, color: '{BODY}', lineHeight: 1.4 }}}}>张截图</Text>
    </Box>
    <Text style={{{{ fontSize: 20, color: '{BODY}', lineHeight: 1.55 }}}}>即可启动整条链路，无需先打字描述需求。</Text>
  </Box>
""",
    card("怎么做到", ["本地 ONNX CLIP 视觉模型把图片编码成向量。", "与 tools/anime_index.py 生成的本地索引做相似度检索。", "识别出的角色与作品直接写入会话上下文，下一轮追问可继承。", "不调用远端 embedding 服务，离线环境同样可用。"], 656, accent=True),
], gap=24)))

# 07 巨型数字
pages.append(wrap("07 / 创新点 ②", "32 个工具由模型按意图编排", row([
    card("不是固定脚本", ["@Tool 声明式定义工具，模型按意图选择并多轮组合调用。", "覆盖番剧检索、天气、webSearch、生图、TTS、本地知识检索、时间等。", "一次出行提问可连续调用多个工具，而不是命中一条 if-else 分支。", "离线知识检索不消耗远端模型额度，降低成本。"], 656, accent=True),
    f"""  <Box style={{{{ width: 480, height: 440, flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-end', gap: 8 }}}}>
    <Box style={{{{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}}}>
      <Text style={{{{ fontSize: 110, fontWeight: 'bold', color: '{ACCENT}', lineHeight: 1.1 }}}}>32</Text>
      <Text style={{{{ fontSize: 24, color: '{BODY}', lineHeight: 1.4 }}}}>个 @Tool</Text>
    </Box>
    <Text style={{{{ fontSize: 20, color: '{BODY}', lineHeight: 1.55, textAlign: 'right' }}}}>分布在 SpringAiTools 与 WeatherTool。</Text>
  </Box>
""",
], gap=24)))

# 08 对比式
pages.append(wrap("08 / 创新点 ③", "Redis 挂了，服务仍在", row([
    card("常见做法", ["缓存中间件连接失败 → 请求直接报错。", "健康检查只有 UP / DOWN 两级，一抖动就全量摘除。", "云上 DCS 要求 AUTH 与 TLS，本地代码常常连不上。"], 520),
    "  <Box style={{ width: 1, height: 440, background: '#D4D7E0' }} />\n",
    card("本作品", ["MySQL 持久化 + Redis 缓存 + 内存降级，三级记忆。", "数据库不可用才返回 503；Redis 不可用只标记 DEGRADED。", "RedisConfig 补上 RedisPassword.of() 与 useSsl()，本地与 DCS 同一份代码。", "实测：默认 profile 返回 DEGRADED，cloud 联调返回 UP + PONG。"], 520, accent=True),
], gap=58)))

# 09 数据表
rows = [
    ("动漫", "41,537 条", "anime-offline-database 2026-27", "ODbL 1.0 + DbCL 1.0"),
    ("植物", "980 条", "Plantfolio 中文常见植物", "CC BY-NC-SA（仅非商业）"),
    ("旅行", "4,226 篇", "中文维基导游 dump", "CC BY-SA 4.0"),
    ("人工摘要", "15 条", "团队整理，随应用打包", "自有"),
]
tbl = "".join(
    f"""    <Box style={{{{ flexDirection: 'row', height: 62, alignItems: 'center', gap: 16, borderBottom: '1px solid {LINE}' }}}}>
      <Text style={{{{ fontSize: 18, fontWeight: 'bold', color: '{ACCENT}', width: 110 }}}}>{a}</Text>
      <Text style={{{{ fontSize: 18, color: '{BODY}', width: 130 }}}}>{b}</Text>
      <Text style={{{{ fontSize: 18, color: '{BODY}', width: 260 }}}}>{c}</Text>
      <Text style={{{{ fontSize: 18, color: '{MUTED}', width: 240 }}}}>{d}</Text>
    </Box>
""" for a, b, c, d in rows)
pages.append(wrap("09 / 数据集与处理", "46,758 条语料，来源与许可可核验", row([
    f"""  <Box style={{{{ width: 340, height: 440, background: '{ACCENT}', padding: 28, flexDirection: 'column', gap: 24, borderRadius: 8 }}}}>
    <Text style={{{{ fontSize: 24, fontWeight: 'bold', color: '{WHITE}', lineHeight: 1.3 }}}}>三域 + 基础摘要</Text>
    <Text style={{{{ fontSize: 18, color: '#D8E0F5', lineHeight: 1.6 }}}}>import-manifest.json 记录条目数、字节数、原始 URL 与 SHA-256，可逐项核验。</Text>
    <Text style={{{{ fontSize: 18, color: '#D8E0F5', lineHeight: 1.6 }}}}>生成语料与原始快照不入库，由脚本在新环境重新生成。</Text>
    <Text style={{{{ fontSize: 18, color: '#D8E0F5', lineHeight: 1.6 }}}}>植物域仅非商业使用，商业部署前须移除或取得授权。</Text>
  </Box>
""",
    f"  <Box style={{{{ width: 796, height: 440, flexDirection: 'column', gap: 8, background: '{SURFACE}', padding: 24, borderRadius: 8 }}}}>\n{tbl}  </Box>\n",
], gap=24)))

# 10 五环节
five = [("01", "需求理解", "读 README / AGENTS.md，梳理模块与 profile"), ("02", "代码生成", "新增 cloud profile，敏感值全走环境变量"), ("03", "项目构建", "mvnw 离线打包，BUILD SUCCESS"), ("04", "问题修复", "定位 Redis 自动配置被排除、JDK 被写死"), ("05", "部署上线", "Docker / ECS，健康检查返回 UP + PONG")]
five_boxes = "".join(
    f"""  <Box style={{{{ width: 208, height: 440, background: '{SURFACE}', padding: 20, flexDirection: 'column', gap: 16, borderRadius: 8 }}}}>
    <Text style={{{{ fontSize: 14, color: '{ACCENT}', fontWeight: 'bold' }}}}>{n} →</Text>
    <Text style={{{{ fontSize: 22, fontWeight: 'bold', color: '{INK}', lineHeight: 1.3 }}}}>{t}</Text>
    <Text style={{{{ fontSize: 18, color: '{BODY}', lineHeight: 1.55 }}}}>{d}</Text>
  </Box>
""" for n, t, d in five)
pages.append(wrap("10 / 华为云使用价值", "码道贯穿五个环节，不是一句『我们用了』",
                  f"  <Box style={{{{ flexDirection: 'row', gap: 30, height: 440 }}}}>\n{five_boxes}  </Box>\n"))

# 11 三处关键改动
blocks = [
    ("application-cloud.properties", "spring.autoconfigure.exclude 整体覆盖，复刻原清单并去掉两条 Redis 排除项；RDS_JDBC_URL / DCS_PASSWORD 全部环境变量。", "① 云上真正启用 Redis，业务代码零改动"),
    ("chat/config/RedisConfig.java", "config.setPassword(RedisPassword.of(...)) 与 clientConfigBuilder.useSsl()，补齐 DCS 的 AUTH / TLS / 超时。", "② 同一份代码连本地 Redis 与云上 DCS"),
    ("core/HealthController.java", "数据库不可用返回 503 DOWN；Redis 不可用只标记 DEGRADED 并继续服务，不引入 actuator 依赖。", "③ 可复现验收与优雅降级的直接证据"),
]
code_rows = "".join(
    f"""    <Box style={{{{ height: 132, background: '{SURFACE}', padding: 20, flexDirection: 'column', gap: 10, borderRadius: 8 }}}}>
      <Text style={{{{ fontSize: 18, fontWeight: 'bold', color: '{ACCENT}' }}}}>{f}</Text>
      <Text style={{{{ fontSize: 17, color: '{BODY}', lineHeight: 1.5 }}}}>{c}</Text>
      <Text style={{{{ fontSize: 18, fontWeight: 'bold', color: '{INK}' }}}}>{r}</Text>
    </Box>
""" for f, c, r in blocks)
pages.append(wrap("11 / 关键代码", "三处关键改动，把本地项目接上华为云", row([
    f"""  <Box style={{{{ width: 340, height: 440, background: '{ACCENT}', padding: 28, flexDirection: 'column', gap: 24, borderRadius: 8 }}}}>
    <Text style={{{{ fontSize: 24, fontWeight: 'bold', color: '{WHITE}', lineHeight: 1.3 }}}}>改得很少，改在关键处</Text>
    <Text style={{{{ fontSize: 18, color: '#D8E0F5', lineHeight: 1.6 }}}}>云化不是重写：新增一个 profile、给 RedisConfig 补几个参数、加一个健康端点。</Text>
    <Text style={{{{ fontSize: 18, color: '#D8E0F5', lineHeight: 1.6 }}}}>语言、框架、依赖全部保持 Java 21 / Spring Boot 3.5.14。</Text>
  </Box>
""",
    f"  <Box style={{{{ width: 796, height: 440, flexDirection: 'column', gap: 12 }}}}>\n{code_rows}  </Box>\n",
], gap=24)))

# 12 数据
pages.append(wrap("12 / 实测效果", "80/80 请求成功，P95 不超过 36 ms", row([
    f"""  <Box style={{{{ width: 520, height: 440, flexDirection: 'column', justifyContent: 'center', gap: 8 }}}}>
    <Box style={{{{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}}}>
      <Text style={{{{ fontSize: 110, fontWeight: 'bold', color: '{ACCENT}', lineHeight: 1.1 }}}}>100%</Text>
    </Box>
    <Text style={{{{ fontSize: 20, color: '{BODY}', lineHeight: 1.55 }}}}>4 个关键端点各 20 次请求，共 80 次全部成功。</Text>
    <Text style={{{{ fontSize: 18, color: '{MUTED}', lineHeight: 1.5 }}}}>环境：Windows / JDK 21 / 本机 MySQL 8 / 默认 profile，Redis 未启动。</Text>
  </Box>
""",
    f"""  <Box style={{{{ width: 616, height: 440, flexDirection: 'column', gap: 16, background: '{SURFACE}', padding: 28, borderRadius: 8 }}}}>
    <Text style={{{{ fontSize: 24, fontWeight: 'bold', color: '{INK}' }}}}>可复跑的实测数据</Text>
    <Text style={{{{ fontSize: 18, color: '{BODY}', lineHeight: 1.6 }}}}>离线打包 4.98 s　·　冷启动 12.32 s</Text>
    <Text style={{{{ fontSize: 18, color: '{BODY}', lineHeight: 1.6 }}}}>首页 P50 15.29 ms　·　P95 31.04 ms</Text>
    <Text style={{{{ fontSize: 18, color: '{BODY}', lineHeight: 1.6 }}}}>健康检查 P50 26.17 ms　·　P95 35.37 ms</Text>
    <Text style={{{{ fontSize: 18, color: '{BODY}', lineHeight: 1.6 }}}}>105 个源文件 / 50 个测试 / 7 个页面 / 仓库 15.18 MB</Text>
    <Text style={{{{ fontSize: 18, color: '{MUTED}', lineHeight: 1.6 }}}}>复跑：python tools/benchmark.py --build</Text>
  </Box>
""",
], gap=24)))

for i, s in enumerate(pages, 1):
    (OUT / f"{i:02d}.slide").write_text(s, encoding="utf-8")
print(f"generated {len(pages)} slides -> {OUT}")
