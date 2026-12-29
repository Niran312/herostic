# Herostic returns

A small private app. When a customer sends the return form, it creates a **return request** on the order in Shopify.
The store then approves or declines it on the order page.

For each request it:

1. checks that Shopify sent it, the customer is logged in, and the order is theirs;
2. checks the rules: 5 days after delivery (14 days after dispatch if there is no delivery date), one request per order;
3. creates the return request with the reason and the customer's words;
4. adds the tag `Return requested`, and puts the photo and video links in the order's Notes.

It never approves, refunds or cancels anything.

**Status:** runs on this computer only. It is not installed on any store, and the theme's form does not use it yet.

## Try it

Needs Node 22. There is nothing to install.

    npm test
    npm run demo      # then open http://localhost:4100

## What the form sends

`POST /apps/returns/request` on the shop, as JSON:

    { "orderId": "123", "lineItemId": "456", "problem": "damaged" or "size", "want": "refund" or "exchange",
      "newSize": "L", "details": "...", "photos": ["https://cdn.shopify.com/..."], "video": "https://cdn.shopify.com/..." }

The answer is `{ "ok": true, "return": "#1001-R1", "tagged": true, "noted": true }` or `{ "ok": false, "code": "...", "message": "..." }`.

## To put it online later

1. Create the app in the Shopify Dev Dashboard, in the same organisation as the store.
2. Put the worker on Cloudflare. Set `SHOP`, `SHOPIFY_CLIENT_ID` and `SHOPIFY_CLIENT_SECRET` as secrets, never in a file here: this project is public.
3. Fill in `shopify.app.toml`, deploy it, and install the app on the store.
4. Connect the theme's return form.
5. In Shopify Flow, add: trigger Return declined, action Add order tags, tag `Return cancelled`.
