# dsh-output-tokens

DSH Web GUI 的状态栏插件：在输入框下方的 composer 状态栏显示当前 Agent 自身的 output tokens，以及其全部后代 subagent 的 output tokens 合计。

```text
Out <当前 Agent 自身 output tokens> / Subs <全部后代 subagent 合计>
```

- **Out**：当前选中的会话（当前 Agent）自身的 `outputTokens`，不含任何 subagent。
- **Subs**：当前 Agent 的全部后代 subagent（直接子 agent 及其后代）的 `outputTokens` 合计，**不含当前 Agent 自身**。
- `Out` 与 `Subs` 互不重叠；需要总计时把两者相加即可，插件不额外显示第三个数。

数据来自 DSH 自带的 `tokenUsage` 会话投影。插件只读展示，不读取、不保存 API key 或会话正文，也不发起网络请求。

## 文件

| 文件 | 作用 |
|---|---|
| `package.json` | profile bundle 清单：`dsh.bundle.patch`、`dsh.client`（Web Client）、`license`、`repository` |
| `cordis.patch.yml` | 向 profile 插入 `output-tokens` 插件行 |
| `index.js` | Host 侧空实现（UI 全部在 Client） |
| `client.js` | Web Client 插件：注册 pill、读取投影、递归汇总后代 usage |
| `locale/*.json` | Plugin Manager 的中英文标题/描述 |
| `icon.svg` | Plugin Manager 图标 |
| `LICENSE` | AGPL-3.0 全文 |
| `.gitignore` | 忽略 `node_modules/`、日志、临时文件等 |

`client.js` 是手写的 `window.__ModuleLoader__.load(...)` 浏览器 bundle：**不需要构建工具，也不需要 `pnpm run dev:web`**。它只 `require("react")`（由 DSH Web 提供），无第三方依赖。

包名保持 `@local/dsh-output-tokens`，这是 profile bundle 的标识；已安装的 profile 依赖它，安装后不要改名。`package.json` 中的 `"private": true` 表示不发布到 npm，仅作为本地 profile bundle 使用，不影响仓库在 GitHub 上公开。

## 依赖与兼容性

- DSH Web，以 profile bundle 方式安装。插件依赖 `conversation.composer.dock` 插槽，以及 `tokenUsage`、`subagentCatalog` 会话投影。
- 已在 **DSH 0.2.2-rc.1** 上验证。插件使用 DSH 的内部 Web Client API 与会话投影，未声明 `engines` / peer 版本约束；DSH 内部 API 变化可能导致未来版本失效（见“限制与风险”）。
- 不需要修改 DSH 核心或安装目录；也不需要 `npm install` 或构建步骤。
- 通过 `plugin_manager` 安装时，DSH 需要使用可用的 `pnpm` 写入 profile 的依赖和 bundle 列表。

## 安装

将本仓库放到本机任意目录，下文用 `/absolute/path/to/dsh-output-tokens` 表示该绝对路径：

```bash
git clone https://github.com/Slarper/dsh-output-tokens.git /absolute/path/to/dsh-output-tokens
```

### 方式一：Web UI

在 DSH Web GUI 侧栏的 **Plugins** 页面安装本地 bundle，选择上述目录。安装完成后 `@local/dsh-output-tokens` 会出现在 profile 的 bundle 列表中。

### 方式二：`plugin_manager` 工具

在会话中调用（`target` 必须是本机绝对路径）：

```json
{
  "action": "install_bundle",
  "target": "/absolute/path/to/dsh-output-tokens"
}
```

即 `plugin_manager` 的 `install_bundle`，`target=/绝对/目录`。安装会向 profile 的 `package.json` 添加 `link:` 依赖，并把 `@local/dsh-output-tokens` 加入 `dsh.profile.bundles`。**无需构建，也不修改 DSH 核心/安装目录。**

### 手动配置 profile

若不用插件管理器，可在当前 profile 的 `package.json` 中增加本地 `link:` 依赖，并追加到 `dsh.profile.bundles`（保留已有 bundle，不要删除）：

```json
{
  "dependencies": {
    "@local/dsh-output-tokens": "link:/absolute/path/to/dsh-output-tokens"
  },
  "dsh": {
    "profile": {
      "bundles": [
        "@deepseek-ai/dsh-base",
        "@deepseek-ai/dsh-web-app",
        "@local/dsh-output-tokens"
      ]
    }
  }
}
```

然后在 profile 目录执行 `pnpm install` 建立链接。实际 profile 中可能还有其它 bundle；手动编辑时只新增这一项。

### 重载与卸载

DSH 的 Web Client 通过 HMR 同步插件启停与客户端模块。安装或改动后如页面没有立即出现状态栏，刷新一次浏览器页面即可；若 profile 未启用 HMR，或 DSH 明确提示需要重载/重启，按 DSH 的提示操作后再查看。

卸载时使用插件管理器移除 `@local/dsh-output-tokens`（例如 `plugin_manager` 的 `remove_bundle`，`target` 为包名），或在 Plugins 页面中移除，然后刷新页面。

## 配置

插件本身**没有运行时配置项**：不读取环境变量，也没有配置文件。`cordis.patch.yml` 只插入一行 `output-tokens`（`name: '@local/dsh-output-tokens'`、`config: {}`）；显示格式、`order`、文案均为固定值。

profile 层需要配置的只有两处：

1. `package.json` 的 `dependencies` 中指向本地目录的 `link:`；
2. `dsh.profile.bundles` 中对 `@local/dsh-output-tokens` 的启用。

修改 profile 或替换插件目录后，由 DSH 的 HMR/profile 重载重新组合插件；页面未更新时刷新浏览器。启用/禁用 bundle 可以在 Plugins 页面或通过 `plugin_manager` 完成，不需要改代码。

