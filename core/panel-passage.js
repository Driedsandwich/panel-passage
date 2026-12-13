import { inRows, inversionsBetween, orderBalloons } from "./layout.js";

function isId(value) {
  return typeof value === "string" && value.length > 0;
}

function indexPage(page) {
  if (!Array.isArray(page?.panels) || !Array.isArray(page.balloons)) {
    throw new TypeError("The page needs panels and balloons arrays.");
  }
  const balloonsByPanel = new Map();
  for (const panel of page.panels) {
    if (!isId(panel?.id) || balloonsByPanel.has(panel.id)) {
      throw new TypeError("Each panel needs a unique, nonempty id.");
    }
    const { x, y, w, h } = panel;
    if (![x, y, w, h, x + w, y + h].every(Number.isFinite) || w <= 0 || h <= 0) {
      throw new TypeError(`Panel ${panel.id} needs finite coordinates and positive dimensions.`);
    }
    balloonsByPanel.set(panel.id, []);
  }

  const balloons = new Map();
  for (const balloon of page.balloons) {
    if (!isId(balloon?.id) || balloons.has(balloon.id)) {
      throw new TypeError("Each balloon needs a unique, nonempty id.");
    }
    const related = balloonsByPanel.get(balloon.panelId);
    if (!related) throw new TypeError(`Balloon ${balloon.id} needs an existing panelId.`);
    if (![balloon.x, balloon.y].every(Number.isFinite)
      || typeof balloon.speaker !== "string" || typeof balloon.text !== "string") {
      throw new TypeError(`Balloon ${balloon.id} needs finite coordinates, a speaker and text.`);
    }
    related.push(balloon);
    balloons.set(balloon.id, balloon);
  }
  return { panels: page.panels, balloonsByPanel, balloons };
}

function checkPermutation(actual, expected, label) {
  const ids = Array.isArray(actual) ? new Set(actual) : null;
  if (!ids || actual.length !== expected.size || ids.size !== expected.size
    || ![...ids].every((id) => expected.has(id))) {
    throw new TypeError(`${label} must contain each expected id exactly once.`);
  }
}

function copyOrder(order) {
  return order.map(({ panelId, balloonIds }) => ({ panelId, balloonIds: [...balloonIds] }));
}

function checkedOrder(index, order) {
  const { balloonsByPanel } = index;
  const panels = Array.isArray(order) ? order.map((entry) => entry?.panelId) : undefined;
  checkPermutation(panels, balloonsByPanel, "Panel order");
  for (const { panelId, balloonIds } of order) {
    const expected = new Set(balloonsByPanel.get(panelId).map(({ id }) => id));
    checkPermutation(balloonIds, expected, `Balloon order for panel ${panelId}`);
  }
  return copyOrder(order);
}

function orderFromGeometry(index, direction = "ltr") {
  if (direction !== "ltr" && direction !== "rtl") {
    throw new TypeError('Direction must be "ltr" or "rtl".');
  }
  // A row keeps only its shared vertical span. A tall panel cannot extend it.
  return inRows(index.panels, direction, Math.min).map(({ id }) => ({
    panelId: id,
    balloonIds: orderBalloons(index.balloonsByPanel.get(id), direction)
      .map((balloon) => balloon.id),
  }));
}

function flattenBalloons(order) {
  return order.flatMap(({ balloonIds }) => balloonIds);
}

export function visualOrder(page, direction = page?.direction) {
  return orderFromGeometry(indexPage(page), direction);
}

export function applyOrder(page, order) {
  return checkedOrder(indexPage(page), order);
}

export function viewsFromOrder(order) {
  const domOrder = flattenBalloons(order);
  return { onePanelSequence: copyOrder(order), domOrder, focusOrder: [...domOrder] };
}

function describe(balloon) {
  return `“${balloon.text}” (${balloon.speaker}, panel ${balloon.panelId})`;
}

export function compare(page) {
  const index = indexPage(page);
  const visual = flattenBalloons(orderFromGeometry(index, page.direction));
  const authored = flattenBalloons(checkedOrder(index, page.authoredOrder));
  const comparisons = [{
    key: "visual-authored",
    expected: visual,
    actual: authored,
    expectedLabel: "The page layout",
    actualLabel: "The authored sequence",
  }];

  for (const [property, target] of [["domOrder", "DOM"], ["focusOrder", "focus"]]) {
    const order = page[property];
    if (order === undefined) continue;
    checkPermutation(order, index.balloons, `${target} order`);
    comparisons.push({
      key: `authored-${target.toLowerCase()}`,
      expected: authored,
      actual: order,
      expectedLabel: "The authored sequence",
      actualLabel: `The ${target} order`,
    });
  }

  return comparisons.flatMap(({ key, expected, actual, expectedLabel, actualLabel }) =>
    inversionsBetween(expected, actual).map(([expectedFirst, expectedSecond]) => {
      const first = describe(index.balloons.get(expectedFirst));
      const second = describe(index.balloons.get(expectedSecond));
      return {
        comparison: key,
        expectedFirst,
        expectedSecond,
        reason: `${expectedLabel} puts ${first} before ${second}. ${actualLabel} reverses them.`,
      };
    })
  );
}
