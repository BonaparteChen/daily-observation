# qdaily-wish-relay

> **状态说明：本期仅交付源码、配置模板与后台操作清单，尚未在 Cloudflare 部署上线。**
> 请勿对外声称已上线；部署前必须逐项完成仓库根目录的 [`CF-CHECKLIST.md`](../CF-CHECKLIST.md)。

`qdaily-wish-relay` 是「Qdaily 页面迭代 — AI 许愿池」的独立收单 Cloudflare Worker。接收来自 `https://qdaily.yygdao.com/#pool` 的许愿表单提交，执行校验、蜜罐拦截、IP 哈希限流与 Turnstile 验签，先落盘 KV `WISH_BUFFER` 暂存防丢单，再通过 Cloudflare 原生 `send_email` 绑定将结构化纯文本邮件投递至 `gunson@muse.ai`。

---

## 与旧 Worker 的隔离纪律

- 旧 Worker `daily-observation-relay`（邀请码 → GitHub Issue）在 **14 天稳定观察期内原样保活，严禁覆盖、修改或删除**。
- 新 Worker 使用独立名称 `qdaily-wish-relay` 与独立自定义子域 `wish.yygdao.com`，不含任何 GitHub Token，也不包含 `INVITE_CODE`。
- 本目录下不放置 `index.html`，不执行 `npm install`，零外部 npm 依赖。

---

## 目录结构

```text
qdaily-wish-relay/
├── src/
│   ├── index.js        # Worker 入口：fetch() 与 scheduled() 定时补发
│   ├── validation.js   # 字符串清洗、蜜罐判断、字段校验、sub_id/UTC+8 时间生成
│   └── mime.js         # 纯 Web 标准 RFC 2047 Subject 与 Base64 UTF-8 MIME 拼装
├── wrangler.toml       # Cloudflare Worker 配置模板（含占位符）
└── README.md           # 本说明文档
```

---

## 接口契约

仅开放 `/submit` 路径：

| 方法 | 路径 | 说明 |
|---|---|---|
| `OPTIONS` | `/submit` | CORS 预检；白名单源返回 `204`，非白名单返回 `403` |
| `POST` | `/submit` | 提交许愿（`Content-Type: application/json`，请求体上限 `16384` 字节） |
| 其他方法 | `/submit` | 返回 `405` `{"ok":false,"error":"method_not_allowed"}` |
| 任意 | 其他路径 | 返回 `404` `{"ok":false,"error":"not_found"}` |

### 请求体字段

| 字段 | 必填 | 校验规则（按 Unicode 码点数 `[...str].length`） |
|---|---|---|
| `wish` | 是 | 字符串，清洗后 `4 ~ 120` 字符 |
| `scene` | 是 | 字符串，清洗后 `10 ~ 1500` 字符 |
| `goal` | 是 | 字符串，清洗后 `4 ~ 800` 字符 |
| `tried` | 否 | 字符串（或省略/`null`），清洗后 `<= 800` 字符 |
| `contact` | 否 | 字符串（或省略/`null`），清洗后 `<= 120` 字符 |
| `consent` | 是 | 严格布尔值 `true` |
| `lang` | 否 | `"zh"` 或 `"en"`，默认 `"zh"` |
| `hp` | 防刷 | 蜜罐字段；非空或非字符串时静默返回 `200 {"ok":true}`，不写 KV、不验签、不发信 |
| `cf_turnstile_token` | 是 | 非空字符串，长度 `1 ~ 2048`，送 Turnstile `siteverify` 服务端验签 |

### 响应状态码

