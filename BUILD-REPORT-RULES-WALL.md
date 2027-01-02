# BUILD-REPORT-RULES-WALL — Super AI 站点迭代（第二轮）收口审查报告

- **迭代主题**：参与规则表单调整（A 块 8 项）＋ AI 愿望墙独立页面 `wishes.html`（B 块）＋ 首页 Banner 愿望墙按钮（C 块）
- **编排者（Coordinator）**：Gemini Carbon（`antigravity` 席，Orca Session ID: `bb2a4771-51ce-4921-a3e9-e619ddb04cc3`，Conversation ID: `13511230-00b1-4119-abad-a81465b93d6d`）
- **收口时间**：2027-01-02 20:35（Asia/Shanghai, UTC+08:00）
- **仓库路径**：`C:\Users\Gunson\daily-observation`
- **施工分支**：`feat/wish-rules-wall`（自基线 `main` = `ad6899e` 切出；**未合并 `main`、未 `git push` 任何分支、未执行 `wrangler deploy`、未修改线上任何配置**）
- **整体结论**：**PASS（3 个 `gemini-helium` Worker 首轮一次交付成功，独立会话 `gemini-4-neon` 只读 QA 7 大项全量实测首轮通过，返修 0 轮）**

---

## 1. 班子与会话台账

本轮严格遵守第 0 节班子与模型硬口径：全部施工 Worker 均通过 `orca agent launch --agent antigravity --model gemini-helium --surface chat` 派发，每次派单均即时核对回执 JSON 的 `"ok": true`、`"outcome.kind": "structured"`、`"prompt.outcome": "journaled"` 及 `orca agent show` 的 `"state": "working"`；独立验收 QA 通过 `orca agent launch --agent antigravity --model gemini-4-neon --surface chat` 派发只读会话。全程零失败秒退、零换模型顶替、零编排者越界代写业务代码。

| 角色席位 | 模型 ID | Orca Session ID | Launch Operation ID | 回执核验 (`ok` / `prompt.outcome`) | 独占职责边界 | 任务结果 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Coordinator** | Gemini Carbon | `bb2a4771-51ce-4921-a3e9-e619ddb04cc3` | `1798892069485-7238e53ead3d42c7927cb74d4d0a72b6` | `ok: true` / `journaled` | 拆单、锁定跨模块契约、并行派工、代码审查、精确提交与收口报告 | **DONE** |
| **Worker 1**（页面与样式） | `gemini-helium` | `3593f8e4-c756-4b1d-a98c-f1be63fa822b` | `1798892534218-c6172ba0270d46f2a1b186fa059a968a` | `ok: true` / `journaled` | `index.html`（Banner 按钮、许愿池新导语/三步规则/新表单控件/确认卡/页脚链接）、新建 `wishes.html`、`assets/site.css` 最小样式 | **SUCCEEDED**（首轮即过，零返修） |
| **Worker 2**（前端逻辑与双语） | `gemini-helium` | `69ca679f-369d-4877-97fd-405b0ea01ee2` | `1798892534655-c3ba6499ed134e6bb6b69a648b665ebe` | `ok: true` / `journaled` | `assets/app.js`（76 对 `STR` 双语词条、新字段前端校验与后端 400 映射、提交载荷、首页与愿望墙共享匿名/昵称/摘要渲染）、`assets/lang.js`（`PH` 占位表与双语 `meta description` 同步） | **SUCCEEDED**（首轮即过，零返修） |
| **Worker 3**（Worker 收单与数据校验） | `gemini-helium` | `e06e69e3-edeb-4e13-b072-40fedb1d2166` | `1798892534776-5ca9e3f272404900a40276840abe194c` | `ok: true` / `journaled` | `qdaily-wish-relay/src/validation.js`、`src/index.js`、`src/mime.js` 新字段校验/KV/邮件同步与本地模拟测试；`validate_site_data.py` 可选展示字段扩展与提交侧隐私键硬拦截 | **SUCCEEDED**（首轮即过，零返修） |
| **Independent QA**（只读验收） | `gemini-4-neon` | `9cf8dc2d-60d6-4886-b3a4-a4316cb8b216` | `1798892736358-177ce6d0bb13492ab15c3dd71e1093e8` | `ok: true` / `journaled` | 独立只读执行第 7 节全部 7 项实测、输出 `rules-wall-preview/` 9 张真渲染截图并出具逐项证据报告 | **QA VERDICT: PASS**（0 Blocker，返修 0 轮） |

---

## 2. 分支与提交台账

