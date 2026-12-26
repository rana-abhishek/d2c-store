# Home page directions

Source for the three directions in the Figma file "Kairi Lane Store": A "The shelf", B "From the tree", C "The lane".

- `python3 fonts.py` downloads the fonts, then `node build.mjs` writes `a.html`, `b.html` and `c.html`.
- `packs.mjs` draws the jars, tins and pouches.
- `node screens.mjs` writes every shop and admin screen in the chosen direction, B, to `shop.html` and `admin.html`.
- Photos are CC0; sources are in `photos/credits.json`.
