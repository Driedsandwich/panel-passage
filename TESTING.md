# Panel Passage iteration log

These were automated tests run by the builder on generated comic layouts. Human user testing has yet to take place.

## V1 and the test

V1 compared panels and extended each row to the bottom edge of its tallest member. I ran `node bench/run.js --v1` from `files/` before implementing v2.

The run printed seed `20261212`, 400 layouts and 1300 cases. Each generated layout contributed a clean case, one adjacent panel swap and one adjacent balloon swap. The tall layouts also contributed a case where the spanning panel moved from its starting row to the end of the row below. Intended orders came from the generator's row and balloon slots. The detector never supplied the reference order. An error counted as detected when the detector flagged the planted pair in the correct direction. On clean pages, any disagreement counted as a false flag.

| Metric | v1 |
| --- | ---: |
| Swapped panels detected | 400/400 (100.00%) |
| Swapped balloons detected | 0/400 (0.00%) |
| Tall panel in wrong row detected | 0/100 (0.00%) |
| Clean pages with false flags | 100/400 (25.00%) |

The balloon swap left the panel list intact, so v1 had no signal for it. On the spanning layouts, the tall panel linked the two rows. The merged row put the tall panel after the short panel in the row below, matching the planted mistake and flagging the clean order.

## V2 and the rerun

V2 keeps each row's shared vertical span, so the tall panel belongs to its starting row without extending that span into the next row. It compares individual balloons across and within panels. Supplied DOM and focus sequences are also checked against the authored balloon order. The swap benchmark measures visual versus authored order, and the core tests exercise the optional DOM and focus comparisons.

I ran `node bench/run.js` on the same generated inputs.

| Metric | v2 |
| --- | ---: |
| Swapped panels detected | 400/400 (100.00%) |
| Swapped balloons detected | 400/400 (100.00%) |
| Tall panel in wrong row detected | 100/100 (100.00%) |
| Clean pages with false flags | 0/400 (0.00%) |

Panel-swap detection stayed at `400/400 (100.00%)`. The measured changes were in balloon swaps, spanning panels and clean-page flags. The [benchmark output](bench/RESULTS.md) and [JSON](bench/RESULTS_v1_v2.json) contain the side-by-side results.

## Re-check on the builder's Mac (Claude Code, 2026-12-13)

The coding agents' sandbox could not start Chromium, so Claude Code re-ran the checks on the builder's Mac.

`node --test` with `PANEL_PASSAGE_PLAYWRIGHT` and `PANEL_PASSAGE_CHROMIUM` set: 19 tests, 19 passed, 0 failed, 0 skipped. This includes the Chromium test of the 360 px viewport, keyboard reader and offline subfolder that the sandbox had to skip. Pages were served locally and also opened directly from the files (file://). At 1440 px and 360 px wide, Chromium reported no console errors and no horizontal overflow, and the main button worked in both widths. The button checked was **Fix sample order**.