- **工作分支**：`feat/wish-rules-wall`
- **基线分支与 Commit**：`main` = `ad6899e`（完整 SHA：`ad6899eb03b0e0869fc2eaad21c3063bc8fbdcf0`，`domain: switch custom domain to superai.yygdao.com`）
- **本轮提交记录**（均仅在本地 `feat/wish-rules-wall` 分支）：
  1. **代码交付提交**：`8b84fc0`（完整 SHA：`8b84fc014366201d6b1c80680bb1e7ac47d9e53c`）
     - Commit 标题：`feat(wish-pool): update participation rules form, add wishes.html wall page and hero button`
     - 精确包含 9 个业务代码文件：`index.html`、`wishes.html`（新增）、`assets/app.js`、`assets/lang.js`、`assets/site.css`、`validate_site_data.py`、`qdaily-wish-relay/src/validation.js`、`qdaily-wish-relay/src/index.js`、`qdaily-wish-relay/src/mime.js`。
  2. **收口报告提交**：本文件 `BUILD-REPORT-RULES-WALL.md` 紧随 `8b84fc0` 精确 `git add BUILD-REPORT-RULES-WALL.md` 提交为 `feat/wish-rules-wall` 的 `HEAD` 提交（完整提交 hash 列表亦在会话最终回复中一并列明）。
- **边界与洁净度核查**：
  - `data/wishes.json`：与基线 `ad6899e` **0 字节差异**（保持 `items: []` 空墙基线）；
  - `qdaily-wish-relay/wrangler.toml`：与基线 `ad6899e` **0 字节差异**（保持已部署配置不动）；
  - 工作区原有未跟踪探针、派单脚本、旧报告及新增截图目录 `rules-wall-preview/` **100% 未加入 Git 提交**。

---

## 3. 施工范围逐项对照落实表（第 3 / 4 / 5 节）

### 3.1 A 块：许愿池表单参与规则调整 8 项（第 3 节）

| 序号 | 施工单要求 | 落实文件与具体实现 | 状态 |
| :---: | :--- | :--- | :---: |
| **A-1** | 新增必填 `platform`（小红书 / 微信公众号）＋ `platform_nickname`（平台昵称，必填）；保留 `contact` 选填并明确仅作通知联系、不公开 | `index.html` 新增 `name="platform"` 二选一胶囊单选组（`xiaohongshu` / `wechat`）与 `#wishNickname`（`name="platform_nickname"`，必填，上限 `60` 字符）；`#wishContact` 保留选填，占位符与 `.field-hint` 双语明确「只作通知联系用，绝不公开展示 / Used only to contact and notify you — never shown publicly」；`assets/lang.js` 同步 `PH.wishNickname` 与 `PH.wishContact`。 | **已落实** |
| **A-2** | 新增必填勾选 `comment_confirmed`，zh 为『我已关注，并在这篇帖子下留言了这个愿望』，en 对应；未勾前后端均拦 | `index.html` 新增 `#wishCommentConfirmed`（`name="comment_confirmed"`），zh 文案逐字匹配，en 为 `I have followed the account and left this wish as a comment under this post`；未勾选时前端 `app.js` 拦截报 `errCommentConfirmed`，后端 `validation.js` 返回 `400 comment_confirmed_required`。 | **已落实** |
| **A-3** | 表单上方说明改写：清干净『谁都能许愿，不用邀请码』等旧说法；写清参与三步＋公开展示前提＋先脱敏再公开 | `index.html` `#pool` `.desk-rules`（zh/en 成对）彻底删除旧「不用邀请码 / no invite code」与旧 `Qdaily` 字样，重写为明确三步（① 先关注小红书或微信公众号 → ② 在对应帖子下留言写下愿望 → ③ 来此填表正式提交，三步做完且核对通过才进实现候选名单）及公开展示前提与个人信息先脱敏再公开说明。全站扫描零残留。 | **已落实** |
| **A-4** | `consent` 勾选文案改口径：明确『同意我的愿望、实现过程和成果被公开展示在 Super AI，这是参与的前提』，站名一律 Super AI | `index.html` `#wishConsent` 更新为 `同意我的愿望、实现过程和成果被公开展示在 Super AI，这是参与的前提`（en: `I agree that my wish, its implementation process, and the results will be publicly showcased on Super AI as a prerequisite for participation`）；`app.js` `errConsent` 同步更新为 Super AI 口径。 | **已落实** |
| **A-5** | 新增匿名二选一控件 `anonymity`：『用我的昵称展示』（`nickname`，默认）／『匿名展示』（`anonymous`），必选其一 | `index.html` 新增 `name="anonymity"` 胶囊单选组（`#wishAnonNickname` 值 `nickname` 默认选中、`#wishAnonAnonymous` 值 `anonymous`），样式 `.wish-choices` / `.wish-choice` 与现行孟菲斯变体 A 表单完全同构（深靛描边圆角胶囊，选中态暖黄 `#F0D868` 底）。 | **已落实** |
| **A-6** | 提交成功确认卡（`#wishOk`）改新四步流程（zh/en 同步） | `index.html` `#wishOk` 标题与正文双语更新为：`收到提交 → 我们核对你是否已关注并在帖子下留言 → 核对通过后进入实现候选名单 → 被选中后用工程做法帮你实现，并在 Super AI 脱敏公开展示过程与成果`。 | **已落实** |
| **A-7** | 许愿池标题与导语换新痛点口径（含痛点一、痛点二与 YYG Super AI 工程做法，说人话、简短不照抄长文，zh/en 同步） | `index.html` `#pool` `.desk-ribbon` 换为 `AI 那么强，为什么总觉得跟自己没关系？`，标题 `<h2>` 沿用 `AI 许愿池 / AI Wish Pool`，下方 `.sec-note` 用精炼口语承载两大痛点（AI 落不到自己具体需求、只会用聊天框提需求做出来跑偏）与做法（用 YYG Super AI 的工程做法先把需求弄清楚、拆开，一步步做出来，最后验过真能用，不让它跑偏），zh/en 完全同步。 | **已落实** |
| **A-8** | Worker（`qdaily-wish-relay`）收单同步 4 个新字段、前端载荷与报错一一对应、既有行为零回归、不改 `wrangler.toml`、本地模拟测试不部署 | `validation.js` 新增 4 字段严格校验与独立 400 错误码；`index.js` KV `record.payload` 写入 4 新字段并同时放行 `https://superai.yygdao.com` 与 `https://qdaily.yygdao.com` CORS；`mime.js` 邮件主题升级为 `[Super AI许愿]` 且正文头部输出含中文平台/署名映射的固定键值行；前端 `app.js` 载荷与 400 错误码一一映射；蜜罐静默 200、16KB 双重上限、加盐 SHA-256 IP 限流、`TURNSTILE_DISABLED` 逻辑与 `wrangler.toml` 零回归、未执行部署。 | **已落实** |

