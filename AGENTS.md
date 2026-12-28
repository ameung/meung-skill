## Agent skills

### Issue tracker

Issues live in GitHub Issues on W-Kanzashi/meung-skill, managed with the `gh` CLI. Read `docs/agents/issue-tracker.md` before reading or writing issues.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. Read `docs/agents/domain.md` before exploring the codebase.

### Testing skills

Run `pnpm run check` before you report a change as done. After adding a skill or changing what one tells the agent to do, try it with a fresh agent. Read `docs/agents/testing-skills.md` before you test a skill, change its script or templates, or measure what Claude Code loads.
