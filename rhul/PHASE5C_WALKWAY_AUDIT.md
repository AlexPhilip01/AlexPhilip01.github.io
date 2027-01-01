# Phase 5C: walkway audit, Founder's Building to the library

A figure 0.5 m wide was walked along every route, 0.1 m at a time, in both directions. It may step aside by up to 0.75 m. The routes are in `tools/library_routes.json`; the test is `tools/tests/library.js` and is now part of the pedestrian suite.

| Route | With steps: length, highest step | Without steps: length, highest edge, steepest slope | Result |
|---|---|---|---|
| Founder's, door to the square to Library, Main entrance | 64 m, 156 mm | 123 m, 2 mm, 1 in 23.4 | Clear |
| Founder's Square to Library, Main entrance | 65 m, 156 mm | 108 m, 2 mm, 1 in 23.4 | Clear |
| Founder's Square to Library, Rear entrance | 147 m, 156 mm | 191 m, 8 mm, 1 in 18.3 | Clear |
| Library, Main entrance to Library, Rear entrance | 103 m, 10 mm | 103 m, 8 mm, 1 in 18.3 | Clear |
| Founder's, north gate to Library, Main entrance | 212 m, 156 mm | 260 m, 6 mm, 1 in 6.3 | **Shut gate leaf** |
| Founder's, south gate to Library, Main entrance | 189 m, 169 mm | 251 m, 2 mm, 1 in 23.4 | Clear |
| Arts Building, Entrance to Library, Rear entrance | 30 m, 129 mm | 60 m, 8 mm, 1 in 17.3 | Clear |
| Arts Building, Entrance to Library, Main entrance | 130 m, 6 mm | 130 m, 2 mm, 1 in 17.3 | Clear |
| Founder's Pond, path to Founder's Square | 297 m, 157 mm | 561 m, 18 mm, 1 in 2.6 | Clear |

**"Without steps" does not always mean accessible.** The steepest slopes are those of the ground survey along mapped paths:
- Founder's Pond to the square goes round by the bank and is as steep as 1 in 2.6 for a short way near (−44, 79), beside the footbridge. **No wheelchair route from the pond to the square was found in the map.** The university's plan speaks of an accessible path on the northern side of the pond; how it joins the square was not found.
- From the north gate the path beside the Windsor Building has a stretch of 1 in 6.3 near (−124, −113). There may be an easier way that is not mapped.
- Every other route is 1 in 17 or gentler.

## What was corrected
| Fault | Correction |
|---|---|
| The mapped lines of the ramp crossed the steps in a straight line | Ways 227, 312 and 337 now follow the real ramps |
| Steps to the library were one short flight, with a sloping plane beside it | Whole flight, ramp and landing; people stand on the drawn surface everywhere |
| Rear entrance had no steps and no ramp | Four steps and the ramp joined to the pavement and to the crossing towards Arts |
| Benches and a lamp stood on the way across the square | Removed or placed at the edges |
| Library terrace ran inside the model's building outline | Outline corrected from the aerial photograph |
| The path to the pond had no bridge | Footbridge at its mapped place |

## Whole campus
182 destinations, 85.5 km walked: 172 are clear by the strict test. Of the ten others, four have a difference of height between path and door: Bourne east (0.57 m), Munro Fox Lab (0.61 m), Williams (0.49 m) and Woodlands (0.76 m). All were there in Phase 5B.
The older footpath test: 15.6 km of paths, 91.5 m touching something. Phase 5B had 88.5 m; the difference was not traced path by path.