### 3.2 B 块：AI 愿望墙独立页面 `wishes.html`（第 4 节）

| 序号 | 施工单要求 | 落实文件与具体实现 | 状态 |
| :---: | :--- | :--- | :---: |
| **B-1** | `wishes.html` 放仓库根目录，与站内其他页面同构（同一页眉、语言切换、页脚、孟菲斯变体 A CSS、`.lz`/`.le` 双语） | 根目录新建 `wishes.html`（`data-page="wishes" data-root="./"`），复用 `./assets/fonts/fonts.css`、`./assets/site.css`、`./assets/lang.js`、`./assets/app.js`；电蓝页眉（含 `Super AI` 品牌标、4 项主导航及移动端抽屉，当前页 `愿望墙 / Wish Wall` 高亮荧光绿 `#B8E818` 胶囊）、`.page-head` 孟菲斯角标装饰与同款页脚全部对齐。 | **已落实** |
| **B-2** | 复用单一数据源 `data/wishes.json`，不另建数据文件 | `app.js` `loadWishes()` 在 `index.html` 与 `wishes.html` 统一请求 `./data/wishes.json`；未新建任何额外数据文件。 | **已落实** |
| **B-3** | 展示愿望一句话、场景摘要、状态徽章（`fulfilled` / `in_progress`）、`fulfilled` 文章链接，排序与首页墙一致 | `app.js` `sortWishes()` 与 `makeWishItem()` 两页完全共用：`fulfilled` 置顶按 `fulfilled_at` 倒序（青色 `#80E0E8` 徽章＋体裁标签＋安全解答链接）、`in_progress` 居后按 `selected_at` 倒序（暖黄 `#F0D868` 徽章）；新增 `.wish-summary` 渲染脱敏场景摘要；`wishes.html` 展示全量条目，首页展示前 10 条及弹窗入口。 | **已落实** |
| **B-4** | 匿名与昵称展示规则、`wishes.json` 最小可选 schema 扩展、`validate_site_data.py` 同步与提交侧隐私键硬拦截 | 扩展可选字段 `summary`、`anonymity`、`display_name`（旧条目不填完全合法）：`anonymity === "anonymous"` 时只显示虚线胶囊 `许愿人：匿名 / Wisher: Anonymous`，绝不渲染 `display_name`（且校验器禁止匿名条目携带非空 `display_name`）；`anonymity === "nickname"` 且有 `display_name` 时显示 `许愿人：<展示名>`；`validate_site_data.py` 对 `platform_nickname`、`platform`、`comment_confirmed`、`contact`、`email`、`phone` 等执行 `PRIVACY_KEY_FORBIDDEN` 硬拦截（exit `1`）。 | **已落实** |
| **B-5** | 空数据（`items` 为空）正常渲染空墙提示文案（zh/en）并给跳首页许愿池入口 | `wishes.html` 内置 `#wishEmpty`（`.state-card.wish-empty-page`），`items: []` 时正常显示中英双语征集提示，并带醒目按钮 `去首页许愿池提交愿望 → / Go to the Wish Pool to submit →`（`href="./#pool"`）。 | **已落实** |
| **B-6** | 页面标题、`meta` 描述 zh/en 齐备，站名 `Super AI` | `wishes.html` 配置 `data-title-zh="AI 愿望墙｜Super AI"`、`data-title-en="AI Wish Wall | Super AI"` 及 `data-desc-zh` / `data-desc-en`；`assets/lang.js` 新增 `DESCS` 同步机制，切换中英文或 `?lang=en` 时实时同步 `document.title`、`meta[name="description"]`、`og:title` 与 `og:description`。 | **已落实** |

