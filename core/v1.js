import { inRows, inversionsBetween } from "./layout.js";

// The first version links panels through any vertical overlap in the row.
export function compareV1(page) {
  const visual = inRows(page.panels, page.direction, Math.max).map(({ id }) => id);
  const authored = page.authoredOrder.map(({ panelId }) => panelId);

  return inversionsBetween(visual, authored).map(([expectedFirst, expectedSecond]) => ({
    expectedFirst,
    expectedSecond,
    reason: `The page layout puts panel ${expectedFirst} before panel ${expectedSecond}. The authored sequence reverses them.`,
  }));
}
