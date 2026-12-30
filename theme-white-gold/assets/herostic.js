/*
 * Herostic behaviour: banner, tabs, fit slider, size chart, quick size add, wishlist and loading signs.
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
    /* Theme editor: show the slide being edited */
    this.addEventListener('shopify:block:select', (event) => {
      this.stop();
      this.go(this.slides.indexOf(event.target));
    }, { signal });
    this.scrollLater(signal);
    this.mark();
    this.run();
  }

  disconnectedCallback() {
    clearInterval(this.timer);
    clearInterval(this.scrollTimer);
    this.abort?.abort();
  }

  /* Moves to the products once. Anything the shopper does first cancels it, so the page never moves under their hand */
  scrollLater(signal) {
    let left = Number(this.dataset.scrollAfter);
    if (!left || calm.matches || window.Shopify?.designMode) return;
    const cancel = () => clearInterval(this.scrollTimer);
    for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown']) {
      window.addEventListener(type, cancel, { passive: true, once: true, signal });
    }
    this.scrollTimer = setInterval(() => {
      if (window.scrollY > 10) return cancel();
      if (document.hidden) return;
      left -= 0.25;
      if (left > 0) return;
      cancel();
      document.querySelector('[data-hx-shop], #hx-shop')?.scrollIntoView({ behavior: 'smooth' });
    }, 250);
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

/* Front and back of a tee. The line moves by itself while in view, and stops when the shopper takes it */
class HxCompare extends HTMLElement {
  connectedCallback() {
    const input = this.querySelector('input');
    const stop = () => {
      if (!this.classList.contains('is-playing')) return;
      const now = parseFloat(getComputedStyle(this).getPropertyValue('--p')) || 50;
      input.value = now;
      this.style.setProperty('--p', now);
      this.classList.remove('is-playing');
    };
    input.oninput = () => {
      this.style.setProperty('--p', input.value);
      this.classList.remove('is-playing');
    };
    input.onfocus = stop;
    if (calm.matches || this.dataset.autoplay !== 'true') return;
    this.watch = new IntersectionObserver(([entry]) => this.classList.toggle('is-playing', entry.isIntersecting), { threshold: 0.4 });
    this.watch.observe(this);
  }

  disconnectedCallback() {
    this.watch?.disconnect();
  }
}

/* Front and back of a tee, turning around like a card while in view. A tap turns it and stops the timer */
class HxFlip extends HTMLElement {
  connectedCallback() {
    this.turns ??= 0;
    this.querySelector('button').onclick = () => {
      clearInterval(this.timer);
      this.turn();
    };
    if (calm.matches || this.dataset.autoplay !== 'true') return;
    this.watch = new IntersectionObserver(([entry]) => {
      clearInterval(this.timer);
      if (entry.isIntersecting) this.timer = setInterval(() => document.hidden || this.turn(), 3000);
    }, { threshold: 0.4 });
    this.watch.observe(this);
  }

  disconnectedCallback() {
    clearInterval(this.timer);
    this.watch?.disconnect();
  }

  turn() {
    this.turns += 1;
    this.style.setProperty('--turn', `${this.turns * 180}deg`);
  }
}

/* Tall strips, one open at a time. They open in turn while in view, until the shopper takes over */
class HxStrips extends HTMLElement {
  connectedCallback() {
    this.strips = $$('.hx-strip', this);
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.strips.forEach((strip) => {
      strip.querySelector('button').addEventListener('click', () => {
        this.stop();
        this.open(strip);
      }, { signal });
    });
    this.addEventListener('focusin', () => this.stop(), { signal });
    /* Theme editor: show the tee being edited */
    this.addEventListener('shopify:block:select', ({ target }) => {
      this.stop();
      this.open(target);
    }, { signal });
    if (calm.matches || this.dataset.autoplay !== 'true' || this.strips.length < 2) return;
    /* A mouse resting on the strips holds them still */
    this.addEventListener('pointerenter', ({ pointerType }) => pointerType === 'mouse' && this.stop(), { signal });
    this.watch = new IntersectionObserver(([entry]) => (entry.isIntersecting ? this.play() : this.stop()), { threshold: 0.4 });
    this.watch.observe(this);
  }

  disconnectedCallback() {
    this.stop();
    this.watch?.disconnect();
    this.abort?.abort();
  }

  play() {
    this.stop();
    this.timer = setInterval(() => {
      if (document.hidden) return;
      const at = this.strips.findIndex((strip) => strip.classList.contains('is-open'));
      this.open(this.strips[(at + 1) % this.strips.length]);
    }, Number(this.dataset.speed) * 1000);
  }

  stop() {
    clearInterval(this.timer);
  }

  open(chosen) {
    for (const strip of this.strips) {
      strip.classList.toggle('is-open', strip === chosen);
      strip.querySelector('button').setAttribute('aria-expanded', String(strip === chosen));
    }
  }
}

