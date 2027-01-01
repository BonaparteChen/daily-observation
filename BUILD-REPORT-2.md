# BUILD-REPORT-2 — Qdaily 页面迭代「AI 许愿池」第一期收口审查报告

- **编排器（Coordinator）**：Gemini 4 Carbon（Conversation ID: `48499e0d-dd17-4b91-9fd7-7e95582958b9`）
- **Orca 编排 Run ID**：`run_51808eb15198`
- **收口时间**：2027-01-01 22:50 (Asia/Shanghai, UTC+08:00)
- **施工分支**：`feat/wish-pool`（基线：`main` `5ba6f33` → 前序探针记录 `cfd65ba` → 本次第一期完整交付提交；**未推送 `main`，未触发线上部署**）
- **整体结论**：**PASS（3 个 `gemini-helium` Worker 一次交付成功，`gemini-4-neon` 全量 QA 零阻塞一次通过，全部硬边界与 Gunson 4 条修订口径 100% 满足）**

---

## 1. 班子执行与会话台账

本轮严格遵守模型选型硬口径：全部施工 Worker 均使用 `--agent antigravity --model gemini-helium`（无零产出故障、零顶替），独立 QA 审查使用 `--agent antigravity --model gemini-4-neon`。

| 角色 | 职责模块 | 模型 ID | Task ID | Dispatch ID | 执行结果 |
|---|---|---|---|---|---|
| **Coordinator** | 施工拆分、跨模块契约锁定、并行派工、收口审查与分支提交 | Gemini Carbon | — | — | **DONE** |
| **Worker A** | A. 前端四文件改造（`index.html` / `assets/app.js` / `assets/lang.js` / `assets/site.css`） | `gemini-helium` | `task_291a80210416` | `ctx_7f6d96153001` | **SUCCEEDED**（首轮即过） |
| **Worker B** | B. 数据与校验（`data/wishes.json` / `validate_site_data.py`）+ D. 运维模板（`docs/wishpool/*`） | `gemini-helium` | `task_dec1ba247707` | `ctx_46fa575b7e5b` | **SUCCEEDED**（首轮即过） |
| **Worker C** | C. 新 Worker 源码（`qdaily-wish-relay/*`）+ E. 后台清单（`CF-CHECKLIST.md`） | `gemini-helium` | `task_d2de7423186a` | `ctx_c390fbf347d9` | **SUCCEEDED**（首轮即过） |
| **QA Reviewer** | 全量只读 QA（双语完整、校验器与隐私拦截实测、浏览器本地渲染、Worker 走查实测、方案核对） | `gemini-4-neon` | `task_8845f0a57c1e` | `ctx_9968b3c5ed48` | **QA VERDICT: PASS**（0 Blocker，返修 0 轮） |

---

## 2. Gunson 四条最高优先级修订口径落实核查

| 序号 | Gunson 修订口径 | 落实情况与对应交付物 | 状态 |
|---|---|---|---|
| **1** | **不做每周挑选卡**：新愿望进来由 Muse 即时通知 Gunson，愿望入备选池；本期只建收件与台账机制，不建定时汇总或挑选卡自动化 | 未编写任何定时挑选脚本；`docs/wishpool/README.md`、`wishes-ledger-template.md`（含 `notified_gunson_at` 字段与 `pool` 备选池态）、`WISHES-BOARD-template.md` 全文明确按「Muse 收信筛除垃圾单后即时通知 Gunson，入备选池」定稿。 | **已落实** |
| **2** | **选中后生产走人工链**：人工先备原材料加解决方案，再交 `qdaily-ops` 做成文章发布；本期不建自动派单、不建 `outbox` 自动分发，只留脱敏派单模板作人工交接点 | 未修改 `qdaily-ops` 任何巡查/自动接单配置；在 `docs/wishpool/wish-dispatch-template.md` 专设「4. 人工已备好的原材料与实测解决方案要点」及交接前脱敏硬核查清单，作为纯人工交接契约。 | **已落实** |
| **3** | **后段（社媒拆分、话题群发、回访）先不做自动化**，本期不施工 | 本期零自动化代码触碰社媒、飞书话题群或回访；`wishes-ledger-template.md` 中 `followup_status` 明确标为 `no_contact \| pending_manual \| done`（人工跟进），且未触碰 `qdaily_topic_post.py`。 | **已落实** |
| **4** | **『正在做』愿望条目的英文翻译用 Helium 做，不用 Neon** | `docs/wishpool/README.md`、`WISHES-BOARD-template.md`、`wish-dispatch-template.md` 全部明确写死：`in_progress` 挂墙英文一句话 `wish.en` 统一由 **Helium** 翻译，不使用 Neon。 | **已落实** |

