/*
 * Herostic behaviour: banner, tabs, front/back switch, fit slider, quick size add and wishlist.
 * Cart changes go through Shopify's cart API and the theme's own cart event.
 */
import { CartAddEvent } from '@theme/events';

const KEY = 'herostic-wishlist';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const text = window.HerosticText ?? {};

/* Wishlist: product handles kept in this browser */
const readList = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((handle) => typeof handle === 'string') : [];
  } catch {
    return [];
  }
};
const saveList = (list) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
};

const paintHearts = () => {
  const list = readList();
  for (const heart of $$('[data-hx-wish]')) {
    const on = String(list.includes(heart.dataset.hxWish));
    if (heart.getAttribute('aria-pressed') !== on) heart.setAttribute('aria-pressed', on);
  }
  for (const count of $$('[data-hx-wish-count]')) {
    const value = list.length ? String(list.length) : '';
    if (count.textContent !== value) count.textContent = value;
  }
};

let toastTimer;
const toast = (message) => {
  if (!message) return;
  let box = document.querySelector('.hx-toast');
  if (!box) {
    box = document.createElement('div');
    box.className = 'hx-toast';
    box.setAttribute('role', 'status');
    document.body.append(box);
    void box.offsetWidth;
  }
  box.textContent = message;
  box.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('is-on'), 2600);
};

class HxWishlist extends HTMLElement {
  connectedCallback() {
    this.load();
  }

  async load() {
    const root = window.Shopify?.routes?.root ?? '/';
    const items = await Promise.all(
      readList().map(async (handle) => {
        try {
          const response = await fetch(`${root}products/${encodeURIComponent(handle)}?section_id=hx-wishlist-card`);
          if (response.status === 404) return { handle, gone: true };
          if (!response.ok) return { handle };
          const page = new DOMParser().parseFromString(await response.text(), 'text/html');
          return { handle, card: page.querySelector('.hx-card') };
        } catch {
          return { handle };
        }
      })
    );
    /* Forget products that no longer exist. Keep ones that only failed to load. */
    const gone = new Set(items.filter((item) => item.gone).map((item) => item.handle));
    if (gone.size) saveList(readList().filter((handle) => !gone.has(handle)));
    this.querySelector('[data-grid]').replaceChildren(...items.filter((item) => item.card).map((item) => item.card));
    this.querySelector('[data-error]').hidden = !items.some((item) => !item.card && !item.gone);
    this.refresh();
    paintHearts();
  }

  refresh() {
    this.querySelector('[data-empty]').hidden = readList().length > 0;
  }

  drop(handle) {
    this.querySelector(`[data-hx-wish="${CSS.escape(handle)}"]`)?.closest('.hx-card')?.remove();
    this.refresh();
  }
}

/* Banner carousel */
class HxBanner extends HTMLElement {
  connectedCallback() {
    this.track = this.querySelector('.hx-ban__track');
    this.dots = $$('.hx-ban__dot', this);
    this.pause = this.querySelector('.hx-ban__pause');
    this.slides = [...this.track.children];
    this.at = 0;
    this.playing = !calm.matches && this.dataset.autoplay === 'true' && this.dots.length > 1;
    this.abort = new AbortController();
    const { signal } = this.abort;
    /* Swipe on touch screens, arrow keys on a keyboard */
    let start = null;
    this.track.addEventListener('touchstart', ({ touches }) => {
      start = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
    }, { passive: true, signal });
    this.track.addEventListener('touchend', ({ changedTouches: [end] }) => {
      if (!start) return;
      const x = end.clientX - start.x;
      const sideways = Math.abs(x) > 40 && Math.abs(x) > Math.abs(end.clientY - start.y) * 1.5;
      start = null;
      if (sideways) this.step(x < 0 ? 1 : -1);
    }, { passive: true, signal });
    this.track.addEventListener('keydown', (event) => {
      const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!way) return;
      event.preventDefault();
      this.step(way);
    }, { signal });
    this.dots.forEach((dot, index) =>
      dot.addEventListener('click', () => { this.stop(); this.go(index); }, { signal })
    );
    this.pause?.addEventListener('click', () => { this.playing = !this.playing; this.run(); }, { signal });
    /* Theme editor: show the slide being edited */
    this.addEventListener('shopify:block:select', (event) => {
      this.stop();
      this.go(this.slides.indexOf(event.target));
    }, { signal });
    this.querySelector('.hx-ban__more')?.addEventListener('click', (event) => {
      const next = document.getElementById('hx-shop');
      if (!next) return;
      event.preventDefault();
      next.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    }, { signal });
    this.mark();
    this.run();
  }

  disconnectedCallback() {
    clearInterval(this.timer);
    this.abort?.abort();
  }

  mark() {
    this.slides.forEach((slide, index) => slide.classList.toggle('is-on', index === this.at));
    this.dots.forEach((dot, index) => dot.setAttribute('aria-current', String(index === this.at)));
    this.classList.toggle('hx-ban--dark', this.slides[this.at]?.dataset.light === 'true');
  }

  go(index) {
    if (index < 0 || index === this.at) return;
    /* The zoom starts with the first change, so the page itself loads without it */
    this.classList.add('hx-ban--moving');
    this.at = index;
    this.mark();
  }

  step(way) {
    this.stop();
    this.go((this.at + way + this.slides.length) % this.slides.length);
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    this.run();
  }

  run() {
    clearInterval(this.timer);
    if (this.playing) {
      this.timer = setInterval(() => {
        if (!document.hidden) this.go((this.at + 1) % this.dots.length);
      }, Number(this.dataset.speed) * 1000);
    }
    if (this.pause) this.pause.textContent = this.playing ? this.pause.dataset.pause : this.pause.dataset.play;
  }
}

