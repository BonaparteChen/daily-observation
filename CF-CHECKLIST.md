# CF-CHECKLIST — AI 许愿池 Cloudflare 后台配置清单

> **重要说明**：本清单汇总「Qdaily 页面迭代 — AI 许愿池」第一期上线前，必须在 **Cloudflare 控制台**（账号 ID：`b3f555bbe646d966c3106722c43cf7c5`，域名：`yygdao.com`）及 **`gunson@muse.ai` 收件箱** 由 Gunson 本人或经授权的已登录后台会话完成的全部事项。
>
> **本期施工未执行任何线上后台变更、未创建任何资源、未部署 Worker。**

---

## 1. `yygdao.com` 根域 MX / SPF 冲突确认与 Email Routing 启用检查

- **① 在哪点（控制台菜单路径）**
  1. 登录 Cloudflare 控制台 → 选中域名 **`yygdao.com`** → 左侧菜单 **`DNS` → `Records`**。
  2. 确认无冲突后，进入左侧菜单 **`Email` → `Email Routing`**。
- **② 点什么 / 填什么**
  1. 在 `DNS -> Records` 中筛选 `MX` 记录与含 `v=spf1` 的 `TXT` 记录，核对根域（`@` / `yygdao.com`）是否已绑定其他邮件服务商的收信记录。
  2. **若无冲突**：进入 `Email -> Email Routing`，点击 **`Enable Email Routing`**（或 **`Get started`**），按引导点击 **`Add records and enable`** 自动写入 Cloudflare Email Routing 所需的 MX / SPF TXT 记录。
  3. **阻塞分支预案（若发现根域已有正在使用的收信 MX 且不能改动）**：
     - **立即暂停启用 Email Routing**，不要覆盖现有 MX 记录；
     - 按 `PLAN.md` 2.4 次选兜底决策处理：
       - **备选 A**：核查现有 AgentMail 账号套餐是否允许新建一个与 Branding（`yyg-dao@agentmail.to`）完全隔离的独立发信箱（如 `qdaily-wish@agentmail.to`），通过 HTTPS API 直发 `gunson@muse.ai`；
       - **备选 B**：若 AgentMail 不支持独立第二信箱，改用 **Resend** 绑定独立子域 **`notify.yygdao.com`**（只需在 DNS 添加子域 SPF/DKIM TXT 记录，完全不碰根域 MX），并将单用途发信 API Key 存入 Worker Secret。
- **③ 预期结果**
  - 无冲突路径下，`Email -> Email Routing` 状态显示 **`Enabled`**，DNS 中 Email Routing 的 MX 与 SPF 记录全部显示绿色正常（无黄色冲突提示）。
- **④ 需回填到代码或命令的哪一处**
  - 无冲突路径：无需改代码（默认 `MAIL_FROM = "wish-noreply@yygdao.com"` 与 `[[send_email]]` 绑定直接匹配）。
  - 若走了阻塞分支（备选 A / B）：需暂停使用 `qdaily-wish-relay/src/index.js` 中的 `send_email` 投递分支，改为 HTTPS API 发信后再部署。

---

## 2. `send_email` 目标地址 `gunson@muse.ai` 添加与收信验证

- **① 在哪点（控制台菜单路径）**
  - Cloudflare 控制台 → 选中域名 **`yygdao.com`** → 左侧菜单 **`Email` → `Email Routing` → `Destination addresses`**。
  - 随后打开 **Muse Mail（`gunson@muse.ai`）** 收件箱。
- **② 点什么 / 填什么**
  1. 在 `Destination addresses` 页面点击 **`Add destination address`**。
  2. 邮箱输入框填入：`gunson@muse.ai`，点击 **`Save`**。
  3. 登录 Muse Mail（`gunson@muse.ai`），查收来自 Cloudflare 的验证邮件（若收件箱未见请顺手查垃圾箱），点击邮件内的验证确认链接。
- **③ 预期结果**
  - 刷新 Cloudflare `Destination addresses` 列表，`gunson@muse.ai` 右侧状态由 `Pending` 变为 **`Verified`**。
  - *注意：在变为 `Verified` 前，Worker 的 `send_email` 绑定无法向该地址投递任何邮件。*
- **④ 需回填到代码或命令的哪一处**
  - 无需修改代码；`qdaily-wish-relay/wrangler.toml` 中已预设：
    - `[[send_email]]` → `destination_address = "gunson@muse.ai"`
    - `[vars]` → `MAIL_TO = "gunson@muse.ai"`
  - 若验证邮箱临时变更，才需同步修改以上两处。

