---
name: setup-meung-skills
description: Write this repo's Project settings for installed meung-skill skills, as a short trigger in its AGENTS.md or CLAUDE.md plus skill-specific files such as .agents/orchestrate.md. Run once per repo, and again to change them.
disable-model-invocation: true
---

# Setup meung-skill skills

Writes the Project settings for each installed meung-skill skill (a short trigger in `AGENTS.md` / `CLAUDE.md`, and any skill-specific settings file such as `.agents/orchestrate.md`). Ask, propose, confirm, then write.

## Process

1. **Find the skills to set up.** A skill's setup is the `SETUP.md` in its own folder; today `orchestrate` has one ([`SETUP.md`](../orchestrate/SETUP.md)). The skill is installed when its folder sits beside this one, or when it is listed in your available skills: load it then, to find its folder. Tell the user which skills you will set up and which you skip as not installed. When none are installed, stop and show `npx skills add W-Kanzashi/meung-skill`.
2. **Pick the instructions file.** The settings are committed with the repo, so they belong in a repo the user owns. A repo with no GitHub remote counts as theirs. When `gh repo view --json isFork,viewerPermission` reports a fork, or a permission below `ADMIN`, the repo is probably someone else's: suggest `/guest-repo`, which keeps the settings private, and go on only if the user still wants them committed.

   Ask whether to write `AGENTS.md`, `CLAUDE.md`, or both; for both, the instructions file is `AGENTS.md`. Read the skill sections already in that file, and any skill-specific settings files, so that a second run edits what is there.
3. **Run each skill's setup** by following its `SETUP.md`, with that instructions file and the existing settings as the baseline. Each one previews the exact text and writes it once the user accepts, so nothing is written before then.
4. **Link**, when the user chose both: make `CLAUDE.md` a symlink to `AGENTS.md` (`ln -s AGENTS.md CLAUDE.md`). If `CLAUDE.md` already exists as a regular file, warn and ask before replacing it.

Done when every accepted file and section is written, and the user has seen the final text.
