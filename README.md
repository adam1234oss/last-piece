# Last Piece — Jigsaw repair studio

**[Open the live app](https://adam1234oss.github.io/last-piece/)** · Free, runs entirely in your browser, and your photos never leave your device.

![Last Piece](preview.png)

Missing a jigsaw piece? Photograph the gap and the picture on the puzzle box. Last Piece traces the hole, finds the missing artwork on the box, and builds a printable replacement sheet measured to your ruler. No box? Give it a gold finish — or save the last move for someone else inside a playable postcard.

## What you can do

- **Trace the gap:** tap inside the hole to flood-fill the opening, tune color tolerance and edge offset, or draw and erase with a brush. Add, undo, clear, zoom and pan are built in.
- **Match the box art:** local pyramid template matching runs in a Web Worker (with a main-thread fallback). Fine-tune scale and rotation by dragging, compare with a ghost overlay, or align two landmark points by hand.
- **Preview before you print:** switch the Print stage between **Piece** (cut preview), **Print sheet** (a live preview drawn from the exact same layout math as the PDF) and **In place** (the piece placed back in your puzzle photo, with a Show gap toggle).
- **Print to size:** enter the gap width in mm or inches and choose US Letter or A4. The PDF includes three sizes (98%, 100%, 102%), a paper test outline, patch dimensions and a **50 mm calibration ruler**. Geometry is always computed in millimeters, so changing display units never changes print scale.
- **Gold paper & moving railway:** gold repairs unlock a moonlit night train with lanterns. The sample board on the home page is interactive — drag or tap the last piece to start the crossing.
- **Playable postcards:** write a greeting, a note and your name. A self-contained offline HTML file is exported with a custom postage stamp and postmark. Whoever receives it taps the picture to fit the piece and reveal your message.
- **Easy photo import:** pick a photo, drop an image anywhere on the page, or paste with ⌘V / Ctrl+V.

## Privacy

Everything happens locally in your browser: photo decoding, outline tracing, template matching, postcard rendering and PDF generation. There is no server, no analytics and no network upload. Reloading the page clears the editor.

## Built with

Plain HTML, CSS and JavaScript with Canvas 2D — no frameworks, no bundler and no runtime dependencies. Fonts are bundled locally (Fraunces and DM Sans, SIL Open Font License). You can also open `index.html` directly from your disk as a local file and it works offline.

## Running locally

Open `index.html` directly in a modern browser, or serve this folder on port 8000 with Python:

```sh
python3 -m http.server 8000
```

## Tests

Browser regression checks for Chrome via the DevTools Protocol live in the project's `production/` scripts and cover:

- Photo tracing, brush edits, undo, auto matching, two-point alignment and gold finish
- PDF page boxes, embedded artwork dimensions (mm and inch labels), and the 50 mm ruler
- Desktop and phone layouts, touch drift tolerance, timeline scrubbing, reduced motion and keyboard controls
- Postcard customization (greeting, note and signature), offline replay and markup-injection safety

Physical printing and fit on a real puzzle still need a paper test on your own printer. Always verify the 50 mm calibration bar and try the paper outline before gluing card.

## Credits & model notes

- Sample illustration **Autumn Crossing**: original woodblock-style artwork generated for this project; the train, water, birds, leaves, night lighting and lanterns are animated in original Canvas 2D code.
- Base application and railway animation: built with **GPT-6.3 Astra** (Codex).
- Finishing-touch revamp (live print-sheet preview, in-place check, postcard stamp/greeting/signature, drag-and-drop and paste import, launch polish) and release packaging: built with **Kimi K3.2 Flash** for the Kimi Flash Challenge (`#KimiFlash`).

## License

MIT License for the code — see [LICENSE](LICENSE). Font licenses for Fraunces and DM Sans (SIL Open Font License 1.1) are in `assets/`.
