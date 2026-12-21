// Small DOM helpers and the four micro-interactions:
// Tab Pill Glide, Hold to Confirm, Button to Progress and Skeleton Handoff.

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Build an element. Text is always set with textContent, never parsed as HTML.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key in el && typeof value !== 'string') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

// Tab Pill Glide: one pill slides under the active tab instead of each tab repainting.
export function glidePill(container) {
  const pill = container.querySelector('.tab-pill');
  const active = container.querySelector('[aria-selected="true"]');
  if (!pill || !active) return;
  const box = container.getBoundingClientRect();
  const tab = active.getBoundingClientRect();
  pill.style.width = `${tab.width}px`;
  pill.style.height = `${tab.height}px`;
  pill.style.transform = `translate(${tab.left - box.left + container.scrollLeft}px, ${tab.top - box.top}px)`;
  pill.classList.add('ready');
}

// Accessible tablist with arrow keys and the gliding pill.
export function setupTabs(container, onChange, { panels = true } = {}) {
  const tabs = [...container.querySelectorAll('[role="tab"]')];
  const select = (tab, focus = false) => {
    for (const other of tabs) {
      const on = other === tab;
      other.setAttribute('aria-selected', String(on));
      other.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(other.getAttribute('aria-controls'));
      if (panel && panels) panel.hidden = !on;
    }
    if (focus) tab.focus();
    glidePill(container);
    onChange?.(tab);
  };
  container.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) select(tab);
  });
  container.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const rtl = getComputedStyle(container).direction === 'rtl' && Math.abs(step) === 1 ? -1 : 1;
    select(tabs[(index + step * rtl + tabs.length) % tabs.length], true);
  });
  new ResizeObserver(() => glidePill(container)).observe(container);
  glidePill(container);
  return { select };
}

// Hold to Confirm: the action runs only after the button is held for `ms`.
// Works with pointer, Enter and Space. Releasing early cancels.
export function holdToConfirm(button, action, ms = 900) {
  let start = 0;
  let frame = 0;
  const label = button.querySelector('.label');
  const original = label?.textContent;
  const hint = button.dataset.holdLabel;
  const set = (value) => button.style.setProperty('--hold', String(value));
  const stop = () => {
    cancelAnimationFrame(frame);
    start = 0;
    set(0);
    button.classList.remove('holding');
    if (label && original) label.textContent = original;
  };
  const tick = (now) => {
    const progress = Math.min(1, (now - start) / ms);
    set(progress);
    if (progress >= 1) {
      stop();
      action();
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (start) return;
    start = performance.now();
    button.classList.add('holding');
    if (label && hint) label.textContent = hint;
    frame = requestAnimationFrame(tick);
  };
  button.setAttribute('aria-description', 'Press and hold to confirm');
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    button.setPointerCapture?.(event.pointerId);
    begin();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, stop);
  button.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) begin();
    }
  });
  button.addEventListener('keyup', (event) => {
    if (event.key === 'Enter' || event.key === ' ') stop();
  });
  button.addEventListener('blur', stop);
  button.addEventListener('click', (event) => event.preventDefault());
  button.addEventListener('contextmenu', (event) => event.preventDefault());
}

// Button to Progress: the button becomes a progress bar while the work runs,
// then shows a short success or error label.
export async function runWithProgress(button, work, { busy = 'Working…', done = 'Done', minMs = 700 } = {}) {
  const label = button.querySelector('.label');
  const original = label.textContent;
  button.disabled = true;
  button.classList.add('in-progress');
  button.setAttribute('aria-busy', 'true');
  label.textContent = busy;
  const started = performance.now();
  try {
    const result = await work();
    const wait = reducedMotion() ? 0 : Math.max(0, minMs - (performance.now() - started));
    await new Promise((resolve) => setTimeout(resolve, wait));
    button.classList.add('is-done');
    label.textContent = done;
    return result;
  } finally {
    button.classList.remove('in-progress');
    button.removeAttribute('aria-busy');
    setTimeout(() => {
      button.classList.remove('is-done');
      label.textContent = original;
      button.disabled = false;
    }, reducedMotion() ? 0 : 1400);
  }
}

// Skeleton Handoff: placeholders hold the layout, then fade out as the real content fades in.
export function skeleton(count = 4) {
  return h('div', { class: 'skeleton', 'aria-hidden': 'true' },
    h('div', { class: 'sk sk-title' }),
    h('div', { class: 'sk sk-tabs' }),
    Array.from({ length: count }, () => h('div', { class: 'sk-card' },
      h('div', { class: 'sk sk-line wide' }), h('div', { class: 'sk sk-line' }), h('div', { class: 'sk sk-line short' }))));
}

export function handoff(root, content) {
  const placeholder = root.querySelector('.skeleton');
  content.classList.add('handoff-in');
  root.append(content);
  if (!placeholder || reducedMotion()) {
    placeholder?.remove();
    content.classList.remove('handoff-in');
    return;
  }
  placeholder.classList.add('handoff-out');
  placeholder.addEventListener('animationend', () => placeholder.remove(), { once: true });
  requestAnimationFrame(() => requestAnimationFrame(() => content.classList.remove('handoff-in')));
}
