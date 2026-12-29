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
- **Remove each word that adds no meaning.** Try the sentence without the word. If it says the same, use the shorter one. The usual ones:
  - words the reader assumes: "a *heavy* ball", "carries *its own* oxygen", "burns the fuel *that it has*"
  - "only", "just", "still", "very", "actually", "also"
  - an opening before the point: "You can feel the same thing if you…", "To stay there, it has to…"
  - "so", "but" and "because" between facts whose link is clear. Use one such word in a sentence at most.
  - a reason the reader would not ask for: "Fuel is 90% of the weight, *because the first fuel burned has to lift the rest*". Give a reason when the reader would ask why, or needs it to decide.
  - a "not" sentence about something the reader never thought, such as "It does not need air to push on"
- **Say who does what.** "The site sells half of the shares" is clear. "Half is sold under the slice setting" is not.
- **Keep each sentence to 15 words or fewer, with one or two actions.** "It drops its empty tanks, starts the next engine and tilts to the side" has three actions, so it becomes two sentences. Use the words a person learns in the first year of English: "gets faster" in place of "accelerates".
- **Keep together what belongs together, inside that limit.** A name, a reason or a result goes in the same sentence as the thing it explains: "the broker asks for more cash, which is called a margin call". Start a new sentence for a new idea.
- **Explain a topic in two paragraphs and 100 words at most,** unless the reader asks for a long text. Say how the thing works and what follows from it. Leave out exceptions, other countries, side costs and history. Cases that follow the same rule share a sentence.
- **Tell a process in the order it happens.** Start at the first event and follow the thing to the end: "When the engines start, …", "After a few minutes, the rocket drops …", "Then the engine stops, and …". Keep these time words, because they carry the order. Put a fact about the thing at the moment where it matters, or leave it out.
- **Explain a rule with one example, and use as few numbers as it needs.** Use at most four numbers in an explanation, and explain the rest in words. A reader who asked about one calculation gets that calculation in full.
- **Give each number its meaning:** what was counted, what it is compared with, and if it is good or bad. Put the good and the bad side in the same sentence.
- **Use the same word for the same thing** in the whole text.
- **On a page, say what the person sees or what happens when they use it.** Write a full sentence for a description. Use the term that the reader's field uses.
- **In a code comment, say why the code is like that.** One or two sentences are enough. Leave out a comment that repeats the line below it.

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

A post that explains a topic. The first version gives each case its own paragraph, adds a number to every sentence, and ends with advice. The second one says it once.

> Before: If you borrow as much as you invest, your gains double. Your losses double too.
>
> You have $10,000 and borrow another $10,000. If the stock rises 10%, it is worth $22,000. You pay back the loan and keep $12,000. You gained 20%.
>
> If the stock falls 10%, it is worth $18,000. You keep $8,000. You lost 20%.
>
> When the price falls far enough, the broker asks you to add cash. This is called a margin call.
>
> Before you borrow, ask your broker how far the price can fall. Not investment advice.
>
> After: If you borrow as much as you invest, a 10% rise in the stock makes you about 20%, and a 10% fall costs you about 20%. The loan stays the same when the stock drops, so the whole loss comes out of your own money. When too little of your money is left, the broker asks for more cash, which is called a margin call, and sells your stock if you do not send it.

The same facts with fewer words.

> Before: The rocket does not need ground or air to push on, so it works in empty space too, but it has to carry its own oxygen, because its fuel cannot burn without it. Empty tanks are useless weight, so the rocket drops them on the way up.
>
> After: Space has no air, so the rocket carries oxygen to burn its fuel. It drops empty tanks on the way up.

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
| A short second sentence that echoes or turns the first: "Your gains double. Your losses double too." | One sentence that says both |
| A lesson, advice or a wise line at the end | Stop at the last fact |
| A last sentence that repeats an earlier fact with more drama: "…and nobody has built such a machine" | Nothing. The earlier sentence said it |
| "Nobody", "nothing", "no one", "never" for effect | The plain fact: "No quantum computer today is big enough" |
| A disclaimer nobody asked for: "Not investment advice" | Nothing. If a specific statement is uncertain, say so in that statement |
| "This is called X" as its own sentence | The name inside the sentence that describes it |
| A number in every sentence | One example, then words |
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
4. Read what is left as this reader, once. Each sentence has a subject and a verb. Join two sentences when the second only finishes the first.
5. Go through the text word by word and remove each word that changes nothing.
6. Split each sentence that has over 15 words or over two actions.
7. In an explanation or a post, count the paragraphs, the words and the numbers. Over two paragraphs, 100 words or four numbers, first remove words that add no meaning, then the least needed facts.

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
