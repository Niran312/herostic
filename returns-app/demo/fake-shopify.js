/* A pretend Shopify with one order, for the tests and the demo. Nothing leaves this computer */
import { createHmac } from 'node:crypto';

export const SECRET = 'not-a-real-secret';
export const env = { SHOP: 'demo-shop.myshopify.com', SHOPIFY_CLIENT_ID: 'demo', SHOPIFY_CLIENT_SECRET: SECRET };
export const CUSTOMER = '501';
export const ORDER = '1001';
export const ITEM = '2001';
const DAY = 86400000;

export function fakeShop() {
  const shop = {
    calls: [],
    fail: null,
    deliveredAt: new Date(Date.now() - DAY).toISOString(),
    createdAt: new Date(Date.now() - 4 * DAY).toISOString(),
    order: {
      id: `gid://shopify/Order/${ORDER}`,
      name: '#1001',
      note: 'Please call before delivery',
      tags: ['Delivered'],
      cancelledAt: null,
      customer: { id: `gid://shopify/Customer/${CUSTOMER}` },
      returns: { nodes: [] },
    },
  };
  const answer = (query, { id, tags, input }) => {
    if (query.includes('query ReturnOrder')) {
      const here = id === shop.order.id;
      const item = { id: 'gid://shopify/FulfillmentLineItem/3001', lineItem: { id: `gid://shopify/LineItem/${ITEM}`, title: 'Black Butterfly', variantTitle: 'M' } };
      const free = here && !shop.order.returns.nodes.length;
      return {
        order: here ? structuredClone(shop.order) : null,
        returnableFulfillments: { nodes: free ? [{
          fulfillment: { createdAt: shop.createdAt, deliveredAt: shop.deliveredAt },
          returnableFulfillmentLineItems: { nodes: [{ quantity: 1, fulfillmentLineItem: item }] },
        }] : [] },
      };
    }
    if (query.includes('returnRequest(')) {
      const made = { id: 'gid://shopify/Return/1', name: '#1001-R1', ...input.returnLineItems[0] };
      shop.order.returns.nodes.push(made);
      return { returnRequest: { return: made, userErrors: [] } };
    }
    if (query.includes('tagsAdd(')) {
      shop.order.tags.push(...tags);
      return { tagsAdd: { userErrors: [] } };
    }
    shop.order.note = input.note;
    return { orderUpdate: { userErrors: [] } };
  };
  shop.fetch = async (url, options) => {
    if (String(url).endsWith('/access_token')) {
      shop.calls.push('token');
      return Response.json({ access_token: 'demo-key', expires_in: 86399 });
    }
    const { query, variables } = JSON.parse(options.body);
    const [, name] = query.match(/(?:query|mutation) (\w+)/);
    shop.calls.push(name);
    const wrong = shop.fail?.(name);
    if (wrong) return wrong;
    return Response.json({ data: answer(query, variables) });
  };
  return shop;
}

/* What Shopify does with a request to /apps/returns/request */
export function signed(customer = CUSTOMER, { secret = SECRET, time = Math.floor(Date.now() / 1000), shop = env.SHOP } = {}) {
  const params = { logged_in_customer_id: customer, path_prefix: '/apps/returns', shop, timestamp: String(time) };
  const message = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join('');
  const signature = createHmac('sha256', secret).update(message).digest('hex');
  return `https://app.example/proxy/request?${new URLSearchParams({ ...params, signature })}`;
}
