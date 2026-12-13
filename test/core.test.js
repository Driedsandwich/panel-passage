import assert from "node:assert/strict";
import test from "node:test";
import { applyOrder, compare, viewsFromOrder, visualOrder } from "../core/panel-passage.js";
import { samplePage } from "../core/sample-page.js";
import { compareV1 } from "../core/v1.js";

function panel(id, x, y, h = 60) {
  return { id, x, y, w: 60, h };
}

function balloon(id, panelId, x, y) {
  return { id, panelId, x, y, speaker: "Speaker", text: id };
}

function entry(panelId, ...balloonIds) {
  return { panelId, balloonIds };
}

function pairs(flags) {
  return flags.map(({ comparison, expectedFirst, expectedSecond }) =>
    [comparison, expectedFirst, expectedSecond]
  );
}

test("the sample identifies the reply-before-thanks disagreement", () => {
  const flags = compare(samplePage);
  assert.deepEqual(pairs(flags), [["visual-authored", "thanks", "reply"]]);
  assert.match(flags[0].reason, /Thank you.*before.*You're welcome/);
  assert.deepEqual(compareV1(samplePage).map(({ expectedFirst, expectedSecond }) =>
    [expectedFirst, expectedSecond]), [["3", "4"]]);
});

test("moving panel 3 up fixes the sample and generates all views from one order", () => {
  const page = structuredClone(samplePage);
  const original = structuredClone(page);
  const [one, two, four, three] = page.authoredOrder;
  const fixed = applyOrder(page, [one, two, three, four]);
  const views = viewsFromOrder(fixed);
  const expected = ["ask", "offer", "thanks", "reply"];
  assert.deepEqual(views.onePanelSequence, fixed);
  assert.deepEqual(views.domOrder, expected);
  assert.deepEqual(views.focusOrder, expected);
  assert.deepEqual(compare({ ...page, ...views, authoredOrder: fixed }), []);
  assert.deepEqual(page, original);
  assert.notEqual(fixed[0].balloonIds, one.balloonIds);
});

test("vertical overlap makes a staggered pair one row and touching edges start a new row", () => {
  const page = {
    panels: [panel("lower", -1, 60), panel("right", 80, 9), panel("left", 0, 0)],
    balloons: [],
  };
  assert.deepEqual(visualOrder(page), [entry("left"), entry("right"), entry("lower")]);
  assert.deepEqual(visualOrder(page, "rtl"), [entry("right"), entry("left"), entry("lower")]);
});

test("a tall panel joins its starting row and does not merge it with the next row", () => {
  const page = {
    panels: [panel("bottom", 0, 80), panel("tall", 80, 0, 150), panel("top", 0, 4)],
    balloons: [balloon("b", "bottom", 0, 85), balloon("t", "tall", 88, 8)],
    authoredOrder: [entry("top"), entry("bottom", "b"), entry("tall", "t")],
  };
  assert.deepEqual(visualOrder(page), [entry("top"), entry("tall", "t"), entry("bottom", "b")]);
  assert.deepEqual(visualOrder(page, "rtl"), [entry("tall", "t"), entry("top"), entry("bottom", "b")]);
  assert.deepEqual(compareV1(page), []);
  assert.deepEqual(pairs(compare(page)), [["visual-authored", "t", "b"]]);
});

test("balloon order is top-first and uses direction and ID for ties", () => {
  const page = {
    direction: "rtl",
    panels: [panel("only", 0, 0)],
    balloons: [
      balloon("left", "only", 10, 10),
      balloon("bottom", "only", 55, 35),
      balloon("right-z", "only", 40, 10),
      balloon("right-a", "only", 40, 10),
    ],
    authoredOrder: [entry("only", "right-z", "right-a", "left", "bottom")],
  };
  assert.deepEqual(visualOrder(page), [entry("only", "right-a", "right-z", "left", "bottom")]);
  assert.deepEqual(visualOrder(page, "ltr"), [entry("only", "left", "right-a", "right-z", "bottom")]);
  assert.deepEqual(pairs(compare(page)), [["visual-authored", "right-a", "right-z"]]);
  assert.deepEqual(compareV1(page), []);
});

test("observed DOM and focus order disagreements use authored order as the reference", () => {
  const page = {
    ...samplePage,
    domOrder: ["offer", "ask", "reply", "thanks"],
    focusOrder: ["ask", "offer", "thanks", "reply"],
  };
  const flags = compare(page);
  assert.deepEqual(pairs(flags), [
    ["visual-authored", "thanks", "reply"],
    ["authored-dom", "ask", "offer"],
    ["authored-focus", "reply", "thanks"],
  ]);
  assert.match(flags[2].reason, /authored sequence.*focus order/);
});

test("invalid orders cannot silently omit, repeat or reassign identifiers", () => {
  const [one, two, four, three] = samplePage.authoredOrder;
  assert.throws(() => applyOrder(samplePage, [one, one, four, three]), /each expected id/);
  assert.throws(() => applyOrder(samplePage, [one, two]), /each expected id/);
  assert.throws(() => applyOrder(samplePage, [entry("1", "offer"), two, four, three]), /panel 1/);
  assert.throws(() => applyOrder(samplePage, [entry("1", ...Array(1)), two, four, three]), /panel 1/);
  assert.throws(() => compare({ ...samplePage, focusOrder: ["ask", "offer", "reply", "reply"] }), /focus order/);
  assert.throws(() => visualOrder(samplePage, "sideways"), /Direction/);
  assert.throws(() => visualOrder({ ...samplePage, panels: [panel("1", 0, 0, 0)] }), /positive dimensions/);
});

test("panels without dialogue and an empty page have no balloon inversions", () => {
  const page = {
    panels: [panel("first", 0, 0), panel("second", 80, 0)],
    balloons: [],
    authoredOrder: [entry("second"), entry("first")],
  };
  assert.deepEqual(compare(page), []);
  assert.deepEqual(visualOrder(page), [entry("first"), entry("second")]);
  const empty = { panels: [], balloons: [], authoredOrder: [] };
  assert.deepEqual(compare(empty), []);
  assert.deepEqual(applyOrder(empty, []), []);
});