/* A stack of tee cards. Swipe the top one away, or use the arrows. It moves by itself until the shopper takes over */
class HxCards extends HTMLElement {
  connectedCallback() {
    this.cards = $$('.hx-cards__card', this);
    this.stack = [...this.cards];
    this.abort = new AbortController();
    const { signal } = this.abort;
    /* Keyboard: left and right keys on the top card */
    this.addEventListener('keydown', (event) => {
      if (this.cards.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key) || !this.stack[0].contains(event.target)) return;
      event.preventDefault();
      this.stop();
      if (event.key === 'ArrowRight') this.next(-1);
      else this.back();
      this.stack[0].focus({ preventScroll: true });
    }, { signal });
    if (this.cards.length > 1) this.swipe(signal);
    this.title();
    this.addEventListener('focusin', () => this.stop(), { signal });
    /* Theme editor: show the tee being edited */
    this.addEventListener('shopify:block:select', ({ target }) => {
      this.stop();
      while (this.cards.includes(target) && this.stack[0] !== target) this.stack.push(this.stack.shift());
      this.place();
    }, { signal });
    if (calm.matches || this.dataset.autoplay !== 'true' || this.cards.length < 2) return;
    this.querySelector('.hx-cards__in').addEventListener('pointerenter', ({ pointerType }) => pointerType === 'mouse' && this.stop(), { signal });
    this.watch = new IntersectionObserver(([entry]) => (entry.isIntersecting ? this.play() : this.stop()), { threshold: 0.4 });
    this.watch.observe(this);
  }

  disconnectedCallback() {
    this.stop();
    this.watch?.disconnect();
    this.titleWatch?.disconnect();
    this.abort?.abort();
  }

  /* The heading plays each time it comes into view */
  title() {
    const heading = this.querySelector('.hx-cards__word')?.parentElement;
    if (!heading || calm.matches) return;
    this.classList.add('is-ready');
    this.titleWatch = new IntersectionObserver(([{ intersectionRatio: seen }]) => {
      if (seen >= 0.5) this.classList.add('is-in');
      else if (!seen) this.classList.remove('is-in');
    }, { threshold: [0, 0.5] });
    this.titleWatch.observe(heading);
  }

  swipe(signal) {
    const deck = this.querySelector('.hx-cards__deck');
    let drag = null;
    let moved = false;
    deck.addEventListener('pointerdown', (event) => {
      if (event.button || !this.stack[0].contains(event.target)) return;
      this.stop();
      moved = false;
      drag = { id: event.pointerId, x: event.clientX, at: event.timeStamp, card: this.stack[0] };
    }, { signal });
    window.addEventListener('pointermove', (event) => {
      if (event.pointerId !== drag?.id) return;
      const x = event.clientX - drag.x;
      if (!moved && Math.abs(x) < 8) return;
      moved = true;
      drag.card.classList.add('is-held');
      drag.card.style.setProperty('--drag', `${x}px`);
      drag.card.style.setProperty('--tilt', `${x * 0.06}deg`);
      this.lean(x);
    }, { signal });
    const release = (event) => {
      if (event.pointerId !== drag?.id) return;
      const { card, x: from, at } = drag;
      drag = null;
      const x = event.clientX - from;
      const fast = Math.abs(x) / Math.max(event.timeStamp - at, 1) > 0.45;
      card.classList.remove('is-held');
      this.lean(0);
      if (event.type === 'pointerup' && moved && (Math.abs(x) > 80 || (fast && Math.abs(x) > 25))) this.next(Math.sign(x));
      else this.reset(card);
    };
    window.addEventListener('pointerup', release, { signal });
    window.addEventListener('pointercancel', release, { signal });
    /* Letting go of a swiped card must not open its page */
    deck.addEventListener('click', (event) => {
      if (moved) event.preventDefault();
      moved = false;
    }, { capture: true, signal });
    deck.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
  }

  reset(card) {
    card.style.removeProperty('--drag');
    card.style.removeProperty('--tilt');
  }

  /* The heading follows the finger a little while a card is held */
  lean(x) {
    if (calm.matches) return;
    const pull = Math.max(-140, Math.min(140, x));
    this.style.setProperty('--pull', `${pull}px`);
    this.style.setProperty('--lean', `${pull * 0.04}deg`);
  }

  /* Each swipe runs through the heading: a wave in the first word, a stamp on the last one */
  react(side) {
    if (calm.matches) return;
    const words = $$('.hx-cards__word', this);
    if (!words.length || !this.classList.contains('is-in')) return;
    const letters = words[0].children.length ? [...words[0].children] : [words[0]];
    letters.forEach((letter, index) => letter.animate(
      { translate: ['0 0', `${side * 0.09}em -0.13em`, '0 0'] },
      { duration: 440, delay: (side > 0 ? index : letters.length - 1 - index) * 45, easing: 'ease-in-out' }
    ));
    if (words.length < 2) return;
    const timing = { duration: 420, delay: 240, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' };
    words.at(-1).animate({ rotate: ['0deg', `${side * 5}deg`, '0deg'] }, { ...timing, composite: 'add' });
    words.at(-1).animate({ scale: [1, 1.09, 0.97, 1] }, timing);
  }

  /* The top card flies off to one side and goes to the bottom of the stack */
  next(side) {
    const card = this.stack.shift();
    this.stack.push(card);
    card.style.setProperty('--side', side);
    card.classList.add('is-out');
    this.place();
    this.react(side);
    setTimeout(() => {
      card.classList.add('is-moved');
      card.classList.remove('is-out');
      this.reset(card);
      void card.offsetWidth;
      card.classList.remove('is-moved');
    }, calm.matches ? 0 : 420);
  }

  /* The last card flies back in on top */
  back() {
    const card = this.stack.pop();
    this.stack.unshift(card);
    card.style.setProperty('--side', -1);
    card.classList.add('is-moved', 'is-out');
    void card.offsetWidth;
    card.classList.remove('is-moved', 'is-out');
    this.place();
    this.react(1);
  }

  place() {
    this.stack.forEach((card, index) => {
      card.dataset.pos = Math.min(index, 3);
      card.inert = index > 0;
    });
  }

  play() {
    this.stop();
    this.timer = setInterval(() => document.hidden || this.next(-1), Number(this.dataset.speed) * 1000);
  }

  stop() {
    clearInterval(this.timer);
  }
}

/* The shopper's size, kept on this device by "Find your size" */
const SIZE_KEY = 'hx-size';
const mySize = {
  get() {
    try {
      return localStorage.getItem(SIZE_KEY);
    } catch {
      return null;
    }
  },
  set(size) {
    try {
      localStorage.setItem(SIZE_KEY, size);
    } catch {
      /* Private browsing: the size is simply not kept */
    }
  },
};

