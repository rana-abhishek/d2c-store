# Kairi Lane design system

Direction B, "From the tree". Tokens live in `src/app/globals.css` (`@theme`); shell components in `src/components/site/`.

## Colour
| Token | Value | Use |
|---|---|---|
| `plum` | `#4A1526` | text, demo banner, gift band |
| `saffron` | `#F6B21B` | primary pill buttons (plum text on it) |
| `blush` | `#F6EEF1` | product image wells, disabled |
| `rule` | `#E3D2D8` | borders, dividers |
| `muted` | `#7A5563` | secondary text |
| `night` | `#0D1609` | home hero |
| white | `#fff` | page |

Contrast (WCAG): plum on white 14.7:1, plum on saffron 7.9:1, plum on blush 12.9:1, white on plum 14.7:1, muted on white 6.4:1, muted on blush 5.6:1, white on night 18.5:1. All AA, most AAA.

## Type
- Display: Tiro Devanagari Hindi 400 (`font-display`): headings, logo, category names. Body: Hind 400/500/600 (`font-sans`). Both load latin + devanagari through `next/font/google`. Hindi text carries `lang="hi"`.
- Scale (phone / laptop): h1 46 / 82px, h2 38 / 58px, h3 23px, lead 20px, body 17px, small 15px. Body line-height 1.55; headings balanced.

## Shape and space
- Pill buttons (`rounded-pill`, 999px). Primary: saffron fill. "Add to cart": 1.5px plum outline pill.
- Page gutter 20px on phone, 64px from `lg` (`px-gutter`, `lg:px-gutter-lg`). Product grid 2 columns on phone, 4 on laptop.
- Spacing steps: 4, 8, 12, 16, 24, 40, 64, 112px (Tailwind default 4px scale).
- Full navigation shows from `xl` (1280px); below that the menu button opens the full-screen menu.

## Behaviour
- The top banner is the only demo wording. No link to any admin page, ever.
- Visible focus ring on everything focusable; skip link first; motion respects `prefers-reduced-motion`.
