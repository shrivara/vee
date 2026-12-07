const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");

const source = readFileSync(join(__dirname, "..", "content.js"), "utf8");

class HTMLElement {
  isConnected = true;
  readOnly = false;
  disabled = false;
  visible = true;
  rects = [{ width: 140, height: 20, right: 150, bottom: 30, left: 10, top: 10 }];

  matches(selector) {
    assert.equal(selector, ":disabled");
    return this.disabled;
  }

  checkVisibility(options) {
    assert.equal(options.opacityProperty, true);
    assert.equal(options.visibilityProperty, true);
    return this.visible;
  }

  getClientRects() {
    return this.rects;
  }
}

class HTMLInputElement extends HTMLElement {
  type = "text";
}

class HTMLTextAreaElement extends HTMLElement {}

function loadContentScript() {
  const listeners = new Map();
  const window = {
    innerWidth: 800,
    innerHeight: 600,
    addEventListener(type, listener, capture) {
      assert.equal(capture, true);
      assert.equal(listeners.has(type), false);
      listeners.set(type, listener);
    },
  };
  runInNewContext(source, { window, HTMLElement, HTMLInputElement, HTMLTextAreaElement });

  return (type, path, overrides = {}) => {
    let stopped = 0;
    const event = {
      isTrusted: true,
      isComposing: false,
      key: "",
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      composedPath: () => path,
      stopImmediatePropagation: () => stopped++,
      preventDefault: () => assert.fail("Native behavior should never be cancelled"),
      ...overrides,
    };
    assert.ok(listeners.has(type), `Expected a ${type} listener`);
    listeners.get(type)(event);
    return stopped;
  };
}

test("protects native text input types and textareas, including a composed path", () => {
  const emit = loadContentScript();
  for (const type of ["text", "search", "tel", "url", "email", "password", "number"]) {
    const control = Object.assign(new HTMLInputElement(), { type });
    assert.equal(emit("paste", [new HTMLElement(), control]), 1, type);
  }
  assert.equal(emit("paste", [new HTMLTextAreaElement()]), 1);
});

test("leaves custom editors, nontext inputs, and ineligible controls alone", () => {
  const emit = loadContentScript();
  const cases = {
    checkbox: { type: "checkbox" },
    readonly: { readOnly: true },
    disabled: { disabled: true },
    detached: { isConnected: false },
    hidden: { visible: false },
    noLayout: { rects: [] },
    offscreenProxy: { rects: [{ width: 60, height: 20, right: -20, bottom: 30, left: -80, top: 10 }] },
    tinyProxy: { rects: [{ width: 1, height: 1, right: 11, bottom: 11, left: 10, top: 10 }] },
  };
  for (const [name, props] of Object.entries(cases)) {
    assert.equal(emit("paste", [Object.assign(new HTMLInputElement(), props)]), 0, name);
  }
  assert.equal(emit("paste", [new HTMLElement()]), 0);
  assert.equal(emit("paste", []), 0);
});

test("protects trusted paste shortcuts, but not unrelated or composing shortcuts", () => {
  const emit = loadContentScript();
  const path = [new HTMLInputElement()];
  for (const keys of [
    { key: "v", ctrlKey: true },
    { key: "V", metaKey: true, shiftKey: true },
    { key: "Insert", shiftKey: true },
  ]) assert.equal(emit("keydown", path, keys), 1);

  for (const keys of [
    { key: "v" },
    { key: "c", ctrlKey: true },
    { key: "v", ctrlKey: true, altKey: true },
    { key: "v", ctrlKey: true, metaKey: true },
    { key: "v", metaKey: true, isComposing: true },
    { key: "Insert", ctrlKey: true, shiftKey: true },
    { key: "v", metaKey: true, isTrusted: false },
  ]) assert.equal(emit("keydown", path, keys), 0);
});

test("filters beforeinput and does not suppress synthetic paste events", () => {
  const emit = loadContentScript();
  const path = [new HTMLTextAreaElement()];
  assert.equal(emit("beforeinput", path, { inputType: "insertFromPaste" }), 1);
  assert.equal(emit("beforeinput", path, { inputType: "insertText" }), 0);
  assert.equal(emit("beforeinput", path, { inputType: "insertFromPaste", isTrusted: false }), 0);
  assert.equal(emit("paste", path, { isTrusted: false }), 0);
});
