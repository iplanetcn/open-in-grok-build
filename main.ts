import {
	App,
	Command,
	Editor,
	Hotkey,
	MarkdownFileInfo,
	MarkdownView,
	Modifier,
	Notice,
	Plugin,
	PluginSettingTab,
	Setting,
	TFile,
	setIcon,
} from "obsidian";
import { execFile, ExecException } from "child_process";
import { platform } from "os";
import { join } from "path";

const COMMAND_ID = "open-in-grok-build";
const COMMAND_NAME = "Open in Grok Build";
const DEFAULT_HOTKEY = "Mod+Shift+G";

const MODIFIER_ALIASES: Record<string, Modifier> = {
	mod: "Mod",
	ctrl: "Ctrl",
	control: "Ctrl",
	meta: "Meta",
	cmd: "Meta",
	command: "Meta",
	win: "Meta",
	super: "Meta",
	shift: "Shift",
	alt: "Alt",
	option: "Alt",
	opt: "Alt",
};

function parseHotkey(hotkeyStr: string): Hotkey | null {
	const trimmed = hotkeyStr.trim();
	if (!trimmed) {
		return null;
	}

	const parts = trimmed
		.split("+")
		.map((part) => part.trim())
		.filter((part) => part.length > 0);

	if (parts.length < 2) {
		return null;
	}

	const keyPart = parts[parts.length - 1];
	const modifierParts = parts.slice(0, -1);
	const modifiers: Modifier[] = [];

	for (const modPart of modifierParts) {
		const mapped = MODIFIER_ALIASES[modPart.toLowerCase()];
		if (!mapped) {
			return null;
		}
		if (!modifiers.includes(mapped)) {
			modifiers.push(mapped);
		}
	}

	if (modifiers.length === 0 || !keyPart) {
		return null;
	}

	if (MODIFIER_ALIASES[keyPart.toLowerCase()]) {
		return null;
	}

	const normalizedKey =
		keyPart.length === 1 ? keyPart.toLowerCase() : keyPart;

	return {
		modifiers,
		key: normalizedKey,
	};
}

function formatModifier(modifier: Modifier): string {
	if (modifier === "Mod") {
		return platform() === "darwin" ? "Command" : "Ctrl";
	}
	if (modifier === "Meta") {
		return platform() === "darwin" ? "Command" : "Meta";
	}
	return modifier;
}

function formatHotkey(hotkey: Hotkey): string {
	const displayKey =
		hotkey.key.length === 1 ? hotkey.key.toUpperCase() : hotkey.key;
	return [...hotkey.modifiers.map(formatModifier), displayKey].join("+");
}

interface OpenInGrokBuildSettings {
	grokBuildCommand: string;
	openCurrentVault: boolean;
	showRibbonIcon: boolean;
	ribbonIcon: string;
	enableNotifications: boolean;
	hotkey: string;
	debugMode: boolean;
}

type StoredSettings = Partial<OpenInGrokBuildSettings> & {
	ideCommands?: unknown;
};

const DEFAULT_SETTINGS: OpenInGrokBuildSettings = {
	grokBuildCommand: "grok-build",
	openCurrentVault: false,
	showRibbonIcon: true,
	ribbonIcon: "code",
	enableNotifications: true,
	hotkey: DEFAULT_HOTKEY,
	debugMode: false,
};

export default class OpenInGrokBuildPlugin extends Plugin {
	settings: OpenInGrokBuildSettings = { ...DEFAULT_SETTINGS };
	ribbonIconEl: HTMLElement | null = null;

	async onload() {
		await this.loadSettings();

		// Always attempt to auto-detect Grok Build command on load
		await this.autoDetectGrokBuildCommand();

		this.registerOpenCommand();
		this.refreshRibbonIcon();

		// Add settings tab
		this.addSettingTab(new OpenInGrokBuildSettingTab(this.app, this));

		// Show load message
		if (this.settings.enableNotifications) {
			new Notice("Open in Grok Build plugin loaded");
		}
	}

	onunload() {
		this.ribbonIconEl?.remove();
		this.ribbonIconEl = null;

		if (this.settings.enableNotifications) {
			new Notice("Open in Grok Build plugin unloaded");
		}
	}

	registerOpenCommand() {
		if (typeof this.removeCommand === "function") {
			this.removeCommand(COMMAND_ID);
		}

		const parsedHotkey = parseHotkey(this.settings.hotkey);
		const command: Command = {
			id: COMMAND_ID,
			name: COMMAND_NAME,
			checkCallback: (checking: boolean) => {
				const activeFile = this.app.workspace.getActiveFile();
				if (!activeFile) {
					return false;
				}
				if (!checking) {
					void this.openActiveFileInGrokBuild();
				}
				return true;
			},
		};

		if (parsedHotkey) {
			command.hotkeys = [parsedHotkey];
		}

		this.addCommand(command);
	}

