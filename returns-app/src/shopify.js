/* Shopify Admin API. The key lasts 24 hours and is asked for again when needed */
const VERSION = '2026-10';
let saved = null;

export const forgetToken = () => { saved = null; };

async function token(env) {
  if (saved?.shop === env.SHOP && saved.until > Date.now()) return saved.value;
  const answer = await fetch(`https://${env.SHOP}/admin/oauth/access_token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: env.SHOPIFY_CLIENT_ID,
      client_secret: env.SHOPIFY_CLIENT_SECRET,
    }),
  });
  if (!answer.ok) throw new Error(`Shopify did not give a key (${answer.status})`);
  const { access_token: value, expires_in: seconds } = await answer.json();
  saved = { shop: env.SHOP, value, until: Date.now() + (seconds - 300) * 1000 };
  return value;
}

export async function admin(env, query, variables) {
  const ask = async () => fetch(`https://${env.SHOP}/admin/api/${VERSION}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': await token(env) },
    body: JSON.stringify({ query, variables }),
  });
  let answer = await ask();
  if (answer.status === 401) {
    forgetToken();
    answer = await ask();
  }
  if (!answer.ok) throw new Error(`Shopify answered ${answer.status}`);
  const { data, errors } = await answer.json();
  if (errors?.length) throw new Error(`Shopify: ${errors.map((error) => error.message).join('; ')}`);
  return data;
}

/* The one change in a mutation's answer, or an error with Shopify's own words */
export async function change(env, query, variables) {
  const [result] = Object.values(await admin(env, query, variables));
  if (result.userErrors.length) throw new Error(`Shopify: ${result.userErrors.map((error) => error.message).join('; ')}`);
  return result;
}
