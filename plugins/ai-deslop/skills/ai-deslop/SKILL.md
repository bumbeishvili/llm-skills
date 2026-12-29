---
name: ai-deslop
description: Write text that people understand on the first read and that contains only true, checkable statements. Applies to chat replies, page copy, labels and help text, markdown docs, READMEs, commit bodies, PR descriptions and code comments. Has a separate short rule set for files a model reads (SKILL.md, AGENTS.md, CLAUDE.md, specs, prompts). Use when writing or editing prose of any kind, when someone says a text is unclear, too long or reads as AI-generated, or when asked to deslop, simplify, shorten or clean up the writing in a file.
---

# ai-deslop

The goal: the reader understands the text on the first read, and everything in it is true.

Write for this reader unless the user describes another one. They own the project. They did not watch you work. English is their second language. They read once, on a phone.

## Before you write

1. **Find the question.** The first sentence answers it, in the reader's own words.
2. **Pick what the reader needs next:** the answer, a decision they must make, or a problem that affects them.
3. **Leave out the rest.** How you worked, what you checked and what you noticed on the way stay out, unless the reader has to act on it.
4. **Keep a chat reply to five short sentences or fewer.** The reader can ask for more. Go longer when they ask for detail, steps or a report. A length limit from the reader replaces this one.

### What always stays

A short text can mislead by what it leaves out. Keep these, even when space is tight:

- Every decision the reader must make. If they do not all fit, give the number: "Two more things need your decision."
- The bad side of a good number: the worst result, the losses, or the cases it does not cover.
- How sure you are: "one run only", "not tested", "a guess".

Drop background, method and extra examples first.

## Write

- **Shorten by removing facts.** Keep full sentences for the facts that stay. Squeezing the same facts into fewer words makes a text harder to read.
- **Use words the reader already uses.** While you work you invent names for things, such as "the lead", "a stint" or "the second pass". The reader has never seen them. Describe the thing in plain words. Do the same for file names, setting names, ticket numbers and abbreviations.
- **Say who does what.** "The site sells half of the shares" is clear. "Half is sold under the slice setting" is not.
- **Put one idea in each sentence.** Use common words.
- **Explain a rule with one example that has real values.** Start from something the reader can picture, such as "You have $10,000", and follow it to the result.
- **Give each number its meaning:** what was counted, what it is compared with, and if it is good or bad.
- **Use the same word for the same thing** in the whole text.
- **On a page, say what the person sees or what happens when they use it.** Write a full sentence for a description. Use the term that the reader's field uses.

## Examples

A reply about a test. The first version has all the facts, but the reader has to know what "map", "pick" and "pair" mean.

> Before: Yes, with two fixes. Start each map from the previous fit's pick, since the library settings saw 2010-25. Judge each pair on the year after both.
>
> After: Yes. There is one problem. Today's settings were chosen with 2010-2025 prices, so a test on older years can look too good. I will start every test from the same simple settings.

A rule. The first version is correct and abstract. The second one can be followed.

> Before: Each older price is worth an equal part of the money, so with 4 prices a win against 3 of them puts 75% into the fund.
>
> After: You have $10,000. The rule compares today's price with 4 older prices, and each one decides about $2,500. Today is higher than 3 of them, so $7,500 goes into the fund. The other $2,500 stays in cash.

A progress report. The first version tells what the writer did.

> Before: Root cause was a stale cache key in the export path; patched, re-ran the suite (212 passing) and verified against staging.
>
> After: The export works again. It was sending yesterday's file. The fix is not live yet: publish it when you are ready.

Help text on a page.

> Before: Smoothing window for baseline normalization.
>
> After: Compares today with the average of the last 30 days, so one unusual day does not change the result.

## When the reader says it is unclear

New wording for the same sentences fails again. Go back to the question. Write only the answer, with none of the terms from your last reply, and add one example with real values. If the complaint is about text on a page, change that text and show the new version.

## Keep it true

These rules outrank every other rule here.

- Give a number you measured or can source. With no number, describe what happens.
- Write "the most", "the biggest" or "the main cause" only after you compared the options.
- Name the source of a claim, or say that it is your own opinion.
- Say plainly what you do not know or did not check.
- Compare each statement about code or data with the code or data.
- When you simplify, keep the statement correct.

## Habits that sound like a machine

| Habit | Write this |
|---|---|
| "It's not X, it's Y" | Y, once |
| A short wise line at the end | Stop at the last fact |
| Three items for rhythm | The items that exist |
| ", making it easy to…" at the end of a sentence | A new sentence, or nothing |
| "Serves as", "boasts", "features" | "Is", "has" |
| "Robust", "seamless", "crucial", "simply", "it's worth noting" | Nothing |
| A metaphor | The literal words |
| Several em dashes | Full stops |
| Praise for the question, an offer of more help | The answer, then stop |
| Bold and bullets in a short answer | Plain sentences |

One of these in a text is fine. Several together are what people notice.

## Check before you send

1. Read only the first sentence. It answers the question.
2. Look at each name and term. A person who never saw your work knows it, or the text explains it.
3. Take out each sentence in turn. If the reader loses nothing, leave it out.
4. Read what is left as this reader, once. Each sentence has a subject and a verb.

A file needs the same check after you write it. Fix every copy of a sentence that appears in several files.

## Files a model reads

For SKILL.md, AGENTS.md, CLAUDE.md, specs and prompts:

- Keep the headings, bullets, bold keys, tables and code blocks.
- Say what to do. Put the thing to avoid second, and only when it is needed.
- State each rule once, in one place.
- Give a condition the model can test, in place of a saying.
- Show one example of the result you want.
- Make the text agree with the code it describes.

## Cleaning up an existing file

"Deslop this" means edit the file. "Audit this" means report first and wait.

1. Read the whole file and what it links to.
2. Compare its claims with the code or data. Fix wrong claims first, and report them separately.
3. Ask what the file is for. Remove the parts that do not serve that, including whole sections.
4. Rewrite what is left with the rules above, then do the check.
5. Report the wrong claims you found, then what you removed.
