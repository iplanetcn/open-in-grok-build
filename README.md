# Open in Grok Build / 在 Grok Build 中打开

[English](#english) | [中文](#中文)

---

## English

### 📖 Description

An Obsidian plugin that opens the current file in multiple IDEs (Grok Build, VSCode) and jumps directly to the current cursor position. It is designed for seamless workflows between Obsidian note-taking and external editors.

### ✨ Features

- **Multi-IDE Commands**: Separate commands for Grok Build and VSCode.
- **Per-IDE Hotkeys**: Assign different hotkeys for each IDE command in Obsidian Hotkeys.
- **Independent Command Paths**: Configure executable command/path for each IDE.
- **Cross-Platform**: Works on Windows, macOS, and Linux

Use Command Palette entries `Open in Grok Build` and `Open in VSCode`.
You can assign different hotkeys for each command in Obsidian's Hotkeys settings.
Note: No default hotkey is provided to avoid conflicts with existing user configurations.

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
- **VSCode Command**: Command/path for VSCode executable
- **Notifications**: Toggle success/error notifications
- **Debug Mode**: Enable for troubleshooting
- **Connection Tests**: Test availability for each IDE separately

#### Commands & Hotkeys

- `Open in Grok Build`
- `Open in VSCode`

Set hotkeys per command in: `Settings -> Hotkeys`.

#### Supported IDEs

You can configure command/path for each IDE:

**Grok Build:**

```
/Applications/Grok Build.app/Contents/Resources/app/bin/grok-build
```

**VSCode:**

```
/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code
```

If available in PATH, you can also use `grok-build` and `code`.

---

## 中文

### 📖 简介

这是一个 Obsidian 插件，可在多个 IDE（Grok Build、VSCode）中打开当前文件，并自动跳转到当前光标位置，适合笔记与外部编辑器协同工作流。

### ✨ 功能特性

- **多 IDE 独立命令**：分别提供 Grok Build / VSCode 打开命令
- **按 IDE 分配快捷键**：可在 Obsidian 热键设置中为每个命令绑定不同快捷键
- **独立命令路径配置**：每个 IDE 可单独配置可执行命令/路径
- **跨平台支持**：支持 Windows、macOS 和 Linux

可通过命令面板使用 `Open in Grok Build` 和 `Open in VSCode`。
可在 Obsidian 热键设置中分别配置每个命令的快捷键。
注意：为避免与现有用户配置冲突，不提供默认快捷键。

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
- **VSCode 命令**：配置 VSCode 可执行命令/路径
- **通知设置**：切换成功/错误通知
- **调试模式**：启用以进行故障排除
- **连接测试**：可分别测试每个 IDE 的可用性

#### 命令与快捷键

- `Open in Grok Build`
- `Open in VSCode`

在 `设置 -> 快捷键` 中按命令分别绑定快捷键。

#### 支持的 IDE

您可以分别为不同 IDE 配置命令/路径：

**Grok Build：**

```
/Applications/Grok Build.app/Contents/Resources/app/bin/grok-build
```

**VSCode：**

```
/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code
```

如果命令已在系统 PATH 中，也可直接使用 `grok-build` 和 `code`。