### 3.3 C 块：首页 Banner 加按钮（第 5 节）

| 序号 | 施工单要求 | 落实文件与具体实现 | 状态 |
| :---: | :--- | :--- | :---: |
| **C-1** | `index.html` 首页 hero `.acts` 按钮区新增『AI 愿望墙 / AI Wish Wall』（`href="wishes.html"`），同款 class 与排布，不动其他按钮与布局结构 | 在 `index.html` `<section class="intro">` 的 `.acts` 末尾追加 `<a class="btn" href="wishes.html"><span class="lz">AI 愿望墙</span><span class="le">AI Wish Wall</span></a>`，其余 3 个按钮与外层 DOM 零改动；桌面 `1280px` 下 4 按钮单行整齐排布（Hero 高度变化 `0.00px`）。 | **已落实** |
| **C-2** | 页脚链接区同步加入口（保持现有风格一致） | `index.html` 与 `wishes.html` 的 `<footer> .foot-links` 均同步加入 `<a href="./wishes.html"><span class="lz">AI 愿望墙</span><span class="le">AI Wish Wall</span></a>`。 | **已落实** |

---

## 4. 新字段与跨模块错误码契约表

提交端点保持 `POST https://wish.yygdao.com/submit`（`Content-Type: application/json`，总字节上限 `<= 16384` UTF-8 bytes）。

### 4.1 提交表单字段全表（含本轮新增/调整项）

| 字段名 (`JSON key`) | 是否必填 | JSON 类型 | 值域 / 长度上限（Unicode 码点） | 前端默认值 | 前端 `STR` 报错键 | 后端 HTTP 400 `error` 码 (`field`) | 数据落点边界 |
| :--- | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **`platform`** *(新增)* | **必填** | `string` | 严格枚举：`"xiaohongshu"`（小红书）\| `"wechat"`（微信公众号） | 未选（强制用户显式点选） | `errPlatform` | `invalid_platform` (`"platform"`) | 仅进 Worker KV `WISH_BUFFER` 与通知邮件头部（含中文名映射），**严禁进 `wishes.json`** |
| **`platform_nickname`** *(新增)* | **必填** | `string` | 去首尾空白及控制字符后 **`1 .. 60`** 字符 | `""` | `errPlatformNickname` | `invalid_platform_nickname` (`"platform_nickname"`) | 仅进 Worker KV 与通知邮件供核对留言及后续人工脱敏，**严禁直接进 `wishes.json`** |
| **`comment_confirmed`** *(新增)* | **必填** | `boolean` | 必须严格为 **`true`** | `false` | `errCommentConfirmed` | `comment_confirmed_required` (`"comment_confirmed"`) | 仅进 Worker KV 与通知邮件头部，**严禁进 `wishes.json`** |
| **`anonymity`** *(新增)* | **必填** | `string` | 严格枚举：`"nickname"`（用我的昵称展示）\| `"anonymous"`（匿名展示） | `"nickname"` | `errAnonymity` | `invalid_anonymity` (`"anonymity"`) | 进 Worker KV 与通知邮件；入选上墙时由编辑按此意愿写入 `wishes.json` 的 `anonymity` |
| **`consent`** *(口径更新)* | **必填** | `boolean` | 必须严格为 **`true`**（公开展示在 Super AI 前提） | `false` | `errConsent` | `consent_required` (`"consent"`) | 进 Worker KV 与通知邮件头部 |
| `wish` *(既有)* | 必填 | `string` | `4 .. 120` 字符 | `""` | `errWishLen` | `invalid_field` (`"wish"`) | Worker KV + 邮件 |
| `scene` *(既有)* | 必填 | `string` | `10 .. 1500` 字符 | `""` | `errSceneLen` | `invalid_field` (`"scene"`) | Worker KV + 邮件（公开墙禁止原样入库） |
| `goal` *(既有)* | 必填 | `string` | `4 .. 800` 字符 | `""` | `errGoalLen` | `invalid_field` (`"goal"`) | Worker KV + 邮件（公开墙禁止原样入库） |
| `tried` *(既有)* | 选填 | `string` | `0 .. 800` 字符 | `""` | `errTriedLen` | `invalid_field` (`"tried"`) | Worker KV + 邮件 |
| `contact` *(文案加固)* | 选填 | `string` | `0 .. 120` 字符（仅通知联系用，不公开） | `""` | `errContactLen` | `invalid_field` (`"contact"`) | 仅 Worker KV + 邮件，**严禁进 `wishes.json`** |
| `lang` *(既有)* | 选填 | `string` | `"zh"` \| `"en"`（默认 `"zh"`） | 当前界面语言 | — | `invalid_field` (`"lang"`) | Worker KV + 邮件 |
| `hp` *(既有蜜罐)* | 隐藏 | `string` | 正常为空串 `""`；非空静默返 `200 {"ok":true}` 零写入零发信 | `""` | — | —（静默丢弃） | 不落盘、不发信 |
| `cf_turnstile_token` *(既有)* | 视开关 | `string` | `TURNSTILE_DISABLED="true"` 时可为空，`<= 2048` 字符 | `""` | `errTurnstile` | `turnstile_required` / `turnstile_failed` | 仅服务端验签 |

