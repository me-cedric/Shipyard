// Builds the `shipyard` CLI and copies it to the Tauri sidecar name: binaries/shipyard-<triple>.
// The release build runs it (crates/shipyard-app/tauri.release.conf.json). It needs no argument:
// Tauri sets TAURI_ENV_TARGET_TRIPLE, and without it the host triple is used.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// The release workflow names the target in SIDECAR_TARGET.
const triple =
	process.env.SIDECAR_TARGET ??
	process.env.TAURI_ENV_TARGET_TRIPLE ??
	execFileSync("rustc", ["-vV"], { encoding: "utf8" }).match(/^host: (.+)$/m)?.[1];
if (!triple) throw new Error("cannot find the target triple");

// The macOS file for Apple and Intel chips: build the command line for each chip, then join the two.
const universal = triple === "universal-apple-darwin";
const triples = universal ? ["aarch64-apple-darwin", "x86_64-apple-darwin"] : [triple];
const ext = triple.includes("windows") ? ".exe" : "";
for (const t of triples)
	execFileSync("cargo", ["build", "--release", "-p", "shipyard-cli", "--target", t], {
		cwd: root,
		stdio: "inherit",
	});

const out = join(root, "crates/shipyard-app/binaries");
mkdirSync(out, { recursive: true });
// The build of the app for one chip reads the file of that chip. The bundle of the universal app reads the joined file.
const built = triples.map((t) => {
	const file = join(out, `shipyard-${t}${ext}`);
	copyFileSync(join(root, "target", t, "release", `shipyard${ext}`), file);
	return file;
});
if (universal)
	execFileSync("lipo", ["-create", "-output", join(out, `shipyard-${triple}`), ...built], {
		stdio: "inherit",
	});
