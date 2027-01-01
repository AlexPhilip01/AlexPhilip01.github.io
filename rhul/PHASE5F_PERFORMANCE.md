# Phase 5F: performance

Hosted page in Chrome on the owner's Mac (WebGL, window 1459 × 812, on battery), `tools/tests/fps.js`.

| Place, day | Before the corrections (`db63d36`), fps | After (`3c08353`), fps |
|---|---|---|
| Main gate | 45.9 | 47.7 |
| Founder's Square | 52.0 | 55.6 |
| Founder's Building | 48.5 | 53.9 |
| Library | 48.6 | 54.1 |
| Woodland | 56.1 | 45.1 |
| Pond | 55.0 | 51.0 |
| Sports | 64.0 | 83.5 |

**No loss that can be told from the scatter.** On battery the same build varies by 10 fps and more from run to run, as the woodland shows, where nothing was changed. The page lowered its effects by itself at the pond and the sports ground, as it is meant to.

- Added to draw: the footways (2.0 km) and their edging, the sign boards, colour lists for the traffic.
- Slowest pictures: 29 to 67 ms by day.
- Memory: the browser reported 891 MB of script memory just after loading, before it tidied up. The endurance test ends at 467 MB, from 479 MB at its start, with nothing piling up.
- Not measured: the night after these corrections, phones, tablets, Safari, Firefox. **No touchscreen or other physical device has been tested.**
- Later commits change data and paint, not what is drawn per picture. They were not timed again.