class HxSizeFinder extends HTMLElement {
  connectedCallback() {
    this.sizes = $$('.hx-size__pick input', this);
    const saved = this.sizes.find((input) => input.value === mySize.get());
    if (saved) saved.checked = true;
    this.paint();
    this.onchange = ({ target }) => {
      if (this.sizes.includes(target)) mySize.set(target.value);
      this.paint();
      this.draw();
    };
    this.querySelector('[data-hx-size-go]').addEventListener('click', () => mySize.set(this.size.value));
    this.watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      this.draw();
      this.watch.disconnect();
    }, { threshold: 0.5 });
    this.watch.observe(this.querySelector('.hx-size__photo'));
  }

  disconnectedCallback() {
    this.watch?.disconnect();
  }

  get size() {
    return this.sizes.find((input) => input.checked) ?? this.sizes[0];
  }

  paint() {
    const { value, dataset } = this.size;
    const cm = this.querySelector('.hx-size__facts input:checked')?.value === 'cm';
    for (const fact of $$('[data-hx-fact]', this)) {
      const inches = Number(dataset[fact.dataset.hxFact]);
      fact.textContent = cm ? `${Math.round(inches * 2.54)} cm` : `${inches} in`;
    }
    this.querySelector('[data-hx-size-name]').textContent = value;
    const link = this.querySelector('[data-hx-size-go]');
    const url = new URL(link.href);
    url.searchParams.set('hx_size', value);
    link.href = url.pathname + url.search;
  }

  /* The lines draw themselves again for every size */
  draw() {
    this.classList.remove('is-drawn');
    void this.offsetWidth;
    this.classList.add('is-drawn');
  }
}

/* Collection page opened from "Find your size": only tees with that size in stock. A style rule keeps it that way when the list is sorted */
const chosenSize = new URLSearchParams(location.search).get('hx_size')?.toUpperCase();
if (/^[A-Z0-9]{1,4}$/.test(chosenSize ?? '') && document.querySelector('.hx-insize')) {
  const only = document.createElement('style');
  only.textContent = `
    .product-grid__item:not(:has([data-hx-sizes~="${chosenSize}"])) { display: none !important; }
    .hx-insize.hx-insize { display: flex; }
    .hx-insize b::after { content: "${chosenSize}"; }
    .hx-colbar__count { visibility: hidden; }
    .hx-colhead .hx-title .hx-muted { display: none; }`;
  document.head.append(only);
  document.addEventListener('click', (event) => {
    if (!event.target.closest?.('[data-hx-all-sizes]')) return;
    only.remove();
    const url = new URL(location.href);
    url.searchParams.delete('hx_size');
    history.replaceState(history.state, '', url);
  });
}

/* Size chart: a size picked in the panel is also picked on the page */
class HxSizeChart extends HTMLElement {
  connectedCallback() {
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.addEventListener('click', (event) => {
      if (event.target.closest('[data-hx-chart-open]')) this.sync();
      if (event.target.closest('[data-hx-chart-pick]')) this.pick();
    }, { signal });
    this.addEventListener('change', () => this.paint(), { signal });
    // The link beside the word "Size" belongs to the size picker, and opens this panel
    this.root.addEventListener('click', (event) => {
      if (event.target.closest('[data-hx-size-link]')) this.querySelector('[data-hx-chart-open]').click();
    }, { signal });
    if (this.hasAttribute('data-hx-standard') && !this.closest('.quick-add-modal')) this.useMySize(signal);
  }

  /* Picks the size kept by "Find your size", and says so. A size the shopper changes here becomes the kept one */
  async useMySize(signal) {
    const kept = mySize.get();
    if (!kept) return;
    await customElements.whenDefined('variant-picker');
    if (signal.aborted) return;
    const note = document.createElement('p');
    note.className = 'hx-chart__kept';
    this.root.addEventListener('change', ({ target, isTrusted }) => {
      if (!isTrusted || !this.pageSizes.includes(target) || !target.closest('fieldset')?.querySelector('[data-hx-size-link]')) return;
      mySize.set(target.value.toUpperCase());
      note.remove();
    }, { signal });
    const input = $$('fieldset[data-hx-choose]:not(:has(input:checked)) input', this.root).find((item) => item.value.toUpperCase() === kept);
    if (!input || input.disabled) return;
    input.click();
    note.textContent = `We picked ${kept}, the size you chose before. You can change it.`;
    input.closest('variant-picker').after(note);
  }

  disconnectedCallback() {
    this.abort?.abort();
  }

  get sizes() {
    return $$('tbody input[type="radio"]', this);
  }

  get root() {
    return this.closest('.quick-add-modal, .shopify-section') ?? document;
  }

  get pageSizes() {
    return $$('variant-picker input[type="radio"]', this.root);
  }

  sync() {
    const chosen = this.pageSizes.filter((input) => input.checked).map((input) => input.value);
    for (const size of this.sizes) size.checked = !size.disabled && chosen.includes(size.value);
    this.paint();
  }

  paint() {
    const button = this.querySelector('[data-hx-chart-pick]');
    if (!button) return;
    const size = this.sizes.find((input) => input.checked);
    button.disabled = !size;
    button.textContent = size ? `Select size ${size.value.toUpperCase()}` : 'Select a size';
  }

  async pick() {
    const size = this.sizes.find((input) => input.checked);
    await this.querySelector('dialog-component').closeDialog();
    const input = this.pageSizes.find((item) => item.value === size?.value && !item.disabled);
    if (input && !input.checked) input.click();
  }
}

/* Product description rows: they slide open from top to bottom and closed from bottom to top, one at a time */
const slideRow = (row, opening) => {
  const body = row.querySelector('.hx-info__body');
  // Part way when a row is tapped again before it has finished. A closed row still reports its full height
  const height = row.open ? body.offsetHeight : 0;
  for (const running of body.getAnimations()) running.cancel();
  delete row.dataset.closing;
  if (opening) row.open = true;
  else row.dataset.closing = '';
  const { paddingTop, paddingBottom } = getComputedStyle(body);
  const shut = { height: `${opening ? height : 0}px`, paddingBlock: '0px', opacity: 0, translate: '0 -16px', overflow: 'hidden' };
  const full = {
    height: `${opening ? body.offsetHeight : height}px`,
    paddingBlock: `${paddingTop} ${paddingBottom}`,
    opacity: 1,
    translate: '0 0',
    overflow: 'hidden',
  };
  // Closing plays the opening backwards
  const slide = body.animate([shut, full], {
    duration: calm.matches ? 0 : 450,
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    direction: opening ? 'normal' : 'reverse',
    fill: opening ? 'none' : 'forwards',
  });
  if (opening) return;
  slide.onfinish = () => {
    row.open = false;
    delete row.dataset.closing;
    slide.cancel();
  };
};

