# Home page directions

Source for the three directions in the Figma file "Kairi Lane Store": A "The shelf", B "From the tree", C "The lane".

- `mkdir -p fonts && python3 fonts.py` downloads the fonts, then `node build.mjs` writes `a.html`, `b.html` and `c.html`.
- `packs.mjs` draws the jars, tins and pouches.
- `node screens.mjs` writes the main shop and admin screens (1 to 17) in the chosen direction, B, to `shop.html` and `admin.html`.
- `node more.mjs` writes the account, checkout, information and admin detail screens (18 to 48) to `more1.html`, `more2.html` and `more3.html`.
- Photos are CC0; sources are in `photos/credits.json`.
