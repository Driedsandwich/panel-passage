# Panel Passage notes

## Reading order

- The input is one page with explicit panel rectangles and balloon positions in a common coordinate system. Both axes increase rightward and downward respectively. The browser demo shows one built-in page and keeps changes in memory until reload. The core and MCP tool take arbitrary pages in the documented data format.
- V2 sorts panels by top position and groups them while they share positive vertical overlap. A panel spanning lower rows stays with the row at its top. Within a row, panel x determines the order in the chosen direction. Balloons sort by y first, then x in that direction. Exact coordinate ties use IDs. Irregular gutters, inset or overlapping panels, or an author reading a tall panel after its neighbors can require a manual order.
- The detector compares positions, and an inversion can reflect intentional composition. It has no way to infer which line answers another. Swapping panels without balloons produces no balloon pair to flag. The number of possible inversion pairs grows quadratically with the number of balloons.
- Orders are complete permutations. Panel IDs and balloon IDs are each unique within their own collection. A balloon stays under its declared panel. The optional observed DOM and focus lists contain only balloon IDs. The demo adds contextual controls such as panel navigation and move buttons outside this dialogue order.

## Verification and limits

- Verified with Node.js `v26.13.0`. The automated tests cover the sample repair, geometry edge cases, invalid inputs, optional observed orders, and the MCP tool over real stdio. Draft 2020-12 schema checks also passed for the sample input and its live MCP output.
- A simulated DOM run exercised the sample reader and move buttons, checked focus restoration in the simulation, and compared the SVG coordinates before and after moving a panel. Browser rendering, platform keyboard traversal, screen-reader announcements, GitHub Pages deployment and local-file loading remain unverified because a browser was unavailable.
- The demo uses relative ES-module imports and is intended for static HTTP(S) hosting. Browsers that restrict local module loading can block `file://` use. The HTML displays a static-host hint if initialization never runs. [MDN JavaScript modules guide](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules#working_with_examples)
- MCP negotiation and calls were tested with a Node stdio client fixture. Compatibility with individual MCP client applications remains unverified. The server implements the tool surface for revisions `2025-11-25` and `2025-06-18`. [MCP stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#stdio) · [MCP lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) · [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [MCP 2025-06-18 tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools)
- The benchmark reflects the generator's regular rows, small position offsets, and trailing tall panels. Detection rates on published comics and performance with human readers are unknown.

## Code, assets and licences

- The comic dialogue, turtle and bird SVG shapes, and generated test data were made for Panel Passage. The files reuse no third-party assets or fonts. A project-wide distribution licence was outside the brief.
- The bench, tests and MCP server use only Node.js built-ins. Node.js uses the MIT licence with bundled third-party notices listed in its licence file. The browser uses standard JavaScript, DOM and SVG APIs. No SDK, package install or other runtime dependency is required. [Node.js licence](https://github.com/nodejs/node/blob/v26.13.0/LICENSE)
- The schema verification used the environment's preinstalled Python `jsonschema` package under the MIT licence. It is used only for the verification described above and is not included in the deliverables. [jsonschema licence](https://github.com/python-jsonschema/jsonschema/blob/main/COPYING)
