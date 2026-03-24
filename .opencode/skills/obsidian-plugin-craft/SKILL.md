---
name: obsidian-plugin-craft
description: 指导设计与实现高质量 Obsidian 插件（官方语法查询、函数用法检索、架构与发布最佳实践），确保符合最新规范与社区发布要求。
license: MIT
compatibility: opencode
metadata:
    language: zh-CN
    domain: obsidian-plugin
    scope: project
---

# Obsidian 插件工程化指南（官方规范版）

## 我能做什么

-   把插件需求转成可执行的实现方案（生命周期、命令、设置、Vault/Workspace API、发布链路）。
-   提供一套可复用的“查语法 / 查函数用法”流程，优先官方来源，避免误用社区过时写法。
-   约束插件质量：兼容性、安全性、性能、可维护性、可发布性。
-   在实现前就建立发布门禁，减少提交到 `obsidian-releases` 时的返工。

## 什么时候使用我

在这些场景优先加载我：

-   你要新建或重构 Obsidian 插件。
-   你要查 `addCommand`、`PluginSettingTab`、`Vault`、`Workspace` 等 API 的标准用法。
-   你要确认“官方推荐范式”与“社区成熟实践”的交集。
-   你要准备插件发布（manifest、versions、tag/release 资产、提交规范）。

这些场景不要优先用我：

-   仅做纯文档写作（不涉及插件实现与 API 决策）。
-   仅修普通前端页面样式（与 Obsidian API 无关）。

## 输入要求（优先收集）

-   插件目标与核心用户场景（要解决什么问题）。
-   目标平台（Desktop only / Mobile + Desktop）。
-   涉及的 API 关键词（如 `addCommand`、`PluginSettingTab`、`Vault.process`）。
-   当前仓库约束（构建脚本、CI、版本同步、发布流程）。
-   是否已经有参考插件或既有代码。
-   （使用 CLI 时）目标 vault 名称、插件 ID（`manifest.id`）。

缺失输入时默认策略：

-   默认按“跨平台优先”设计（除非明确声明 desktop-only）。
-   默认不设置命令默认热键，避免冲突。
-   默认使用官方 sample plugin 结构作为起点，再按复杂度拆分模块。

## 官方资料优先级（事实来源顺序）

1. **官方指南页（How）**：先确认推荐流程。
2. **TypeScript API 页面（What）**：确认公开 API、参数与返回值。
3. **`obsidian-api` 的 `obsidian.d.ts`（Truth）**：最终签名真相。
4. **官方 sample plugin（Canonical usage）**：基准写法。
5. **成熟社区插件（Production patterns）**：复杂场景下的工程实践。

> 若不同来源冲突：`obsidian.d.ts` 与官方文档优先于社区博客/二手教程。

## 官方文档索引（高频）

-   Build a plugin: https://docs.obsidian.md/Plugins/Getting+started/Build+a+plugin
-   Anatomy of a plugin: https://docs.obsidian.md/Plugins/Getting+started/Anatomy+of+a+plugin
-   Commands: https://docs.obsidian.md/Plugins/User+interface/Commands
-   Settings: https://docs.obsidian.md/Plugins/User+interface/Settings
-   Vault: https://docs.obsidian.md/Plugins/Vault
-   Plugin class: https://docs.obsidian.md/Reference/TypeScript+API/Plugin
-   PluginSettingTab class: https://docs.obsidian.md/Reference/TypeScript+API/PluginSettingTab
-   Vault class: https://docs.obsidian.md/Reference/TypeScript+API/Vault
-   Manifest: https://docs.obsidian.md/Reference/Manifest
-   Versions: https://docs.obsidian.md/Reference/Versions
-   Submission requirements: https://docs.obsidian.md/Plugins/Releasing/Submission+requirements+for+plugins
-   Plugin guidelines: https://docs.obsidian.md/Plugins/Releasing/Plugin+guidelines
-   Developer policies: https://docs.obsidian.md/Developer+policies
-   Obsidian CLI (official): https://obsidian.md/help/cli
-   Obsidian CLI source doc: https://github.com/obsidianmd/obsidian-help/blob/main/en/Extending%20Obsidian/Obsidian%20CLI.md
-   Obsidian API typings: https://github.com/obsidianmd/obsidian-api
-   Sample plugin: https://github.com/obsidianmd/obsidian-sample-plugin

## 查语法 / 查函数用法（必须按顺序执行）

### Step 1：把查询写成“符号 + 场景 + 约束”

模板：

```text
我要在 <场景> 中使用 <符号>，需要确认：签名、参数含义、可用回调、平台限制、常见误用。
```

### Step 2：先查官方文档页（语义）

搜索模板：

```text
site:docs.obsidian.md "Plugins/User+interface/Commands" addCommand
site:docs.obsidian.md "Reference/TypeScript+API/PluginSettingTab"
site:docs.obsidian.md "Plugins/Vault" process modify getAbstractFileByPath
```

### Step 3：再查 TypeScript API / `obsidian.d.ts`（签名）

关键检索词：

