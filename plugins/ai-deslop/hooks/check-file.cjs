#!/usr/bin/env node
// PostToolUse hook for Write and Edit: checks the text Claude just put in a file against the rules that can be counted,
// and tells Claude which sentences to fix. It never blocks: Claude decides, because a rule can be wrong for one sentence.
const fs = require('fs');
const path = require('path');

const MAX_WORDS = 20; // the skill asks for 15; a sentence just over that is not worth a second edit
const MAX_FINDINGS = 6;
const MIN_WORDS = 4; // shorter pieces are labels, not sentences

const PROSE_FILES = ['.md', '.mdx', '.txt'];
const PAGE_FILES = ['.html', '.svelte', '.vue', '.jsx', '.tsx', '.astro'];
const SLASH_COMMENT_FILES = [...PAGE_FILES, '.js', '.cjs', '.mjs', '.ts', '.css', '.scss'];
const HASH_COMMENT_FILES = ['.py', '.sh', '.yml', '.yaml'];
// Files a model reads have their own rules, see the skill.
const MODEL_FILES = /(^|\/)(SKILL|AGENTS|CLAUDE|MEMORY)\.md$|\/(memory|\.claude|\.agents|prompts?)\//i;

const HABITS = [
  { name: 'filler word', test: /\b(simply|seamless(ly)?|robust|crucial|leverag\w+|effortless(ly)?|it['’]s worth noting|please note|delve|boasts?|serves as)\b/i },
  { name: '"not X, it is Y"', test: /\b(isn['’]t|is not|aren['’]t|not) (just|only|about)\b.*\b(it['’]s|but|they['’]re)\b/i },
  { name: 'name in a sentence of its own', test: /^(this|that|it) is (called|known as)\b/i },
  // "Do nothing" is a normal thing to say about code, so comments skip this one.
  { name: '"nobody" or "nothing" for effect', skipInComments: true, test: /\b(nobody|no one|nothing)\b/i },
  { name: 'disclaimer', test: /\bnot (investment|financial|legal|medical) advice\b/i },
  { name: 'metaphor that sells', test: /\b(game.changer|at its core|in today['’]s|the key takeaway|the bottom line)\b/i },
];

const proseOf = (text) =>
  text
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '\n')
    .replace(/^\s*(\||#|>).*$/gm, '\n') // tables, headings, quotes
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`[^`\n]*`/g, 'code')
    .replace(/<\/?[a-z][^>]*>/gi, '\n') // HTML inside markdown
    .replace(/^\s*([-*+]|\d+\.)\s+/gm, '\n')
    .replace(/\*\*|__/g, '');

const looksLikeCode = (text) => /[;={}]|=>|['"]: ?['"]/.test(text);

// The words between two tags. Code that sits between ">" and "<" is left out by its signs.
const pageTextOf = (text) =>
  [...text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').matchAll(/>([^<>]+)</g)]
    .map(([, piece]) => piece.replace(/\{[^{}]*\}/g, 'value').trim())
    .filter((piece) => !looksLikeCode(piece))
    .join('\n\n');

// Comments, one block for each. Notes to tools, @param lines and commented-out code are left out.
const TOOL_NOTE = /^(!|@|eslint|prettier|ts-|istanbul|c8 |noqa|type:|#)/;
const LICENCE = /©|\(c\)|copyright|licen[cs]e/i;
const commentsOf = (text, lineMark) => {
  const fullLine = new RegExp(`^\\s*${lineMark}+\\s?(.*)$`);
  const endOfLine = new RegExp(`\\s${lineMark}+\\s(.*)$`);
  const blocks = [...text.matchAll(/\/\*([\s\S]*?)\*\/|<!--([\s\S]*?)-->/g)].map(([, slash, html]) =>
    (slash ?? html).replace(/^\s*\*+ ?/gm, '').replace(/^\s*@.*$/gm, '')
  );
  const lines = text.split('\n').map((line) => {
    const full = line.match(fullLine)?.[1].trim();
    const comment = full ?? line.match(endOfLine)?.[1].trim() ?? '';
    if (TOOL_NOTE.test(comment) || looksLikeCode(comment)) return '';
    return full === undefined ? `\n${comment}\n` : comment; // a comment after code is not part of the comment above it
  });
  return [...blocks.filter((block) => !looksLikeCode(block) && !LICENCE.test(block)), lines.join('\n')]
    .map((comment) => comment.replace(/`[^`\n]*`/g, 'code'))
    .join('\n\n');
};

const sentencesOf = (text) =>
  text
    .split(/\n\s*\n/)
    .flatMap((block) => block.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[^a-z])/))
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.split(' ').length >= MIN_WORDS);

const problemsOf = (sentence, isComment) => {
  const words = sentence.split(' ').length;
  return [
    ...(words > MAX_WORDS ? [`${words} words`] : []),
    ...HABITS.filter(({ test, skipInComments }) => !(isComment && skipInComments) && test.test(sentence)).map(({ name }) => name),
  ];
};

const { tool_input: input = {} } = JSON.parse(fs.readFileSync(0, 'utf8'));
const file = input.file_path || '';
const extension = path.extname(file).toLowerCase();
const written = input.content ?? input.new_string ?? '';

const texts = [
  { text: PROSE_FILES.includes(extension) && proseOf(written) },
  { text: PAGE_FILES.includes(extension) && pageTextOf(written) },
  { text: SLASH_COMMENT_FILES.includes(extension) && commentsOf(written, '//'), isComment: true },
  { text: HASH_COMMENT_FILES.includes(extension) && commentsOf(written, '#'), isComment: true },
].filter(({ text }) => text);

if (texts.length && !MODEL_FILES.test(file)) {
  const findings = texts
    .flatMap(({ text, isComment }) =>
      sentencesOf(text).map((sentence) => ({ sentence, problems: problemsOf(sentence, isComment) }))
    )
    .filter(({ problems }) => problems.length);

  if (findings.length) {
    const list = findings.slice(0, MAX_FINDINGS).map(({ sentence, problems }) => `- (${problems.join(', ')}) ${sentence}`);
    const rest = findings.length > MAX_FINDINGS ? `\nAnd ${findings.length - MAX_FINDINGS} more like these.` : '';
    const additionalContext = [
      `ai-deslop check of ${path.basename(file)}. If people read this text, fix these sentences now:`,
      `${list.join('\n')}${rest}`,
      'Keep the facts. Leave a sentence as it is when it is a quote, a legal text, or the words of the person you work for.',
    ].join('\n');
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext } }));
  }
}
