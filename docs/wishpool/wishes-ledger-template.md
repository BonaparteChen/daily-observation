# Muse 私密愿望台账模板（`wishes-ledger.jsonl`）

> [!IMPORTANT]
> **本目录仅为许愿池内部结构说明与空白模板，不接入公开网页路由；Muse 真实私密愿望台账必须保存在 Muse 个人私密工作区，严禁放入本公开 Git 仓库或业务共享目录 `shared/qdaily-link/`。文中示例均为虚构假数据。**

---

## 1. 文件约定

- **文件名**：`wishes-ledger.jsonl`（每行一条独立 JSON Record，UTF-8 无 BOM）。
- **存放位置**：仅存 **Muse 个人私密工作区**。
- **收件与通知机制**：粉丝提交经 Worker 先落 KV 再发信至 `gunson@muse.ai` 后，Muse 收信筛除明显垃圾单、登记本台账并**即时通知 Gunson**（愿望进入备选池 `pool`，第一期不做每周挑选卡）。

---

## 2. 字段说明表

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `wish_id` | string | 是 | 正式编号，从 `WISH-001` 起顺序递增（满 999 后升 4 位 `WISH-1000`）；垃圾单直接忽略不编号 |
| `sub_id` | string | 是 | 关联 Cloudflare Worker 生成的流水号（格式 `sub_YYYYMMDD_xxxxxx`） |
| `received_at` | string | 是 | Muse 收信入账时间（ISO 8601，含时区，如 `2027-01-03T10:15:00+08:00`） |
| `lang` | string | 是 | 粉丝提交时的界面语言（`"zh"` \| `"en"`） |
| `raw_wish` | string | 是 | 原始愿望一句话（未脱敏，严禁外泄） |
| `raw_scene` | string | 是 | 原始场景描述：现在怎么做、卡在哪（未脱敏，严禁外泄） |
| `raw_goal` | string | 是 | 原始期望结果（未脱敏，严禁外泄） |
| `raw_tried` | string | 否 | 原始「试过的 AI 或办法」，未填为空字符串 `""` |
| `contact` | string | 否 | 选填私密联系方式（邮箱/微信号/小红书号等），未填为空字符串 `""` |
| `contact_cleared` | boolean | 是 | 联系方式明文是否已清理；回访满 30 天或归档满 90 天清理 `contact` 明文后置 `true` |
| `sanitized_wish_zh` | string | 是 | Muse 初拟的脱敏中文一句话（剥离人名/单位/隐私后供 Gunson 决策与后续挂墙参考） |
| `recommended_format` | string | 是 | 建议体裁：`"tip"`（09 技巧短文） \| `"long"`（长文） |
| `status` | string | 是 | 生命周期状态：`"pool"` \| `"selected"` \| `"in_progress"` \| `"fulfilled"` \| `"merged"` \| `"archived"` |
| `merged_into` | string \| null | 否 | 当 `status == "merged"` 时填主愿望编号（如 `"WISH-001"`），否则为 `null` |
| `notified_gunson_at` | string \| null | 否 | Muse 即时通知 Gunson 的时间（ISO 8601）；未通知为 `null` |
| `handover_doc` | string \| null | 否 | 关联人工脱敏交接单编号/文件名（人工备料完成后填写），否则为 `null` |
| `article_url` | string \| null | 否 | 成文上线后的站点文章 URL（如 `"tips/?tip=t09"` 或 `"posts/16/"`），未上线为 `null` |
| `followup_status` | string | 是 | 回访状态：`"no_contact"` \| `"pending_manual"` \| `"done"`（第一期不做自动回访） |
| `notes` | string | 否 | 内部备注（如垃圾筛查说明、同类合并细节、人工备料提醒） |

---

## 3. 示例记录（虚构假数据）

以下两行均为**完全虚构的示例数据**（邮箱与场景仅作格式演示）：

```jsonl
{"wish_id":"WISH-001","sub_id":"sub_20270103_a1b2c3","received_at":"2027-01-03T10:15:00+08:00","lang":"zh","raw_wish":"每周整理二十份报价单总抄错行","raw_scene":"我在示例商贸公司当采购助理，每周把 20 份 PDF 报价单手动抄进总表，直接丢给 AI 老漏行。","raw_goal":"希望有一套稳定不漏行的提取模板","raw_tried":"直接把 PDF 发给聊天窗口让它输出表格","contact":"example_user@example.test","contact_cleared":false,"sanitized_wish_zh":"每周把二十几份格式不一的报价单抄进同一张表，AI 老抄错行","recommended_format":"tip","status":"in_progress","merged_into":null,"notified_gunson_at":"2027-01-03T10:18:00+08:00","handover_doc":"wish-WISH-001-20270105.md","article_url":null,"followup_status":"pending_manual","notes":"Gunson 已拍板；人工已备齐测试样本与分步 Prompt，交 qdaily-ops 成文"}
{"wish_id":"WISH-002","sub_id":"sub_20270104_d4e5f6","received_at":"2027-01-04T15:42:00+08:00","lang":"zh","raw_wish":"想用 AI 把开会录音变成谁该干什么","raw_scene":"小组周会一小时，转写稿又长又散，整理待办要花半小时。","raw_goal":"能直接抽出一张带负责人和截止时间的待办清单","raw_tried":"用自带总结功能，但经常漏掉口头补充的日期","contact":"","contact_cleared":false,"sanitized_wish_zh":"开会录音转写太散，怎么让 AI 稳定抽出带负责人和截止时间的待办清单？","recommended_format":"tip","status":"pool","merged_into":null,"notified_gunson_at":"2027-01-04T15:44:00+08:00","handover_doc":null,"article_url":null,"followup_status":"no_contact","notes":"已即时通知 Gunson，当前留备选池等待选定"}
```
