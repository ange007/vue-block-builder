# Performance benchmarks

## Big Page (150 sections, 1650 nodes)

Recorded on: 2026-12-25
Command: `npx vitest run src/__tests__/unit/perf/big-page-timings.spec.ts`

| Operation | Time (ms) |
| :--- | :--- |
| Parse | 279.548 |
| Push | 53.791 |
| Undo | 0.126 |

Note: the Undo figure times the index move only; the reparse of the entry happens in `applyCurrentEntry`, outside the measured region.
