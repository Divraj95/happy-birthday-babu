# Birthday door game

A tiny mobile-first web game: walk to the cottage door, step inside, and the party starts
(cake with "25" candles to blow out, balloons, confetti, fireworks, a personal message and a
chiptune "Happy Birthday").

## Personalise
Edit `config.js` (name, message, signature). Nothing else needs changing.

## Run locally
Any static server, e.g. `python3 -m http.server` in this folder, then open http://localhost:8000.
`python3 tools/bundle.py` writes a single-file `preview.html` you can open directly.
Add `#party` to the URL to jump straight to the celebration.

## Controls
Tap or hold where you want her to walk. Arrow keys / WASD on a computer.

## Art & licence
Pixel art from **Minifantasy by Krishna Palacio** (A Myriad Of NPCs, Towns II, Plants & Foliage,
UI Overhaul), used under the packs' commercial licence. `assets/` holds only the crops the game
uses, generated from the purchased packs by `tools/build_assets.py`. Those images may not be
reused or redistributed as standalone assets.
