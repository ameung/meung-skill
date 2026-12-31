// Runs the ui-anatomy check script on small pages, each with one thing wrong, in a throwaway repo.
// Usage: node tests/ui-anatomy/check.mjs
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "../../skills/ui-anatomy");
const template = readFileSync(join(SKILL, "template.html"), "utf8").replaceAll("\r\n", "\n");
const sandbox = mkdtempSync(join(tmpdir(), "ui-anatomy-"));

/** A correct page about a small volume control, before a case changes something. */
const sample = () => ({
  data: {
    surface: "Volume control",
    about: "Sets how loud the player is.",
    drawnFrom: { commit: "0123abc", date: "2026-01-31", comparedWithApp: true },
    viewports: [
      { id: "desktop", label: "Desktop", width: 320 },
      { id: "phone", label: "Phone", width: 240 },
    ],
    parts: [
      { n: 1, group: "Frame", name: "Bar", about: "Holds it all.", files: ["src/volume.tsx"] },
      { n: 2, group: "Frame", name: "Mute", about: "Silences it.", files: ["src/mute.tsx"] },
      { n: 4, group: "Level", name: "Level", about: "How loud.", files: ["src/volume.tsx"] },
    ],
    retired: [{ n: 3, name: "Balance", date: "2026-01-02" }],
  },
  title: "Volume control anatomy",
  style: ".surface { .bar { background: url(#shade) } }",
  states: [
    `<template data-state="on" data-label="On"><div class="bar" data-part="1"><i data-marker="1" data-side="left"></i><span data-part="2" title="a > b">Mute</span><i data-marker="2"></i><b data-part="4" data-viewports="desktop">70%</b><i data-marker="4"></i></div></template>`,
    `<template data-state="muted" data-label="Muted"><div class="bar" data-part='1'><span data-part=2>Unmute</span></div></template>`,
  ],
});

const build = ({ data, title, style, states }) =>
  template
    .replace("<title></title>", () => `<title>${title}</title>`)
    .replace(
      /(id="anatomy">)[\s\S]*?(<\/script>)/,
      (_, start, end) =>
        `${start}\n${typeof data === "string" ? data : JSON.stringify(data)}${end}`,
    )
    .replace(
      /(<style id="drawing">)[\s\S]*?(<\/style>)/,
      (_, start, end) => `${start}${style}${end}`,
    )
    .replace("<!-- states:start -->", () => `<!-- states:start -->\n${states.join("\n")}\n`);

const swap = (page, from, to) => {
  page.states[0] = page.states[0].replace(from, to);
};

