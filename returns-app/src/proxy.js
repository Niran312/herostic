/* Checks that a request really came through Shopify, and which customer is logged in.
   https://shopify.dev/docs/apps/build/online-store/app-proxies/authenticate-app-proxies

   Shopify signs the parameters glued together without separators, so extra parameters could be used to
   fake a customer. This app needs none: only Shopify's own five are accepted, each with a strict value. */
const KEYS = ['logged_in_customer_id', 'path_prefix', 'shop', 'signature', 'timestamp'];
const MAX_AGE = 90;

export async function readProxy(url, { secret, shop, prefix, now = Date.now() }) {
  const pairs = [...url.searchParams];
  const params = Object.fromEntries(pairs);
  if (pairs.length !== KEYS.length || KEYS.some((key) => !(key in params))) return null;
  const { logged_in_customer_id: customer, path_prefix: path, shop: from, signature, timestamp } = params;
  if (!/^\d*$/.test(customer) || path !== prefix || from !== shop) return null;
  if (!/^\d+$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > MAX_AGE) return null;
  if (!/^[0-9a-f]{64}$/.test(signature)) return null;

  const message = `logged_in_customer_id=${customer}path_prefix=${path}shop=${from}timestamp=${timestamp}`;
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const bytes = Uint8Array.from(signature.match(/../g), (pair) => parseInt(pair, 16));
  if (!(await crypto.subtle.verify('HMAC', key, bytes, text.encode(message)))) return null;
  return { customer };
}
