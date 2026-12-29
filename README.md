# MasteryMint

Turn any topic or document into a study module: a summary, a mind map, flashcards and a quiz.

**Try it: [masterymint.me](https://masterymint.me)**. It's free and needs no account.

## What it does

- **Study modules** from a topic, pasted notes, or a PDF, Word (.docx) or text file
- **Daily session** of ten mixed cards and questions, about five minutes
- **Learning from mistakes**: every answer shows the source sentence, and missed questions return the next day, then after 3 and 7 more
- **Flashcards** that come back after 1, 7 or 30 days depending on how well you remembered them
- **Quizzes** at three difficulty levels, with a review of your answers
- **Knowledge tracker** showing mastery per topic, review dates, study time and a CSV export

## How it works

Everything runs in the browser. There is no server and there are no API keys.

| Part | How |
| --- | --- |
| Topics | Article text from the Wikipedia API, linked and credited on each module |
| Documents | Read on the device with pdf.js and mammoth, never uploaded |
| Study material | Built from the source text: sentence splitting, key term scoring, definition detection and gap-fill questions with matched wrong answers (`src/services/material/generate.ts`) |
| Storage | `localStorage`, on the visitor's own device |

The questions use sentences from the source, so nothing is made up. The trade-off is that they test what the text says and don't rephrase it. Scanned PDFs can't be read, and English works best.

The first version (2025) used Supabase for accounts and storage and a language model to write the material. Its database schema is still in `supabase/migrations`.

## Run it

```bash
npm install
npm run dev
```

`npm test` runs the tests, `npm run lint` checks the code and `npm run build` type-checks and builds to `dist`.

## Built with

React 18, TypeScript, Tailwind CSS, Vite, Subframe components and Mermaid