document.addEventListener('click', (event) => {
  const summary = event.target.closest?.('.hx-info summary');
  if (!summary) return;
  event.preventDefault();
  const row = summary.parentElement;
  const isOpen = (item) => item.open && !('closing' in item.dataset);
  const others = $$('details', row.parentElement).filter((item) => item !== row && isOpen(item));
  const header = parseFloat(getComputedStyle(document.body).getPropertyValue('--header-height')) || 60;
  const highest = Math.min(summary.getBoundingClientRect().top, header + 16);
  slideRow(row, !isOpen(row));
  for (const other of others) slideRow(other, false);
  if (!others.length) return;
  // The tapped row moves up as a row above it closes, but never under the header
  const end = performance.now() + 550;
  const hold = () => {
    const { top } = summary.getBoundingClientRect();
    if (top < highest) scrollBy({ top: top - highest, behavior: 'instant' });
    if (performance.now() < end) requestAnimationFrame(hold);
  };
  requestAnimationFrame(hold);
});

/* Notify me: the chosen size sets the WhatsApp link */
/* A theme cannot change an order, so this device remembers a sent request and My orders shows it at once.
   The store's own tags (Return requested, Return approved, Returned) then show it everywhere */
const RETURNS_KEY = 'hx-returns';
const sentReturns = () => {
  try {
    const all = JSON.parse(localStorage.getItem(RETURNS_KEY)) ?? {};
    return Object.fromEntries(Object.entries(all).filter(([, time]) => Date.now() - time < 30 * 86400000));
  } catch {
    return {};
  }
};
const showReturns = () => {
  const sent = sentReturns();
  for (const row of $$('[data-hx-order]')) {
    const link = row.querySelector('[data-hx-return-link]');
    if (!link || !sent[row.dataset.hxOrder]) continue;
    link.remove();
    const status = row.querySelector('.hx-account__status');
    status.className = 'hx-account__status hx-account__status--moving';
    status.innerHTML = '<b>Return requested</b>';
    const chat = row.querySelector('[data-hx-requested]');
    if (chat) chat.href = chat.dataset.hxRequested;
  }
};
const justSent = document.querySelector('[data-hx-return-sent]')?.dataset.hxReturnSent;
if (justSent) {
  try {
    localStorage.setItem(RETURNS_KEY, JSON.stringify({ ...sentReturns(), [justSent]: Date.now() }));
  } catch {
    /* Private window: the status stays as the store set it */
  }
}
showReturns();
window.addEventListener('pageshow', (event) => event.persisted && showReturns());

