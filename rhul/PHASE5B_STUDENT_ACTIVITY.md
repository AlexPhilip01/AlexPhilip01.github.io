# Phase 5B: students round Founder's Building

**All of the people are invented.** Their number and habits are not observations.

| Activity | People | Where |
|---|---|---|
| Sitting in groups, talking | 34 | Lawns |
| Lying on the back or front | 11 | Lawns |
| Reading, knees up, with a book | 9 | Lawns |
| On benches, some reading | 19 | The mapped benches |
| Standing in groups, talking | 23 | Paving and lawn edges |
| Kickabout | 5 | Lawn west of Founder's |
| Frisbee | 3 | Lawn |
| Walking alone, in pairs and in threes | 37 | Mapped footpaths |
| Running | 8 | Mapped footpaths |
| **Total** | **149** | Within about 260 m of Founder's |

Counts are from the build tested; phones get about 40%.

## Rules
- Sitting and lying only on lawn, clear of paths, trees, roads, courts, pitches, the quadrangles and steep ground.
- Walking and running only on mapped paths that touch no road and nothing solid. They choose the next path at each junction, so they move between buildings. They do not cross roads; people crossing at the signals are a separate group.
- Nobody is placed inside a building, because no interior is modelled.
- After dark the lawns empty and about half of the others stay.
- Reduced motion stops all of them.

## How it is drawn
Jointed figures, one instanced mesh for each part of the body (`js/students.js`). Each person has their own pace, step and gestures. Not drawn when the camera is far away.

## Limits
Simple figures without faces or hands. Clothing is plain colours. A walker turning a corner may cut it by a few centimetres.

## Tests
`tools/tests/students.js`, ten minutes: 41 km walked and run. Nobody on a road, in a wall, in a building, or off the ground by more than 6 cm. 145 of 149 at a different point in their step. 43 people left after dark. 0.23 ms a frame in the test browser.
