function compareIds(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function inRows(panels, direction, updateBottom) {
  const side = direction === "rtl" ? -1 : 1;
  const byX = (a, b) => side * (a.x - b.x);
  const byTop = (a, b) => a.y - b.y || byX(a, b) || compareIds(a.id, b.id);
  const topFirst = [...panels].sort(byTop);
  const result = [];
  let row = [];
  let bottom = -Infinity;

  for (const panel of topFirst) {
    if (panel.y >= bottom) {
      result.push(...row.sort((a, b) => byX(a, b) || byTop(a, b)));
      row = [];
      bottom = panel.y + panel.h;
    } else {
      bottom = updateBottom(bottom, panel.y + panel.h);
    }
    row.push(panel);
  }
  result.push(...row.sort((a, b) => byX(a, b) || byTop(a, b)));
  return result;
}

export function orderBalloons(balloons, direction) {
  const side = direction === "rtl" ? -1 : 1;
  return [...balloons].sort((a, b) =>
    a.y - b.y || side * (a.x - b.x) || compareIds(a.id, b.id)
  );
}

// Callers supply two permutations of the same identifiers.
export function inversionsBetween(expected, actual) {
  const positions = new Map(actual.map((id, index) => [id, index]));
  const inversions = [];
  for (const [index, first] of expected.entries()) {
    for (let next = index + 1; next < expected.length; next++) {
      const second = expected[next];
      if (positions.get(first) > positions.get(second)) {
        inversions.push([first, second]);
      }
    }
  }
  return inversions;
}
