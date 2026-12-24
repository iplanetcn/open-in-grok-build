import { execFileSync } from "child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	statSync,
} from "fs";
import { homedir } from "os";
import { basename, dirname, join, resolve } from "path";

const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const pluginId = manifest.id;

if (!pluginId) {
	console.error("Error: manifest.json must define id.");
	process.exit(1);
}

function getObsidianVaults() {
	const configPaths = [];
	if (process.env.OBSIDIAN_CONFIG_PATH) {
		configPaths.push(process.env.OBSIDIAN_CONFIG_PATH);
	} else if (process.platform === "darwin") {
		configPaths.push(
			join(
				homedir(),
				"Library",
				"Application Support",
				"obsidian",
				"obsidian.json",
			),
		);
	} else if (process.platform === "win32") {
		const appData =
			process.env.APPDATA || join(homedir(), "AppData", "Roaming");
		configPaths.push(join(appData, "obsidian", "obsidian.json"));
	} else {
		const configHome =
			process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
		configPaths.push(join(configHome, "obsidian", "obsidian.json"));
		configPaths.push(
			join(
				homedir(),
				".var",
				"app",
				"md.obsidian.Obsidian",
				"config",
				"obsidian",
				"obsidian.json",
			),
		);
	}

	const seen = new Set();
	const vaults = [];

	for (const configPath of configPaths) {
		if (!existsSync(configPath)) {
			continue;
		}
		try {
			const data = JSON.parse(readFileSync(configPath, "utf8"));
			const entries = Object.values(data.vaults ?? {});
			for (const entry of entries) {
				if (
					entry &&
					typeof entry.path === "string" &&
					!seen.has(entry.path)
				) {
					seen.add(entry.path);
					vaults.push({
						name: basename(entry.path),
						path: entry.path,
					});
				}
			}
		} catch {
			// Ignore unreadable or malformed Obsidian config files
		}
	}

	return vaults;
}

function expandHome(inputPath) {
	if (inputPath.startsWith("~/")) {
		return join(homedir(), inputPath.slice(2));
	}
	if (inputPath === "~") {
		return homedir();
	}
	return inputPath;
}

function hasObsidianDir(dirPath) {
	const obsidianDir = join(dirPath, ".obsidian");
	return existsSync(obsidianDir) && statSync(obsidianDir).isDirectory();
}

function resolveVaultDir(rawInput) {
	const expanded = expandHome(rawInput);
	const resolved = resolve(expanded);

	// Accept a direct path to .obsidian/plugins or .obsidian/plugins/<pluginId>
	if (
		basename(resolved) === "plugins" &&
		basename(dirname(resolved)) === ".obsidian"
	) {
		return dirname(dirname(resolved));
	}
	if (
		basename(resolved) === pluginId &&
		basename(dirname(resolved)) === "plugins" &&
		basename(dirname(dirname(resolved))) === ".obsidian"
	) {
		return dirname(dirname(dirname(resolved)));
	}

	// Accept a direct path to a vault directory
	if (hasObsidianDir(resolved)) {
		return resolved;
	}

	// Otherwise resolve by Obsidian vault name from obsidian.json
	const vaults = getObsidianVaults();
	let matches = vaults.filter((vault) => vault.name === rawInput);
	if (matches.length === 0) {
		const lower = rawInput.toLowerCase();
		matches = vaults.filter((vault) => vault.name.toLowerCase() === lower);
	}

	if (matches.length === 1) {
		return matches[0].path;
	}

	if (matches.length > 1) {
		console.error(
			`Error: Multiple vaults match "${rawInput}". Pass the full vault path instead:`,
		);
		for (const match of matches) {
			console.error(`  - ${match.path}`);
		}
		process.exit(1);
	}

	if (existsSync(resolved) && statSync(resolved).isDirectory()) {
		console.error(
			`Error: Not a valid Obsidian vault (missing .obsidian directory): ${resolved}`,
		);
	} else {
		console.error(`Error: Vault "${rawInput}" not found.`);
		if (vaults.length > 0) {
			console.error(
				`Available vaults: ${vaults.map((vault) => vault.name).join(", ")}`,
			);
		}
	}
	process.exit(1);
}

const rawVaultArg = process.argv[2]?.trim();

if (!rawVaultArg) {
	console.error("Error: Vault name (or vault path) is required.");
	console.error(`Usage: npm run install-plugin -- "<vault-name-or-path>"`);
	console.error(`   or: node install.mjs "<vault-name-or-path>"`);
	const vaults = getObsidianVaults();
	if (vaults.length > 0) {
		console.error(
			`Available vaults: ${vaults.map((vault) => vault.name).join(", ")}`,
		);
	}
	process.exit(1);
}

const vaultDir = resolveVaultDir(rawVaultArg);

if (!hasObsidianDir(vaultDir)) {
	console.error(
		`Error: Not a valid Obsidian vault (missing .obsidian directory): ${vaultDir}`,
	);
	process.exit(1);
}

const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
execFileSync(npmCmd, ["run", "build"], { stdio: "inherit" });

const filesToInstall = ["main.js", "manifest.json", "styles.css"].filter(
	(file) => existsSync(file),
);

if (!filesToInstall.includes("main.js")) {
	console.error("Error: main.js not found after build.");
	process.exit(1);
}

const installDir = join(vaultDir, ".obsidian", "plugins", pluginId);
mkdirSync(installDir, { recursive: true });

for (const file of filesToInstall) {
	copyFileSync(file, join(installDir, file));
}

console.log(
	`Installed ${pluginId} (${filesToInstall.join(", ")}) to ${installDir}`,
);
console.log("Reload Obsidian or toggle the plugin in Settings to apply.");
