/* The store's return rules */
const DAY = 86400000;
const INDIA = 5.5 * 3600000;
const DAYS_AFTER_DELIVERY = 5;
/* Same as the theme (snippets/hx-can-return.liquid), for parcels without a delivery date */
const DAYS_AFTER_DISPATCH = 14;

const indianDay = (time) => Math.floor((time + INDIA) / DAY);

export function inTime({ deliveredAt, createdAt }, now = Date.now()) {
  if (deliveredAt) return indianDay(now) - indianDay(Date.parse(deliveredAt)) <= DAYS_AFTER_DELIVERY;
  return now - Date.parse(createdAt) <= DAYS_AFTER_DISPATCH * DAY;
}

/* Shopify's own list of return reasons */
const REASON = { other: 5, damaged: 6, tooSmall: 7, tooBig: 8 };
const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'];
const rank = (text) => {
  for (const part of String(text ?? '').toUpperCase().split('/')) {
    const size = part.trim().replace(/^(X{2,4})L$/, (_, x) => `${x.length}XL`);
    if (SIZES.includes(size)) return SIZES.indexOf(size);
  }
  return -1;
};

/* Asking for a larger size means the tee was too small */
export function reasonId({ problem, size }, orderedSize) {
  let reason = REASON.other;
  if (problem === 'damaged') {
    reason = REASON.damaged;
  } else {
    const had = rank(orderedSize);
    const wants = rank(size);
    if (had >= 0 && wants >= 0 && had !== wants) reason = wants > had ? REASON.tooSmall : REASON.tooBig;
  }
  return `gid://shopify/ReturnReasonDefinition/${reason}`;
}

const wish = ({ want, size }) => {
  if (want === 'refund') return 'Wants a refund.';
  return size ? `Wants an exchange, new size ${size}.` : 'Wants an exchange, no size chosen.';
};

/* Shopify allows 300 letters here */
export const customerNote = (request) => {
  const note = [...`${wish(request)} ${request.details}`];
  return note.length > 290 ? `${note.slice(0, 287).join('')}...` : note.join('');
};

/* Added under what is already in the order's Notes box */
export const orderNote = (old, request, tee) => [
  old?.trim() && `${old.trim()}\n`,
  `RETURN REQUEST: ${tee}`,
  `Problem: ${request.problem === 'damaged' ? 'Damaged' : 'Wrong size'}. ${wish(request)}`,
  `Details: ${request.details}`,
  ...request.photos.map((url, index) => `Photo ${index + 1}: ${url}`),
  request.video && `Video: ${request.video}`,
].filter(Boolean).join('\n');
