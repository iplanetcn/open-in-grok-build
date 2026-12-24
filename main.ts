import {
	App,
	Editor,
	MarkdownFileInfo,
	MarkdownView,
	Notice,
	Plugin,
	PluginSettingTab,
	Setting,
} from "obsidian";
import { execFile, ExecException } from "child_process";
import { platform } from "os";
import { join } from "path";

type IDEType = "grok-build" | "vscode";

const IDE_TYPES: IDEType[] = ["grok-build", "vscode"];

const IDE_COMMAND_META: Record<
	IDEType,
	{
		displayName: string;
		commandId: string;
		commandName: string;
		placeholder: string;
	}
> = {
	"grok-build": {
		displayName: "Grok Build",
		commandId: "open-in-grok-build",
		commandName: "Open in Grok Build",
		placeholder: "grok-build",
	},
	vscode: {
		displayName: "VSCode",
		commandId: "open-in-vscode",
		commandName: "Open in VSCode",
		placeholder: "code",
	},
};

type IDECommandMap = Record<IDEType, string>;

interface OpenInGrokBuildSettings {
	ideCommands: IDECommandMap;
	enableNotifications: boolean;
	hotkey: string;
	debugMode: boolean;
}

type StoredSettings = Partial<OpenInGrokBuildSettings> & {
	grokBuildCommand?: unknown;
	ideCommands?: unknown;
};

const DEFAULT_SETTINGS: OpenInGrokBuildSettings = {
	ideCommands: {
		"grok-build": "grok-build",
		vscode: "code",
	},
	enableNotifications: true,
	hotkey: "",
	debugMode: false,
};

export default class OpenInGrokBuildPlugin extends Plugin {
	settings: OpenInGrokBuildSettings = {
		...DEFAULT_SETTINGS,
		ideCommands: { ...DEFAULT_SETTINGS.ideCommands },
	};

	async onload() {
		await this.loadSettings();

		// Always attempt to auto-detect IDE commands on load
		await this.autoDetectIDECommands();

		for (const ideType of IDE_TYPES) {
			const ideMeta = IDE_COMMAND_META[ideType];
			this.addCommand({
				id: ideMeta.commandId,
				name: ideMeta.commandName,
				editorCallback: (
					editor: Editor,
					view: MarkdownView | MarkdownFileInfo,
				) => {
					this.openInIDE(ideType, editor, view);
				},
			});
		}

		// Add settings tab
		this.addSettingTab(new OpenInGrokBuildSettingTab(this.app, this));

		// Show load message
		if (this.settings.enableNotifications) {
			new Notice("Open in Grok Build plugin loaded");
		}
	}

	onunload() {
		if (this.settings.enableNotifications) {
			new Notice("Open in Grok Build plugin unloaded");
		}
	}

	async openInGrokBuild(
		editor: Editor,
		view: MarkdownView | MarkdownFileInfo,
	) {
		await this.openInIDE("grok-build", editor, view);
	}

