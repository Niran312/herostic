/* npm run demo: the real app code with a pretend Shopify, at http://localhost:4100 */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import worker from '../src/worker.js';
import { env, fakeShop, signed } from './fake-shopify.js';

let shop = fakeShop();
globalThis.fetch = (...args) => shop.fetch(...args);

createServer(async (incoming, outgoing) => {
  const json = (status, text) => outgoing.writeHead(status, { 'Content-Type': 'application/json' }).end(text);
  if (incoming.url === '/apps/returns/request' && incoming.method === 'POST') {
    const parts = [];
    for await (const part of incoming) parts.push(part);
    const answer = await worker.fetch(new Request(signed(), {
      method: 'POST', headers: { 'Content-Type': incoming.headers['content-type'] ?? '' }, body: Buffer.concat(parts),
    }), env);
    json(answer.status, await answer.text());
  } else if (incoming.url === '/order') {
    json(200, JSON.stringify(shop.order));
  } else if (incoming.url === '/reset' && incoming.method === 'POST') {
    shop = fakeShop();
    json(200, '{}');
  } else if (incoming.url === '/') {
    outgoing.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(await readFile(new URL('index.html', import.meta.url)));
  } else {
    json(404, '{}');
  }
}).listen(4100, '127.0.0.1', () => console.log('Open http://localhost:4100'));