| HTTP 状态 | 响应示例 | 触发原因 |
|---|---|---|
| `200` | `{"ok":true}` | 正常入库（含当场发信失败但已安全落 KV），或命中蜜罐静默丢弃；**不返回 `sub_id`** |
| `204` | （空） | 合法来源的 `OPTIONS /submit` 预检 |
| `400` | `{"ok":false,"error":"consent_required","field":"consent"}` | JSON 非法、字段校验失败或 Turnstile 验签失败 |
| `403` | `{"ok":false,"error":"forbidden_origin"}` | 缺失 `Origin` 或不在白名单（默认仅 `https://qdaily.yygdao.com`） |
| `405` | `{"ok":false,"error":"method_not_allowed"}` | `/submit` 使用了非 `POST`/`OPTIONS` 方法 |
| `413` | `{"ok":false,"error":"payload_too_large"}` | 请求体超过 `16384` 字节（同时检查 `Content-Length` 与实际字节流） |
| `415` | `{"ok":false,"error":"unsupported_media_type"}` | `Content-Type` 不包含 `application/json` |
| `429` | `{"ok":false,"error":"rate_limited"}` | 同一 IP 哈希超限（10 分钟 > 3 次 或 24 小时 > 10 次），带 `Retry-After` 头 |
| `500` | `{"ok":false,"error":"server_misconfigured"}` | 缺少 `WISH_BUFFER` 绑定或 `TURNSTILE_SECRET_KEY` |

---

## 绑定与环境变量

| 名称 | 类型 | 默认值 / 示例 | 说明 |
|---|---|---|---|
| `WISH_BUFFER` | KV Namespace | `REPLACE_WITH_KV_NAMESPACE_ID` | 防丢单暂存账本（`pending`/`dead_letter` TTL 30 天，`delivered` TTL 7 天）与 IP 哈希限流计数 |
| `SEND_EMAIL` | Send Email 绑定 | `destination_address = "gunson@muse.ai"` | Cloudflare 原生发信，目标地址必须在 Email Routing 完成 Verified |
| `MAIL_FROM` | Var | `wish-noreply@yygdao.com` | 发件人地址 |
| `MAIL_TO` | Var | `gunson@muse.ai` | 收件人地址 |
| `TURNSTILE_SECRET_KEY` | Secret | （通过 `wrangler secret put` 注入） | Turnstile 服务端密钥，严禁进 Git |
| `IP_HASH_SALT` | Secret | （可选，通过 `wrangler secret put` 注入） | 用于单向哈希 `CF-Connecting-IP` 的盐值 |
| `EXTRA_ALLOWED_ORIGIN` | Var（可选） | 默认不设置 | 仅限本地联调期临时追加额外 CORS 源 |
| `WISH_RATE_LIMITER` | Rate Limit（可选） | 默认不绑定 | 若额外绑定原生 Rate Limiting，将与 KV 限流叠加生效 |

---

## 定时补发与告警机制

- **触发频率**：Cron `*/30 * * * *`（每 30 分钟执行一次 `scheduled()`）。
- **当场重试**：请求链路首次发信失败后间隔 `500ms` 重试第 2 次；若仍失败，记录保持 `status: "pending", attempts: 2`（TTL 30 天），仍向前端返回 `200 {"ok":true}`。
- **定时补发与死信**：`scheduled()` 扫描 `wish:` 前缀下所有 `pending` 记录逐条补发；成功更新为 `status: "delivered"`（TTL 7 天）；失败累计达 `attempts >= 6` 时标记为 `status: "dead_letter"`（TTL 30 天）。
- **积压告警**：一旦 KV 中存在 `dead_letter` 记录，后续任意成功发出的邮件正文最顶部第一行会自动附带：
  `[告警] KV 中有 N 条积压许愿待捞取（sub_xxx, ...）`

---

## 本地语法检查与后续部署步骤

### 1. 本地语法检查（无需部署）

```powershell
node --check qdaily-wish-relay/src/index.js
node --check qdaily-wish-relay/src/validation.js
node --check qdaily-wish-relay/src/mime.js
```

### 2. 正式部署（完成 `CF-CHECKLIST.md` 第 1~4 步后由 Gunson/授权人执行）

```powershell
cd qdaily-wish-relay
npx wrangler secret put TURNSTILE_SECRET_KEY
npx wrangler secret put IP_HASH_SALT
npx wrangler deploy
```

部署后在 Cloudflare 控制台核对 `Bindings`、`Variables and Secrets`、`Cron Triggers` 与自定义域名 `wish.yygdao.com`，再执行 `CF-CHECKLIST.md` 第 6 步冒烟联调。
