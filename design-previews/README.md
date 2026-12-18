# Herostic design previews

Open `index.html` to compare every page in all three designs, on desktop or mobile.
It also works by double-clicking the file. For smooth page changes, run this in this folder:

    python3 -m http.server 8765 --bind 127.0.0.1

Any page can be opened in a design by adding `?d=a`, `?d=b` or `?d=c`.

| File | Purpose |
|---|---|
| `assets/css/herostic.css` | Design A and the shared base |
| `assets/css/pages.css` | Structure of the extra pages |
| `assets/css/b.css`, `assets/css/c.css` | Designs B and C |
| `assets/js/views.js` | Page layouts |
| `assets/js/app.js` | Demo behaviour (bag, search, filters, menus) |
| `assets/js/data.js`, `content.js` | Snapshot of store products and policies |
| `screenshots/` | Every page, by design and screen size |

Prototype only. Nothing here connects to Shopify, and no theme files are used or changed.