---

## 3. 改动文件清单与施工方案逐项对照（共 17 个交付文件）

### A. 前端四文件（4 个修改文件）
1. `index.html`
   - `:4` `<meta name="description">` 更新为「还有页尾的 AI 许愿池」；
   - `:31` 首屏第 3 个 CTA 改为 `去许个 AI 愿望 / Make an AI wish`（`href="#pool"`）；
   - `:37-115` `<section id="pool">` 整体替换为许愿池导语条、标签、主标题、中英各 3 条规则、许愿表单 `#wishForm`（3 必填 `#wishTitle`/`#wishScene`/`#wishGoal` + 2 选填 `#wishTried`/`#wishContact` 附行内不公开提示 + 必勾 `#wishConsent` + 无障碍隐藏蜜罐 `#wishHp` + Turnstile 挂载点 `#turnstileBox`）、原位确认卡 `#wishOk`（含 10 秒冷却重置按钮 `#wishAgain`）、愿望墙 `#wishWallSection`（含征集空态 `#wishEmpty` 与超 10 条查看全部按钮 `#wishMore`）及 `<dialog id="wishDialog">`；彻底移除旧 `#addForm`、`#codeModal`、完成双栏与跳过计数；
   - `:121` 页脚链接更新为 `AI 许愿池 / AI Wish Pool`，保留 `canonical`、`og:url` 与页脚签名不变。
2. `assets/app.js`
   - `STR.zh` 与 `STR.en`（70 对 70 键完全对称）：清理旧邀请码/候选池词条，补齐愿望墙状态、徽章、体裁、前端校验错误、提交状态与 10 秒倒计时词条，并将技巧页 `goPool` / `emptyDesc` 同步更新为许愿口径；
   - 替换原点单台代码为 `loadWishes()`、`renderWishWall()`（严格白名单仅渲染 `fulfilled` 与 `in_progress`；`fulfilled` 按 `fulfilled_at` 倒序置顶、`in_progress` 按 `selected_at` 倒序居后；`safeWishArticleUrl()` 防护 XSS/协议注入，全程 `el()` 安全 DOM）、Unicode 码点长度校验、16KB UTF-8 字节预检、Turnstile 显式挂载及 `POST https://wish.yygdao.com/submit` 提交逻辑（不落 `localStorage`）；`qdaily-lang` 切换实时重绘愿望墙、按钮及错误提示。
3. `assets/lang.js`
   - `PH` 占位表替换为 `wishTitle`、`wishScene`、`wishGoal`、`wishTried`、`wishContact` 五个愿望输入控件的中英 `[placeholder, aria-label]`，与 `PLAN.md` 6.6 逐字一致。
4. `assets/site.css`
   - 沿用站点米色纸感 + 粗黑描边卡片与暗色模式变量，新增 `.wish-form`、`.wish-field`、`.wish-check`、彻底隐藏的 `.hp-field`、`.wish-ok`、`.wish-wall`、青色徽章 `.wish-badge.is-fulfilled`、黄色徽章 `.wish-badge.is-doing`、`.wish-link` 及移动端单列响应式适配。

### B. 数据与校验（2 个新增文件）
5. `data/wishes.json`
   - 纯净 UTF-8 无 BOM 初始空墙文件（`schema_version: "1.0"`、`updated_at` ISO 时间、`items: []`），配合前端默认展示温和征集空态，未选中愿望永不入库。
6. `validate_site_data.py`
   - 在不触碰 `qdaily-ops` 现行运行时目录脚本的前提下，于仓库根目录落地扩展版校验器：100% 保留 `feed.json`、`data/tips.json`、`data/long.json` 原有检查，新增 `validate_wishes()`——强制状态仅限 `in_progress` / `fulfilled`、体裁仅限 `tip` / `long`、双语非空、`fulfilled` 必填同站安全链接与双语标题，并对全树隐私键（`contact`、`email`、`phone`、`wechat`、`raw_scene` 等精确键与子串）及文本内邮箱/11 位手机号正则执行硬拦截报警（退出码 `1`）。

