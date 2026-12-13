import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const AsyncFunction = (async () => {}).constructor;
const start = new AsyncFunction("document", html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]);

// Exercise the real inline script with the DOM methods it uses. Browser tests
// cover layout, keyboard events and dialog behavior with a rendering engine.
async function loadSample() {
  class Element extends EventTarget {
    children = [];
    dataset = {};
    attributes = new Map();
    className = "";
    classList = {
      contains: (name) => this.className.split(/\s+/).includes(name),
      toggle: (name, enabled) => {
        const classes = this.className.split(/\s+/).filter((value) => value && value !== name);
        if (enabled) classes.push(name);
        this.className = classes.join(" ");
      },
    };
    text = "";
    set textContent(value) { this.text = String(value); this.children = []; }
    get textContent() { return this.text + this.children.map((child) => child.textContent).join(""); }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name); }
    removeAttribute(name) { this.attributes.delete(name); }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.textContent = ""; this.append(...children); }
    click() { if (!this.disabled) this.dispatchEvent(new Event("click")); }
    focus() { document.activeElement = this; }
    showModal() { this.open = true; }
    close() { this.open = false; this.dispatchEvent(new Event("close")); }
  }

  const nodes = new Map();
  for (const [, id, attrs] of html.matchAll(/<[^<>]+\bid="([\w-]+)"([^<>]*)>/g)) {
    const node = new Element();
    node.hidden = /\bhidden\b/.test(attrs);
    nodes.set(id, node);
  }
  for (const [, id, source] of html.matchAll(/<script id="(source-[\w-]+)" type="text\/plain">([\s\S]*?)<\/script>/g)) {
    nodes.get(id).textContent = source;
  }
  const document = { getElementById: (id) => nodes.get(id), createElement: () => new Element() };
  await start(document);
  assert.equal(nodes.get("workspace").hidden, false);
  return { get: document.getElementById, document };
}

const thanksFirst = [[3, "Thank you"], [4, "You're welcome"]];
const replyFirst = [[3, "You're welcome"], [4, "Thank you"]];

function sequence(list) {
  return list.children.map(({ value, children }) => {
    assert.equal(children[0].textContent, `${value}. `);
    return [value, children[1].textContent];
  });
}

test("the comparison precedes the whole comic and tracks fix and reset", async () => {
  assert.ok(html.indexOf('id="sequence-summary"') < html.indexOf('id="whole-page"'));
  const { get } = await loadSample();
  assert.equal(get("sequence-summary").hidden, false);
  assert.deepEqual(sequence(get("summary-page")), thanksFirst);
  assert.deepEqual(sequence(get("summary-reader")), replyFirst);
  get("repair").click();
  assert.deepEqual(sequence(get("summary-page")), thanksFirst);
  assert.deepEqual(sequence(get("summary-reader")), thanksFirst);
  get("repair").click();
  assert.deepEqual(sequence(get("summary-reader")), replyFirst);
});

test("the initial status names the swapped lines and the fixed status confirms the match", async () => {
  const { get } = await loadSample();
  assert.equal(get("outcome").textContent, "“Thank you” and “You're welcome” are swapped");
  get("repair").click();
  assert.equal(get("outcome").textContent, "Both reading orders match");
  assert.equal(get("announcement").textContent, "Sample order fixed. Both reading orders match.");
});

test("each mismatch repeats its cue and both labeled positions in the whole page and preview", async () => {
  const { get } = await loadSample();
  const expected = [
    ["Page 1", "Reader 1", ""], ["Page 2", "Reader 2", ""],
    ["Page 4", "Reader 3", "! Mismatch"], ["Page 3", "Reader 4", "! Mismatch"],
  ];
  const cue = (scene) => [
    ...scene.children[1].children.map((badge) => badge.textContent),
    scene.children.find((child) => child.classList.contains("mismatch"))?.textContent ?? "",
  ];
  const previews = () => get("preview-strip").children.map((item) => item.children[0]);
  assert.deepEqual(get("whole-page").children.map(cue), expected);
  assert.deepEqual(previews().map((trigger) => cue(trigger.children[0])), expected);
  assert.match(get("whole-page").children[2].getAttribute("aria-label"), /Page position 4. Reader position 3. Order mismatch/);
  assert.match(previews()[2].getAttribute("aria-label"), /Page position 4. Reader position 3. Order mismatch/);
  previews()[2].click();
  assert.deepEqual(cue(get("reader-scene").children[0]), expected[2]);
  assert.match(get("reader-caption").textContent, /Order mismatch/);
  get("reader").close();
  get("repair").click();
  const fixed = expected.map((_, index) => [`Page ${index + 1}`, `Reader ${index + 1}`, ""]);
  assert.deepEqual(get("whole-page").children.map(cue), fixed);
  assert.deepEqual(previews().map((trigger) => cue(trigger.children[0])), fixed);
});

