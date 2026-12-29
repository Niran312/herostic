import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { CUSTOMER, env, fakeShop, ITEM, ORDER, signed } from '../demo/fake-shopify.js';
import { customerNote, inTime, reasonId } from '../src/rules.js';
import { forgetToken } from '../src/shopify.js';
import worker from '../src/worker.js';

const upload = (name) => `https://cdn.shopify.com/s/files/1/0001/uploads/${name}`;
const damaged = {
  orderId: ORDER, lineItemId: ITEM, problem: 'damaged', want: 'refund', details: 'Hole near the neck',
  photos: [upload('a.jpg'), upload('b.jpg')], video: upload('c.mp4'),
};
const size = { orderId: ORDER, lineItemId: ITEM, problem: 'size', newSize: 'L', details: 'Tight at the chest' };
let shop;
let logged;

beforeEach((t) => {
  shop = fakeShop();
  forgetToken();
  logged = t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', shop.fetch);
});

const send = async (body, url = signed(), options = {}) => {
  const answer = await worker.fetch(new Request(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...options,
  }), env);
  return { status: answer.status, ...(await answer.json()) };
};
const changes = () => shop.calls.filter((name) => !['token', 'ReturnOrder'].includes(name));
const refused = async (sending, status, code) => {
  const answer = await sending;
  assert.deepEqual([answer.status, answer.code, answer.ok], [status, code, false]);
  assert.deepEqual(changes(), []);
};

test('damaged tee: request, tag and note', async () => {
  const answer = await send(damaged);
  assert.deepEqual(answer, { status: 201, ok: true, return: '#1001-R1', tagged: true, noted: true });
  const [made] = shop.order.returns.nodes;
  assert.equal(made.returnReasonDefinitionId, 'gid://shopify/ReturnReasonDefinition/6');
  assert.equal(made.customerNote, 'Wants a refund. Hole near the neck');
  assert.equal(made.quantity, 1);
  assert.deepEqual(shop.order.tags, ['Delivered', 'Return requested']);
  assert.match(shop.order.note, /^Please call before delivery\n/);
  for (const url of [...damaged.photos, damaged.video]) assert.ok(shop.order.note.includes(url));
});

test('wrong size needs no files', async () => {
  assert.equal((await send(size)).status, 201);
  assert.equal(shop.order.returns.nodes[0].returnReasonDefinitionId, 'gid://shopify/ReturnReasonDefinition/7');
  assert.match(shop.order.returns.nodes[0].customerNote, /new size L/);
});

test('a second request is refused', async () => {
  await send(size);
  assert.equal((await send(size)).code, 'already');
  assert.equal(shop.order.returns.nodes.length, 1);
});

test('fake, old, other-shop and logged-out requests are refused', async () => {
  await refused(send(size, signed(CUSTOMER, { secret: 'wrong' })), 401, 'signature');
  await refused(send(size, signed(CUSTOMER, { time: Math.floor(Date.now() / 1000) - 120 })), 401, 'signature');
  await refused(send(size, signed(CUSTOMER, { shop: 'other.myshopify.com' })), 401, 'signature');
  await refused(send(size, signed().replace('customer_id=501', 'customer_id=502')), 401, 'signature');
  await refused(send(size, `${signed()}&extra=1`), 401, 'signature');
  await refused(send(size, `${signed()}&logged_in_customer_id=502`), 401, 'signature');
  await refused(send(size, 'https://app.example/proxy/request'), 401, 'signature');
  await refused(send(size, signed('')), 403, 'login');
  assert.deepEqual(shop.calls, []);
});

test("another customer's order looks like no order", async () => {
  await refused(send(size, signed('999')), 404, 'not_found');
  await refused(send({ ...size, orderId: '7' }), 404, 'not_found');
});

