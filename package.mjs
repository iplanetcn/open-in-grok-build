import { execFileSync } from "child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
} from "fs";
import { tmpdir } from "os";
import { join, resolve } from "path";

const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const pluginId = manifest.id;
const version = manifest.version;

if (!pluginId || !version) {
	console.error("Error: manifest.json must define both id and version.");
	process.exit(1);
}

const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
execFileSync(npmCmd, ["run", "build"], { stdio: "inherit" });

const filesToInclude = ["main.js", "manifest.json", "styles.css"].filter(
	(file) => existsSync(file),
);

if (!filesToInclude.includes("main.js")) {
	console.error("Error: main.js not found after build.");
	process.exit(1);
}

const zipFileName = `${pluginId}-${version}.zip`;
const outputZipPath = resolve(zipFileName);
const tempRoot = mkdtempSync(join(tmpdir(), `${pluginId}-package-`));

try {
	const stageDir = join(tempRoot, pluginId);
	mkdirSync(stageDir, { recursive: true });

	for (const file of filesToInclude) {
		copyFileSync(file, join(stageDir, file));
	}

	if (existsSync(outputZipPath)) {
		rmSync(outputZipPath);
	}

	if (process.platform === "win32") {
		execFileSync(
			"powershell",
			[
				"-NoProfile",
				"-Command",
				`Compress-Archive -Path '${stageDir}' -DestinationPath '${outputZipPath}' -Force`,
			],
			{ stdio: "inherit" },
		);
	} else {
		execFileSync("zip", ["-r", outputZipPath, pluginId], {
			cwd: tempRoot,
			stdio: "inherit",
		});
	}

	console.log(`Packaged ${zipFileName} (${filesToInclude.join(", ")})`);
} finally {
	rmSync(tempRoot, { recursive: true, force: true });
}