### 4.2 Worker 邮件正文新增键值头格式（`qdaily-wish-relay/src/mime.js`）

邮件主题前缀更新为 `[Super AI许愿] <wish前30字> | <sub_id>`，正文顶部固定键值头同步输出：

```text
sub_id: sub_20270102_xxxxxx
submitted_at: 2027-01-02T20:30:00+08:00
lang: zh
platform: xiaohongshu (小红书)
platform_nickname: <用户填写的平台昵称>
comment_confirmed: true
anonymity: nickname (用我的昵称展示)
consent: true
has_contact: no
```

（当 `platform` 为 `wechat` 时映射为 `wechat (微信公众号)`；当 `anonymity` 为 `anonymous` 时映射为 `anonymous (匿名展示)`。）

---

## 5. `data/wishes.json` Schema 最小向后兼容扩展说明

为支撑 `wishes.html` 与首页愿望墙统一展示「场景摘要」与「匿名 / 脱敏展示名」，同时保持旧条目 100% 合法且严防提交侧原始隐私字段混入公开库，`validate_site_data.py` 与 `assets/app.js` 锁定如下扩展契约：

1. **新增 3 个可选公开条目字段（`WISHES_ITEM_KEYS` 白名单）**：
   - `summary`（可选，省略或 `null` 均合法）：`{ "zh": "<非空字符串>", "en": "<非空字符串>" }`，经编辑脱敏提炼后的双语场景摘要。
   - `anonymity`（可选，省略或 `null` 均合法）：严格枚举 `"nickname"` \| `"anonymous"`。
     - 当 `anonymity == "anonymous"` 时：前端只渲染虚线徽章 `许愿人：匿名 / Wisher: Anonymous`，**绝不渲染任何昵称**；且 `validate_site_data.py` 强制校验此时 `display_name` 必须省略或为 `null`，若非空直接报警退出码 `1`（从源头杜绝匿名条目误带昵称入库）。
   - `display_name`（可选，省略或 `null` 均合法）：经人工审核脱敏后的公开展示名，支持去首尾空白的 `1..60` 字符字符串（如 `"林舟"`）或 `{ "zh": "...", "en": "..." }` 双语对象（各 `<= 60` 字符）。仅当 `anonymity == "nickname"` 且 `display_name` 非空时，前端渲染 `许愿人：<展示名> / Wisher: <display_name>`。
2. **隐私硬拦截加固（`PRIVACY_EXACT_KEYS` & 值正则扫描）**：
   - 保留原有全部隐私键（`contact`、`email`、`phone`、`mobile`、`wechat`、`weixin`、`xiaohongshu`、`xhs`、`raw_*`、`scene`、`tried`、`ip`、`sub_id`、`real_name` 等）及全树邮箱/11 位手机号文本正则硬拦截；
   - **新增硬拦截提交侧专属键**：`platform_nickname`、`platform`、`raw_nickname`、`comment_confirmed`、`goal`。一旦误混入 `data/wishes.json` 任意层级，立即报 `PRIVACY_KEY_FORBIDDEN` 并以退出码 `1` 阻断。
3. **同站安全文章链接白名单（`SAFE_SITE_ORIGINS`）**：
   - `safe_wish_article_url()` 同时支持新主域名 `https://superai.yygdao.com/`、历史域名 `https://qdaily.yygdao.com/` 及站内安全相对路径（如 `posts/15/`、`tips/?tip=t08`），并新增拦截 `".."` 路径穿越与外部协议注入。
4. **本轮提交基线状态**：
   - 仓库内 `data/wishes.json` 严格保持 `items: []` 空墙基线（与 `main` `ad6899e` diff 为 0）。

---

## 6. Neon QA（`gemini-4-neon`）独立只读验收逐项结论与证据

- **QA 会话 ID**：`9cf8dc2d-60d6-4886-b3a4-a4316cb8b216`（模型：`gemini-4-neon`，只读会话）
- **返修轮次**：**`0` 轮**（首轮一次全过）
- **总结论**：**`QA VERDICT: PASS`**