---

## 3. Cloudflare Turnstile 站点创建与双密钥获取

- **① 在哪点（控制台菜单路径）**
  - Cloudflare 控制台 **账户主页（Account Home）** → 左侧菜单 **`Turnstile`**。
- **② 点什么 / 填什么**
  1. 点击 **`Add widget`**（或 **`Add site`**）。
  2. **Widget name**：填入 `Qdaily Wish Pool`。
  3. **Hostname**：点击 Add Hostnames，填入 `qdaily.yygdao.com`。
  4. **Widget Mode**：选择 **`Managed`**（无感托管模式）。
  5. 点击 **`Create`** 创建。
- **③ 预期结果**
  - 页面生成并展示一对密钥：
    - **Site Key**（公开前端站点密钥）
    - **Secret Key**（私密服务端验签密钥，**绝不写入 Git 仓库或前端代码**）
- **④ 需回填到代码或命令的哪一处**
  - **Site Key** → 回填到前端仓库 `assets/app.js` 的 **`TURNSTILE_SITE_KEY`** 常量。
  - **Secret Key** → 通过以下命令加密写入 Worker Secret（或在 Worker 部署后于控制台 `Settings -> Variables and Secrets` 添加加密变量 `TURNSTILE_SECRET_KEY`）：
    ```powershell
    cd qdaily-wish-relay
    npx wrangler secret put TURNSTILE_SECRET_KEY
    ```

---

## 4. Workers KV 命名空间 `WISH_BUFFER` 创建

- **① 在哪点（控制台菜单路径）**
  - Cloudflare 控制台 账户主页 → 左侧菜单 **`Storage & Databases` → `KV`**（或在本地终端通过 Wrangler CLI 创建）。
- **② 点什么 / 填什么**
  - **方式 A（控制台）**：点击 **`Create a namespace`**，Namespace Name 填入 **`qdaily-wish-relay-WISH_BUFFER`**，点击 **`Add`**。
  - **方式 B（CLI）**：
    ```powershell
    cd qdaily-wish-relay
    npx wrangler kv namespace create WISH_BUFFER
    ```
- **③ 预期结果**
  - 生成一个新的 KV 命名空间及一串 **32 位十六进制 `Namespace ID`**。
- **④ 需回填到代码或命令的哪一处**
  - 复制生成的 32 位十六进制 `Namespace ID`，回填到 **`qdaily-wish-relay/wrangler.toml`** 中 `[[kv_namespaces]]` 段的 `id` 字段，替换占位符 `REPLACE_WITH_KV_NAMESPACE_ID`：
    ```toml
    [[kv_namespaces]]
    binding = "WISH_BUFFER"
    id = "<粘贴真实的 32 位十六进制 Namespace ID>"
    ```

---

## 5. Worker `qdaily-wish-relay` 部署、绑定核对与子域 `wish.yygdao.com` 绑定

> **红线提醒**：只许新建并部署 **`qdaily-wish-relay`**，**严禁覆盖、修改或删除旧 Worker `daily-observation-relay`**！
> 建议进后台时顺手把旧 Worker `daily-observation-relay` 的代码只读复制一份留作内部历史备档（**严禁导出或记录 `INVITE_CODE` 与 GitHub Token 明文**）。

- **① 在哪点（控制台菜单路径）**
  1. 本地终端执行 Wrangler 部署（或控制台创建名为 `qdaily-wish-relay` 的 Worker）。
  2. Cloudflare 控制台 → **`Workers & Pages`** → 选中 **`qdaily-wish-relay`** → 依次检查 **`Settings` → `Bindings`**、**`Variables and Secrets`**、**`Triggers`**、**`Domains & Routes`**。