	refreshRibbonIcon() {
		this.ribbonIconEl?.remove();
		this.ribbonIconEl = null;

		if (!this.settings.showRibbonIcon) {
			return;
		}

		const iconName =
			this.settings.ribbonIcon.trim() || DEFAULT_SETTINGS.ribbonIcon;
		const parsedHotkey = parseHotkey(this.settings.hotkey);
		const tooltip = parsedHotkey
			? `${COMMAND_NAME} (${formatHotkey(parsedHotkey)})`
			: COMMAND_NAME;

		this.ribbonIconEl = this.addRibbonIcon(iconName, tooltip, () => {
			void this.openActiveFileInGrokBuild();
		});
	}

	async openActiveFileInGrokBuild() {
		const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (activeView) {
			await this.openInGrokBuild(activeView.editor, activeView);
			return;
		}

		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) {
			new Notice("No active file found");
			return;
		}

		await this.openFileInGrokBuild(activeFile);
	}

	async openInGrokBuild(
		editor: Editor,
		view: MarkdownView | MarkdownFileInfo,
	) {
		void view;
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) {
			new Notice("No active file found");
			return;
		}

		// Get cursor position
		const cursor = editor.getCursor();
		const lineNumber = cursor.line + 1; // Convert to 1-based index
		const columnNumber = cursor.ch + 1; // Convert to 1-based index

		await this.openFileInGrokBuild(activeFile, lineNumber, columnNumber);
	}

	async openFileInGrokBuild(
		activeFile: TFile,
		lineNumber?: number,
		columnNumber?: number,
	) {
		try {
			const command = this.getGrokBuildCommand();
			if (!command) {
				new Notice(
					"Grok Build command is empty. Please configure it in settings.",
				);
				return;
			}

			// Get full file path using Obsidian's official API
			const adapter = this.app.vault.adapter;
			const vaultPath = adapter.getBasePath?.() || "";
			const filePath = vaultPath
				? join(vaultPath, activeFile.path)
				: activeFile.path;

			const hasPosition =
				typeof lineNumber === "number" &&
				typeof columnNumber === "number";

			// Debug file path information
			if (this.settings.debugMode) {
				console.log("Active file:", activeFile.path);
				console.log("Full file path:", filePath);
				if (hasPosition) {
					console.log(
						"Line:Column:",
						`${lineNumber}:${columnNumber}`,
					);
				}
			}

			// execFile passes arguments literally (no shell parsing),
			// so path values must not be manually wrapped with quotes.
			const targetFile = hasPosition
				? `${filePath}:${lineNumber}:${columnNumber}`
				: filePath;
			const args =
				this.settings.openCurrentVault && vaultPath
					? [vaultPath, "--goto", targetFile]
					: ["--goto", targetFile];

			// Debug logging
			if (this.settings.debugMode) {
				console.log(
					"Open in Grok Build command:",
					command,
					args.join(" "),
				);
			}

			// Execute command using execFile for better performance and security
			execFile(
				command,
				args,
				(
					error: ExecException | null,
					stdout: string,
					stderr: string,
				) => {
					if (error) {
						console.error(
							"Error opening file in Grok Build:",
							error,
						);
						new Notice(
							`Failed to open in Grok Build: ${error.message}`,
						);
						return;
					}

					if (this.settings.debugMode) {
						console.log("Grok Build execution stdout:", stdout);
						console.log("Grok Build execution stderr:", stderr);
					}

					if (this.settings.enableNotifications) {
						const positionInfo = hasPosition
							? ` (${lineNumber}:${columnNumber})`
							: "";
						new Notice(
							`Opened in Grok Build: ${activeFile.name}${positionInfo}`,
						);
					}
				},
			);
		} catch (e: unknown) {
			const error = e as Error;
			console.error("Error in openInGrokBuild:", error);
			new Notice(`Error: ${error.message}`);
		}
	}

	getGrokBuildCommand(): string {
		return this.settings.grokBuildCommand.trim();
	}

	async loadSettings() {
		const loadedData = ((await this.loadData()) ?? {}) as StoredSettings;
		let grokBuildCommand =
			typeof loadedData.grokBuildCommand === "string"
				? loadedData.grokBuildCommand
				: DEFAULT_SETTINGS.grokBuildCommand;
		let migrationApplied = false;

		if (
			loadedData.ideCommands &&
			typeof loadedData.ideCommands === "object"
		) {
			const legacyCommand = (
				loadedData.ideCommands as Record<string, unknown>
			)["grok-build"];
			if (
				typeof legacyCommand === "string" &&
				legacyCommand.trim().length > 0 &&
				grokBuildCommand === DEFAULT_SETTINGS.grokBuildCommand
			) {
				grokBuildCommand = legacyCommand.trim();
			}
			migrationApplied = true;
		}

		this.settings = {
			grokBuildCommand,
			openCurrentVault:
				typeof loadedData.openCurrentVault === "boolean"
					? loadedData.openCurrentVault
					: DEFAULT_SETTINGS.openCurrentVault,
			showRibbonIcon:
				typeof loadedData.showRibbonIcon === "boolean"
					? loadedData.showRibbonIcon
					: DEFAULT_SETTINGS.showRibbonIcon,
			ribbonIcon:
				typeof loadedData.ribbonIcon === "string" &&
				loadedData.ribbonIcon.trim().length > 0
					? loadedData.ribbonIcon.trim()
					: DEFAULT_SETTINGS.ribbonIcon,
			enableNotifications:
				typeof loadedData.enableNotifications === "boolean"
					? loadedData.enableNotifications
					: DEFAULT_SETTINGS.enableNotifications,
			hotkey:
				typeof loadedData.hotkey === "string"
					? loadedData.hotkey
					: DEFAULT_SETTINGS.hotkey,
			debugMode:
				typeof loadedData.debugMode === "boolean"
					? loadedData.debugMode
					: DEFAULT_SETTINGS.debugMode,
		};

		if (migrationApplied) {
			await this.saveSettings();
		}
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	async checkCommandAvailability(command: string): Promise<boolean> {
		const trimmedCommand = command.trim();
		if (!trimmedCommand) {
			return false;
		}

		return new Promise((resolve) => {
			execFile(
				trimmedCommand,
				["--version"],
				(error: ExecException | null) => {
					resolve(!error);
				},
			);
		});
	}

	// Check if Grok Build is available
	async checkGrokBuildAvailability(): Promise<boolean> {
		const command = this.getGrokBuildCommand();
		return this.checkCommandAvailability(command);
	}

	// Auto-detect Grok Build command
	async autoDetectGrokBuildCommand(): Promise<void> {
		const currentCommand = this.getGrokBuildCommand();
		if (currentCommand !== DEFAULT_SETTINGS.grokBuildCommand) {
			return;
		}

		const platformCommand = this.getPlatformSpecificCommand();
		if (!platformCommand || platformCommand === currentCommand) {
			return;
		}

		const isAvailable =
			await this.checkCommandAvailability(platformCommand);
		if (!isAvailable) {
			return;
		}

		this.settings.grokBuildCommand = platformCommand;
		await this.saveSettings();

		if (this.settings.debugMode) {
			console.log("Auto-detected Grok Build command:", platformCommand);
		}
	}

	// Get platform-specific command
	getPlatformSpecificCommand(): string | null {
		switch (platform()) {
			case "win32":
				return "grok-build";
			case "darwin":
				return "/Applications/Grok Build.app/Contents/Resources/app/bin/grok-build";
			case "linux":
				return "grok-build";
			default:
				if (this.settings.debugMode) {
					console.log("Unsupported platform:", platform());
				}
				return null;
		}
	}
}