### 6.1 第 1 项：双语配平、旧词清理与孟菲斯变体 A 样式核查 — PASS
- `.lz` / `.le` 标签配平：`index.html` 为 **`56` 对 `56`**（标签序列完全对称）；`wishes.html` 为 **`25` 对 `25`**（标签序列完全对称）。
- `wishes.html` 标题与 `meta` 双语齐备：`data-title-zh="AI 愿望墙｜Super AI"` / `data-title-en="AI Wish Wall | Super AI"`，`data-desc-zh` / `data-desc-en` 中英齐备且均明确站名 `Super AI`。
- `assets/app.js` `STR` 词条表：`STR.zh` 与 `STR.en` 均为 **`76` 个键**，键名 100% 对称、值类型（字符串/函数）0 偏差、0 空字符串。
- `assets/lang.js` `PH` 占位表：`wishNickname`、`wishTitle`、`wishScene`、`wishGoal`、`wishTried`、`wishContact` 共 **6 组** `[placeholder, aria-label]` 中英全部成对非空。
- 旧名与旧规则扫描：全站页面与脚本中 `不用邀请码` / `invite code` 命中数为 **`0`**；本轮用户可见文案与邮件主题中旧站名 `Qdaily` 命中数为 **`0`**。
- 孟菲斯变体 A CSS 合规扫描：`assets/site.css` 中 `rgb()/rgba()` = `0`、`hsl()/hsla()` = `0`、渐变 = `0`、非 `none` `box-shadow` = `0`。

### 6.2 第 2 项：校验器 `validate_site_data.py` 实跑与隐私隔离测试 — PASS
- 仓库根目录实跑 `python -B validate_site_data.py .`：退出码 **`0`**，输出 `{"ok": true, "alarms": [], "warnings": [], "stats": {"feed_items": 8, "tips_items": 8, "long_items": 10, "wishes_items": 0}}`。
- `$env:TEMP` 隔离正例测试（5 条合法混合条目：含 `nickname` 字符串展示名＋相对文章链接、双语对象展示名＋`https://superai.yygdao.com/` 链接、`anonymous` 匿名无展示名、不含新可选键的旧版最小 `in_progress` 条目、含可选键的 `in_progress` 条目）：退出码 **`0`**（`ok: true, alarms: [], wishes_items: 5`）。
- `$env:TEMP` 隔离反例硬拦截测试（逐个单测，共 19 组反例）：
  - 12 种隐私/提交侧键混入（`contact`、`email`、`phone`、`platform_nickname`、`platform`、`comment_confirmed`、`wechat`、`raw_scene`、`scene`、`tried`、`raw_nickname`、`goal`）：**12/12 全部退出码 `1`**（`PRIVACY_KEY_FORBIDDEN`）；
  - 6 组文本隐私值注入（邮箱与 11 位手机号分别注入 `wish.zh`、`summary.zh`、`display_name`）：**6/6 全部退出码 `1`**（`PRIVACY_VALUE_SUSPECTED`）；
  - 匿名冲突（`anonymity: "anonymous"` 同时携带 `display_name: "阿明"`）：**退出码 `1`**。

### 6.3 第 3 项：浏览器表单校验与拦截提交实测（本地渲染＋`fetch` Mock，零线上请求） — PASS
在本地 HTTP 服务＋Headless Microsoft Edge（Playwright 驱动，双重拦截 `https://wish.yygdao.com/**` 确保 0 外网请求）下逐项实测：
- **5 种缺失必拦场景（中英双语共 10 次提交实测，`fetch` 触发次数均为 `0`）**：
  1. 缺 `platform`：拦截并显示 `请先选择你关注并留言的平台（小红书或微信公众号）。` / `Please select the platform where you followed and commented (Xiaohongshu or WeChat).`
  2. 缺 `platform_nickname`：拦截并显示 `请填写你在该平台的昵称，长度需在 1 到 60 个字符之间。` / `Please enter your nickname on that platform (1 to 60 characters).`
  3. 未勾 `comment_confirmed`：拦截并显示 `请先确认并勾选「我已关注，并在这篇帖子下留言了这个愿望」。` / `Please confirm and check that you have followed and left this wish as a comment under the post.`
  4. 未勾 `consent`：拦截并显示 `请先勾选同意将愿望、实现过程和成果公开展示在 Super AI。` / `Please agree that your wish, process, and results will be publicly showcased on Super AI before submitting.`
  5. `anonymity` 缺失（取消两个单选选中态）：拦截并显示 `请选择公开展示署名方式（用我的昵称展示或匿名展示）。` / `Please choose your public display attribution (show nickname or show anonymously).`
- **后端 HTTP 400 错误码回传映射实测**：Mock 返回 `invalid_platform`、`invalid_platform_nickname`、`comment_confirmed_required`、`invalid_anonymity`、`consent_required` 时，前端均精确映射显示对应中英错误提示且保留表单不丢失输入。
- **全填合法提交实测（zh & en）**：拦截到的 `POST https://wish.yygdao.com/submit` JSON 载荷完整包含 13 个契约键（含 `platform: "xiaohongshu"`, `platform_nickname: "阿明测试"`, `comment_confirmed: true`, `anonymity: "nickname"`, `consent: true` 等）；提交成功后 `#wishForm` 隐藏、`#wishOk` 正常展开显示新四步核对流程双语文案。

