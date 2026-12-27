import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { globSync } from "node:fs";
import { mkdtemp, readFile } from "node:fs/promises";
import { Socket } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { removeTemp } from "@storytree/test-waits";

import { buildWebsite } from "./build.js";
import type { GrowthSnapshot, TourSnapshot } from "./forest-data.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (name: string) => readFile(new URL(`./${name}-snapshot.json`, import.meta.url), "utf8");
const forest = await read("forest"), shop = await read("shop");
const tour = JSON.parse(forest) as TourSnapshot, growth = JSON.parse(shop) as GrowthSnapshot;
const pictures = [["storytree's", forest], ["the shop's", shop]] as const;

test("3.2 · nothing in the site's own source connects to a library or saves a picture from one", async () => {
  const files = globSync(["*.mjs", "{src,testing,shorts}/**/*.{ts,tsx,mjs}"], { cwd: root });
  assert.ok(files.length > 30, "the site's source is read");
  const connection = /\{[^{}]*\b(?:connect|openNamedProject|openActivityLog)\b[^{}]*\}\s*(?:from|=\s*await\s+import\()\s*["']@storytree\/|["']@storytree\/forest\/snapshot["']/;
  const connected = [];
  for (const file of files) if (connection.test(await readFile(path.join(root, file), "utf8"))) connected.push(file);
  assert.deepEqual(connected, []);
});

test("3.2 · the site builds from the committed picture with every network connection refused", async t => {
  const output = await mkdtemp(path.join(tmpdir(), "website-offline-"));
  t.after(() => removeTemp(output));
  t.mock.method(Socket.prototype, "connect", () => { throw new Error("The build tried to open a connection"); });
  await buildWebsite(output);
  const scripts = await Promise.all(globSync("assets/*.js", { cwd: output }).map(file => readFile(path.join(output, file), "utf8")));
  assert.ok(scripts.some(script => script.includes(tour.capturedAt) && script.includes(tour.scene.islands[0]!.story)), "the built map carries the saved scene");
});

test("3.3 · each saved picture's recording is its own project's, inside its dated window, and holds no private field, home path, cloud id or credential", () => {
  for (const { project, recording } of [tour, { project: growth.project, recording: growth.reading!.recording }]) {
    const from = Date.parse(recording.window.from), to = Date.parse(recording.window.to);
    assert.ok(recording.lines.length > 0 && from < to);
    for (const line of recording.lines) assert.ok(line.project === project && Date.parse(line.at) >= from && Date.parse(line.at) < to, `line ${line.seq}`);
  }
  const kept = {
    "a private field": /"(?:folder|machine|transcript|branch|task)":/,
    "a home path": /\/(?:home|Users)\/|[A-Z]:\\+Users\\|~[\\/]/i,
    "a cloud id": /\bprojects\/[a-z0-9][a-z0-9-]{4,}|\bstorytree-\d{6}\b|\b[a-z][a-z0-9-]{4,}:[a-z]+-[a-z]+\d:[a-z]/,
    "a credential": /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{30,}|AKIA[A-Z0-9]{16}|ya29\.[A-Za-z0-9_-]+)|\bBearer\s+[A-Za-z0-9._~-]{16,}|[a-z][a-z0-9+.-]*:\/\/[^\s/:]+:[^\s/@]+@|\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|secret|password|private[_-]?key)\b(?:\\?["'])?\s*[:=]\s*(?:\\?["'])?[^\s"',;\\]+/i,
  };
  holdsNone(kept);
});

test("3.14 · storytree's saved picture keeps of each arc only what the board draws, and no text a session or a wait wrote", () => {
  const fields = (records: { fields: object }[]) => new Set(records.flatMap(record => Object.keys(record.fields)));
  const beyond = (found: Set<string>, drawn: string[]) => [...found].filter(field => !drawn.includes(field));
  assert.ok(tour.arcs.length > 0);
  assert.deepEqual(beyond(fields(tour.arcs.map(view => view.arc)), ["title", "stories", "priority"]), []);
  assert.deepEqual(beyond(fields(tour.arcs.flatMap(view => view.increments)), ["arc", "title", "status", "parked", "capabilities", "disposition", "pr"]), []);
  assert.deepEqual(tour.arcs.flatMap(view => view.questions), []);
  assert.deepEqual(tour.holds.heldOn, {});
  assert.deepEqual(Object.values(tour.holds.waits).flat().filter(wait => wait.reason !== ""), []);
  const lines = tour.recording.lines as { seq: number; kind: string; reason?: string; why?: string }[];
  assert.deepEqual(lines.filter(line => line.reason || line.why || line.kind === "session-named").map(line => line.seq), []);
  assert.doesNotMatch(forest, /\bquestion_[0-9a-f]{6,}\b/);
  assert.doesNotMatch(forest, /"(?:scribedBy|settledBy|writer)":"(?!(?:owner|agent)")/, "a writer is named by role");
});

test("3.16 · no saved picture names an unlisted arc, a harness session, a machine, an address, an email, a person or a private link", () => {
  holdsNone({
    "an unlisted arc": /arc_bfbc3b617d69|arc_824a506f2125/,
    "a harness session id": /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i,
    "a session or holder that is not opaque": /"(?:session|holder|takenOverFrom)":"(?!session-\d+")/,
    "a private link": /https?:\/\/(?:claude\.ai\/(?:public\/)?(?:artifacts?|code|share)|(?:drive|docs)\.google\.com)\//i,
    "an email or user@host": /\b[A-Za-z0-9._%+-]+@[A-Za-z][A-Za-z0-9.-]*/,
    "a private address": /\.ts\.net\b|\b100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/i,
    "a person": /\bperson:(?!\[someone\])/,
  });
  // The machines and the tester kept off the site, as sha-256 digests (the machines' lowercased), so this file names none either.
  const secret = new Set(["86f4579c353a17a9257c03830a9247e311ae7258963682105c744017e7d3f0f8", "0649151cd2c2ef0b8045beb8471c5fdc3a23cfb9ab6eefd5d872cfa41a6be2ff",
    "c6a4c0ce842529ee649334b9c51649ff79d5510009be0a072611723bec241dc1", "62bb5c4de13b56319bb9aea3f6d3cd545bdd90ad2ed4baffcfb5c6ac1429b6d8"]);
  const testers = new Set(["24b6bef25e6e1efd34fdef52e772b39bfd818a77b5eea88f1badfe790361b7e5"]);
  const digest = (word: string) => createHash("sha256").update(word).digest("hex");
  for (const [whose, text] of pictures) {
    const names = new Set<string>(), words = new Set(text.match(/\b[A-Z][a-z]+\b/g));
    for (const [run] of text.matchAll(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*/g)) {
      const parts = run.toLowerCase().split("-");
      parts.forEach((_, from) => { for (const length of [1, 2, 3]) names.add(parts.slice(from, from + length).join("-")); });
    }
    assert.equal([...names].filter(name => secret.has(digest(name))).length, 0, `${whose} picture names a machine`);
    assert.equal([...words].filter(word => testers.has(digest(word))).length, 0, `${whose} picture names a person`);
  }
});

/** Neither saved picture holds any of these; a failure says which, never the text itself. */
function holdsNone(kinds: Record<string, RegExp>) {
  for (const [whose, text] of pictures) for (const [what, pattern] of Object.entries(kinds)) assert.ok(!pattern.test(text), `${whose} picture holds ${what}`);
}