### C. 新 Worker `qdaily-wish-relay` 源码与配置（5 个新增文件，尚未部署）
7. `qdaily-wish-relay/src/index.js`
   - ES Module Worker（`fetch` + `scheduled`）：仅开放 `OPTIONS`/`POST /submit`；CORS 默认严格只放行 `https://qdaily.yygdao.com`（非白名单 `403`）；`Content-Length` + 流式读取双重 `16 KB`（`16384` 字节）硬上限（`413`）；蜜罐 `hp` 非空静默返 `200 {"ok":true}` 零副作用丢弃；Turnstile `siteverify` 服务端验签位；`CF-Connecting-IP` 加盐 SHA-256 单向哈希限流（同 IP 10 分钟 3 次 / 24 小时 10 次，`429`，KV 零明文 IP）；先落 KV `WISH_BUFFER`（30 天 TTL）再经 Cloudflare `send_email` 绑定投递 `gunson@muse.ai`；当场失败 500ms 重试 1 次（仍失败保底 `pending` 并对前端返 `200 {"ok":true}`，不返回 `sub_id`）；Cron `*/30 * * * *` 定时补发，满 6 次失败转 `dead_letter`（30 天 TTL），通道恢复后下一封发出邮件正文首行自动置顶 `[告警] KV 中有 N 条积压许愿待捞取`。
8. `qdaily-wish-relay/src/validation.js`
   - 控制字符清洗（保留 `\n`）、Unicode 码点长度计算、蜜罐判定、全字段严格校验、`Asia/Shanghai` 时间戳与 `sub_YYYYMMDD_xxxxxx` 生成。
9. `qdaily-wish-relay/src/mime.js`
   - 纯 Web 标准 MIME 拼装：RFC 2047 UTF-8 Base64 编码中文主题 `[Qdaily许愿] <前30字> | <sub_id>`、`PLAN.md` 2.4 固定键值头与 5 段锚点纯文本正文、76 字符折行 Base64 正文与防 CRLF 头注入清洗。
10. `qdaily-wish-relay/wrangler.toml`
    - 配置模板（`WISH_BUFFER` 占位 ID、`SEND_EMAIL` 绑定 `gunson@muse.ai`、`MAIL_FROM`/`MAIL_TO`、`crons = ["*/30 * * * *"]`、`wish.yygdao.com` 路由模板与 Secret 注入指引，零真实密钥，明确标注未部署）。
11. `qdaily-wish-relay/README.md`
    - 接口契约、绑定变量表、与旧 Worker 的 14 天隔离纪律、本地语法自检及后续部署说明（明确标注**仅交付源码与配置，尚未部署上线**）。

### D. 内部运维模板（4 个新增文件，均声明不进公开站点路由、仅含虚构假数据）
12. `docs/wishpool/README.md` — 三层数据隔离边界、一期精简人工闭环流程与 `validate_site_data.py` 二期同步指引。
13. `docs/wishpool/wishes-ledger-template.md` — Muse 私密台账 `wishes-ledger.jsonl` 字段规范与假数据示例。
14. `docs/wishpool/WISHES-BOARD-template.md` — Muse 私密工作区分栏可读看板模板。
15. `docs/wishpool/wish-dispatch-template.md` — 给 `qdaily-ops` 的脱敏人工交接单模板（含脱敏核查清单、人工原材料与实测方案区、Helium 配译 `in_progress` 英文说明，绝不含联系方式）。

### E. Cloudflare 后台待办清单与收口报告（2 个新增文件）
16. `CF-CHECKLIST.md` — 6 大后台操作项（`yygdao.com` 根域 MX/SPF 冲突核查与 AgentMail/Resend 兜底分支、`send_email` 目标地址 `gunson@muse.ai` 验证、Turnstile 站点创建与双密钥、KV `WISH_BUFFER` 创建、Worker 部署绑定与子域 `wish.yygdao.com` 绑定、冒烟联调与旧 Worker 14 天保活确认），每项均按「在哪点 → 点什么/填什么 → 预期结果 → 回填位置」四段写清。
17. `BUILD-REPORT-2.md` — 本收口审查报告。

---

## 4. Neon QA（`gemini-4-neon`）独立验收摘要

Neon QA（会话 `ctx_9968b3c5ed48`）执行了全套只读实测并出具 **`QA VERDICT: PASS`**（0 阻塞项、0 返修轮次）：