/* Return or exchange request. Damaged: details, photos, video. Wrong size: details only */
const MAX_FILE = 19 * 1024 * 1024;
const MAX_PHOTOS = 4;
class HxReturn extends HTMLElement {
  connectedCallback() {
    this.form = this.closest('form');
    this.files = { photos: [], video: [] };
    this.step = 'details';
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.addEventListener('change', (event) => {
      if (event.target.type === 'file') this.add(event.target);
      else this.update();
    }, { signal });
    this.addEventListener('input', (event) => this.fail(event.target.closest('[data-hx-field]')?.dataset.hxField), { signal });
    this.next.addEventListener('click', () => this.forward(), { signal });
    this.back.addEventListener('click', () => this.show(this.steps[this.steps.indexOf(this.step) - 1]), { signal });
    /* Nothing leaves before the files are up */
    this.form.addEventListener('submit', (event) => {
      if (this.ready) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, { signal });
    this.update();
  }

  disconnectedCallback() {
    this.abort?.abort();
  }

  get next() {
    return this.querySelector('[data-hx-next]');
  }

  get back() {
    return this.querySelector('[data-hx-back]');
  }

  get steps() {
    return this.picked('hx-why')?.value === 'damaged' ? ['details', 'photos', 'video'] : ['details'];
  }

  get asksUpi() {
    return this.field('upi')?.hidden === false;
  }

  get upi() {
    return this.querySelector('#hx-return-upi').value.replace(/\s/g, '');
  }

  picked(name) {
    return this.querySelector(`input[name="${name}"]:checked`);
  }

  field(name) {
    return this.querySelector(`[data-hx-field="${name}"]:not([hidden])`) ?? this.querySelector(`[data-hx-field="${name}"]`);
  }

  fail(name, text = '') {
    const spot = name && this.field(name)?.querySelector('.hx-return__error');
    if (spot && spot.textContent !== text) spot.textContent = text;
    return Boolean(text);
  }

  /* Shows the questions that fit the answers so far */
  update() {
    const tee = this.picked('hx-tee');
    const why = this.picked('hx-why')?.value;
    this.field('want').hidden = why !== 'damaged';
    const exchange = why === 'size' || (why === 'damaged' && this.picked('hx-want')?.value === 'exchange');
    for (const box of $$('[data-hx-sizes-for]', this)) {
      box.hidden = !exchange || box.dataset.hxSizesFor !== tee?.value;
      const own = box.querySelector('[data-hx-own]');
      if (own) {
        own.hidden = why === 'size';
        if (own.hidden) own.querySelector('input').checked = false;
      }
      const none = box.querySelector('.hx-return__none');
      none.hidden = Boolean(box.querySelector('label:not([hidden])'));
      none.textContent = why === 'damaged'
        ? 'This tee is sold out now. Please choose a refund.'
        : 'No other size is in stock now. Send the request and we will help you.';
    }
    /* Only on cash on delivery orders */
    const upi = this.field('upi');
    if (upi) upi.hidden = why !== 'damaged' || this.picked('hx-want')?.value !== 'refund';
    this.querySelector('#hx-return-reason').placeholder = why === 'size'
      ? 'For example: it is tight at the chest'
      : 'What is wrong with the tee?';
    this.paint();
  }

  paint() {
    const { steps } = this;
    const at = steps.indexOf(this.step);
    const bar = this.querySelector('.hx-return__steps');
    bar.hidden = steps.length === 1;
    bar.querySelector('p').textContent = `Step ${at + 1} of ${steps.length}`;
    $$('i', bar).forEach((dot, index) => dot.classList.toggle('is-on', index <= at));
    this.back.hidden = at === 0;
    this.next.textContent = at === steps.length - 1 && this.picked('hx-why') ? 'Submit request' : 'Next';
  }

  show(step) {
    this.step = step;
    for (const part of $$('[data-hx-step]', this)) part.hidden = part.dataset.hxStep !== step;
    this.paint();
    this.querySelector(`[data-hx-step="${step}"] h2`)?.focus({ preventScroll: true });
    this.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  }

  check() {
    const wrong = [];
    const need = (name, good, text) => {
      if (this.fail(name, good ? '' : text)) wrong.push(name);
    };
    if (this.step === 'details') {
      const why = this.picked('hx-why')?.value;
      need('tee', this.picked('hx-tee'), 'Please choose the tee.');
      need('why', why, 'Please choose the problem.');
      if (why === 'damaged') need('want', this.picked('hx-want'), 'Please choose refund or exchange.');
      const box = this.querySelector('[data-hx-sizes-for]:not([hidden])');
      if (box) {
        const any = box.querySelector('label:not([hidden])');
        need('size', any ? box.querySelector('input:checked') : why === 'size', any ? 'Please choose a size.' : 'Please choose a refund above.');
      }
      need('reason', this.querySelector('#hx-return-reason').value.trim().length > 4, 'Please tell us what is wrong in a few words.');
      if (this.asksUpi) need('upi', /^[\w.-]{2,}@[a-z][a-z\d.-]+$/i.test(this.upi), 'Please enter your UPI ID, for example name@bank.');
      const email = this.querySelector('#hx-return-email');
      need('email', email.value.trim() && email.checkValidity(), 'Please enter your email address.');
    }
    if (this.step === 'photos') need('photos', this.files.photos.length, 'Please add at least one photo.');
    if (this.step === 'video') need('video', this.files.video.length, 'Please add a video.');
    if (!wrong.length) return true;
    const first = this.field(wrong[0]);
    first.querySelector('label:not([hidden]) input, textarea, input')?.focus({ preventScroll: true });
    first.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
    return false;
  }

  forward() {
    if (!this.check()) return;
    const next = this.steps[this.steps.indexOf(this.step) + 1];
    if (next) this.show(next);
    else this.send();
  }

  async add(input) {
    const kind = input.accept.startsWith('image') ? 'photos' : 'video';
    const list = this.files[kind];
    const chosen = [...input.files];
    input.value = '';
    let problem = '';
    for (const file of chosen) {
      if (!file.type.startsWith(kind === 'video' ? 'video/' : 'image/')) {
        problem = kind === 'video' ? 'Please choose a video.' : 'Please choose photos only.';
      } else if (list.length >= (kind === 'video' ? 1 : MAX_PHOTOS)) {
        problem = `You can add up to ${MAX_PHOTOS} photos.`;
      } else {
        const ready = kind === 'photos' ? await this.shrink(file) : file;
        if (ready.size > MAX_FILE) {
          problem = `This ${kind === 'video' ? 'video' : 'photo'} is ${Math.ceil(ready.size / 1048576)} MB. The largest size is 19 MB. ${kind === 'video' ? 'Please record a shorter one.' : ''}`;
        } else {
          const entry = { file: ready };
          list.push(entry);
          this.preview(entry, kind, input.parentElement);
        }
      }
    }
    this.fail(kind, problem);
  }

  /* Phone photos are much larger than needed. This also leaves out the place where the photo was taken */
  async shrink(file) {
    try {
      const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const scale = Math.min(1, 2000 / Math.max(picture.width, picture.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(picture.width * scale);
      canvas.height = Math.round(picture.height * scale);
      canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
      picture.close();
      const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.86));
      return blob ? new File([blob], 'photo.jpg', { type: 'image/jpeg' }) : file;
    } catch {
      return file;
    }
  }

  preview(entry, kind, adder) {
    const list = this.files[kind];
    const tile = document.createElement('div');
    tile.className = 'hx-return__file';
    const view = document.createElement(kind === 'video' ? 'video' : 'img');
    const url = URL.createObjectURL(entry.file);
    view.src = kind === 'video' ? `${url}#t=0.1` : url;
    if (kind === 'video') Object.assign(view, { controls: true, muted: true, playsInline: true, preload: 'metadata' });
    else view.alt = 'Your photo';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.setAttribute('aria-label', kind === 'video' ? 'Remove the video' : 'Remove this photo');
    remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    const full = () => { adder.hidden = list.length >= (kind === 'video' ? 1 : MAX_PHOTOS); };
    remove.addEventListener('click', () => {
      list.splice(list.indexOf(entry), 1);
      URL.revokeObjectURL(url);
      tile.remove();
      full();
      adder.querySelector('input').focus();
    });
    tile.append(view, remove);
    adder.before(tile);
    full();
  }

  /* A bag without cookies: Shopify stores the file, and the shopper's own bag stays as it is */
  async upload(entry) {
    if (entry.url) return;
    const data = new FormData();
    data.append('id', this.dataset.carrier);
    data.append('quantity', '1');
    data.append('properties[_file]', entry.file);
    const answer = await fetch(`${window.Shopify?.routes?.root ?? '/'}cart/add.js`, { method: 'POST', body: data, credentials: 'omit' });
    const url = answer.ok && (await answer.json()).properties?._file;
    if (!/^https:/.test(url)) throw new Error('upload');
    entry.url = url;
  }

  async send() {
    if (this.busy) return;
    this.busy = true;
    const fail = this.querySelector('.hx-return__fail');
    fail.textContent = '';
    const damaged = this.steps.length > 1;
    const all = damaged ? [...this.files.photos, ...this.files.video] : [];
    this.next.setAttribute('aria-busy', 'true');
    const wait = this.querySelector('.hx-return__wait');
    for (const part of $$('[data-hx-step], .hx-return__go', this)) part.inert = true;
    const free = () => {
      for (const part of $$('[data-hx-step], .hx-return__go', this)) part.inert = false;
      wait.textContent = '';
      this.busy = false;
      this.next.removeAttribute('aria-busy');
    };
    try {
      for (const [index, entry] of all.entries()) {
        wait.textContent = `Uploading file ${index + 1} of ${all.length}. Please keep this page open.`;
        await this.upload(entry);
      }
    } catch {
      free();
      fail.textContent = 'The upload did not finish. Please check your internet and tap Submit request again.';
      return;
    }
    wait.textContent = 'Sending your request.';
    const tee = this.picked('hx-tee').dataset;
    const exchange = !damaged || this.picked('hx-want').value === 'exchange';
    const size = this.querySelector('[data-hx-sizes-for]:not([hidden]) input:checked')?.value;
    this.querySelector('[name="contact[body]"]').value = [
      `RETURN REQUEST, order ${this.dataset.order}`,
      `Tee: ${tee.tee}${tee.size ? ` (${tee.size})` : ''}`,
      `Problem: ${damaged ? 'Damaged' : 'Wrong size'}`,
      `Customer wants: ${exchange ? 'Exchange' : 'Refund'}`,
      this.asksUpi && `UPI ID for the refund: ${this.upi}`,
      exchange && `New size: ${size ?? 'none in stock, please help'}`,
      `Details: ${this.querySelector('#hx-return-reason').value.trim()}`,
      ...(damaged ? this.files.photos.map((entry, index) => `Photo ${index + 1}: ${entry.url}`) : []),
      ...(damaged ? this.files.video.map((entry) => `Video: ${entry.url}`) : []),
    ].filter(Boolean).join('\n');
    this.ready = true;
    this.form.requestSubmit();
    /* The spam check can stop the form. Let the shopper try again */
    setTimeout(free, 15000);
  }
}

class HxNotify extends HTMLElement {
  connectedCallback() {
    const link = this.querySelector('a');
    const sizes = $$('input', this);
    const paint = () => {
      const size = sizes.find((input) => input.checked);
      if (!size) return;
      link.href = size.value;
      link.removeAttribute('aria-disabled');
    };
    if (sizes.length === 1) sizes[0].checked = true;
    this.onchange = paint;
    link.onclick = () => {
      if (link.href) this.querySelector('dialog-component').closeDialog();
    };
    paint();
  }
}

/* Welcome pop-up: asks a new shopper for email and phone. Once closed it stays away for 30 days, once signed up for good */
const POPUP_KEY = 'herostic-popup';

class HxPopup extends HTMLElement {
  connectedCallback() {
    this.hidden = false;
    const form = this.querySelector('form');
    form.addEventListener('submit', (event) => this.send(event));
    form.querySelector('[data-phone]')?.addEventListener('input', ({ target }) => target.setCustomValidity(''));
    const done = this.querySelector('[data-done]');
    if (done) this.remember('done');
    if (done || this.querySelector('[data-error]')) {
      const url = new URL(location.href);
      for (const key of [...url.searchParams.keys()]) {
        if (key === 'customer_posted' || key === 'form_type' || key.startsWith('contact[')) url.searchParams.delete(key);
      }
      url.hash = '';
      history.replaceState(history.state, '', url);
      this.open();
    } else if (this.due) {
      this.wait(Number(this.dataset.wait) * 1000);
    }
  }

