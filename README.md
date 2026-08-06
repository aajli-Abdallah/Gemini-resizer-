# Gemini Layout Control — Chrome Extension (v2.0.1)

Gives you full control over the layout of Google Gemini's chat interface, focused on one problem: **tables and text getting clipped at the edge of the chat column.**

## Features

- **Full-width tables** — tables are never cut off. If a table is genuinely wider than the chat column, its wrapper scrolls horizontally instead of clipping content.
- **Full-width text** — response text is never truncated, ellipsis'd, or clipped at the container edge.
- **Survives Gemini's re-render** — Gemini often rewrites parts of the response DOM right after the answer finishes streaming. A `MutationObserver` in the content script watches for this and re-applies the fix automatically, so the layout doesn't "snap back" to being clipped a second after the message finishes.
- **Adjustable chat width** — slider (50–100%) in the popup in case you want a wider (or narrower) column than "full width."
- **Instant on/off** — toggle the whole extension, or just the tables/text fixes independently, from the popup. Changes apply immediately, no reload needed on an already-open Gemini tab... well almost — see note below.

## Install (unpacked / developer mode)

1. Download and unzip this folder somewhere permanent (don't delete it after installing — Chrome loads the extension from this folder).
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `gemini-layout-control` folder.
5. Open or refresh **gemini.google.com** — the layout fixes are applied automatically.

## How it works

- `styles.css` forces `max-width: none`, `overflow: visible`, and proper word-wrapping on Gemini's response containers, tables, and table wrappers, all scoped under `html.glc-*` classes.
- `content.js` toggles those classes based on your popup settings (read from `chrome.storage.sync`), and also runs a lightweight `MutationObserver` that strips any inline `max-width` / `overflow` / `white-space` styles Gemini re-applies to tables or text after it finishes rendering a response — so the "cut off" bug can't sneak back in after the fact.

## Notes / limitations

- Google changes Gemini's internal class names periodically. The CSS/JS here deliberately use broad, redundant selectors (attribute-fragment matching like `[class*="markdown"]`) rather than one exact class name, specifically so it keeps working across most of Google's front-end updates — but if Gemini ships a major redesign, some selectors may need updating.
- If you had a Gemini tab open **before** installing, refresh it once so the content script attaches.
- This extension only runs on `gemini.google.com` and only touches layout/CSS — it doesn't read, modify, or transmit any of your conversation data anywhere.

## Files

```
gemini-layout-control/
├─ manifest.json      Manifest V3 config
├─ content.js          Applies settings + defends against re-render clipping
├─ styles.css          The actual full-width table/text CSS
├─ popup.html/.css/.js Settings popup (toggles + width slider)
└─ icons/              Toolbar icons
```