// `change` edits the sample. `says` is what the script must report; without it, the page must pass.
const cases = [
  { name: "a correct page", change: () => {} },
  { name: "a page with Windows line ends", finish: (html) => html.replaceAll("\n", "\r\n") },
  { name: "the unfilled template", finish: () => template, says: "There are no Parts" },
  {
    name: "a marker without a key entry",
    change: (page) => swap(page, 'data-marker="2"', 'data-marker="9"'),
    says: "9 is not a Part in the key",
  },
  {
    name: "a Part without a marker",
    change: (page) => swap(page, '<i data-marker="4"></i>', ""),
    says: "Part 4 has no marker",
  },
  {
    name: "a Part in no state",
    change: ({ data }) => data.parts.push({ ...data.parts[0], n: 5, name: "Ghost" }),
    says: "Part 5 has no marker",
  },
  {
    name: "a Part that is only in a comment",
    change: (page) => swap(page, '<i data-marker="4"></i>', '<!-- <i data-marker="4"></i> -->'),
    says: "Part 4 has no marker",
  },
  {
    name: "a marker beside nothing",
    change: (page) => swap(page, 'data-part="4"', ""),
    says: "marker 4 has no element",
  },
  {
    name: "a file that does not exist",
    change: ({ data }) => (data.parts[0].files = ["src/gone.tsx"]),
    says: "src/gone.tsx does not exist",
  },
  {
    name: "a folder instead of a file",
    change: ({ data }) => (data.parts[0].files = ["src"]),
    says: "src does not exist",
  },
  {
    name: "a file outside the repo",
    change: ({ data }) => (data.parts[0].files = ["../other/file.tsx"]),
    says: "as a path from the repo root",
  },
  {
    name: "the same number twice",
    change: ({ data }) => (data.parts[2].n = 2),
    says: "Number 2 is used more than once",
  },
  {
    name: "a retired number in use",
    change: ({ data }) => (data.retired[0].n = 4),
    says: "Number 4 is used more than once",
  },
  {
    name: "an unknown viewport",
    change: (page) => swap(page, 'data-viewports="desktop"', 'data-viewports="tablet"'),
    says: 'there is no viewport "tablet"',
  },
  {
    name: "an unknown place for a marker",
    change: (page) => swap(page, 'data-side="left"', 'data-side="top"'),
    says: 'not "top"',
  },
  {
    name: "a real button in the drawing",
    change: (page) => swap(page, "<span data-part", "<button></button><span data-part"),
    says: "draw <button> as a plain element",
  },
  {
    name: "an image from the web",
    change: (page) => swap(page, "Mute", '<img src="https://example.com/a.png">'),
    says: "from outside the page",
  },
  {
    name: "a font from the web",
    change: (page) => (page.style = "@import 'https://example.com/a.css';"),
    says: "from outside the page",
  },
  {
    name: "no reason for skipping the comparison",
    change: ({ data }) => (data.drawnFrom.comparedWithApp = false),
    says: "must say why",
  },
  { name: "broken JSON", change: (page) => (page.data = "{,}"), says: "not valid JSON" },
  {
    name: "a changed shell",
    finish: (html) => html.replace("#ff4f00", "#00aaff"),
    says: "--renew-shell",
  },
  {
    name: "a changed shell, renewed",
    finish: (html) => html.replace("#ff4f00", "#00aaff"),
    args: ["--renew-shell"],
    check: (html) => html === build(sample()),
  },
  { name: "a page outside docs/anatomy", folder: "docs", says: "must be in docs/anatomy/" },
  { name: "an update without changes", previous: () => {}, prints: "The same Parts as before" },
  {
    name: "an update that renames, moves, adds and retires",
    previous: ({ data }) => {
      data.parts[0].name = "Frame";
      data.parts[1].files = ["src/volume.tsx"];
      data.parts.pop();
      data.retired.pop();
      data.parts.push({ ...data.parts[0], n: 3, name: "Balance" });
    },
    prints:
      /renamed {2}1 Frame -> Bar[\s\S]*moved {4}2 [\s\S]*retired {2}3 [\s\S]*added {4}4 Level/,
  },
  {
    name: "a number that disappeared",
    previous: ({ data }) => data.parts.push({ ...data.parts[0], n: 5, name: "Lost" }),
    says: 'Number 5 ("Lost") is gone',
  },
  {
    name: "a retired number that came back",
    change: ({ data }) => {
      data.parts[2].n = 3;
      data.retired = [];
    },
    finish: (html) =>
      html.replaceAll('data-part="4"', 'data-part="3"').replaceAll('r="4"', 'r="3"'),
    previous: () => {},
    says: "Retired number 3",
  },
  {
    name: "a new Part that takes a skipped number",
    previous: ({ data }) => {
      data.parts[2].n = 8;
      data.retired.push({ n: 7, name: "Old", date: "2026-01-02" });
    },
    change: ({ data }) =>
      data.retired.push(
        { n: 7, name: "Old", date: "2026-01-02" },
        { n: 8, name: "Level", date: "2026-01-31" },
      ),
    says: "needs a number above 8",
  },
];

const play = async (
  { change, finish, folder = "docs/anatomy", args = [], previous, ...rest },
  index,
) => {
  const repo = join(sandbox, String(index));
  const path = join(repo, folder, "volume-control.html");
  for (const place of [dirname(path), join(repo, "src")]) mkdirSync(place, { recursive: true });
  for (const file of ["volume.tsx", "mute.tsx"]) writeFileSync(join(repo, "src", file), "");
  const page = sample();
  change?.(page);
  const html = build(page);
  writeFileSync(path, finish ? finish(html) : html);
  if (previous) {
    const old = sample();
    previous(old);
    writeFileSync(join(repo, "old.html"), build(old));
    args.push("--previous", join(repo, "old.html"));
  }
  const { code, stdout, stderr } = await new Promise((done) => {
    execFile(process.execPath, [join(SKILL, "check.mjs"), path, ...args], (error, out, err) =>
      done({ code: error?.code ?? 0, stdout: out, stderr: err }),
    );
  });
  const { says, prints = "", check = () => true } = rest;
  const isRight =
    (says ? code === 1 && stderr.includes(says) : code === 0 && stderr === "") &&
    (prints instanceof RegExp ? prints.test(stdout) : stdout.includes(prints)) &&
    check(readFileSync(path, "utf8"));
  return { isRight, output: `exit ${code}\n${stdout}${stderr}` };
};

const results = await Promise.all(cases.map(play));
rmSync(sandbox, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
for (const [index, { isRight, output }] of results.entries()) {
  console.log(`${isRight ? "PASS" : "FAIL"}  ${cases[index].name}`);
  if (!isRight) console.log(output.replaceAll(/^/gm, "        "));
}
const failed = results.filter(({ isRight }) => !isRight).length;
console.log(`\n${results.length - failed} of ${results.length} cases pass.`);
process.exitCode = failed ? 1 : 0;
