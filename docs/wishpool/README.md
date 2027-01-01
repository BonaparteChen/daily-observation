# Qdaily AI 许愿池 — 内部运维模板说明

> [!IMPORTANT]
> **本目录仅为许愿池内部结构说明与空白模板，不接入公开网页路由；Muse 真实私密愿望台账必须保存在 Muse 个人私密工作区，严禁放入本公开 Git 仓库或业务共享目录 `shared/qdaily-link/`。文中示例均为虚构假数据。**

---

## 1. 本目录文件用途

| 文件 | 用途 | 真实数据存放位置 |
|---|---|---|
| [wishes-ledger-template.md](./wishes-ledger-template.md) | 定义 Muse 私密愿望台账 `wishes-ledger.jsonl` 的完整字段规范与示例 | **Muse 个人私密工作区**（绝不入公开仓库或 `shared/qdaily-link/`） |
| [WISHES-BOARD-template.md](./WISHES-BOARD-template.md) | 定义配合 `wishes-ledger.jsonl` 使用的人类可读分栏看板样式模板 | **Muse 个人私密工作区**（绝不入公开仓库或 `shared/qdaily-link/`） |
| [wish-dispatch-template.md](./wish-dispatch-template.md) | 人工备好原材料与解决方案后，交给 `qdaily-ops` 的**脱敏人工交接单模板** | 按次脱敏填写后人工交接（严禁携带联系方式、真名与内部敏感信息） |

---

## 2. 数据隔离边界

为保护许愿粉丝隐私并保持公开站点仓库干净，数据严格分为三层、互不越界：

1. **Muse 私密台账层（严格私密）**：`wishes-ledger.jsonl` 与真实 `WISHES-BOARD.md` 仅存于 Muse 个人私密工作区，是唯一保存未脱敏原文（`raw_wish` / `raw_scene` / `raw_goal` / `raw_tried`）和选填联系方式（`contact`）的位置。
2. **人工脱敏交接单层（内部脱敏）**：只有 Gunson 拍板选中、且人工已经备齐原材料与解决方案后，才按 [wish-dispatch-template.md](./wish-dispatch-template.md) 整理一份彻底脱敏的交接单，人工交给 `qdaily-ops`。
3. **公开站点数据层（公开仓库）**：仓库根目录 `data/wishes.json` 只存放已选中（`in_progress`）或已成文上线（`fulfilled`）的脱敏双语愿望条目。未选中、留池、合并、归档及任何隐私字段**永不进入 `data/wishes.json`**。

---

## 3. 第一期精简人工闭环流程

第一期严格采用精简人工闭环（按 Gunson 最新修订口径）：

```text
粉丝网页提交
  → Worker 先落 KV 再发信至 gunson@muse.ai
  → Muse 收信筛除垃圾单、登记私密台账（WISH-001 起）并即时通知 Gunson（愿望入备选池，不做每周挑选卡）
  → Gunson 拍板选中后，人工先备齐原材料加解决方案
  → 填写脱敏派单模板人工交接给 qdaily-ops
      · 挂墙 in_progress 的英文一句话用 Helium 翻译（不用 Neon）
      · 成文双语发布后更新为 fulfilled 并填入文章链接与双语标题
  → 后段社媒拆分 / 话题群发 / 回访本期不做自动化
```

### 第一期明确不做的功能

- 不做每周固定汇总挑选卡或任何定时挑选自动化；
- 不做自动落 `inbox` 巡查自动接单与 `published-outbox` 自动分发；
- 不做社媒拆分、飞书话题群自动同步与自动回访脚本；
- 『正在做（`in_progress`）』愿望条目的英文翻译统一使用 **Helium**，不使用 Neon。

---

## 4. `validate_site_data.py` 使用说明与二期同步指引

### 本地校验用法

在仓库根目录执行：

```bash
python validate_site_data.py .
```

- **退出码**：`0` 表示全绿无 `alarms`；`1` 表示存在阻断级 `alarms`。
- **输出格式**：单行 JSON，包含 `ok`、`alarms`、`warnings`、`stats`（同时覆盖 `feed.json`、`data/tips.json`、`data/long.json` 与 `data/wishes.json`）。
- **`data/wishes.json` 关键门禁**：
  - 顶层仅允许 `schema_version`、`updated_at`、`items`；
  - 递归扫描全树键名，命中隐私黑名单（如 `contact`、`email`、`phone`、`wechat`、`raw_scene`、`sub_id`、`company` 等）或含 `contact`/`email`/`phone`/`wechat`/`weixin`/`raw_` 子串立即报 `PRIVACY_KEY_FORBIDDEN`；
  - 扫描 `items` 内字符串值，命中邮箱或中国大陆 11 位手机号正则立即报 `PRIVACY_VALUE_SUSPECTED`；
  - `status` 严格只允许 `in_progress` 或 `fulfilled`；`format` 严格只允许 `tip` 或 `long`；`wish.zh` 与 `wish.en` 均须非空；
  - `fulfilled` 条目必须具备合法 `fulfilled_at`（且不早于 `selected_at`）、同站安全 `article_url` 及双语 `article_title`。

### 二期移交同步指引

- 第一期开发与自验阶段，仓库根目录的 `validate_site_data.py` 作为扩展版校验器独立存在，**不直接覆盖**业务侧现行生产目录 `shared/qdaily-link/runtime/validate_site_data.py`。
- 待第一期上线并经 Gunson 验收签收、正式移交 `qdaily-ops` 运维时，再由负责人在确认无并发发布窗口后，将仓库根目录 `validate_site_data.py` 的 `validate_wishes` 规则与 `shared/qdaily-link/runtime/validate_site_data.py` 及对应规则说明文档同步合并，避免两处校验口径漂移。