### 6.4 第 4 项：Worker（`qdaily-wish-relay`）本地模拟集成测试 — PASS
通过 Node `v26.15.1` ESM 直接加载 `qdaily-wish-relay/src/index.js`、`validation.js`、`mime.js`（注入内存 Mock `WISH_BUFFER` KV、`SEND_EMAIL` 与 `TURNSTILE_DISABLED="true"`）：
- 新字段全合法请求（分别测 `https://superai.yygdao.com` + `xiaohongshu`/`nickname` 与 `https://qdaily.yygdao.com` + `wechat`/`anonymous`）：均返回 `200 {"ok":true}`；KV `wish:sub_...` 记录完整保存 4 个新字段；RFC 2047 解码主题为 `[Super AI许愿] ...`；Base64 解码邮件正文准确包含 `platform: xiaohongshu (小红书)` / `platform: wechat (微信公众号)`、`platform_nickname`、`comment_confirmed: true`、`anonymity: nickname (用我的昵称展示)` / `anonymity: anonymous (匿名展示)`。
- 缺/非法每个新必填字段：逐个返回 `400` 及精确错误码 `invalid_platform`、`invalid_platform_nickname`、`comment_confirmed_required`、`invalid_anonymity`（0 KV 写入、0 发信）。
- 蜜罐与旧逻辑回归：`hp` 非空静默返回 `200 {"ok":true}` 且 0 KV 写入 0 发信；缺 `consent` 返回 `400 consent_required`；`wish` 长度越界返回 `400 invalid_field`；超 16KB（`Content-Length` 与无头分块流两种方式）均返回 `413 payload_too_large`；非白名单 `Origin` 返回 `403 forbidden_origin`；同 IP 10 分钟第 4 次请求返回 `429 rate_limited`（KV 仅存加盐 SHA-256 哈希，零明文 IP）。

### 6.5 第 5 项：真渲染截图核验 — PASS
- 基于真实仓库（空墙）与 `$env:TEMP\superai-sample-preview` 隔离副本（注入 3 条虚构无隐私示例数据：2 条 `fulfilled` + 1 条 `in_progress`，其中 `WISH-002` 为 `anonymous` 匿名条目，先经 `validate_site_data.py` 校验 exit `0`）实测渲染并输出 9 张 PNG 至 `rules-wall-preview/`。
- DOM 与画面核验：`WISH-003`（`2026-12-30` 已实现·长文，`许愿人：林舟`，带解答链接）→ `WISH-002`（`2026-12-28` 已实现·技巧，虚线胶囊 `许愿人：匿名` / `Wisher: Anonymous`，不露任何昵称，带解答链接）→ `WISH-001`（正在做·技巧，`许愿人：阿明`）排序与展示在 `wishes.html` 和首页 `#wishWallSection` 完全一致；真实仓库 `data/wishes.json` 保持空墙未动。

### 6.6 第 6 项：布局回归量测（对照基线 `main` `ad6899e`） — PASS
在 `$env:TEMP` 导出 `ad6899e` 基线副本与当前分支同屏比对 `getBoundingClientRect()`：
- **桌面 `1280×900`（zh & en）**：`.site-header`、`.intro`（Hero 4 按钮单行容纳，不碰右侧装饰圆标）、`#long`、`#tips` 的 `dx = 0, dy = 0, dw = 0, dh = 0`（**像素级零偏移**）；`#pool` 横向 `dx = 0, dw = 0`，因新增痛点导语、三步规则与 4 个新表单控件产生预期内纵向增高（zh `dh = +487.91px`，en `dh = +569.38px`），下方 `#wishWallSection` 与 `footer` 精确顺延相同 `dy`，自身尺寸 `dw = 0, dh = 0`。
- **手机 `390×844`（zh & en）**：所有区块横向 `dx = 0, dw = 0`；zh 态下 Hero `.intro` 因第 4 个按钮自然换入下一行增高 `dh = +54.00px`（en 态维持原行数 `dh = 0.00px`），`#pool` 因新增规则与字段预期增高（zh `dh = +543.02px`，en `dh = +951.03px`）。
- **零横向溢出与占位符核验**：`index.html` 与 `wishes.html` 在 `1280px` 与 `390px`（zh/en）下均满足 `documentElement.scrollWidth <= clientWidth`（`390 <= 390`）；`390px` 中文态下新增 `#wishNickname`（`用于核对留言，例：阿明`）与 `#wishContact`（`邮箱或微信号（只作通知联系用，不公开）`）完整显示无截断。

### 6.7 第 7 项：控制台 0 报错与语言切换实时重绘 — PASS
- 全部 6 组浏览器实测会话（首页/愿望墙 × 空墙/示例数据 × 桌面/手机）均满足 `console.error = 0`、未捕获 `pageerror = 0`、本地静态资源失败请求 = `0`。
- 在 `index.html` 与 `wishes.html` 现场点击 `EN` ↔ `中文`：新导语、三步规则、表单标签、6 个输入框 `placeholder`/`aria-label`、`document.title`、`meta[name="description"]` 以及愿望墙卡片（`许愿人：匿名` ↔ `Wisher: Anonymous`、场景摘要、状态徽章、文章链接）全部无刷新即时重绘，往返切换 100% 一致，英文态零中文 UI 残留。

