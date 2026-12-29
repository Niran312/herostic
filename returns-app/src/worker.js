/* Herostic returns. The return form on the shop sends a request here through Shopify, and this creates the
   return request on the order. The store still approves or declines every request in Shopify. */
import { readProxy } from './proxy.js';
import { readRequest } from './request.js';
import { customerNote, inTime, orderNote, reasonId } from './rules.js';
import { admin, change } from './shopify.js';

const TAG = 'Return requested';
const PREFIX = '/apps/returns';
const MAX_BODY = 20000;

export const LOOK = `query ReturnOrder($id: ID!) {
  order(id: $id) {
    id name note tags cancelledAt
    customer { id }
    returns(first: 1) { nodes { id } }
  }
  returnableFulfillments(orderId: $id, first: 20) {
    nodes {
      fulfillment { createdAt deliveredAt }
      returnableFulfillmentLineItems(first: 50) {
        nodes { quantity fulfillmentLineItem { id lineItem { id title variantTitle } } }
      }
    }
  }
}`;
export const CREATE = `mutation CreateReturnRequest($input: ReturnRequestInput!) {
  returnRequest(input: $input) { return { id name } userErrors { field message } }
}`;
export const ADD_TAG = `mutation TagOrder($id: ID!, $tags: [String!]!) {
  tagsAdd(id: $id, tags: $tags) { userErrors { field message } }
}`;
export const SET_NOTE = `mutation NoteOrder($input: OrderInput!) {
  orderUpdate(input: $input) { userErrors { field message } }
}`;

const say = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const no = (status, code, message) => say(status, { ok: false, code, message });

async function create(env, customer, request) {
  const id = `gid://shopify/Order/${request.order}`;
  const { order, returnableFulfillments } = await admin(env, LOOK, { id });
  /* Someone else's order gets the same answer as no order */
  if (!order || order.customer?.id !== `gid://shopify/Customer/${customer}`) {
    return no(404, 'not_found', 'We could not find this order.');
  }
  const tags = order.tags.map((tag) => tag.toLowerCase());
  if (order.returns.nodes.length || tags.some((tag) => tag.startsWith('return'))) {
    return no(409, 'already', 'We already have a request for this order.');
  }
  if (order.cancelledAt || tags.some((tag) => tag.startsWith('rto'))) {
    return no(422, 'not_returnable', 'This order cannot be returned.');
  }

  let found = null;
  for (const { fulfillment, returnableFulfillmentLineItems } of returnableFulfillments.nodes) {
    for (const { quantity, fulfillmentLineItem } of returnableFulfillmentLineItems.nodes) {
      const mine = fulfillmentLineItem.lineItem.id === `gid://shopify/LineItem/${request.item}`;
      if (!found && mine && quantity > 0) found = { fulfillment, ...fulfillmentLineItem };
    }
  }
  if (!found) return no(422, 'not_returnable', 'This tee cannot be returned.');
  if (!inTime(found.fulfillment)) return no(422, 'too_late', 'Returns are open for 5 days after delivery.');

  const { title, variantTitle } = found.lineItem;
  const { return: made } = await change(env, CREATE, {
    input: {
      orderId: id,
      returnLineItems: [{
        fulfillmentLineItemId: found.id,
        quantity: 1,
        returnReasonDefinitionId: reasonId(request, variantTitle),
        customerNote: customerNote(request),
      }],
    },
  });

  /* The request is in Shopify now. If one of these fails the shopper must not send it again */
  const tee = variantTitle ? `${title} (${variantTitle})` : title;
  const extras = await Promise.allSettled([
    change(env, ADD_TAG, { id, tags: [TAG] }),
    change(env, SET_NOTE, { input: { id, note: orderNote(order.note, request, tee) } }),
  ]);
  const [tagged, noted] = extras.map(({ status }) => status === 'fulfilled');
  for (const { reason } of extras) if (reason) console.error(`${order.name}: ${reason.message}`);
  return say(201, { ok: true, return: made.name, tagged, noted });
}

export default {
  async fetch(incoming, env) {
    const url = new URL(incoming.url);
    if (url.pathname !== '/proxy/request') return no(404, 'no_page', 'Nothing here.');
    if (incoming.method !== 'POST') return no(405, 'method', 'Use POST.');
    if (!env.SHOP || !env.SHOPIFY_CLIENT_ID || !env.SHOPIFY_CLIENT_SECRET) {
      console.error('SHOP, SHOPIFY_CLIENT_ID or SHOPIFY_CLIENT_SECRET is not set');
      return no(500, 'setup', 'The app is not set up.');
    }
    const from = await readProxy(url, { secret: env.SHOPIFY_CLIENT_SECRET, shop: env.SHOP, prefix: PREFIX });
    if (!from) return no(401, 'signature', 'This request did not come from the shop.');
    if (!from.customer) return no(403, 'login', 'Please log in first.');
    /* Other websites cannot send JSON for a logged in shopper */
    if (!incoming.headers.get('Content-Type')?.startsWith('application/json')) return no(415, 'type', 'Send JSON.');

    let body;
    try {
      const text = await incoming.text();
      if (text.length > MAX_BODY) return no(413, 'too_large', 'The request is too large.');
      body = JSON.parse(text);
    } catch {
      return no(400, 'json', 'The request could not be read.');
    }
    const { request, problem } = readRequest(body);
    if (problem) return no(422, 'details', problem);

    try {
      return await create(env, from.customer, request);
    } catch (error) {
      console.error(error.message);
      return no(502, 'shopify', 'The request was not saved. Please try again.');
    }
  },
};