- **② 点什么 / 填什么**
  1. 先注入两个敏感密钥（`IP_HASH_SALT` 可使用随机生成的长字符串，绝不入 Git）：
     ```powershell
     cd qdaily-wish-relay
     npx wrangler secret put TURNSTILE_SECRET_KEY
     npx wrangler secret put IP_HASH_SALT
     npx wrangler deploy
     ```
  2. 在 `Settings -> Bindings` 核对绑定：
     - **KV Namespace**：变量名 `WISH_BUFFER` → 指向第 4 步创建的 `qdaily-wish-relay-WISH_BUFFER`；
     - **Send Email**：变量名 `SEND_EMAIL` → 限定目标地址 `gunson@muse.ai`。
  3. 在 `Settings -> Variables and Secrets` 核对环境变量：
     - `TURNSTILE_SECRET_KEY`（Encrypted / Secret）
     - `IP_HASH_SALT`（Encrypted / Secret）
     - `MAIL_FROM` = `wish-noreply@yygdao.com`
     - `MAIL_TO` = `gunson@muse.ai`
     - *确认生产环境没有残留 `EXTRA_ALLOWED_ORIGIN`。*
  4. 在 `Triggers -> Cron Triggers` 核对定时任务：
     - 表达式为 **`*/30 * * * *`**（每 30 分钟执行一次 `scheduled()` 补发 `pending` 许愿）。
  5. 在 `Settings -> Domains & Routes` 点击 **`Add` → `Custom Domain`**，填入 **`wish.yygdao.com`** 并确认添加（也可在 `qdaily-wish-relay/wrangler.toml` 取消注释 `routes = [{ pattern = "wish.yygdao.com", custom_domain = true }]` 后重新 `npx wrangler deploy`）。
- **③ 预期结果**
  - Worker `qdaily-wish-relay` 部署状态为 Active，自定义域名 `wish.yygdao.com` 自动签发 SSL 证书并激活 HTTPS，端点 `https://wish.yygdao.com/submit` 可达。
  - 旧 Worker `daily-observation-relay` 完全未动，保持原样运行。
- **④ 需回填到代码或命令的哪一处**
  - 核对前端 **`assets/app.js`** 中的 **`WISH_API_URL`** 常量值是否为 **`https://wish.yygdao.com/submit`**。
  - 若使用 `wrangler.toml` 管理自定义域名，取消注释 `routes` 段并提交（不含任何密钥）。

---

## 6. 上线前冒烟联调与 14 天回滚保护检查

- **① 在哪点（控制台菜单路径）**
  - 浏览器访问 `https://qdaily.yygdao.com/#pool`（及 DevTools Network 面板）；
  - Cloudflare 控制台 → `Workers & Pages` → `qdaily-wish-relay` → **`Observability / Logs`**；
  - `Storage & Databases` → `KV` → **`qdaily-wish-relay-WISH_BUFFER`** → **`KV Pairs`**；
  - Muse Mail **`gunson@muse.ai`** 收件箱；
  - Cloudflare 控制台 → `Workers & Pages` → **`daily-observation-relay`**（仅只读查看存活状态）。
- **② 点什么 / 填什么**
  1. **非白名单 Origin 拦截检查**（命令行发送不带允许 Origin 的请求）：
     ```powershell
     curl.exe -i -X POST https://wish.yygdao.com/submit -H "Origin: https://evil.example" -H "Content-Type: application/json" -d "{}"
     ```
  2. **蜜罐静默拦截检查**（带合法 Origin 与 `hp: "bot"`）：
     ```powershell
     curl.exe -i -X POST https://wish.yygdao.com/submit -H "Origin: https://qdaily.yygdao.com" -H "Content-Type: application/json" -d '{"hp":"bot"}'
     ```
  3. **真实页面端到端提交**：在浏览器打开 `https://qdaily.yygdao.com/#pool`，完整填写 3 个必填项、勾选同意框、等 Turnstile 自动通过后点击提交。
  4. **回滚基线核对**：确认旧 Worker `daily-observation-relay` 仍在正常运行、仓库根目录 `feed.json` 未被删除。
- **③ 预期结果**
  1. 非白名单 Origin 返回 **`403`** `{"ok":false,"error":"forbidden_origin"}`。
  2. 蜜罐非空返回 **`200`** `{"ok":true}`，KV `WISH_BUFFER` **无新增记录**，邮箱 **无新邮件**。
  3. 真实页面提交返回 **`200`** `{"ok":true}`（响应体不含 `sub_id`），页面切换为确认卡片；30 秒内 `gunson@muse.ai` 收到主题为 **`[Qdaily许愿] ... | sub_YYYYMMDD_xxxxxx`**、含固定锚点（`--- [wish] ---` 等）的结构化纯文本邮件；KV 中对应 `wish:sub_...` 记录状态变为 **`delivered`**（TTL 7 天）。
  4. 旧 Worker `daily-observation-relay` 与仓库 `feed.json` 在 **14 天观察期内原样保活不动**，若需回滚只需 `git revert <切换commit>` 并 push `main`。
- **④ 需回填到代码或命令的哪一处**
  - 联调通过后在发布记录中勾选验收通过（切记不要在日志或仓库留下测试用的真实密钥或个人隐私联系方式）；观察期满 14 天且跑通首个真实愿望全闭环后，再另行安排旧 Worker 与 `feed.json` 的退役清理。