  disconnectedCallback() {
    clearTimeout(this.timer);
  }

  get due() {
    try {
      const seen = localStorage.getItem(POPUP_KEY);
      return !seen || (seen !== 'done' && Date.now() - Number(seen) > 30 * 86400000);
    } catch {
      return false;
    }
  }

  remember(value) {
    try {
      localStorage.setItem(POPUP_KEY, value);
    } catch {
      /* Not kept for next time */
    }
  }

  /* Never opens over another panel, or while the shopper is typing */
  wait(time) {
    this.timer = setTimeout(() => {
      if (!this.due) return;
      const busy = document.hidden || document.querySelector('dialog[open], html[scroll-lock]') || document.activeElement?.matches('input:not([type="radio"], [type="checkbox"]), textarea, select');
      if (busy) this.wait(4000);
      else this.open();
    }, time);
  }

  async open() {
    await customElements.whenDefined('dialog-component');
    if (!this.isConnected) return;
    if (this.due) this.remember(String(Date.now()));
    this.querySelector('dialog-component').showDialog();
  }

  send(event) {
    const input = this.querySelector('[data-phone]');
    const phone = input.value.replace(/\D/g, '').replace(/^(?:0|91)(?=\d{10}$)/, '');
    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      event.preventDefault();
      input.setCustomValidity('Please enter a 10 digit mobile number.');
      input.reportValidity();
      return;
    }
    this.querySelector('[name="contact[tags]"]').value = phone ? `Website popup, Phone ${phone}` : 'Website popup';
    event.submitter?.setAttribute('aria-busy', 'true');
  }
}

/* Check delivery: city, date and cash on delivery for a pincode. The last pincode is kept in this browser */
const PIN_KEY = 'herostic-pincode';

