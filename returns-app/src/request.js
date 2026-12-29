/* Reads what the return form sent. Gives { request } or { problem } */
const MAX_PHOTOS = 4;
const id = (value) => (/^\d{1,20}$/.test(String(value ?? '')) ? String(value) : null);
const line = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/* Only files the form put in Shopify's own storage */
const file = (value) => {
  try {
    const url = new URL(value);
    const good = url.protocol === 'https:' && url.host === 'cdn.shopify.com' && url.pathname.includes('/uploads/');
    return good && url.href.length <= 600 ? url.href : null;
  } catch {
    return null;
  }
};

export function readRequest(body) {
  const input = body && typeof body === 'object' ? body : {};
  const request = {
    order: id(input.orderId),
    item: id(input.lineItemId),
    problem: input.problem,
    want: input.problem === 'size' ? 'exchange' : input.want,
    size: line(input.newSize, 30),
    details: line(input.details, 600),
    photos: [],
    video: null,
  };
  if (!request.order || !request.item) return { problem: 'The order or the tee is missing.' };
  if (!['damaged', 'size'].includes(request.problem)) return { problem: 'Please choose the problem.' };
  if (!['refund', 'exchange'].includes(request.want)) return { problem: 'Please choose refund or exchange.' };
  if (request.details.length < 5) return { problem: 'Please tell us what is wrong in a few words.' };
  if (request.problem === 'damaged') {
    const photos = Array.isArray(input.photos) ? input.photos : [];
    request.photos = photos.map(file);
    request.video = file(input.video);
    if (!photos.length || photos.length > MAX_PHOTOS || request.photos.includes(null)) {
      return { problem: `Please add 1 to ${MAX_PHOTOS} photos.` };
    }
    if (!request.video) return { problem: 'Please add a video.' };
  }
  return { request };
}