1. **双语核查**：`index.html` 45 对 `.lz`/`.le` 闭合配平、`assets/lang.js` 5 字段 `PH` 映射、`assets/app.js` 70 对 `STR` 键值对称且无空串，与 `PLAN.md` 2.6 / 6.6 完全一致，无旧点单台/邀请码残留文案。
2. **语法与站点校验实跑**：
   - `node --check` 覆盖前端 2 个 JS 与 Worker 3 个 JS 模块，5/5 退出码 `0`；
   - `python -B validate_site_data.py .` 退出码 `0`（`{"ok": true, "alarms": [], "warnings": [], "stats": {"feed_items": 8, "tips_items": 8, "long_items": 10, "wishes_items": 0}}`）；
   - `validate_site.py` 中 `index.html` 完全 `OK`（`posts/15/index.html` 提示经 `git diff main` 核实为 `main` 基线未动存量）；
   - 21 组临时目录隔离测试：10 种隐私键变体（`contact`/`email`/`phone`/`wechat`/`raw_scene`/`WeChat`/`raw-scene` 等）、2 种隐私文本值（邮箱与 11 位手机号）、8 种非法状态/缺译/恶意 URL 全部硬拦截返回退出码 `1`，合法混合条目返回退出码 `0`。
3. **浏览器真实打开渲染测试**：本地临时 HTTP 服务 + Orca 内置浏览器实测 `/#pool` 与英文切换态，控制台 0 报错，英文态可见 DOM 正则扫描零中文残留，蜜罐不可见，前端双语校验实时重译正常，Mock 数据下 `fulfilled`（青色徽章 + 解答链接）置顶、`in_progress`（黄色徽章）居后排序正确。
4. **Worker 9 组集成实测**：Origin `403`、16KB 含无 `Content-Length` 分块流 `413`、蜜罐静默 `200` 零写入零发信、Unicode 码点校验（含 Emoji 边界）`400`、Turnstile 失败 `400`、加盐 SHA-256 IP 限流 `429`（KV 无明文 IP）、KV 先落盘 + RFC 2047 UTF-8 邮件投递 `delivered`、当场 500ms 重试保底 `pending`、Cron 满 6 次转 `dead_letter` 及恢复首行告警全部实测通过。
5. **非阻塞备忘（无需本期改动，供二期参考）**：
   - `assets/app.js:662` 技巧详情页底部按钮沿用了 `main` 存量的 `buildUrl("") + "#pool"` 写法，二期可顺手改为 `ROOT + "#pool"`；
   - `validate_site_data.py` 的 `safe_wish_article_url` 二期同步进运行时目录时可顺手补上 `".." not in u`（前端 `assets/app.js` 已拦截 `..`）；
   - `CF-CHECKLIST.md` 中 Windows PowerShell 调外部 `curl.exe` 的单条 JSON 引号在老版 PowerShell 5.1 下实操时按终端转义习惯微调即可。

---

## 5. 硬边界最终核查清单

- [x] **分支与推送红线**：全程在 `feat/wish-pool` 分支施工并提交，**未触碰、未合并、未推送 `main` 分支**，线上站点零变动。
- [x] **现行线上点单台与 `feed.json` 保活**：线上旧 Worker `daily-observation-relay` 未触碰；仓库根目录 `feed.json` 与 `main` 分支 `git diff` 为空，原封保留。
- [x] **`qdaily-ops` 生产文件零触碰**：`C:\Users\Gunson\AppData\Local\hermes-superagent-community\` 下所有现行规则文件与生产脚本（含 `validate_site_data.py`、`qdaily_topic_post.py` 等）100% 未修改。
- [x] **密钥与部署口径红线**：全仓零真实密钥、零 Token、零个人真实隐私数据（Turnstile 与 KV ID 均为 `REPLACE_WITH_*` 占位符，模板全为假数据）；Worker 与 Cloudflare 后台操作本期未执行，所有文档均如实标明**尚未部署上线**。
- [x] **杂文件隔离红线**：仅精确暂存（`git add`）上述 17 个正式交付文件提交进 `feat/wish-pool`；工作区内原有的未跟踪探针、派单脚本、提示词文件（`probe-*`、`launch-*.ps1`、`nudge1*`、`send-nudge.ps1`、`carbon-*`、`PLAN*`、`INVENTORY.md`、`agy-models.txt`）一律未加入 Git 暂存区与分支提交。
