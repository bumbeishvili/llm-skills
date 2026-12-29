# ai-deslop

Makes Claude write text that you understand on the first read, with only true statements in it.

## Install

In Claude Code, install the plugin. It then works in every project on the computer:

```bash
claude plugin marketplace add bumbeishvili/llm-skills && claude plugin install ai-deslop@llm-skills
```

The plugin has four hooks:

- **At the start of a chat,** Claude gets the main rules and the path to the full ones.
- **With every message you send,** Claude gets a short reminder. In long chats, a rule that Claude read only once is often broken.
- **When Claude writes a file,** the new text is checked for long sentences and for habits such as "This is called X". Claude gets a list of the sentences to fix. This covers markdown, text and page files (`.html`, `.svelte`, `.vue`, `.jsx`, `.tsx`, `.astro`), and comments in JavaScript, TypeScript, CSS, Python, shell and YAML files. It does not see text in JavaScript strings or in JSON, or files written with a shell command.
- **When Claude finishes a reply,** the length is checked, if you set a limit. A reply that is too long is sent back once for a shorter version. You still see the long one above it.

To set a limit, add this to `~/.claude/settings.json`. Code blocks and web addresses do not count:

```json
{ "env": { "AI_DESLOP_MAX_CHARS": "280" } }
```

The two checks need Node.

### The rules without the hooks

Use this in Codex, or to keep the rules inside one project:

```bash
npx degit bumbeishvili/llm-skills/plugins/ai-deslop/skills/ai-deslop .claude/skills/ai-deslop
mkdir -p .agents/skills && ln -s ../../.claude/skills/ai-deslop .agents/skills/ai-deslop
```

Then add this line to `AGENTS.md`. Without it the skill does not load for normal replies:

```markdown
Use the ai-deslop skill for every text that a person will read: chat replies, questions, code comments, page copy, docs, commits and PRs. Read `.claude/skills/ai-deslop/SKILL.md` before the first such text in a chat.
```

### In claude.ai

Paste [`claude-ai-style.md`](claude-ai-style.md) into a custom style. The file says where.

## Why the rules look like this

The first version listed the habits that make text sound like AI. On 29 December 2026 it was checked against one user's saved chats:

- The user still rejected replies as unclear in chats where the skill was loaded. After 1.8% of those replies the user complained, against 1.3% in chats without it. The two groups had different work, so this does not show that the skill made replies worse.
- Sentence length, em dashes, long words and seven other countable things were about the same in rejected replies and in the rest.
- The rejected texts used names that Claude had invented, packed many facts into few words, or gave a rule without an example.

The rules now start from what the reader knows. In a blind test of their first version on 20 rejected replies, each compared twice, an AI judge chose the new rules over the old ones 37 times out of 40. Before that, the judge was checked on 6 rewrites that the user had accepted, each compared twice, and it agreed with the user 11 times out of 12. No person has scored that test. Short replies can still leave out something important: a check found this in 3 of the 20 new replies, against 1 of 20 with the old rules, which wrote longer ones.

The same user then read a post written with these rules and still saw AI in it. They named six habits: a short second sentence that echoes the first, one explanation spread over many paragraphs, a name given in a sentence of its own, too many numbers, advice at the end, and a disclaimer. Rules for these were added the same day. On 8 new topics, an AI checker found 20 of these habits before the change and 1 after it. Six of the 8 texts had 9 paragraphs or more before, and all have 2 now. The chat reply test was not repeated after this change.

In a second post the user marked words that add no meaning, such as "heavy" in "a heavy ball". The skill now has a rule for these words and a limit of 100 words for an explanation. On 8 topics, an AI reader chose the new texts over the earlier ones 14 times out of 16. An AI checker still marked about 7 needless phrases per 100 words, the same as before, so this habit is not solved.

Cutting words left a text that read as a list of facts, so a process is now told in the order it happens. On 6 processes, an AI reader said the new texts flow better 10 times out of 12, and found them easier to understand 7 times out of 12.

The next text still read as heavy, because some sentences had four actions. Sentences now have a limit of 15 words and two actions. On 8 topics, an AI reader with first-year English found the new texts easier 15 times out of 16. The limit is not always kept: 31% of the sentences were longer, against 49% before.

## Sources

- Habits that sound like AI: [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), [The Field Guide to AI Slop](https://www.ignorance.ai/p/the-field-guide-to-ai-slop), [Shaib & Wallace](https://www.khoury.northeastern.edu/ai-slop-is-a-common-online-nuisance-but-what-makes-a-piece-of-text-slop/), [humanizer](https://github.com/blader/humanizer).
- Examples and literal wording: Anthropic's [prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices).
- Files a model reads: [prompt format](https://arxiv.org/abs/2411.10541), [negative instructions](https://swimm.io/blog/understanding-llms-and-negation), [conflicting instructions](https://arxiv.org/pdf/2511.14342), [docs against source](https://arxiv.org/html/2602.20478v1).

Part of [llm-skills](../../).
