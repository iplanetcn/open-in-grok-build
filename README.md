# Open in Grok Build / 在 Grok Build 中打开

[English](#english) | [中文](#中文)

---

## English

### 📖 Description

An Obsidian plugin that opens the current file in Grok Build and jumps directly to the current cursor position. It is designed for seamless workflows between Obsidian note-taking and Grok Build.

### ✨ Features

- **Open in Grok Build**: Dedicated command and ribbon shortcut button to open the current note at the exact cursor line and column.
- **Customizable Ribbon & Hotkey**: Toggle the ribbon icon, choose any Lucide icon name, and customize the keyboard shortcut directly in plugin settings (or Obsidian Hotkeys).
- **Configurable Command Path**: Configure the Grok Build executable command or full path.
- **Cross-Platform**: Works on Windows, macOS, and Linux.

Use the Command Palette entry `Open in Grok Build` or press the default shortcut (`Command+Shift+G` on macOS, `Ctrl+Shift+G` on other platforms).
You can customize or clear the shortcut in plugin settings or in Obsidian's Hotkeys settings.

### 🚀 Installation

#### Method 1: Community Plugin Store (Recommended)

1. Open Obsidian Settings
2. Go to `Community plugins` and disable Safe mode
3. Browse community plugins and search for "Open in Grok Build"
4. Install and enable the plugin

#### Method 2: Manual Installation

1. Download the latest release from [GitHub Releases](https://github.com/awaken233/open-in-grok-build/releases) (ZIP)
2. Extract the files to `VaultFolder/.obsidian/plugins/`
3. Reload Obsidian and enable the plugin in Settings

### ⚙️ Settings

- **Grok Build Command**: Command/path for Grok Build executable
- **Open Current Vault**: Open the current vault folder and the current file in the same Grok Build window
- **Show Ribbon Icon**: Toggle the left-ribbon shortcut button
- **Ribbon Icon**: Customize the Lucide icon name (default: `code`)
- **Shortcut Hotkey**: Keyboard shortcut (default: `Mod+Shift+G`, i.e., `Command+Shift+G` on macOS and `Ctrl+Shift+G` on other platforms; leave empty to disable)
- **Notifications**: Toggle success/error notifications
- **Debug Mode**: Enable for troubleshooting
- **Connection Test**: Test Grok Build availability

#### Command & Hotkey

- `Open in Grok Build` (Default: `Command+Shift+G` on macOS, `Ctrl+Shift+G` on other platforms)

Customize in plugin settings or in `Settings -> Hotkeys`.

#### Default Command Path

**macOS:**

```
/Applications/Grok Build.app/Contents/Resources/app/bin/grok-build
```

If available in PATH, you can also use `grok-build`.

---

## 中文

### 📖 简介

这是一个 Obsidian 插件，可在 Grok Build 中打开当前文件，并自动跳转到当前光标位置，适合笔记与外部编辑器协同工作流。

### ✨ 功能特性

- **在 Grok Build 中打开**：通过命令面板或左侧 Ribbon 快捷按钮打开当前笔记并跳转到精确的光标行列位置
- **自定义 Ribbon 图标与快捷键**：支持在插件设置中开关 Ribbon 按钮、配置 Lucide 图标名称，并可直接自定义快捷键（也可在 Obsidian 热键设置中管理）
- **可配置命令路径**：支持配置 Grok Build 可执行命令或完整路径
- **跨平台支持**：支持 Windows、macOS 和 Linux

可通过命令面板使用 `Open in Grok Build`，或直接使用默认快捷键（macOS 为 `Command+Shift+G`，其他平台为 `Ctrl+Shift+G`）。
可在插件设置或 Obsidian 热键设置中自定义或清空快捷键。

### 🚀 安装方法

#### 方法一：社区插件商店 (推荐)

1. 打开 Obsidian 设置
2. 进入 `第三方插件` 并关闭安全模式
3. 浏览社区插件并搜索 "Open in Grok Build"
4. 安装并启用插件

#### 方法二：手动安装

1. 从 [GitHub Releases](https://github.com/awaken233/open-in-grok-build/releases) 下载最新版本 ZIP
2. 解压文件到 `VaultFolder/.obsidian/plugins/`
3. 重新加载 Obsidian 并在设置中启用该插件

### ⚙️ 设置选项

- **Grok Build 命令**：配置 Grok Build 可执行命令/路径
- **打开当前库（Open current vault）**：在同一个 Grok Build 窗口中同时打开当前库文件夹和当前文件
- **显示 Ribbon 图标（Show ribbon icon）**：切换左侧边栏快捷按钮的显示
- **Ribbon 图标（Ribbon icon）**：自定义 Lucide 图标名称（默认 `code`）
- **快捷键（Shortcut hotkey）**：配置键盘快捷键（默认 `Mod+Shift+G`，即 macOS 为 `Command+Shift+G`，其他平台为 `Ctrl+Shift+G`；留空可禁用）
- **通知设置**：切换成功/错误通知
- **调试模式**：启用以进行故障排除
- **连接测试**：测试 Grok Build 可用性

#### 命令与快捷键

- `Open in Grok Build`（默认：macOS 为 `Command+Shift+G`，其他平台为 `Ctrl+Shift+G`）

可在插件设置或 `设置 -> 快捷键` 中自定义。

#### 默认命令路径

**macOS：**

```
/Applications/Grok Build.app/Contents/Resources/app/bin/grok-build
```

如果命令已在系统 PATH 中，也可直接使用 `grok-build`。