test('orders that cannot be returned', async () => {
  shop.order.cancelledAt = '2026-12-01T00:00:00Z';
  await refused(send(size), 422, 'not_returnable');
  shop.order.cancelledAt = null;
  shop.order.tags = ['RTO'];
  await refused(send(size), 422, 'not_returnable');
  shop.order.tags = ['Return cancelled'];
  await refused(send(size), 409, 'already');
  shop.order.tags = [];
  await refused(send({ ...size, lineItemId: '9' }), 422, 'not_returnable');
  shop.deliveredAt = new Date(Date.now() - 7 * 86400000).toISOString();
  await refused(send(size), 422, 'too_late');
});

test('missing or wrong answers', async () => {
  const wrong = [
    null, [], {}, { ...size, orderId: '1 OR 1' }, { ...size, problem: 'x' }, { ...size, details: ' a ' },
    { ...damaged, want: undefined }, { ...damaged, photos: [] }, { ...damaged, photos: Array(5).fill(upload('a.jpg')) },
    { ...damaged, video: null }, { ...damaged, photos: ['https://bad.example/uploads/a.jpg'] },
    { ...damaged, video: 'javascript:alert(1)' },
  ];
  for (const body of wrong) await refused(send(body), 422, 'details');
  await refused(send(null, signed(), { body: '{' }), 400, 'json');
  await refused(send(null, signed(), { body: 'x'.repeat(20001) }), 413, 'too_large');
  await refused(send(size, signed(), { headers: { 'Content-Type': 'text/plain' } }), 415, 'type');
  assert.deepEqual(shop.calls, []);
});

test('Shopify is down: the shopper can try again', async () => {
  shop.fail = () => new Response('', { status: 503 });
  await refused(send(size), 502, 'shopify');
});

test('Shopify refuses the request: nothing is tagged', async () => {
  shop.fail = (name) => name === 'CreateReturnRequest'
    && Response.json({ data: { returnRequest: { return: null, userErrors: [{ message: 'Not returnable' }] } } });
  assert.equal((await send(size)).code, 'shopify');
  assert.deepEqual(shop.order.tags, ['Delivered']);
  assert.match(logged.mock.calls[0].arguments[0], /Not returnable/);
});

test('the tag fails: the request still counts', async () => {
  shop.fail = (name) => name === 'TagOrder' && new Response('', { status: 500 });
  const answer = await send(size);
  assert.deepEqual([answer.ok, answer.tagged, answer.noted], [true, false, true]);
});

test('an expired key is asked for again', async () => {
  let first = true;
  shop.fail = () => first && !(first = false) && new Response('', { status: 401 });
  assert.equal((await send(size)).status, 201);
  assert.equal(shop.calls.filter((name) => name === 'token').length, 2);
});

test('5 days are counted in Indian time', () => {
  const parcel = { deliveredAt: '2026-12-01T10:00:00+05:30' };
  assert.equal(inTime(parcel, Date.parse('2026-12-06T23:59:00+05:30')), true);
  assert.equal(inTime(parcel, Date.parse('2026-12-07T00:01:00+05:30')), false);
  const unknown = { deliveredAt: null, createdAt: '2026-12-01T10:00:00Z' };
  assert.equal(inTime(unknown, Date.parse('2026-12-15T09:00:00Z')), true);
  assert.equal(inTime(unknown, Date.parse('2026-12-15T11:00:00Z')), false);
});

test('size reasons', () => {
  const reason = (had, wants) => Number(reasonId({ problem: 'size', size: wants }, had).split('/').pop());
  assert.equal(reason('M', 'L'), 7);
  assert.equal(reason('Beige / XXL / cotton', 'XL'), 8);
  assert.equal(reason('2XL', 'XXL'), 5);
  assert.equal(reason('One size', 'L'), 5);
  assert.equal(reason('M', ''), 5);
});

test('the customer note stays under 300 letters', () => {
  assert.ok(customerNote({ want: 'exchange', size: 'L', details: '👕'.repeat(300) }).length <= 600);
  assert.ok(customerNote({ want: 'exchange', size: 'L', details: 'a'.repeat(600) }).length <= 300);
});