## 使用

插件注册在 `conversation.composer.dock` 插槽，id 为 `output-tokens`，`order: 2`（排在内置 `activity`、`usage` 之后）。因此它出现在输入框下方的状态栏中；没有可交互 composer 的视图可能不渲染这一行。

### 显示

- 文本固定为 `Out <紧凑数> / Subs <紧凑数>`。
- 紧凑格式：小于 1000 原样显示；`k`/`M` 保留一位小数，数值达到 100 及以上时取整。例如 `1234 -> 1.2k`、`123456 -> 123k`、`1234567 -> 1.2M`。
- `title`（悬停提示）给出精确值，例如 `Out: current Agent's own output tokens (12,345); Subs: output tokens of all descendant subagents, excluding the current Agent (56,789)`。后代 usage 未加载时，末尾会追加 `; N descendant(s) have no loaded usage`。
- 调试属性：`data-composer-stat="output-tokens"`、`data-testid="dsh-output-tokens"`、`data-current-output`、`data-descendant-output`、`data-descendant-count`、`data-missing-descendant-usage`（后四项为数字）。
- 样式复用现有 dock pill 的尺寸/颜色 token，与内置项对齐。

### 数据来源与口径

- `Out` 取 `useProjection("tokenUsage").outputTokens`（当前会话自身的值）。
- 后代树来自 `useSessions` 的 `SessionListState`：每个 session 行（`byId[id]`）带有 `projectionValues.tokenUsage` 和 `projectionValues.subagentCatalog`。
- `subagentCatalog` 是父会话维护的**直接子**目录，条目形如 `{ id, createdAt, mode, label? }`，`mode` 为 `one-shot | continuable | unknown | external`。
- 从当前 `sessionId` 起按 catalog 深度优先遍历；`external` 没有本地 Session 和本地 usage，跳过；`seen` 集合防止环。
- 当前节点不使用列表行里的 usage，而用 `useProjection("tokenUsage")`，避免旧缓存或重复计数；后代节点才从 session list 的 summary 读取。
- 当前选择的会话变化后，pill 自动跟随：`Out` 是该 Agent 自身，`Subs` 是该 Agent 的后代。点进一个 subagent 会话时，显示的是那个 subagent 自己的树。
- fork 出来的会话不是 subagent，不会通过 `subagentCatalog` 计入。

## 测试/验证

本仓库没有自动化测试脚本；验证在真实 DSH Web 页面中手工完成。

1. 打开一个有可交互 composer 的会话，在浏览器 DevTools Console 执行：

```js
const pill = document.querySelector('[data-composer-dock] [data-testid="dsh-output-tokens"]');
console.log(pill?.textContent, pill?.title, pill?.dataset);
```

2. 点开内置的 Usage 弹层（`[data-composer-stat="usage"]`），读取其中的 `Output` 行，与 `Number(pill.dataset.currentOutput)` 对照；两者应一致。
3. 将 `pill.dataset.descendantOutput` 与全部后代会话的 `tokenUsage.outputTokens` 之和核对；`Subs` 不含当前会话。可通过 subagent 列表或对应会话的 `tokenUsage` summary 检查。
4. 若 `pill.dataset.missingDescendantUsage` 大于 0，说明有后代会话的 usage summary 尚未加载，此时 `Subs` 会带 `+` 后缀。

上述 selector 与核对步骤已在真实 DSH Web GUI 中验证；不同会话的数值会变化，README 不记录具体会话或计数。

## 限制与风险

- **只显示 output tokens**：不显示 input/cache/reasoning 分类；原有的 `usage` pill 仍显示总量和 cache hit。`outputTokens` 是 provider 上报值；`reasoningTokens` 在 `TokenUsage` 中是可选独立字段，`tokenUsage` 投影未单列它（是否计入 output 取决于 provider 的计数口径）。
- **外部任务与 fork 不计**：`external` 子任务没有本地 Session，DSH 也没有其本地 token 记录；fork 会话不是 subagent，不在 `subagentCatalog` 中，因此都不计入 `Subs`。
- **未加载的后代会话可能滞后**：后代 usage 来自 Session list 的 summary 投影；刚创建、尚未打开或冷会话的 summary 可能短时缺失或滞后。缺失时 `Subs` 会少算该节点，显示 `+`，并在 `title` 中标注 `N descendant(s) have no loaded usage`。当前会话的投影缺失时，`Out` 按 0 显示。要追求严格实时/完整，需要在 Host 侧实现跨会话聚合插件。
- **只读 one-shot composer 可能不显示 dock**：插件位于 `conversation.composer.dock`。一次性（one-shot）subagent 的会话可能是只读 composer，此时该 dock 是否出现取决于只读 composer 的实现；主 Agent 会话不受影响。
- **DSH 内部 API 可能变化**：本插件针对 DSH 0.2.2-rc.1 的内部客户端 API 与会话投影编写，没有稳定的公共兼容承诺。升级 DSH 后如果槽位、投影字段或模块加载方式改变，状态栏可能消失或显示异常，需要按新版本调整。
- **仅本机插件**：通过 profile bundle 安装在本机 DSH，不提供跨机器或服务端聚合，也不会把统计值同步到其它设备；显示值只来自本机当前加载的会话投影。
- **只读展示**：插件不修改 `tokenUsage`、会话数据或 DSH 配置，不读取/保存 API key 和会话正文，不发起网络请求。安装第三方 profile bundle 本身等同于信任其代码，请只从可信来源安装。

## License

本项目采用 AGPL-3.0（GNU Affero General Public License v3.0），全文见 [LICENSE](LICENSE)。修改后以网络服务形式运行也必须开源。