class HxPincode extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector('form');
    this.input = this.querySelector('input');
    this.button = this.querySelector('button');
    this.form.onsubmit = (event) => {
      event.preventDefault();
      if (this.found) {
        this.reset();
        this.input.select();
      } else {
        this.check();
      }
    };
    this.input.oninput = () => {
      this.input.value = this.input.value.replace(/\D/g, '');
      this.reset();
    };
    try {
      const saved = JSON.parse(localStorage.getItem(PIN_KEY) ?? 'null');
      if (/^[1-9]\d{5}$/.test(saved?.pin)) {
        this.input.value = saved.pin;
        this.show(String(saved.place ?? ''));
      }
    } catch {
      /* Private mode or broken data: start empty */
    }
  }

  disconnectedCallback() {
    this.request?.abort();
  }

  reset() {
    this.request?.abort();
    this.found = false;
    this.button.removeAttribute('aria-busy');
    this.button.textContent = 'Check';
    this.querySelector('[data-error]').hidden = true;
    this.querySelector('[data-found]').hidden = true;
  }

  fail(message) {
    this.reset();
    const error = this.querySelector('[data-error]');
    error.textContent = message;
    error.hidden = false;
    this.input.focus();
  }

  async check() {
    const pin = this.input.value;
    if (!/^[1-9]\d{5}$/.test(pin)) return this.fail('Enter a 6-digit pincode.');
    this.reset();
    this.button.setAttribute('aria-busy', 'true');
    const request = new AbortController();
    this.request = request;
    const timer = setTimeout(() => request.abort('slow'), 6000);
    let place = '';
    try {
      const reply = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
        signal: request.signal,
        referrerPolicy: 'no-referrer',
      });
      const [result] = await reply.json();
      const office = result?.PostOffice?.[0];
      if (!office && result?.Message === 'No records found') {
        return this.fail('We could not find this pincode. Please check it.');
      }
      if (office) place = `${office.District}, ${office.State}`;
    } catch {
      // Typing again or leaving the page stops here. A slow or broken lookup still shows the date
      if (request.signal.aborted && request.signal.reason !== 'slow') return;
    } finally {
      clearTimeout(timer);
    }
    this.show(place);
    try {
      localStorage.setItem(PIN_KEY, JSON.stringify({ pin, place }));
    } catch {
      /* Not kept for next time */
    }
  }

  show(place) {
    this.found = true;
    this.button.removeAttribute('aria-busy');
    this.button.textContent = 'Change';
    const row = this.querySelector('[data-place]');
    row.hidden = !place;
    row.querySelector('span').textContent = `${place} ${this.input.value}`;
    this.querySelector('[data-date]').textContent = this.date;
    this.querySelector('[data-found]').hidden = false;
  }

  /* Today in India plus the working days, without Sundays */
  get date() {
    const day = new Date(`${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}T00:00:00Z`);
    for (let left = Number(this.dataset.days); left > 0; ) {
      day.setUTCDate(day.getUTCDate() + 1);
      if (day.getUTCDay() !== 0) left -= 1;
    }
    return day.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  }
}

