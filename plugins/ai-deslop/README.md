# ai-deslop

Rules for writing prose without the AI tells.

## Install

```bash
npx degit bumbeishvili/claude-skills/plugins/ai-deslop/skills/ai-deslop .claude/skills/ai-deslop
mkdir -p .agents/skills && ln -s ../../.claude/skills/ai-deslop .agents/skills/ai-deslop
```

Needs `npx`. The first line installs the skill for Claude Code, the second links it for Codex. Invoke with `/ai-deslop` in Claude Code or `$ai-deslop` in Codex, or ask to deslop a file.

### Making it always on

A skill loads when the task matches its description, and writing style is not a task.

In Claude Code, installing the whole plugin handles it. A `SessionStart` hook feeds `hooks/deslop-directive.md` into every session — the substance rules plus the tells that slip in practice, with a pointer to the full file.

The hook is a Claude Code plugin feature, and the `degit` command above copies `skills/ai-deslop` only. For a skill-only install, or in Codex, add the line to `AGENTS.md` yourself:

```markdown
When writing any prose — chat replies, docs, commits, PRs, comments — follow `.claude/skills/ai-deslop/SKILL.md`.
```

### In claude.ai

Chat has neither hooks nor `AGENTS.md`. Paste [`claude-ai-style.md`](claude-ai-style.md) into a custom style; the file says where. It is short rules plus one worked example, because a list of rules alone showed up in test answers as a visible template.

## Two rule sets

Human-facing prose takes the full pass. Files a model reads — SKILL.md, AGENTS.md, CLAUDE.md, specs, prompts — keep their headings, bullets, bold keys and tables, and take the substance and instruction-framing rules only.

Full rules in `skills/ai-deslop/SKILL.md`, session directive in `hooks/deslop-directive.md`.

## Sources

Style tells: [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), [The Field Guide to AI Slop](https://www.ignorance.ai/p/the-field-guide-to-ai-slop), [Shaib & Wallace](https://www.khoury.northeastern.edu/ai-slop-is-a-common-online-nuisance-but-what-makes-a-piece-of-text-slop/).

Literal phrasing and examples: Anthropic's [Fable 5.1 prompting guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-1) (writing density) and [prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) (examples, matching prompt style to output). Cross-checked against [humanizer](https://github.com/blader/humanizer)'s pattern list.

Model-facing rules: prompt format affects instruction-following ([paper](https://arxiv.org/abs/2411.10541)), prohibitions are followed unreliably ([unite.ai](https://www.unite.ai/if-you-tell-ai-not-to-do-something-its-more-likely-to-do-it/), [Swimm](https://swimm.io/blog/understanding-llms-and-negation)), conflicting instructions resolve unpredictably ([ConInstruct](https://arxiv.org/pdf/2511.14342)), agents trust docs over source ([Codified Context](https://arxiv.org/html/2602.20478v1)).

Part of [claude-skills](../../).
