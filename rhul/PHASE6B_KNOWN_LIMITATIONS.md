# Phase 6B: known limitations

What the program does not do, does not know, or has not been tried with. Checked against the final commit.

## Not tried

| What | Why |
|---|---|
| iPhone, iPad, Android phone or tablet | None at hand. Only window sizes and a WebKit engine on Linux were tried; that is not a phone |
| Safari, Firefox, Edge, Windows | None at hand |
| Being used for hours by a person | The longest run is automated |
| Listening to the sound | The sound was measured, not heard by a person. The narration was checked by a speech recogniser |
| Standing on the campus and comparing | Nobody has done it. All accuracy figures compare the model with surveys, maps and photographs |
| External links | Not clicked through in this phase. They are all `https` and open in a new tab without access to the page |

## Not known, and therefore estimated

| What | How much |
|---|---|
| Fronts of buildings without a usable photograph | 21 of 119 parts |
| Doors whose place was inferred | 31 of 131 |
| Widths of road sections | 140 of 146 |
| Widths of footways; 580 m lie under the road surface or are shared with it | The sources give a line, not a width |
| Parts of fences and the eastern boundary | No source shows them clearly |
| Three walking links at Bourne and a building south of Queen's | In the survey, on no map: not drawn |
| George Eliot Block G and one wing of Penrose Court | 2.5 to 3 m from the surveyed roofs; trees hide the edge |
| Senate House | Named in the brief, on no source for this campus: not drawn |

**No statement about accessibility can be taken from this model.** Ramps, steps and surfaces are drawn where sources show them. Gradients, kerb heights and door widths have not been checked on the spot. Use the university's own AccessAble guides.

## Simplified on purpose

- Cars are of no make. The saloon has the proportions of a large executive car and no badge. Doors do not open and mirrors do not reflect.
- Security cars carry the crest that the owner supplied, unaltered. It is a small picture, so it is soft from close by. Their telephone number is left out, because showing it has not been authorised.
- The lettering of the Students' Union is plain text, not the Union's logo. No free photograph of today's building was found, so its scene uses the 3D model.
- People, dogs, cars, games and animals are invented. Timetables are not followed.
- Number plates of public traffic are blank.
- Professor Mitchell is not in the introduction. In the campus a simulated character of him still walks by the Bedford Building, with a notice that he has not taken part.

## Small defects left open

| No. | What |
|---|---|
| O3 | 0.3 m wide footways at two service buildings |
| O6 | Three walking routes end with a step in height |
| O11 | The camera gets a little way into a wall at 4 of 1,512 tested places |
| O12 | A blackbird clips the edge of a roof |
| O13 | Two parking bays are blocked by a tree or a wall |
| O14 | One bollard and one cycle stand on a kerb line |
| O15 | The underpass and Founder's north gate are tight: a large car touches if it is not steered well |
| B2 | The wheels of traffic still run over the drawn kerb for 182 m of 38.7 km, mostly by 10 to 30 cm. The kerb line comes from a one-metre grid and is ragged itself |
| B4 | Two cars can still meet so badly that one is let through the other. See the numbers in `PHASE6B_TEST_RESULTS.md` |
| B9 | The visitor's car that drives itself was touched by another car in 2 of 45 test drives through the junction: once by one that was let through the other, once at the very edge of the map, where cars appear |
| B10 | On the tight corner of the Sports Centre car park the car that drives itself can get wedged. After half a minute it is set a little further along its route |
| – | The doors of the Munro Fox Laboratory and Tuke Hall are not reached on foot |

## Technical limits

- The page needs WebGL. Without it a message appears.
- Three.js comes from cdnjs.cloudflare.com and the typeface from Google. Both must be reachable. The check of Three.js against its checksum protects from a changed file, not from a missing one.
- The preview address (`raw.githack.com`) is a free service without a promise of being up. For a demonstration keep a local copy ready (see `PHASE6B_RELEASE_GUIDE.md`).
- The earlier Phase 6A branch is public and its history still contains the photograph that was removed. Taking it out means rewriting history, which the brief forbids.
