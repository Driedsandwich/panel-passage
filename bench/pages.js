export const seed = 20261212;
export const layoutCount = 400;

const columnStep = 170;
const rowStep = 105;

function seededRandom(initialSeed) {
  let state = initialSeed >>> 0;
  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * limit);
  };
}

function makeRows(count, tall, random) {
  // The tall panel starts in the first row and continues beside panel 3.
  const rows = tall ? [[0, 2], [0]] : [];
  let remaining = count - (tall ? 3 : 0);
  while (remaining > 0) {
    const width = 1 + random(Math.min(3, remaining));
    rows.push(Array.from({ length: width }, (_, column) => column));
    remaining -= width;
  }
  return rows;
}

function shuffled(items, random) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = random(index + 1);
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function makePage(index, random) {
  const tall = index % 4 === 0;
  const count = tall ? 3 + random(4) : 2 + random(5);
  const direction = random(2) === 0 ? "ltr" : "rtl";
  const rows = makeRows(count, tall, random);
  const panels = [];
  const balloons = [];
  const authoredOrder = [];
  const panelWithMultipleBalloons = random(count);

  for (const [row, columns] of rows.entries()) {
    for (const column of columns) {
      const panelId = `p${panels.length + 1}`;
      const spansRows = tall && row === 0 && column === 2;
      const visualColumn = direction === "rtl" ? 2 - column : column;
      const x = visualColumn * columnStep + random(5);
      const y = row * rowStep + random(8);
      const h = spansRows ? 167 + random(6) : 71 + random(8);
      const balloonCount = panels.length === panelWithMultipleBalloons
        ? 2 + random(2)
        : 1 + random(3);
      panels.push({ id: panelId, x, y, w: 128 + random(6), h });

      const balloonIds = [];
      const tiedTop = random(2) === 0;
      for (let slot = 0; slot < balloonCount; slot++) {
        const id = `${panelId}b${slot + 1}`;
        const visualSlot = direction === "rtl" ? balloonCount - slot - 1 : slot;
        balloons.push({
          id,
          panelId,
          speaker: "Character",
          text: `Line ${slot + 1} in ${panelId}`,
          x: x + 14 + visualSlot * 35,
          y: y + 12 + (tiedTop ? 0 : slot * 15),
        });
        balloonIds.push(id);
      }
      authoredOrder.push({ panelId, balloonIds });
    }
  }

  return {
    tall,
    page: {
      direction,
      panels: shuffled(panels, random),
      balloons: shuffled(balloons, random),
      authoredOrder,
    },
  };
}

function swap(items, first, second) {
  const result = [...items];
  [result[first], result[second]] = [result[second], result[first]];
  return result;
}

function panelMutation(page, first, kind) {
  const authored = page.authoredOrder;
  const a = authored[first];
  const b = authored[first + 1];
  return {
    kind,
    page: { ...page, authoredOrder: swap(authored, first, first + 1) },
    panelPair: [a.panelId, b.panelId],
    balloonPair: [a.balloonIds[0], b.balloonIds[0]],
  };
}

function balloonMutation(page, random) {
  const eligible = page.authoredOrder.filter(({ balloonIds }) => balloonIds.length > 1);
  const panel = eligible[random(eligible.length)];
  const first = random(panel.balloonIds.length - 1);
  const balloonIds = swap(panel.balloonIds, first, first + 1);
  return {
    kind: "swapped_balloons",
    page: {
      ...page,
      authoredOrder: page.authoredOrder.map((entry) =>
        entry === panel ? { ...entry, balloonIds } : entry
      ),
    },
    balloonPair: panel.balloonIds.slice(first, first + 2),
  };
}

export function generateCases() {
  const random = seededRandom(seed);
  const cases = [];
  for (let index = 0; index < layoutCount; index++) {
    const { page, tall } = makePage(index, random);
    cases.push({ kind: "clean_pages", page });
    // For spanning layouts, the generic swap stays in the first row.
    const first = tall ? 0 : random(page.authoredOrder.length - 1);
    cases.push(panelMutation(page, first, "swapped_panels"));
    cases.push(balloonMutation(page, random));
    if (tall) cases.push(panelMutation(page, 1, "tall_panel_wrong_row"));
  }
  return cases;
}
