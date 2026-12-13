# Panel Passage

## About

Panel Passage helps comic authors catch dialogue that arrives out of order when readers switch from a whole page to one panel at a time. The built-in comic shows how a single edit updates the balloon numbers, the reader, and the order of dialogue previews. The sample runs entirely in your browser.

## Try it

- GitHub Pages URL for deployment is [driedsandwich.github.io/panel-passage](https://driedsandwich.github.io/panel-passage/). Publish the contents of this folder as the site root.
- To run locally, open [index.html](index.html) directly in a current browser. A build and package install are unnecessary.
- Click **Fix sample order**, then **Open reader** to read from the start. You can also select a panel in the preview strip or use the move arrows to try another order.

## How it works

Panel Passage uses the positions of comic panels and speech balloons to work out how the page reads. It compares that order with the one-panel sequence and flags balloons that trade places. Fix the sample in one click or use the arrows to move individual panels. The numbered balloons, reader, and keyboard order of the dialogue previews update together.

## How testing shaped it

| Metric | v1 | v2 |
| --- | ---: | ---: |
| Swapped panels detected | 400/400 (100.00%) | 400/400 (100.00%) |
| Swapped balloons detected | 0/400 (0.00%) | 400/400 (100.00%) |
| Tall panel in wrong row detected | 0/100 (0.00%) | 100/100 (100.00%) |
| Clean pages with false flags | 100/400 (25.00%) | 0/400 (0.00%) |

- Panel-swap detection stayed steady as v2 began checking dialogue inside each panel.
- Comparing individual balloons caught swaps that left the panel list intact.
- Using the vertical space panels share kept tall panels in their starting row.
- Keeping the rows separate removed false flags from the generated clean pages.

These are automated tests run by the builder, not user studies. See the [testing log](TESTING.md).

Run the tests and benchmark from this folder with Node.js.

```sh
node --test test/*.test.js
node bench/run.js
```

## For AI agents

- Read the tool instructions and input conventions in [llms.txt](llms.txt).
- Use the [API JSON Schema](api/panel_passage.json) to check input and output.
- Run the Node.js stdio tool from the [MCP folder](mcp/).

## Prior work

- **Kindle Create — Guided View** is the closest earlier work and shows numbered Kindle panels that authors can reorder. Panel Passage flags dialogue-order disagreements between views. [Amazon KDP](https://kdp.amazon.com/en_US/help/topic/GJMRD9F78MS9F43R)
- **Nod & Read** detects and orders panels for narrated reading. Panel Passage gives comic authors a way to check and repair the dialogue sequence. [Project repository](https://github.com/PinedaMiguel/panel-reader)
- **LiveComics — Panel View** lets readers switch between full pages and individual panels. Panel Passage shows both orders side by side for editing. [LiveComics](https://livecomics.to/ja/panel-view)

## Credits

Built by a solo student entrant. AI coding agents (OpenAI Codex) wrote the code and screen mock-ups under the entrant's direction. Claude Code (Anthropic) coordinated the agents, re-ran and reviewed the tests and screenshots, and recorded the demo video.

The site uses browser APIs and ships with no third-party libraries. The bench, tests, and MCP server use Node.js built-ins (MIT, with bundled third-party notices). The earlier schema verification used Python jsonschema (MIT). See the [dependency and licence notes](NOTES.md).

## License

[MIT](LICENSE) © 2026 Driedsandwich.