/* Collection tabs */
class HxTabs extends HTMLElement {
  connectedCallback() {
    this.tabs = $$('[role="tab"]', this);
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => this.show(index), { signal });
      tab.addEventListener('keydown', (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = (index + step + this.tabs.length) % this.tabs.length;
        this.show(next);
        this.tabs[next].focus();
      }, { signal });
    });
  }

  disconnectedCallback() {
    this.abort?.abort();
  }

  show(index) {
    this.tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = i !== index;
    });
  }
}

class HxCompare extends HTMLElement {
  connectedCallback() {
    const input = this.querySelector('input');
    input.oninput = () => this.style.setProperty('--x', `${input.value}%`);
  }
}

for (const [name, type] of [
  ['hx-wishlist', HxWishlist],
  ['hx-banner', HxBanner],
  ['hx-tabs', HxTabs],
  ['hx-compare', HxCompare],
]) {
  if (!customElements.get(name)) customElements.define(name, type);
}

/* Adds variants in one request. The button shows as busy meanwhile */
const addToCart = async (button, ids, done = text.added) => {
  if (button.getAttribute('aria-busy') === 'true') return;
  button.setAttribute('aria-busy', 'true');
  try {
    const sections = $$('cart-items-component').map((item) => item.dataset.sectionId).filter(Boolean);
    const response = await fetch(`${window.Shopify?.routes?.root ?? '/'}cart/add.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        items: ids.map((id) => ({ id: Number(id), quantity: 1 })),
        sections: sections.length ? sections.join(',') : undefined,
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      toast(typeof result.description === 'string' ? result.description : text.error);
      return;
    }
    const cart = await (await fetch(`${window.Shopify?.routes?.root ?? '/'}cart.js`)).json();
    document.dispatchEvent(
      new CartAddEvent(cart, String(ids[0]), {
        source: 'hx-quick-add',
        itemCount: cart.item_count,
        sections: result.sections,
      })
    );
    const drawer = document.querySelector('cart-drawer-component');
    if (drawer?.open) drawer.open();
    else toast(done);
  } catch (error) {
    console.error(error);
    toast(text.error);
  } finally {
    button.removeAttribute('aria-busy');
  }
};

/* Complete your pair: the tee being viewed plus the suggested one */
const addPair = (button) => {
  const choice = button.closest('[data-hx-pair]')?.querySelector('[data-hx-pair-variant]');
  const form = button.closest('.shopify-section, dialog')?.querySelector('product-form-component');
  if (!choice || !form) return;
  /* The address has the newest choice while the form is still updating */
  const current =
    new URL(window.location.href).searchParams.get('variant') || form.querySelector('input[name="id"]')?.value;
  if (!current || form.querySelector('button[type="submit"]')?.disabled) {
    toast(text.pairSoldOut);
    return;
  }
  if (!choice.value) {
    choice.focus();
    toast(text.pairSize);
    return;
  }
  addToCart(button, [current, choice.value], text.pairAdded);
};

const toggleWish = (handle) => {
  const list = readList();
  const on = !list.includes(handle);
  if (!saveList(on ? [...list, handle] : list.filter((item) => item !== handle))) {
    toast(text.error);
    return;
  }
  paintHearts();
  toast(on ? text.saved : text.removed);
  if (!on) for (const page of $$('hx-wishlist')) page.drop(handle);
};

document.addEventListener('click', (event) => {
  const button = event.target instanceof Element ? event.target.closest('button') : null;
  if (!button) return;
  const { hxWish, hxAdd, hxSide } = button.dataset;
  if (hxWish) toggleWish(hxWish);
  else if (hxAdd) addToCart(button, [hxAdd]);
  else if ('hxPairAdd' in button.dataset) addPair(button);
  else if (hxSide) {
    document.body.classList.toggle('hx-backs', hxSide === 'back');
    for (const item of $$('[data-hx-side]')) item.setAttribute('aria-pressed', String(item.dataset.hxSide === hxSide));
  } else if ('hxCart' in button.dataset) {
    const drawer = document.querySelector('cart-drawer-component');
    if (drawer?.open) drawer.open();
    else window.location.href = `${window.Shopify?.routes?.root ?? '/'}cart`;
  } else if ('hxSearch' in button.dataset) {
    document.querySelector('search-button button')?.click();
  }
});

/* Cards can arrive later through filters and infinite scroll */
let queued = false;
new MutationObserver((records) => {
  if (queued || !records.some((record) => record.addedNodes.length)) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    paintHearts();
  });
}).observe(document.body, { childList: true, subtree: true });
addEventListener('storage', (event) => event.key === KEY && paintHearts());
paintHearts();

/* Stop add to cart and buy now until a size is chosen. On window, so it runs before the theme's own click handlers */
window.addEventListener(
  'click',
  (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const control = target?.closest(
      'product-form-component button[type="submit"], .accelerated-checkout-block, .sticky-add-to-cart__button, [data-hx-pair-add]'
    );
    const scope = control?.closest('.shopify-section, dialog');
    const sizes = scope?.querySelector('fieldset[data-hx-choose]:not(:has(input:checked))');
    if (!sizes) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    sizes.classList.add('hx-choose-now');
    sizes.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
    sizes.querySelector('input:enabled')?.focus({ preventScroll: true });
    toast(text.chooseSize);
  },
  { capture: true }
);
