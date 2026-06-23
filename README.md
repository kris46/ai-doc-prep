# AI Document Prep Studio

Convert PDF, Word, Excel, CSV and HTML files into structured Markdown —
entirely in the browser. No file content is ever uploaded to a server.

This is a deliberately scoped **MVP** of the larger product brief: the
converters, the "rule engine" (heading detection, paragraph merging, header
stripping), output profiles, AI chunking, and quality analysis are all real
and working. A few items from the original brief — OCR, true PDF table
reconstruction, batch/ZIP processing, and offline PWA support — are **not**
included; see [Known limitations](#known-limitations) for why, and how to
add them.

The UI is a 3-column dashboard (Upload & Settings / Markdown Preview /
Document Analysis) inside a browser-chrome shell, with a real light/dark
theme toggle (persisted to `localStorage`) and a reset button — both fully
functional, not decorative chrome.

## Quick start

```bash
npm install
npm run dev       # http://localhost:5173
```

```bash
npm run build     # production build -> dist/
npm run preview   # serve the production build locally
npm run test      # run the test suite (vitest)
npm run lint      # eslint
```

## Deploying to GitHub Pages

This repo includes `.github/workflows/deploy.yml`, which builds, tests, and
deploys automatically on every push to `main`.

1. Push this repo to GitHub.
2. In the repo settings → **Pages**, set **Source** to **GitHub Actions**.
3. Push to `main`. The workflow lints, tests, builds, and publishes
   `dist/` to GitHub Pages.

You don't need to set a `base` path per-repo — `vite.config.ts` uses
`base: './'` (relative asset paths), so the same build works whether it's
served from `https://<user>.github.io/` or
`https://<user>.github.io/<repo-name>/`.

To deploy manually instead (no Actions): run `npm run build`, then push the
contents of `dist/` to a `gh-pages` branch (e.g. with the `gh-pages` npm
package), or drag the folder into any static host (Netlify, Vercel,
Cloudflare Pages all work identically since this is a 100% static app).

## Before you deploy: one dependency fix

`xlsx` (SheetJS) has two known, unpatched advisories on the npm registry
([GHSA-4r6h-8v6p-xvw6](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6),
[GHSA-5pgg-2g8v-p4x9](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9)).
SheetJS stopped publishing fixed versions to npm and now distributes patched
builds from their own CDN. Before shipping to production, run:

```bash
npm uninstall xlsx
npm install https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz
```

(Check [cdn.sheetjs.com](https://cdn.sheetjs.com/) for the current latest
version — `0.20.3` may be out of date by the time you read this.) This
couldn't be done automatically in the environment this project was
generated in, because `cdn.sheetjs.com` isn't on its network allowlist.

## How it works

```
File → Detect format → Extract → Normalize → Apply rules → Generate Markdown → Analyze
```

All of it runs client-side:

| Format | Library |
|---|---|
| PDF | [pdf.js](https://github.com/mozilla/pdf.js) — text + font-size based heading heuristics |
| DOCX | [Mammoth](https://github.com/mwilliamson/mammoth.js) |
| XLSX / CSV | [SheetJS](https://www.npmjs.com/package/xlsx) |
| HTML | native `DOMParser` + a small custom block-walker (`src/lib/converters/html-to-blocks.ts`), shared with the DOCX converter |
| Markdown rendering (preview) | [marked](https://github.com/markedjs/marked) + [DOMPurify](https://github.com/cure53/DOMPurify) |

Source layout:

```
src/
  lib/
    converters/       one file per input format, all returning ExtractedBlock[]
    normalize.ts       merge-broken-paragraphs, remove-repeated-headers, etc.
    markdown.ts         output-profile templating, TOC, front matter
    chunk.ts            token-budget chunking for the RAG profile
    analyze.ts          quality report (word/token counts, warnings)
    pipeline.ts         orchestrates the stages above
  components/           UI (upload zone, settings, pipeline rail, preview, analysis)
```

Every stage is unit tested independently (`src/lib/__tests__/`), and
`src/__tests__/App.test.tsx` runs a real CSV through the full pipeline
end-to-end inside the test suite — not mocked.

## Output profiles

- **Standard** — clean Markdown mirroring the source structure.
- **AI-Friendly** — adds a YAML front-matter block (title/source/pages) and
  normalizes heading levels so the shallowest heading is always H1.
- **RAG-Optimized** — same as above, plus chunks the body with
  `source` / `chunk` / `total_chunks` front matter per chunk, suited to
  vector-store ingestion.
- **Meeting Notes** — best-effort keyword bucketing of paragraphs into
  Attendees / Decisions / Action Items / Risks / Follow Up / Notes. This is
  regex-based, not NLP — it won't catch everything, and that's expected for
  a deterministic, no-AI-calls approach.

## Known limitations

These are intentional MVP scoping decisions, not bugs:

- **No OCR.** Scanned/image-only PDFs return a warning instead of text.
  [Tesseract.js](https://github.com/naptha/tesseract.js) is the natural
  add-on, but it's a large WASM payload and noticeably slower — it changes
  the product's "fast and lightweight" pitch, so it's left as an opt-in
  extension rather than bundled by default.
- **No real PDF table reconstruction.** PDF has no semantic table markup;
  reconstructing tables from text coordinates is the hardest, longest-tail
  problem in this space (there's no browser equivalent of Camelot/Tabula).
  The app detects likely tabular content and tells you to export as
  XLSX/CSV instead, rather than emitting a wrong table.
- **Heading detection is a heuristic**, based on relative font size (PDF)
  or real heading tags (DOCX/HTML, which is reliable). It works well on
  typical reports and fails on multi-column layouts or PDFs with a single
  uniform font size — there's no way around this without a layout model.
- **Token counts are estimates**, not exact BPE counts. A real tokenizer
  (`js-tiktoken`) was tried and removed — the cl100k merge-rank table alone
  is ~2MB gzipped, which is a lot to download for one stat in an app whose
  pitch is staying small. See the comment in `src/lib/tokens.ts` for the
  two-line change to swap in exact counts if you'd rather have those.
- **No batch processing, ZIP support, or offline PWA mode.** Straightforward
  to add later; left out to keep the initial scope shippable.
- **Spreadsheets are capped** at 1000 rows / 40 columns per sheet (with a
  warning) so a huge file can't freeze the tab. Raise the constants in
  `src/lib/converters/sheet.ts` if you need more and don't mind the risk.

## License

MIT — do whatever you want with it.
