// `pnpm test`: the website's tests (src/**/*.test.{ts,mjs}, or the files named) with node:test through tsx. storytree's own
// runner (storytree/packages/base-dev-loop) is not used here: its scope and guardrails read storytree's own checkout.
import { spawn } from "node:child_process";
import { globSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const named = process.argv.slice(2);
const files = named.length > 0 ? named : globSync("src/**/*.test.{ts,mjs}", { cwd: root }).sort();

const child = spawn(process.execPath, ["--import", "tsx", "--test", ...files], { cwd: root, stdio: "inherit" });
child.on("exit", (code, signal) => { process.exitCode = code ?? (signal ? 1 : 0); });
