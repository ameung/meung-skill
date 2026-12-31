<!-- if agentsOnly=true -->
@AGENTS.md

<!-- end -->
# Guest repo

I work in this repo but do not own it. Other contributors should never have to notice or adapt to my workflow. This file, `.agents/issue-tracker.md` and `.agents/orchestrate.md` are private copies that git ignores. Their sources are in `{{store}}` and `{{profile}}`: edit those, then run `{{script}} sync --all`.
<!-- if agentsOnly=true -->

Before working in a subfolder that has its own `AGENTS.md`, read it: with this file present, it may not load by itself.
<!-- end -->

## Who decides

- **The project decides what ends up in its code and history**: style, tests, commit format, branch names, PR rules, and its policy on AI-assisted work.
- **My instructions decide how you work with me**: delegation, reviews, and when to ask.

## Git

Create local branches and commits freely. Push, open a PR or comment only when I ask for it in the current request.

## Issue tracker

Read `.agents/issue-tracker.md` before reading or writing issues, specs, tickets or triage labels.

## Glossary and ADRs

A skill may write domain docs here: `GLOSSARY.md` (or `CONTEXT.md` where the project uses that name) and `docs/adr/`. Read the ones that exist, and `GLOSSARY.local.md` too when it is there.

<!-- if docs=ask -->
Before your first write to any of them, name the files you will write and ask me: **commit** them with the project, or keep them **private**? Record my answer with `{{script}} set docs=commit` or `{{script}} set docs=private`, then read this section again: it will hold the steps for that choice.
<!-- end -->
<!-- if docs=commit -->
I chose to **commit** them: write them as normal project files, and name the ones you wrote when you report.
<!-- end -->
<!-- if docs=private -->
I chose to keep them **private**:

- **New file**: write it, then run `{{script}} save <file>`. That hides it from git and copies it to my other worktrees. Save again after every edit, since an unsaved edit is lost with its worktree.
- **File the project already tracks**: leave it as it is. Put my additions in `GLOSSARY.local.md`, or in a new ADR, and save that.
- **`save` reports a change from another worktree**: merge the two versions as it says, then run `save --merged`.

To commit one of them after all, run `{{script}} release <file>`.
<!-- end -->

## Anatomies

Numbered UI parts ("part 19") are defined in `docs/anatomy/`, one page per surface. Read the JSON block at the top of the page.

Keep these pages **private**, whatever the choice above for the glossary and ADRs. After creating or editing one, run `{{script}} save docs/anatomy/<surface>.html`: that hides it from git and copies it to my other worktrees. If `save` reports a change from another worktree, merge the two versions as it says, then run `save --merged`. Run `{{script}} release <file>` only when I ask to commit one. A page the project already tracks is a project file.