class OpenInGrokBuildSettingTab extends PluginSettingTab {
	plugin: OpenInGrokBuildPlugin;

	constructor(app: App, plugin: OpenInGrokBuildPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		// Command Section
		new Setting(containerEl).setName("Command").setHeading();

		new Setting(containerEl)
			.setName("Grok Build command")
			.setDesc(
				'The command to run Grok Build (e.g., "grok-build" or full path)',
			)
			.addText((text) =>
				text
					.setPlaceholder("grok-build")
					.setValue(this.plugin.settings.grokBuildCommand)
					.onChange(async (value) => {
						this.plugin.settings.grokBuildCommand = value.trim();
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Open current vault")
			.setDesc(
				"Open the current vault folder and the current file in the same Grok Build window",
			)
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.openCurrentVault)
					.onChange(async (value) => {
						this.plugin.settings.openCurrentVault = value;
						await this.plugin.saveSettings();
					}),
			);

		// Ribbon & Shortcut Section
		new Setting(containerEl).setName("Ribbon & Shortcut").setHeading();

		new Setting(containerEl)
			.setName("Show ribbon icon")
			.setDesc(
				"Show a shortcut button in the left ribbon to open the current file in Grok Build",
			)
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.showRibbonIcon)
					.onChange(async (value) => {
						this.plugin.settings.showRibbonIcon = value;
						await this.plugin.saveSettings();
						this.plugin.refreshRibbonIcon();
					}),
			);

		const ribbonIconSetting = new Setting(containerEl)
			.setName("Ribbon icon")
			.setDesc(
				'Lucide icon name for the ribbon shortcut (e.g., "code", "terminal", "external-link")',
			);

