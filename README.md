# MasteryMint

Turn what you read into what you remember. Give MasteryMint a topic, your notes or a PDF, and it makes a study set: a summary, a map of the ideas, flashcards and a quiz. Then it brings each card and missed question back just before you'd forget it.

**Try it: [masterymint.me](https://masterymint.me)**. It's free and needs no account.

## What it does

- **Study sets** from a topic (via Wikipedia), pasted notes, or a PDF, Word (.docx) or text file. Each one has four steps: Read, Map, Cards and Quiz.
- **Read**: the opening ideas with key terms highlighted, one main idea per section, and the definitions found in the text.
- **Map**: a mind map of the sections and the terms each one mentions, with an outline view for small screens.
- **Cards**: index cards that turn over. "Knew it" spaces a card out (4, 10, 25 days and on); "Didn't know" brings it back tomorrow.
- **Quiz**: every answer shows the sentence it came from. Missed questions come back the next day, then after 3 and 7 more days.
- **Today**: a five-minute daily session that mixes due cards, missed questions and new material from every topic, with a streak.
- **Practice**: decks and quizzes in one place, your own decks, and a quiz on any topic at three levels.
- **Progress**: an activity calendar, quiz scores over time, mastery per topic and a CSV download.
- **Settings**: light and dark themes, and a backup file to move everything to another browser.

## How it works

Everything runs in the browser. There is no server, no account and no API key.

| Part | How |
| --- | --- |
| Topics | Article text from the Wikipedia API, linked and credited on each study set |
| Documents | Read on the device with pdf.js and mammoth, never uploaded |
| Study material | Built from the source text: sentence splitting, key term scoring, definition detection and gap-fill questions with matched wrong answers (`src/services/material/generate.ts`) |
| Spaced repetition | Interval growth per card (`src/services/flashcards.ts`) and a return schedule for missed questions (`src/services/daily.ts`) |
| Storage | `localStorage` on the visitor's device, with backup and restore |

The questions use sentences from the source, so nothing is made up. The trade-off is that they test what the text says and don't rephrase it. Scanned PDFs can't be read, and English works best.

## Design

Index cards, ballpoint ink and a mint highlighter: headings sit above a red rule, text sits on blue lines, and key terms get a highlighter stroke. Type is Bricolage Grotesque for headings and Atkinson Hyperlegible Next for reading. Light and dark themes use the same tokens (`src/index.css`).

## Run it

```bash
npm install
npm run dev
```

`npm test` runs the tests, `npm run lint` checks the code and `npm run build` type-checks and builds to `dist`.

## Built with

React 18, TypeScript, Tailwind CSS, Vite and Lucide icons.

The first version (2025) used Supabase for accounts and storage. Its database schema is still in `supabase/migrations`.
