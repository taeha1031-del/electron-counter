const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];

function createElement(id, dataset = {}) {
  let textContent = '';
  return {
    id,
    dataset,
    className: '',
    onclick: null,
    attributes: new Map(),
    get textContent() { return textContent; },
    set textContent(value) { textContent = String(value); },
    setAttribute(name, value) { this.attributes.set(name, String(value)); },
    getAttribute(name) { return this.attributes.get(name) ?? null; }
  };
}

function boot(saved = {}, { storageUnavailable = false } = {}) {
  const elements = new Map([
    ['num', createElement('num')],
    ['plus', createElement('plus')],
    ['minus', createElement('minus')],
    ['reset', createElement('reset')],
    ['unit-1', createElement('unit-1', { unit: '1' })],
    ['unit-5', createElement('unit-5', { unit: '5' })],
    ['unit-10', createElement('unit-10', { unit: '10' })]
  ]);
  const listeners = new Map();
  const storage = new Map(Object.entries(saved));
  const document = {
    getElementById(id) { return elements.get(id); },
    querySelectorAll(selector) {
      return selector === '.unit-button'
        ? [...elements.values()].filter(element => element.dataset.unit)
        : [];
    },
    addEventListener(type, listener) { listeners.set(type, listener); }
  };
  const localStorage = {
    getItem(key) {
      if (storageUnavailable) throw new Error('storage unavailable');
      return storage.has(key) ? storage.get(key) : null;
    },
    setItem(key, value) {
      if (storageUnavailable) throw new Error('storage unavailable');
      storage.set(key, String(value));
    }
  };

  vm.runInNewContext(script, { document, localStorage });
  return { elements, listeners, storage };
}

test('restores the saved value and selected increment, then persists adjustments', () => {
  const { elements, storage } = boot({ 'counter.value': '12', 'counter.step': '5' });

  assert.equal(elements.get('num').textContent, '12');
  assert.equal(elements.get('unit-5').getAttribute('aria-pressed'), 'true');

  elements.get('plus').onclick();
  assert.equal(elements.get('num').textContent, '17');
  assert.equal(storage.get('counter.value'), '17');
  assert.equal(storage.get('counter.step'), '5');
});

test('keyboard 1 and 5 select increments while 0 still resets the counter', () => {
  const { elements, listeners, storage } = boot();
  const keydown = listeners.get('keydown');

  keydown({ key: '5' });
  keydown({ key: '+' });
  assert.equal(elements.get('num').textContent, '5');
  assert.equal(elements.get('unit-5').getAttribute('aria-pressed'), 'true');

  keydown({ key: '1' });
  keydown({ key: '-' });
  assert.equal(elements.get('num').textContent, '4');
  assert.equal(storage.get('counter.step'), '1');

  keydown({ key: '0' });
  assert.equal(elements.get('num').textContent, '0');
  assert.equal(storage.get('counter.value'), '0');
});

test('continues updating the counter when browser storage is unavailable', () => {
  const { elements } = boot({}, { storageUnavailable: true });

  elements.get('plus').onclick();
  assert.equal(elements.get('num').textContent, '1');
});

test('does not change the increment for keyboard shortcuts with a modifier', () => {
  const { elements, listeners } = boot();

  listeners.get('keydown')({ key: '5', ctrlKey: true });
  assert.equal(elements.get('unit-1').getAttribute('aria-pressed'), 'true');
  assert.equal(elements.get('unit-5').getAttribute('aria-pressed'), 'false');
});