		const iconPreviewEl = ribbonIconSetting.controlEl.createSpan({
			cls: "open-in-grok-build-icon-preview",
		});
		const updateIconPreview = (iconName: string) => {
			iconPreviewEl.empty();
			setIcon(
				iconPreviewEl,
				iconName.trim() || DEFAULT_SETTINGS.ribbonIcon,
			);
		};
		updateIconPreview(this.plugin.settings.ribbonIcon);

		ribbonIconSetting.addText((text) =>
			text
				.setPlaceholder(DEFAULT_SETTINGS.ribbonIcon)
				.setValue(this.plugin.settings.ribbonIcon)
				.onChange(async (value) => {
					const trimmed = value.trim();
					this.plugin.settings.ribbonIcon =
						trimmed || DEFAULT_SETTINGS.ribbonIcon;
					updateIconPreview(this.plugin.settings.ribbonIcon);
					await this.plugin.saveSettings();
					this.plugin.refreshRibbonIcon();
				}),
		);

		const hotkeySetting = new Setting(containerEl)
			.setName("Shortcut hotkey")
			.setDesc(
				'Keyboard shortcut for "Open in Grok Build" (default: Command+Shift+G on macOS, Ctrl+Shift+G on other platforms via "Mod+Shift+G"). Leave empty to disable or configure in Obsidian Hotkeys.',
			);

		const hotkeyStatusEl = hotkeySetting.descEl.createDiv({
			cls: "open-in-grok-build-hotkey-status",
		});

		const updateHotkeyStatus = (rawValue: string) => {
			hotkeyStatusEl.removeClass("is-valid", "is-invalid");
			const trimmed = rawValue.trim();
			if (!trimmed) {
				hotkeyStatusEl.setText("");
				return;
			}
			const parsed = parseHotkey(trimmed);
			if (parsed) {
				hotkeyStatusEl.addClass("is-valid");
				hotkeyStatusEl.setText(
					`Active shortcut: ${formatHotkey(parsed)}`,
				);
			} else {
				hotkeyStatusEl.addClass("is-invalid");
				hotkeyStatusEl.setText(
					"Invalid format. Use modifiers + key, e.g. Mod+Shift+G",
				);
			}
		};
		updateHotkeyStatus(this.plugin.settings.hotkey);

		hotkeySetting.addText((text) =>
			text
				.setPlaceholder("Mod+Shift+G")
				.setValue(this.plugin.settings.hotkey)
				.onChange(async (value) => {
					const trimmed = value.trim();
					this.plugin.settings.hotkey = trimmed;
					updateHotkeyStatus(trimmed);
					await this.plugin.saveSettings();
					if (!trimmed || parseHotkey(trimmed)) {
						this.plugin.registerOpenCommand();
						this.plugin.refreshRibbonIcon();
					}
				}),
		);

		// User Interface Section
		new Setting(containerEl).setName("User Interface").setHeading();

		new Setting(containerEl)
			.setName("Enable notifications")
			.setDesc("Show notifications when opening files in Grok Build")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableNotifications)
					.onChange(async (value) => {
						this.plugin.settings.enableNotifications = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Debug mode")
			.setDesc("Enable debug logging for troubleshooting")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.debugMode)
					.onChange(async (value) => {
						this.plugin.settings.debugMode = value;
						await this.plugin.saveSettings();
					}),
			);

		// Testing Section
		new Setting(containerEl).setName("Testing").setHeading();

		new Setting(containerEl)
			.setName("Test Grok Build connection")
			.setDesc("Test if Grok Build is available and working")
			.addButton((button) =>
				button
					.setButtonText("Test Connection")
					.setCta()
					.onClick(async () => {
						const isAvailable =
							await this.plugin.checkGrokBuildAvailability();
						if (isAvailable) {
							new Notice("✅ Grok Build is available!");
						} else {
							new Notice(
								"❌ Grok Build not found. Please check your command in settings.",
							);
						}
					}),
			);

		// Usage Information Section
		new Setting(containerEl).setName("Usage").setHeading();

		const usageDiv = containerEl.createEl("div", {
			cls: "open-in-grok-build-usage",
		});
		usageDiv.createEl("p", {
			text: 'Use the ribbon shortcut button or the command palette: "Open in Grok Build".',
		});
		usageDiv.createEl("p", {
			text: "You can configure a shortcut above or customize it in Obsidian's Hotkeys settings.",
		});
		usageDiv.createEl("p", {
			text: "Default shortcut: Command+Shift+G on macOS, Ctrl+Shift+G on other platforms. Clear the shortcut above if you want to disable it.",
		});
	}
}
