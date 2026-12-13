# Panel Passage benchmark

Seed `20261212`. Generated 400 layouts and scored 1300 clean or mutated cases.

| Metric | v1 | v2 |
| --- | ---: | ---: |
| Swapped panels detected | 400/400 (100.00%) | 400/400 (100.00%) |
| Swapped balloons detected | 0/400 (0.00%) | 400/400 (100.00%) |
| Tall panel in wrong row detected | 0/100 (0.00%) | 100/100 (100.00%) |
| Clean pages with false flags | 100/400 (25.00%) | 0/400 (0.00%) |

Run this command from the `files/` folder.

```sh
node bench/run.js
```