test("the Panel order instruction describes both updates and the arrows carry them out", async () => {
  assert.match(html, /id="order-title">Panel order<\/h2>\s*<p id="order-instruction">[^<]+one-panel sequence[^<]+Reader badges on the whole page/);
  assert.match(html, /id="panel-order"[^>]*aria-describedby="order-instruction"/);
  const { get, document } = await loadSample();
  const controls = (index) => get("panel-order").children[index].children[2].children;
  controls(3)[0].click();
  assert.deepEqual(sequence(get("summary-reader")), thanksFirst);
  assert.match(get("whole-page").children[2].getAttribute("aria-label"), /Thank you.*Page position 3. Reader position 3/);
  assert.match(get("preview-strip").children[2].children[0].getAttribute("aria-label"), /Thank you/);
  assert.equal(document.activeElement, controls(2)[0]);
  assert.match(get("announcement").textContent, /Moved Turtle: “Thank you” to position 3/);
  controls(2)[1].click();
  assert.deepEqual(sequence(get("summary-reader")), replyFirst);
  assert.equal(document.activeElement, controls(3)[0]);
});

test("Open reader sits with the status, gains emphasis after either correction and returns focus", async () => {
  assert.match(html, /id="intro-actions"[^>]*>\s*<p id="first-step"[^>]*>[^\n]+\s*<button id="open-reader"/);
  const { get, document } = await loadSample();
  const open = get("open-reader");
  const isProminent = () => open.classList.contains("is-prominent");
  assert.equal(isProminent(), false);
  get("repair").click();
  assert.equal(isProminent(), true);
  open.click();
  assert.equal(get("reader").open, true);
  assert.match(get("reader-caption").textContent, /Panel 1 of 4/);
  get("next").click();
  get("next").click();
  assert.match(get("reader-caption").textContent, /Panel 3 of 4.*Thank you/);
  get("reader").close();
  assert.equal(document.activeElement, open);
  get("repair").click();
  assert.equal(isProminent(), false);
  get("panel-order").children[3].children[2].children[0].click();
  assert.equal(isProminent(), true);
});

test("both HTML pages declare a data favicon and reference their styles relatively", () => {
  const mcp = readFileSync(new URL("../mcp/index.html", import.meta.url), "utf8");
  for (const page of [html, mcp]) {
    assert.match(page, /<link rel="icon" href="data:,">/);
    assert.match(page, /<link rel="stylesheet" href="\.\.?\/styles.css">/);
  }
});

test("new text, control and focus colors meet their AA contrast thresholds", () => {
  function luminance(name) {
    const hex = styles.match(new RegExp(`--${name}: #([a-f0-9]+);`))[1];
    const channels = (hex.length === 3 ? [...hex].map((digit) => digit.repeat(2)) : hex.match(/../g));
    const [r, g, b] = channels.map((value) => {
      const channel = parseInt(value, 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function check(first, second, minimum) {
    const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
    const ratio = (values[0] + 0.05) / (values[1] + 0.05);
    assert.ok(ratio >= minimum, `${first} on ${second} is ${ratio.toFixed(2)}:1`);
  }
  check("mismatch", "mismatch-surface", 4.5);
  check("mismatch", "quiet", 3);
  check("ink", "surface", 4.5);
  check("ink", "canvas", 4.5);
  check("muted", "canvas", 4.5);
  check("muted", "surface", 4.5);
  check("muted", "quiet", 4.5);
  check("accent", "surface", 4.5);
  check("accent-hover", "surface", 4.5);
  check("accent", "canvas", 4.5);
  check("accent", "quiet", 3);
  check("edge", "canvas", 3);
});