	async openInIDE(
		ideType: IDEType,
		editor: Editor,
		view: MarkdownView | MarkdownFileInfo,
	) {
		void view;
		try {
			const ideMeta = IDE_COMMAND_META[ideType];
			const command = this.getIDECommand(ideType);
			if (!command) {
				new Notice(
					`${ideMeta.displayName} command is empty. Please configure it in settings.`,
				);
				return;
			}

			// Get current active file
			const activeFile = this.app.workspace.getActiveFile();
			if (!activeFile) {
				new Notice("No active file found");
				return;
			}

			// Get cursor position
			const cursor = editor.getCursor();
			const lineNumber = cursor.line + 1; // Convert to 1-based index
			const columnNumber = cursor.ch + 1; // Convert to 1-based index

			// Get full file path using Obsidian's official API
			const adapter = this.app.vault.adapter;
			const vaultPath = adapter.getBasePath?.() || "";
			const filePath = vaultPath
				? join(vaultPath, activeFile.path)
				: activeFile.path;

			// Debug file path information
			if (this.settings.debugMode) {
				console.log("Active file:", activeFile.path);
				console.log("Full file path:", filePath);
				console.log("Line:Column:", `${lineNumber}:${columnNumber}`);
			}

			// execFile passes arguments literally (no shell parsing),
			// so path values must not be manually wrapped with quotes.
			const args = [
				"--goto",
				`${filePath}:${lineNumber}:${columnNumber}`,
			];

			// Debug logging
			if (this.settings.debugMode) {
				console.log(
					`Open in ${ideMeta.displayName} command:`,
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
							`Error opening file in ${ideMeta.displayName}:`,
							error,
						);
						new Notice(
							`Failed to open in ${ideMeta.displayName}: ${error.message}`,
						);
						return;
					}

					if (this.settings.debugMode) {
						console.log(
							`${ideMeta.displayName} execution stdout:`,
							stdout,
						);
						console.log(
							`${ideMeta.displayName} execution stderr:`,
							stderr,
						);
					}

					if (this.settings.enableNotifications) {
						const positionInfo = ` (${lineNumber}:${columnNumber})`;
						new Notice(
							`Opened in ${ideMeta.displayName}: ${activeFile.name}${positionInfo}`,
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

	getIDECommand(ideType: IDEType): string {
		return this.settings.ideCommands[ideType].trim();
	}

	parseIDECommands(rawCommands: unknown): IDECommandMap {
		const commands: IDECommandMap = {
			...DEFAULT_SETTINGS.ideCommands,
		};

		if (!rawCommands || typeof rawCommands !== "object") {
			return commands;
		}

		const rawCommandMap = rawCommands as Record<string, unknown>;
		for (const ideType of IDE_TYPES) {
			const rawValue = rawCommandMap[ideType];
			if (typeof rawValue === "string") {
				commands[ideType] = rawValue;
			}
		}

		return commands;
	}

	async loadSettings() {
		const loadedData = ((await this.loadData()) ?? {}) as StoredSettings;
		const ideCommands = this.parseIDECommands(loadedData.ideCommands);
		let migrationApplied = false;

		if (
			typeof loadedData.grokBuildCommand === "string" &&
			loadedData.grokBuildCommand.trim().length > 0 &&
			ideCommands["grok-build"] ===
				DEFAULT_SETTINGS.ideCommands["grok-build"]
		) {
			ideCommands["grok-build"] = loadedData.grokBuildCommand.trim();
			migrationApplied = true;
		}

		this.settings = Object.assign({}, DEFAULT_SETTINGS, loadedData, {
			ideCommands,
		});

		if (
			migrationApplied ||
			typeof loadedData.ideCommands !== "object" ||
			loadedData.ideCommands === null
		) {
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

	// Check if IDE is available
	async checkIDEAvailability(ideType: IDEType): Promise<boolean> {
		const command = this.getIDECommand(ideType);
		return this.checkCommandAvailability(command);
	}

	// Auto-detect IDE commands
	async autoDetectIDECommands(): Promise<void> {
		let shouldSave = false;

		for (const ideType of IDE_TYPES) {
			const currentCommand = this.settings.ideCommands[ideType].trim();
			const defaultCommand = DEFAULT_SETTINGS.ideCommands[ideType];
			if (currentCommand !== defaultCommand) {
				continue;
			}

			const platformCommand = this.getPlatformSpecificCommand(ideType);
			if (!platformCommand || platformCommand === currentCommand) {
				continue;
			}

			const isAvailable =
				await this.checkCommandAvailability(platformCommand);
			if (!isAvailable) {
				continue;
			}

			this.settings.ideCommands[ideType] = platformCommand;
			shouldSave = true;

			if (this.settings.debugMode) {
				console.log(
					`Auto-detected ${IDE_COMMAND_META[ideType].displayName} command:`,
					platformCommand,
				);
			}
		}

		if (shouldSave) {
			await this.saveSettings();
		}
	}

	// Get platform-specific command
	getPlatformSpecificCommand(ideType: IDEType): string | null {
		switch (platform()) {
			case "win32":
				switch (ideType) {
					case "grok-build":
						return "grok-build";
					case "vscode":
						return "code";
				}
				break;
			case "darwin":
				switch (ideType) {
					case "grok-build":
						return "/Applications/Grok Build.app/Contents/Resources/app/bin/grok-build";
					case "vscode":
						return "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code";
				}
				break;
			case "linux":
				switch (ideType) {
					case "grok-build":
						return "grok-build";
					case "vscode":
						return "code";
				}
				break;
			default:
				if (this.settings.debugMode) {
					console.log("Unsupported platform:", platform());
				}
				return null;
		}

		return null;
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

		// IDE Commands Section
		new Setting(containerEl).setName("IDE Commands").setHeading();

		for (const ideType of IDE_TYPES) {
			const ideMeta = IDE_COMMAND_META[ideType];
			new Setting(containerEl)
				.setName(`${ideMeta.displayName} command`)
				.setDesc(
					`The command to run ${ideMeta.displayName} (e.g., "${ideMeta.placeholder}" or full path)`,
				)
				.addText((text) =>
					text
						.setPlaceholder(ideMeta.placeholder)
						.setValue(this.plugin.settings.ideCommands[ideType])
						.onChange(async (value) => {
							this.plugin.settings.ideCommands[ideType] =
								value.trim();
							await this.plugin.saveSettings();
						}),
				);
		}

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

		for (const ideType of IDE_TYPES) {
			const ideMeta = IDE_COMMAND_META[ideType];
			new Setting(containerEl)
				.setName(`Test ${ideMeta.displayName} connection`)
				.setDesc(
					`Test if ${ideMeta.displayName} is available and working`,
				)
				.addButton((button) =>
					button
						.setButtonText("Test Connection")
						.setCta()
						.onClick(async () => {
							const isAvailable =
								await this.plugin.checkIDEAvailability(ideType);
							if (isAvailable) {
								new Notice(
									`✅ ${ideMeta.displayName} is available!`,
								);
							} else {
								new Notice(
									`❌ ${ideMeta.displayName} not found. Please check your command in settings.`,
								);
							}
						}),
				);
		}

		// Usage Information Section
		new Setting(containerEl).setName("Usage").setHeading();

		const usageDiv = containerEl.createEl("div", {
			cls: "open-in-grok-build-usage",
		});
		usageDiv.createEl("p", {
			text: 'Use the command palette: "Open in Grok Build" or "Open in VSCode".',
		});
		usageDiv.createEl("p", {
			text: "You can set different hotkeys for each command in Obsidian's Hotkeys settings.",
		});
		usageDiv.createEl("p", {
			text: "No default hotkey is provided to avoid conflicts with existing configurations.",
		});
	}
}