```text
addCommand(command: Command)
class PluginSettingTab extends SettingTab
Vault.process(file, fn)
getAbstractFileByPath(path)
normalizePath(path)
```

### Step 4：用官方 sample + 成熟插件验证写法（实践）

优先顺序：

1. `obsidianmd/obsidian-sample-plugin`
2. `Vinzent03/obsidian-git`
3. `blacksmithgu/obsidian-dataview`
4. `obsidian-tasks-group/obsidian-tasks`

GitHub 代码搜索模板：

```text
repo:obsidianmd/obsidian-sample-plugin "this.addCommand({"
repo:obsidianmd/obsidian-sample-plugin "extends PluginSettingTab"
repo:Vinzent03/obsidian-git "this.registerEvent("
repo:blacksmithgu/obsidian-dataview "Vault" "registerEvent"
```

### Step 5：落地当前仓库前，输出“决策说明”

至少包含：

-   为什么选这个 API（而不是替代 API）
-   平台兼容性影响
-   可能的反模式与规避方式
-   验证方法（构建、类型检查、手工验证路径）

## 函数速查示例（可直接复制）

### 1) `addCommand` 怎么查

-   文档入口：`Plugins/User interface/Commands`
-   签名入口：`Reference/TypeScript API/Plugin`
-   搜索模板：

```text
site:docs.obsidian.md "Commands" "addCommand"
site:docs.obsidian.md "TypeScript+API/Plugin" "addCommand"
repo:obsidianmd/obsidian-sample-plugin "this.addCommand({"
```

### 2) `PluginSettingTab` 怎么查

-   文档入口：`Plugins/User interface/Settings`
-   签名入口：`Reference/TypeScript API/PluginSettingTab`
-   搜索模板：

```text
site:docs.obsidian.md "User+interface/Settings" "PluginSettingTab"
site:docs.obsidian.md "TypeScript+API/PluginSettingTab"
repo:obsidianmd/obsidian-sample-plugin "extends PluginSettingTab"
```

### 3) `Vault` / 路径 API 怎么查

-   文档入口：`Plugins/Vault`
-   签名入口：`Reference/TypeScript API/Vault`
-   关键函数：`getAbstractFileByPath`、`process`、`read`、`modify`、`normalizePath`
-   搜索模板：

```text
site:docs.obsidian.md "Plugins/Vault" "getAbstractFileByPath"
site:docs.obsidian.md "TypeScript+API/Vault" "process"
repo:obsidianmd/obsidian-api "normalizePath(path: string)"
```

### 4) 网络与平台函数怎么查

-   网络：`requestUrl`
-   平台：`Platform.isDesktopApp / isMobile / isIosApp / isAndroidApp`

```text
site:docs.obsidian.md "requestUrl"
site:docs.obsidian.md "Mobile development" "Platform"
repo:obsidianmd/obsidian-api "interface Platform"
```

## Obsidian CLI（dev/排错）工作流

> 适用前提：你本地已安装并启用 Obsidian CLI（1.12.4+），且 Obsidian 桌面端正在运行。

### Step 1：先做 CLI 连通性检查

```text
obsidian version
obsidian help
```

若失败，优先检查安装器版本与 PATH，再继续调试。

### Step 2：固定参数约定（避免多 vault 误操作）

-   在多 vault 场景下，`vault=<name|id>` 必须放在命令后的首个参数。
-   对插件相关命令统一显式传 `id=<plugin-id>`，不要用位置参数。

模板：

```text
obsidian vault="DevVault" plugin:reload id=my-plugin
```

### Step 3：日常开发闭环（推荐）

```text
# terminal 1：持续编译（本仓库现状）
npm run dev

# terminal 2：CLI 触发重载 + 错误检查
obsidian vault="DevVault" plugin:reload id=my-plugin
obsidian vault="DevVault" dev:errors
obsidian vault="DevVault" dev:console level=error
```

说明：本仓库主编译链路仍是 `npm run dev`（esbuild watch）；CLI 负责“触发/诊断”层。

### Step 4：UI/状态诊断闭环（按需）

```text
obsidian vault="DevVault" dev:screenshot path=after-reload.png
obsidian vault="DevVault" dev:dom selector=".workspace-leaf" text
obsidian vault="DevVault" dev:css selector=".workspace-leaf" prop=background-color
obsidian vault="DevVault" eval code="app.vault.getFiles().length"
```

### Step 5：异常恢复闭环（出现“鬼问题”时）

```text
obsidian vault="DevVault" dev:errors clear
obsidian vault="DevVault" dev:console clear
obsidian vault="DevVault" plugin:disable id=my-plugin filter=community
obsidian vault="DevVault" plugins:restrict on
obsidian vault="DevVault" reload
```

必要时再执行：

```text
obsidian vault="DevVault" restart
```

### Step 6：与本仓库内置调试能力联动

-   插件设置页开启 `Debug mode`。
-   按目标 IDE 执行对应的 `Test <IDE> connection`，检查外部 IDE 命令可达性。
-   打开 Obsidian 开发者控制台（`Cmd/Ctrl + Shift + I`）核对日志与命令参数。