for (const [name, type] of [
  ['hx-wishlist', HxWishlist],
  ['hx-banner', HxBanner],
  ['hx-tabs', HxTabs],
  ['hx-compare', HxCompare],
  ['hx-flip', HxFlip],
  ['hx-strips', HxStrips],
  ['hx-cards', HxCards],
  ['hx-size-finder', HxSizeFinder],
  ['hx-size-chart', HxSizeChart],
  ['hx-notify', HxNotify],
  ['hx-popup', HxPopup],
  ['hx-return', HxReturn],
  ['hx-pincode', HxPincode],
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

/* The phone's own share sheet, or a copied link where there is none */
const share = async ({ hxShare: url, title }) => {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return; // the shopper closed it
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied');
  } catch {
    toast(text.error);
  }
};

document.addEventListener('click', (event) => {
  const button = event.target instanceof Element ? event.target.closest('button') : null;
  if (!button) return;
  const { hxWish, hxAdd } = button.dataset;
  if (hxWish) toggleWish(hxWish);
  else if (hxAdd) addToCart(button, [hxAdd]);
  else if (button.dataset.hxShare) share(button.dataset);
  else if ('hxPairAdd' in button.dataset) addPair(button);
  else if ('hxCart' in button.dataset) {
    const drawer = document.querySelector('cart-drawer-component');
    if (drawer?.open) drawer.open();
    else window.location.href = `${window.Shopify?.routes?.root ?? '/'}cart`;
  } else if ('hxSearch' in button.dataset) {
    document.querySelector('search-button button')?.click();
  }
});

/*
 * Pay online or Cash on Delivery, chosen in the bag. Shopify's checkout cannot give a discount by payment method,
 * so Check out sends the choice with the bag. The Scala Discounts app reads it: 1 takes the money off and leaves
 * only online payment at checkout, 0 is the normal checkout.
 */
const PAY_KEY = 'herostic-pay';
let pay = 'online';
try {
  if (sessionStorage.getItem(PAY_KEY) === 'cod') pay = 'cod';
} catch {}
const paintPay = () => {
  document.documentElement.dataset.hxPay = pay;
  for (const option of $$('input[data-hx-pay]')) option.checked = option.value === pay;
};
document.addEventListener('change', (event) => {
  if (!(event.target instanceof HTMLInputElement) || !('hxPay' in event.target.dataset)) return;
  pay = event.target.value === 'cod' ? 'cod' : 'online';
  try {
    sessionStorage.setItem(PAY_KEY, pay);
  } catch {}
  paintPay();
});
document.addEventListener('formdata', (event) => {
  if (!(event.target instanceof HTMLFormElement) || event.target.id !== 'cart-form') return;
  const online = pay === 'online' && document.querySelector('input[data-hx-pay]');
  event.formData.set('attributes[_scaladiscount]', online ? '1' : '0');
});
paintPay();

/* Cards can arrive later through filters and infinite scroll */
let queued = false;
new MutationObserver((records) => {
  if (queued || !records.some((record) => record.addedNodes.length)) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    paintHearts();
    paintPay();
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

/* Only customers who bought the tee can open the Judge.me review form. On window, so it runs before the app's own click handler */
const reviewGate = document.querySelector('[data-hx-review-gate]');
const REVIEW_KEY = 'herostic-review';
const showGate = () => reviewGate.querySelector('dialog-component')?.showDialog?.();
if (reviewGate && reviewGate.dataset.state !== 'ok') {
  window.addEventListener(
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('[data-hx-review-login]')) {
        try {
          sessionStorage.setItem(REVIEW_KEY, reviewGate.dataset.product);
        } catch {
          /* the shopper only has to scroll back to the reviews */
        }
      }
      if (!target?.closest('.jdgm-widget :is(.jm-action-buttons__button, .jdgm-write-rev-link)')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      showGate();
    },
    { capture: true }
  );
}
/* Back from the login: go to the reviews again */
if (reviewGate && reviewGate.dataset.state !== 'login') {
  let back = null;
  try {
    back = sessionStorage.getItem(REVIEW_KEY);
    sessionStorage.removeItem(REVIEW_KEY);
  } catch {
    /* nothing to go back to */
  }
  if (back === reviewGate.dataset.product) {
    reviewGate.closest('.shopify-section')?.scrollIntoView({ block: 'start' });
    if (reviewGate.dataset.state === 'buy') customElements.whenDefined('dialog-component').then(showGate);
  }
}

/* The count box stops at the stock of the chosen size, and says so */
document.addEventListener('hx:stock-limit', (event) => {
  const box = event.target;
  if (box.closest('.shopify-section, dialog')?.querySelector('fieldset[data-hx-choose]:not(:has(input:checked))')) return;
  const { max, cartQuantity } = event.detail;
  const inBag = box.localName === 'quantity-selector-component' && cartQuantity > 0;
  toast(`Only ${max} in stock${inBag ? `. You have ${cartQuantity} in your bag` : ''}`);
});

/*
 * Loading signs: a thin line at the top of the page, and a spinner in the button that was pressed.
 * They follow what the shopper did, so background requests stay silent. Quick answers show nothing.
 */
const page = document.documentElement;
const line = document.createElement('div');
line.className = 'hx-load';
line.setAttribute('role', 'progressbar');
line.setAttribute('aria-label', text.loading ?? 'Loading');
/* A popover sits above the open bag and search, which are in the browser's top layer */
if ('popover' in line) line.popover = 'manual';
else line.hidden = true;
document.body.append(line);

let waiting = 0;
let lineTimer;
const showLine = (on) => {
  if (!('popover' in line)) line.hidden = !on;
  else if (line.matches(':popover-open') !== on) line.togglePopover(on);
};
const startWait = () => {
  waiting += 1;
  if (waiting === 1) lineTimer = setTimeout(() => showLine(true), 180);
  let open = true;
  return () => {
    if (!open) return;
    open = false;
    waiting -= 1;
    if (waiting) return;
    clearTimeout(lineTimer);
    showLine(false);
    page.classList.remove('hx-list-wait');
  };
};

let acted = { at: -Infinity, target: null };
const note = ({ target }) => {
  acted = { at: performance.now(), target: target instanceof Element ? target : null };
};
for (const type of ['click', 'change', 'input', 'submit']) window.addEventListener(type, note, { capture: true, passive: true });

const isWatched = (request) => {
  if (performance.now() - acted.at > 2000) return false;
  try {
    const url = new URL(request instanceof Request ? request.url : request, window.location.href);
    if (url.origin !== window.location.origin) return false;
    if (/\/cart\/(add|change|update)/.test(url.pathname)) return true;
    const section = url.searchParams.get('section_id');
    return Boolean(section) && !section.includes('header');
  } catch {
    return false;
  }
};
const plainFetch = window.fetch;
window.fetch = function (...args) {
  const answer = plainFetch.apply(this, args);
  if (isWatched(args[0])) {
    const done = startWait();
    if (acted.target?.closest('facets-form-component, sorting-filter-component, facet-remove-component, facet-clear-component')) {
      page.classList.add('hx-list-wait');
    }
    answer.then(done, done);
  }
  return answer;
};

/* Collection buttons: bring the current one into view */
const nowOpen = document.querySelector('.hx-colhead__links [aria-current]');
if (nowOpen) nowOpen.parentElement.scrollLeft = nowOpen.offsetLeft - nowOpen.parentElement.offsetLeft - 60;

/* All tees opens with the best selling first. Shopify's own order for that page is A to Z */
window.addEventListener(
  'click',
  (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (link && /\/collections\/all\/?$/.test(link.getAttribute('href'))) link.href += '?sort_by=best-selling';
  },
  { capture: true }
);

/* Opening another page. The signs clear if the shopper comes back or the page never opens */
let leaving = [];
const stay = () => {
  for (const undo of leaving) undo();
  leaving = [];
};
const leave = (button) => {
  leaving.push(startWait());
  if (button) {
    button.setAttribute('aria-busy', 'true');
    leaving.push(() => button.removeAttribute('aria-busy'));
  }
  setTimeout(stay, 12000);
};
window.addEventListener('pageshow', (event) => event.persisted && stay());
window.addEventListener('click', (event) => {
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;
  const url = new URL(link.href, window.location.href);
  if (!url.protocol.startsWith('http')) return;
  if (url.hash && url.href.split('#')[0] === window.location.href.split('#')[0]) return;
  leave();
});
window.addEventListener('submit', (event) => {
  const form = event.target;
  /* Shopify's spam check holds the contact form back for a moment, then sends it */
  const isMessage = form instanceof HTMLFormElement && (form.getAttribute('action') ?? '').includes('/contact');
  if ((event.defaultPrevented && !isMessage) || form.target === '_blank') return;
  leave(event.submitter);
});

/* The page reloads after a message is sent. Bring the answer into view */
const formAnswer = document.querySelector('.contact-form__success, .contact-form__error');
if (formAnswer) {
  const showAnswer = () => {
    formAnswer.focus({ preventScroll: true });
    formAnswer.scrollIntoView({ block: 'start' });
  };
  if (document.readyState === 'complete') showAnswer();
  else window.addEventListener('load', () => requestAnimationFrame(showAnswer), { once: true });
}
