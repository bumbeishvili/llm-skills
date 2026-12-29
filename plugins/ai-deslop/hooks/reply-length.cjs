#!/usr/bin/env node
// Stop hook: asks for one shorter version when a reply is over the reader's own limit.
// The limit is AI_DESLOP_MAX_CHARS, set under "env" in a Claude Code settings file. Without it the hook does nothing.
const fs = require('fs');

const LIMIT_NAME = 'AI_DESLOP_MAX_CHARS';

// Code, web addresses and the opening line that some projects require are not prose, so they do not count.
const NOT_PROSE = [/```[\s\S]*?```/g, /https?:\/\/[^\s)]+/g, /^\s*I['’]ve read custom instructions\.?\s*/i];

const readLimit = () => {
  const value = process.env[LIMIT_NAME];
  if (!value) return null;
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit <= 0) {
    throw new Error(`${LIMIT_NAME} must be a whole number above 0, but it is "${value}".`);
  }
  return limit;
};

const countProse = (text) => NOT_PROSE.reduce((rest, pattern) => rest.replace(pattern, ''), text).trim().length;

const limit = readLimit();
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const length = countProse(input.last_assistant_message || '');

// stop_hook_active is true when Claude is already answering this hook, so it asks only once.
if (limit && !input.stop_hook_active && length > limit) {
  const reason = [
    `Your reply has ${length} characters. The reader's limit is ${limit}.`,
    'Send a new version that fits. Keep the answer, every decision the reader must make, the bad side of a good number, and how sure you are. Remove other facts, and keep full sentences.',
    'Send only the new version, with no comment about its length.',
    'If the reader asked for a longer text in their last message, reply only: "The full text is above."',
  ].join(' ');
  console.log(JSON.stringify({ decision: 'block', reason }));
}
