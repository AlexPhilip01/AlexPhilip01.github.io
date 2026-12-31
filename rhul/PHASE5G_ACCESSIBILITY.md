# Phase 5G: interface and accessibility

`tools/tests/interface.py` opens 15 states of the interface in 7 windows and measures every control and text.

## Before and after

| Check | Before | After |
|---|---|---|
| Controls under 44 × 44 px | 0 | 0 |
| Controls without a name | 0 | 0 |
| Text below the contrast of WCAG AA, judged over the worst possible scene behind the glass | 2 places: distances on orange buttons (3.96), two marks in the map's legend (4.17) | 0 |
| Text under 12 px | The key caps in hints | 0 |
| Panels over each other, or controls covered | 23 and 26, all in windows under 1,061 px | 0, but for one bar 15 px over the edge of a driving pad on a phone held sideways, corrected afterwards |

## What was wrong on small windows

| Window | Fault | Now |
|---|---|---|
| 820 to 1,024 wide | The tour's bar lay over the close button of the information panel | The panel stands below the bar |
| | The bus panel ran out of the window | It scrolls |
| | The first hint lay over an indicator button | Narrower |
| Phone, upright | "Goodbye" to the professor was covered by his panel | Free |
| | The way's bar covered "Run"; the chosen place covered the zoom of the map | Free |
| | The bus panel lay over the driving pads | Above them |
| Phone, sideways | The tour's bar lay over the panel; the legend filled the map | Free; the legend is left out |

Also: the names shown when the page is shared said "Campus Drive"; they now match the page. The help text counted 106 buildings; it counts 119.

## By keyboard

Real key presses: see [Gameplay tests](PHASE5G_GAMEPLAY_TESTS.md). Focus is always visible, dialogs keep it inside, `Esc` closes them. Reduced motion and reduced transparency are respected.

## Limits

- The 3D view cannot be used with a screen reader. Search, the map's list, building panels and directions can.
- **Emulated windows and touch only. No phone or tablet has been tried.**

## Access on the campus

**No route is claimed to suit a wheelchair.** 173 of 182 destinations are joined without steps in the mapped network. Widths are not surveyed, and 164 stretches of path are steeper than 1 in 12. "Avoid steps" means just that. See [Pedestrian access](PHASE5F_PEDESTRIAN_ACCESS.md).
