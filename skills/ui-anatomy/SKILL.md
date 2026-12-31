---
name: ui-anatomy
description: Draw one piece of this app's UI as a page where every part is numbered, named and linked to its file, so that you and agents can refer to "part 19". Run it again after the UI changed.
disable-model-invocation: true
---

# UI anatomy

Produces an **Anatomy**: one HTML page that draws one **Surface** (a palette, a dialog, a screen) and names each of its **Parts**. A Part is a numbered element with a name, an explanation and a file. The page is a shared vocabulary, so exact names and lasting numbers matter more than a perfect drawing.

Two rules hold throughout:

- **Read, then draw.** Every Part, label, placeholder, hint and state comes from the code. Rows, names, dates and amounts are invented, because the page gets committed: copy no real record into it. Text written in the code may stay, such as a brand name or a default value.
- **A number is for good.** A Part keeps its number when it is renamed or moved. A new Part gets the highest number ever used plus one. A removed Part moves to `retired`.

## 1. Find the Surface

Find the code of the Surface the user named. When several match, or the name fits both a component and what holds it, ask which. When it has no code yet, stop: drawing UI that does not exist is prototyping.

The page is `docs/anatomy/<surface>.html` at the root of the repo, also in a monorepo, with the name in kebab-case.

- **No page yet**: a first run.
- **The page exists**: an **update**. Copy it to a temporary folder outside the repo before you change it: steps 3 and 6 compare with that copy.

When `CLAUDE.local.md` has a `# Guest repo` heading, this is a **Guest repo**: read its "Anatomies" section now. If the project tracks the page there, ask before editing it.

## 2. Read the code and open the app

Start the app now if it can run here: it shows the real sizes and states sooner than the code does. Use what the repo describes, on localhost only: a `dev` script may also publish the app on a network, in which case run the command underneath it.

For an update, start from what changed since the page was drawn: `git diff <drawnFrom.commit> -- <the Surface's files>`. Then recheck the whole Surface, since one new element can move others, cover them, or make an old explanation or note false.

Follow the Surface from its entry file down to the elements a person can see. Collect:

- **Parts**: what someone would point at, one per kind: every result row is one Part, while two fields with different labels are two. Name each by what it is on the screen, in English, not by its component. In an update, rename a Part only when its name has become wrong.
- **States**: the situations in which Parts come and go, such as empty, loading, an error, an open sub-menu.
- **Viewports**: a second one only when the layout really changes, not when it merely narrows or loses an element. Open the phone one with touch emulation, since apps also change sizes for touch.
- **Views**: when the code picks one view out of several, the conditions in the order it checks them.

Done when every element rendered by the Surface's code belongs to a Part, or is left out on purpose.

## 3. Agree on the Parts

Show the user, in one message: the Parts as a table (number, name, file) in groups that follow the layout, then the states, viewports and views, and what you leave out. For an update, show only what changes: added, removed, renamed and moved Parts, then states, layout, explanations and notes.

Above about 40 Parts, propose a split, such as one Anatomy for the screen and one for its dialog. The user may refuse it.

Wait for the user's approval before you draw.

## 4. Draw

For a first run, copy [`template.html`](template.html) to the page's path. Fill in its four areas as described in [The page](#the-page): the title, the data, the drawing's style and the states. Everything else is the **shell**, which is the same in every Anatomy.

For an update, first run the check script of step 6 with `--renew-shell`: it brings the shell up to date and keeps the four areas. Then edit those areas, `drawnFrom` included.

Take the look from the running app when you can: colours, font, sizes, spacing, radii and icons, in dark mode too when the app has one.

## 5. Compare with the running app

Compare the drawing with the app in every state and viewport: which elements are there, their order, wording, sizes and colours. Measure rather than judge by eye: read `getBoundingClientRect()` and the computed styles in both. That takes a browser you can script: your browser tool, the repo's own Playwright, or `playwright-core` installed in a temporary folder, which can drive the installed Chrome or Edge. Correct the drawing. When the app shows real records, take nothing from them.

For a state that is hard to reach, such as an error, fake what the app receives. That counts as compared.

When the app cannot run here, or needs access you do not have, set `comparedWithApp` to `false` and give the reason in `notCompared`.

## 6. Prove the page

1. Run `node <this skill's folder>/check.mjs docs/anatomy/<surface>.html`, with `--previous <old copy>` for an update. Fix the page until it passes. For an update, its list of changes must match what the user approved.
2. Look at the page in a browser, in **every state and viewport**, in light and in dark. The address opens one directly: `<page>#state=<id>&viewport=<id>`. When you cannot script a browser, take screenshots with an installed Chrome or Edge:

   `<path to chrome> --headless --blink-settings=preferredColorScheme=<1 for light, 0 for dark> --window-size=<W>,<H> --screenshot=<file.png> "file:///<page>#state=<id>&viewport=<id>"`

   Make `W` the widest viewport plus 650, or the picture cuts off the drawing, and `H` enough for the whole drawing. Check that nothing is cut off or overlaps that does not in the app, that each marker sits on or beside its Part and not on something that covers it, and that markers did not push the layout around. No entry in the key may say "Not in the drawing".

Done when the script passes and you have seen every combination. When there is no browser, say so in the report and in the page's `notes`.

## 7. Make it findable