## 设计优秀 Obsidian 插件的核心范式

### 1) 生命周期与职责分层

-   `onload()` 只做初始化与注册：加载设置、注册命令/事件/设置页。
-   重任务延后到用户触发或 layout ready 后执行，避免拖慢启动。
-   把业务逻辑下沉到独立模块，不让 `main.ts` 成为“巨型 God file”。

### 2) 资源管理（防泄漏）

-   事件一律通过 `registerEvent`。
-   DOM 事件一律通过 `registerDomEvent`。
-   定时器一律通过 `registerInterval`。
-   保证插件禁用后不会残留监听器或轮询任务。

### 3) 命令设计

-   命令名使用句式短语，明确动作。
-   命令 ID 保持稳定、简洁，不重复插件 ID。
-   默认不配置热键（由用户自行绑定）。
-   需要编辑器上下文时优先 `editorCallback` / `editorCheckCallback`。

### 4) 设置系统

-   `DEFAULT_SETTINGS` + `loadData()` 合并，避免直接修改默认对象。
-   设置项修改后即时 `saveData()`，并在 UI 给用户明确反馈。
-   设置页分组要清晰，避免“万能设置页”堆砌。

### 5) 文件与路径 API 选择

-   活跃编辑场景优先 Editor API，不直接改磁盘。
-   后台批处理优先 `Vault.process()`（原子读改写）。
-   路径使用 `normalizePath`，并优先 Vault API 而不是直接 adapter。
-   仅在确有必要（如 dotfile/底层能力）时使用 adapter。

### 6) 跨平台与兼容性

-   平台判断使用 `Platform` API，不用 `navigator` 猜测。
-   避免 iOS 低版本不兼容能力（如 regex lookbehind）。
-   若依赖 Node/Electron API，必须在 manifest 中标记 `isDesktopOnly: true`。

### 7) 安全与稳定性

-   网络请求优先 `requestUrl`，避免直接 `fetch` 的 CORS 限制问题。
-   避免 `innerHTML/outerHTML` 处理不可信内容，优先 DOM helper。
-   用户可见错误用 `Notice`，技术细节进 debug log。

### 8) 性能与体验

-   避免在 `onload/onunload` 打印无意义日志。
-   对高频事件使用 debounce/throttle。
-   只在必要时触发全量扫描或重渲染。

### 9) 发布与提交规范

-   `manifest.json` 字段必须完整且语义正确。
-   仅当 `minAppVersion` 变化时更新 `versions.json` 映射。
-   Git tag 必须与 `manifest.version` 一致。
-   Release 资产至少包含：`main.js`、`manifest.json`、`styles.css`（如有样式）。
-   提交到 `obsidian-releases` 前，核对 `community-plugins.json` 的 `id/name/author/description/repo`。

### 10) 代码质量基线（建议）

-   建议启用 `eslint-plugin-obsidianmd` 作为提交前规则集。
-   保持“零类型错误、零构建错误、零格式错误”的发布门禁。
-   对可疑实现优先做“可读性 > 炫技写法”的重构。

## 项目级补充（open-in-cursor 仓库）

-   本仓库明确不提供默认热键。
-   版本链路以 `package.json -> version-bump.mjs -> manifest.json + versions.json` 为准。
-   CI 质量门：lint / prettier --check / tsc / build。
-   `release-patch.sh` 有副作用（add/commit/tag/push），必须在干净工作区运行。
-   文档与代码冲突时，以代码与 workflow 为准，再回写文档。

## 输出契约（使用本 skill 时）

默认输出结构：

1. **方案概览**：需求与边界。
2. **API 选型表**：用哪个 API、为什么、替代方案为何不用。
3. **实现步骤**：按文件与函数级别给出改动点。
4. **风险与回退**：兼容性/性能/发布风险。
5. **验证清单**：至少包含 typecheck/build/关键手工路径。

## 禁止事项

-   不要用过时博客替代官方文档作为最终依据。
-   不要在命令 ID / 名称中重复插件名或“command”字样。
-   不要把发布流程建立在“手动记忆步骤”上，必须脚本化/工作流化。
-   不要把 desktop-only 能力悄悄用在移动端插件。
-   不要跳过提交前兼容性与可发布性检查。
-   不要在 CLI 示例里混用不带键名的缩写参数；优先 `id=` / `path=` / `code=` 形式。

## 自检清单

-   [ ] 我是否先查了官方指南，再核对 TypeScript API / d.ts？
-   [ ] 命令、设置、事件注册是否符合生命周期职责分配？
-   [ ] 是否避免了默认热键与命令命名反模式？
-   [ ] 文件修改是否使用了正确的 API（Editor / Vault / adapter）？
-   [ ] 是否覆盖平台兼容性与安全性约束？
-   [ ] manifest / versions / release 资产是否一致？
-   [ ] 构建与检查是否可复现并通过？
-   [ ] 若启用 CLI 调试，是否使用 `vault=` 首参并完成 `plugin:reload + dev:errors` 基线闭环？
