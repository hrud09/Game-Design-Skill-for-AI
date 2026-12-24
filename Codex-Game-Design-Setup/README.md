# Codex game design setup

This bundle contains nine native skills, four reference files, eight optional custom prompts, and a global instruction fragment. It was prepared from the repository's `.agents/skills` and `AGENTS.md`.

## Install

From this directory, run

```sh
python3 install.py --check
python3 install.py
```

The installer copies skills to `~/.agents/skills/` and prompts to `$CODEX_HOME/prompts/` (default `~/.codex/prompts/`). It appends the rules to the active global `AGENTS.md` or `AGENTS.override.md` and backs up an existing instruction file before changing it. It stops on conflicting files. It does not modify the source project skills.

Restart Codex or open a new session afterward. If working in the source repository, its existing skills have the same names as the global ones, so the picker may show both. Use the global copy in another repository to avoid ambiguity.

## Invocation

Use `$skill-name` in Codex, or select a skill through `/skills` where supported. The original text aliases are recognized by the global instructions. Optional custom prompts use `/prompts:skill-name` in clients that support them. Custom prompts are deprecated by Codex, so prefer skill invocation.

| Skill | Example | Original text aliases |
| --- | --- | --- |
| game-design | `$game-design review this GDD` | Natural game design requests |
| design-game | `$design-game a fishing adventure` | `/design-game`, `design:` |
| analyze-game | `$analyze-game Clash of Clans` | `/analyze-game`, `analyze:`, `analyse:` |
| design-economy | `$design-economy fishing upgrades` | `/design-economy`, `economy:` |
| game-feel | `$game-feel boat braking` | `/game-feel`, `feel:` |
| level-design | `$level-design island tutorial` | `/level-design`, `level:` |
| sprite-prompt | `$sprite-prompt swimming fish` | `/sprite-prompt`, `sprite:` |
| concept-art | `$concept-art fishing HUD` | `/concept-art`, `concept:` |
| asset-ideas | `$asset-ideas` with images attached | `/asset-ideas`, `assets:` |

For example, the optional slash command is `/prompts:design-game a fishing adventure`. Bare slash commands can be intercepted by the client before reaching the model. Use the native skill or prompt syntax if that happens.

## Validation

The installer verifies SHA-256 hashes of the bundled payload. It supports `--home /path/to/test-home` for isolated installation tests.
