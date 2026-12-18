---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
---

A BarChart tells a missing reading from zero: `bar.value` may return `null`, which draws the region as an empty dashed frame and reads "no reading" in the chart's table, and the head's total and spans leave it out instead of counting it as 0. ui-core's `Bar.value`, `chartScale`, `levelScale` and `chartHead` take `number | null`, `ChartHead`'s spans are `null` when no bar has a reading, and `Words` gains `noReading`.
