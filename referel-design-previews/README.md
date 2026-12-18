# Herostic reference design

A standalone design preview. It takes shopping patterns from Bewakoof, The Souled Store and Powerlook and gives them a Herostic look.
It is not theme code. Nothing here is connected to Shopify, and nothing in `theme/` or `design-previews/` was changed.

Open `index.html` to review every page on desktop and mobile. No server or install is needed.

- `assets/css/shop.css`: all styles
- `assets/js/shop.js`: page layouts and demo behaviour
- `assets/js/data.js`, `content.js`: a copy of the live products and policies
- `screenshots/`: full-page images, desktop and mobile

## What came from where
- Bewakoof: item count beside the title, filter sidebar with counts, percent-off prices, product photo thumbnails
- The Souled Store: banner carousel, theme tiles, tabbed grid, fit and fabric tags
- Powerlook: price-led tiles, banner followed by a product row, phone tab bar

Their logos, photos, text, colours and code are not used.

## Left out because Herostic has no data for it
Coupons, star ratings, customer counts, member prices, free-shipping claims and pincode checks.

## Needs work in the real store
- Wishlist: the theme has none. It needs custom code or an app.
- Shop by theme: needs a collection or tag for each theme.
- Colour, style and sale filters: need product data set up in Shopify's filter settings.
- Rupee sign: the live store shows "Rs." and this design uses "₹", which is a currency setting.
- Front / Back switch: needs each product's back photo marked, or kept in a fixed position.

Dashed boxes mark places where Shopify or Judge.me content loads. The blog posts, the About page wording and the gift card are samples.

## Colour options
Open `color-options.html` to compare eleven colour themes with the current blue. Any page shows a theme when you add `?theme=black`, `orange`, `wine`, `green`, `marigold`, `chocolate`, `navy`, `purple`, `teal`, `gold` or `lime`.
