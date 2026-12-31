// Checks an Anatomy: that its markers, key and states agree, and that the files it names exist.
// Usage: node check.mjs <repo>/docs/anatomy/<surface>.html [--previous <old copy>] [--renew-shell]
//   --previous     also check that every Part kept its number since that copy
//   --renew-shell  first replace everything the template owns with this template's version
import * as fs from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), "template.html");
// What the agent fills in. The rest of the page is the shell, the same in every Anatomy.
const AREAS = {
  title: /(?<=<title>)[\s\S]*?(?=<\/title>)/,
  data: /(?<=<script type="application\/json" id="anatomy">)[\s\S]*?(?=<\/script>)/,
  style: /(?<=<style id="drawing">)[\s\S]*?(?=<\/style>)/,
  states: /(?<=<!-- states:start -->)[\s\S]*(?=<!-- states:end -->)/,
};
// Real controls would take the keyboard focus away from the markers.
const CONTROLS =
  /<(a|audio|button|details|embed|form|iframe|input|object|script|select|style|textarea|video)\b/gi;
const OUTSIDE = [
  /\b(?:src|srcset|href|poster)\s*=\s*(?!["']?(?:data:|#))["']?[^"'\s>]*/gi,
  /url\(\s*["']?(?!["']?(?:data:|#))[^)]*\)/gi,
  /@import\b[^;]*/gi,
];

const read = (path) => fs.readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const isText = (value) => typeof value === "string" && value.trim() !== "";
const isNumber = (value) => Number.isInteger(value) && value > 0;
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);
const list = (value) => (Array.isArray(value) ? value : []);

/** The filled-in areas of a page, and what is left of it without them. */
const split = (page) => {
  const areas = {};
  let shell = page;
  for (const [name, pattern] of Object.entries(AREAS)) {
    areas[name] = pattern.exec(page)?.[0];
    shell = shell.replace(pattern, "");
  }
  return { areas, shell };
};

const attributes = (tag) =>
  Object.fromEntries(
    [...tag.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)].map(
      ([, name, double, single, bare]) => [name, double ?? single ?? bare],
    ),
  );

/** Every value of an attribute in some HTML, split at its spaces. */
const values = (html, name) =>
  [...html.matchAll(/<[a-z][^\s>]*(?:"[^"]*"|'[^']*'|[^"'>])*>/gi)].flatMap(
    ([tag]) => attributes(tag)[name]?.split(/\s+/).filter(Boolean) ?? [],
  );

const parseData = (areas, problems) => {
  try {
    return JSON.parse(areas.data);
  } catch (error) {
    problems.push(`The data block is not valid JSON: ${error.message}`);
    return undefined;
  }
};

const checkFiles = (owner, files, root, problems) => {
  if (!list(files).length) problems.push(`${owner} names no file`);
  for (const file of list(files)) {
    if (!isText(file) || /^\/|^[a-z]:|\\|(?:^|\/)\.\.(?:\/|$)/i.test(file))
      problems.push(`${owner}: write ${file} as a path from the repo root, with forward slashes`);
    else if (!fs.statSync(join(root, file), { throwIfNoEntry: false })?.isFile())
      problems.push(`${owner}: ${file} does not exist`);
  }
};

const checkData = (data, title, root, problems) => {
  if (!isText(data.surface)) problems.push("`surface` is empty");
  else if (title.trim() !== `${data.surface} anatomy`)
    problems.push(`The page's <title> must be "${data.surface} anatomy"`);
  if (!isText(data.about)) problems.push("`about` is empty");

  const { commit, date, comparedWithApp, notCompared } = data.drawnFrom ?? {};
  if (!/^[0-9a-f]{7,64}$/.test(commit)) problems.push("`drawnFrom.commit` is not a commit");
  if (!isDate(date)) problems.push("`drawnFrom.date` is not a date like 2026-01-31");
  if (typeof comparedWithApp !== "boolean")
    problems.push("`drawnFrom.comparedWithApp` must be true or false");
  if (comparedWithApp === false && !isText(notCompared))
    problems.push("`drawnFrom.notCompared` must say why the drawing was not compared with the app");

  if (!list(data.viewports).length) problems.push("`viewports` is empty");
  for (const { id, label, width } of list(data.viewports))
    if (!/^[\w-]+$/.test(id) || !isText(label) || !isNumber(width))
      problems.push(`Viewport ${id} needs an \`id\` without spaces, a \`label\` and a \`width\``);

  if (!list(data.parts).length) problems.push("There are no Parts");
  const taken = new Set();
  for (const part of [...list(data.parts), ...list(data.retired)]) {
    if (!isNumber(part.n)) problems.push(`"${part.name}" has no number`);
    else if (taken.has(part.n)) problems.push(`Number ${part.n} is used more than once`);
    taken.add(part.n);
    if (!isText(part.name)) problems.push(`Part ${part.n} has no name`);
  }
  for (const part of list(data.parts)) {
    if (!isText(part.group)) problems.push(`Part ${part.n} has no \`group\``);
    if (!isText(part.about)) problems.push(`Part ${part.n} has no \`about\``);
    checkFiles(`Part ${part.n}`, part.files, root, problems);
  }
  for (const { n, date: retiredOn } of list(data.retired))
    if (!isDate(retiredOn)) problems.push(`Retired number ${n} has no \`date\` like 2026-01-31`);

  if (data.views === undefined) return;
  if (!isText(data.views.about)) problems.push("`views.about` is empty");
  if (list(data.views.rows).length < 2) problems.push("`views.rows` needs at least two views");
  for (const { name, when, files } of list(data.views.rows)) {
    if (!isText(name) || !isText(when)) problems.push("A view needs a `name` and a `when`");
    checkFiles(`View "${name}"`, files, root, problems);
  }
};

const checkStates = (data, areas, problems) => {
  const html = areas.states.replaceAll(/<!--[\s\S]*?-->/g, "");
  const states = [...html.matchAll(/<template\b([^>]*)>([\s\S]*?)<\/template>/g)].map(
    ([, tag, body]) => {
      const { "data-state": id, "data-label": label } = attributes(tag);
      return { id, label, body };
    },
  );
  if (!states.length) problems.push("There are no states");
  if (html.replaceAll(/<template\b[^>]*>[\s\S]*?<\/template>/g, "").trim())
    problems.push("There is HTML outside the state templates");
  if (new Set(states.map(({ id }) => id)).size !== states.length)
    problems.push("Two states have the same `data-state`");

  const numbers = new Set(list(data.parts).map(({ n }) => n));
  const viewports = new Set(list(data.viewports).map(({ id }) => id));
  const marked = new Set();
  for (const { id, label, body } of states) {
    const where = `State "${id}"`;
    if (!isText(id) || !/^[\w-]+$/.test(id)) problems.push(`${where} needs a \`data-state\` id`);
    if (!isText(label)) problems.push(`${where} needs a \`data-label\``);
    const parts = new Set(values(body, "data-part"));
    const markers = new Set(values(body, "data-marker"));
    for (const n of new Set([...parts, ...markers]))
      if (!numbers.has(Number(n))) problems.push(`${where}: ${n} is not a Part in the key`);
    for (const n of markers) {
      if (parts.has(n)) marked.add(Number(n));
      else problems.push(`${where}: marker ${n} has no element with \`data-part="${n}"\``);
    }
    for (const viewport of new Set(values(body, "data-viewports")))
      if (!viewports.has(viewport)) problems.push(`${where}: there is no viewport "${viewport}"`);
    for (const side of new Set(values(body, "data-side")))
      if (!["left", "right", "corner", "after"].includes(side))
        problems.push(`${where}: \`data-side\` is left, right, corner or after, not "${side}"`);
    for (const control of new Set([...body.matchAll(CONTROLS)].map(([, tag]) => tag)))
      problems.push(`${where}: draw <${control}> as a plain element such as <div> or <span>`);
  }
  for (const n of numbers)
    if (!marked.has(n)) problems.push(`Part ${n} has no marker on it in any state`);

  for (const [name, text] of [
    ["The drawing's style", areas.style],
    ["The states", html],
  ])
    for (const pattern of OUTSIDE)
      for (const [found] of text.matchAll(pattern))
        problems.push(`${name} would load something from outside the page: ${found.slice(0, 80)}`);
};

const checkNumbers = (data, before, problems, notes) => {
  const live = new Map(list(data.parts).map((part) => [part.n, part]));
  const retired = new Set(list(data.retired).map(({ n }) => n));
  const old = [...list(before.parts), ...list(before.retired)].map(({ n }) => n);
  const highest = Math.max(0, ...old);
  for (const { n, name, files } of list(before.parts)) {
    const now = live.get(n);
    if (!now && !retired.has(n))
      problems.push(`Number ${n} ("${name}") is gone. Keep the Part, or move it to \`retired\``);
    else if (!now) notes.push(`retired  ${n} ${name}`);
    else if (now.name !== name) notes.push(`renamed  ${n} ${name} -> ${now.name}`);
    if (now && list(now.files).join() !== list(files).join())
      notes.push(`moved    ${n} ${list(files).join(", ")} -> ${list(now.files).join(", ")}`);
  }
  for (const { n, name } of list(before.retired))
    if (!retired.has(n))
      problems.push(`Retired number ${n} ("${name}") must stay in \`retired\`, and unused`);
  for (const [n, { name }] of live) {
    if (old.includes(n)) continue;
    notes.push(`added    ${n} ${name}`);
    if (n <= highest)
      problems.push(`New Part ${n} ("${name}") needs a number above ${highest}, the highest used`);
  }
};

const main = () => {
  const { values: options, positionals } = parseArgs({
    allowPositionals: true,
    options: { previous: { type: "string" }, "renew-shell": { type: "boolean", default: false } },
  });
  const [input] = positionals;
  if (!input) return ["Name the page to check: node check.mjs docs/anatomy/<surface>.html"];
  const path = resolve(input);
  if (!fs.existsSync(path)) return [`${input} does not exist`];
  // The page has a fixed place, which gives the repo root its file paths start from.
  const folder = dirname(path);
  if (basename(folder) !== "anatomy" || basename(dirname(folder)) !== "docs")
    return [`${input} must be in docs/anatomy/ at the root of the repo`];
  const root = dirname(dirname(folder));

  const template = read(TEMPLATE);
  let page = read(path);
  const { areas, shell } = split(page);
  const missing = Object.keys(AREAS).filter((name) => areas[name] === undefined);
  if (missing.length)
    return [`The page lacks the template's area for: ${missing.join(", ")}. Start from a new copy`];

  const problems = [];
  if (shell !== split(template).shell) {
    if (options["renew-shell"]) {
      page = template;
      for (const [name, pattern] of Object.entries(AREAS))
        page = page.replace(pattern, () => areas[name]);
      fs.writeFileSync(path, page);
      console.log("Replaced the shell with this template's.");
    } else
      problems.push(
        "The page differs from the template outside the areas you fill in. Run again with --renew-shell",
      );
  }

  const data = parseData(areas, problems);
  if (!data) return problems;
  checkData(data, areas.title, root, problems);
  checkStates(data, areas, problems);
  if (options.previous) {
    const before = parseData(split(read(options.previous)).areas, problems);
    const notes = [];
    if (before) checkNumbers(data, before, problems, notes);
    console.log(notes.length ? notes.join("\n") : "The same Parts as before.");
  }
  if (!problems.length)
    console.log(`${data.surface}: ${data.parts.length} Parts, all marked and in the key.`);
  return problems;
};

const problems = main();
for (const problem of problems) console.error(problem);
process.exitCode = problems.length ? 1 : 0;