---

## 7. 预览截图清单（`rules-wall-preview/`，保持未跟踪）

目录路径：`C:\Users\Gunson\daily-observation\rules-wall-preview\`（共 9 张 PNG，覆盖第 8 节要求的全部 6 张必选图及 3 张首页/英文追加图）：

| 序号 | 文件名 | 视口与语言 | 对应页面与核验内容 | 文件大小 |
| :---: | :--- | :---: | :--- | ---: |
| 1 | `banner-desktop.png` | `1280×900` · zh | 首页顶部页眉＋电蓝 Hero Banner（清晰展示 `.acts` 新增第 4 按钮「AI 愿望墙」） | 284,961 B |
| 2 | `pool-form-desktop-zh.png` | `1280` 宽 · zh | 首页 `#pool` 区块全貌（新痛点导语、三步参与规则、新增平台/昵称/已留言确认/匿名二选一/Super AI 公开同意勾选完整表单＋空墙基线） | 503,353 B |
| 3 | `pool-form-mobile-zh.png` | `390` 宽 · zh | 手机端首页 `#pool` 新表单全貌（单列排布零溢出、短占位文案完整不截断） | 467,953 B |
| 4 | `wall-empty-desktop.png` | `1280×900` · zh | 独立新页面 `wishes.html` 空墙基线态（同构页眉高亮「愿望墙」、空墙征集提示卡与跳首页 `#pool` 按钮、同构页脚） | 227,321 B |
| 5 | `wall-sample-desktop.png` | `1280` 宽 · zh | 独立新页面 `wishes.html` 示例数据态（2 条 `fulfilled` 带文章链接置顶＋1 条 `in_progress` 居后；含 `许愿人：匿名` 不露昵称及 `许愿人：林舟/阿明`＋场景摘要） | 337,747 B |
| 6 | `wall-sample-mobile.png` | `390` 宽 · zh | 手机端 `wishes.html` 示例数据态（390px 卡片折行自然、徽章与长链接零溢出） | 296,323 B |
| 7 | `home-wall-sample-desktop.png` *(追加)* | `1280` 宽 · zh | 首页 `#wishWallSection` 愿望墙示例数据态（证明与 `wishes.html` 单一数据源及渲染口径 100% 一致） | 196,243 B |
| 8 | `pool-form-desktop-en.png` *(追加)* | `1280` 宽 · en | 首页 `#pool` 区块英文态全貌 | 506,181 B |
| 9 | `wall-sample-desktop-en.png` *(追加)* | `1280` 宽 · en | `wishes.html?lang=en` 示例数据英文态全貌（`Fulfilled` / `In progress` / `Wisher: Anonymous`） | 319,564 B |

---

## 8. 未尽事项与风险提示

1. **前后端上线先后顺序风险（重要）**：
   - 本轮严格遵守红线**未执行 `wrangler deploy`、未 push 分支**。由于 `qdaily-wish-relay/src/validation.js` 现已将 `platform`、`platform_nickname`、`comment_confirmed`、`anonymity` 设为必填校验，且同时放行了 `https://superai.yygdao.com` 与 `https://qdaily.yygdao.com` 的 CORS `Origin`：**未来正式发布上线时，请务必先部署新版 `qdaily-wish-relay` Worker（或前后端同步上线）**——若只先推静态前端而线上 Worker 仍是旧版，线上旧版 Worker 会忽略新字段但若从 `https://superai.yygdao.com` 发起请求，旧版 Worker 仅白名单了 `https://qdaily.yygdao.com` 会返回 `403 forbidden_origin`；反之若先部署新版 Worker 而静态前端尚未更新，旧前端提交缺 4 个新字段会返回 `400 invalid_platform`。前后端同步发布即可平滑衔接。
2. **存量页面 `canonical` / 子页页脚历史链接备忘（非本轮范围）**：
   - `wishes.html` 与 `assets/app.js` 的 `SITE_ORIGIN` 已对齐新域名 `https://superai.yygdao.com`；`index.html` 头部的 `<link rel="canonical">` / `.foot-sig` 链接以及 `tips/index.html`、`long/index.html`、`archive/index.html` 为上一轮基线存量（未在本轮最小改动范围内改动），后续全站 SEO 域名统一清理轮次可一并替换为 `https://superai.yygdao.com/`。
3. **极窄屏英文占位符轻微视觉裁剪（非阻塞体验小项）**：
   - `390px` 手机宽度中文态下所有输入框占位文案均 100% 完整显示；仅在 `390px` 英文态下 `#wishContact` 占位符 `"Email or WeChat (for notice only, never public)"` 因单行英文字符较长，末尾约 5 个字符在输入框内轻度裁剪（输入框正下方 `.field-hint` 已完整显示 `"Used only to contact and notify you — never shown publicly"`，不影响理解与提交）。后续若做英文微调可进一步缩短为 `"Email or WeChat (notice only)"`。