- **Guest repo**: save the page as its "Anatomies" section says, now that it is done, and again after any later edit. The project's own files stay as they are, so skip the rest of this step.
- **Otherwise**, when the repo's `AGENTS.md` (or `CLAUDE.md`, where that is the file in use) does not mention `docs/anatomy/` yet, offer to add this line and write it once the user agrees:

  `Numbered UI parts ("part 19") are defined in docs/anatomy/, one page per surface. Read the JSON block at the top of the page.`

- When the repo's formatter covers HTML, offer to add `docs/anatomy/` to the paths it ignores: formatting changes the shell and can move the drawing.

## 8. Report

Give the user the path of the page, the number of Parts and states, and what changed for an update. Name every check that did not run, with the reason, and the bugs you noticed in the app: leave those for the user to decide. Publish the page anywhere else only when the user asks.

## The page

### Data

The JSON block near the top. The key, introduction and table are built from it, and agents read it to look up a Part. `about`, `notes` and `when` are in English and may hold `code` in backticks.

```json
{
  "surface": "Track list",
  "about": "Every part of the list of tracks on an album page.",
  "lang": "fr",
  "drawnFrom": { "commit": "4f2a9c1", "date": "2026-01-31", "comparedWithApp": false, "notCompared": "it needs a database." },
  "viewports": [
    { "id": "desktop", "label": "Desktop", "width": 640 },
    { "id": "phone", "label": "Phone", "width": 358 }
  ],
  "parts": [
    {
      "n": 1,
      "group": "Row",
      "name": "Play button",
      "shown": "\"Lecture\"",
      "about": "Starts the track. Replaces the track number while the pointer is on the row.",
      "component": "PlayButton",
      "files": ["src/tracks/play-button.tsx"]
    }
  ],
  "retired": [{ "n": 7, "name": "Rating stars", "date": "2026-01-31" }],
  "notes": ["On a phone the album column is hidden."],
  "views": {
    "about": "The list shows one view. `track-list.tsx` checks these in order.",
    "rows": [{ "name": "Empty", "when": "The album has no tracks", "files": ["src/tracks/empty.tsx"] }]
  }
}
```

- `surface`: its name. The page's `<title>` is this name followed by ` anatomy`.
- `lang`: the language of the app's text, when it is not English.
- `drawnFrom.commit`: `git rev-parse --short HEAD`.
- `viewports`: at least one. `width` is the real width of the Surface in pixels, without the page around it: a card on a 390px phone may be 358 wide. For a whole screen, take the narrowest width that still has the desktop layout.
- `shown`: the text or symbol on the Part, quoted exactly as the app shows it. Leave it out when there is none.
- `files`: paths from the repo root, first the one to open to change that Part. For a component from a library, the file that uses it. `component` is optional.
- `notes`: what a reader could miss, such as another theme or language of the app that is not drawn.
- `retired`, `notes` and `views` are optional. Use `views` for two or more views.

### Style

CSS in `<style id="drawing">`. Write every rule inside `.surface { }`, with CSS nesting, so that it leaves the shell alone. Use the app's real values: resolve its tokens and utility classes to plain CSS.

- Differences per viewport: `&[data-viewport="phone"] .row { … }`. A media query on the width would follow the reader's window instead.
- When the app has a dark mode, use `light-dark()` for colours, and `@media (prefers-color-scheme: dark)` for the rest, such as another icon: the page follows the reader's system. When it has only one theme, set `color-scheme` on `.surface`. When it has more than these two, draw the default ones.
- When a popover reaches outside the Surface, give that state the empty room it needs with padding or a `min-height`.
- Name the app's font first, then the closest system fonts. The drawing loads nothing from outside, so inline icons as SVG, copied from the app or its icon library.

### States

One template per state, between the two `states` comments. Put the most typical state first, one with many Parts and nothing covered: the page opens on it. When states repeat a lot of markup, write them with a throwaway script.

```html
<template data-state="playing" data-label="Playing">
  <div class="list" data-part="4">
    <i data-marker="4" data-side="left"></i>
    <div class="row playing" data-part="2 5">
      <i data-marker="2" data-side="left"></i>
      <span class="play" data-part="1">❚❚<i data-marker="1" data-side="corner"></i></span>
      <span class="title" data-part="3">Nuit blanche<i data-marker="3" data-side="after"></i></span>
      <i data-marker="5" data-side="right"></i>
      <span class="menu" data-part="6" data-viewports="phone">⋯</span>
    </div>
  </div>
</template>
```

- `data-part` goes on **every** element that is that Part. One element can be several: `"2 5"` is a row that is also the playing row.
- `data-marker` shows the number, as an empty `<i>`. Each Part needs one in at least one state; mark the first of several equal elements. Leave out the marker of a Part that something covers in that state and viewport, such as a popover. `data-side` says where the marker goes:
  - `left` or `right`: into the margin, level with its parent element. For big Parts, such as rows and sections.
  - `corner`: onto the top right corner of its parent element. For buttons, icons and other small boxes.
  - `after`: just right of its parent element, level with its middle. For text with free space after it.

  These four take no room in the drawing. Without `data-side` the marker stays in the line where you put it and takes 24px: use that only when all four would cover something.
- `data-viewports` limits an element to some viewports.
- Draw buttons, links and fields as `<div>` and `<span>`: the drawing is a picture, and only its markers can be used.
