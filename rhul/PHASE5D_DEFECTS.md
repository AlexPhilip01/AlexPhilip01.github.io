# Phase 5D: defects and open points

## Open
| # | What | Note |
|---|---|---|
| 1 | At Full with double-density resolution the Mac does not hold 60 frames a second in the woods and at the pond (47 to 49 in use) | The page lowers resolution first, then the setting. Off and Light are there for slower machines |
| 2 | Phase 5C ran a little faster in ordinary use, most clearly in the woods, at the pond and while driving | The price of real leaves and sharper shadows. See [performance](PHASE5D_PERFORMANCE.md) |
| 3 | The first visit to the woods can give one long frame (58 ms in one of two runs) | Not every shape is drawn before the visitor arrives |
| 4 | Close to the camera people look computer-made: faces without expression, stiff hair and clothes. The list by asset is in [PHASE5D_ASSETS.md](PHASE5D_ASSETS.md) | Painted and modelled by the program |
| 5 | Leaves are larger than real ones when seen from very close | One spray stands for many twigs |
| 6 | Trees seen edge-on against the sky can shimmer slightly | Limits of cut-out leaves |
| 7 | Species of most trees, the bushes and ground plants are illustrative | No tree survey was found |
| 8 | Faces, folds and plinth carving of the Holloway statue are simplified, and which way it faces is inferred | Photographs from the south quadrangle would settle it |
| 9 | Only one reflection at a time: a second glass front or a pond at another level shows sky or plain water | By design, for speed |
| 10 | Rooms behind lit windows are a painted illusion; by day panes show only reflections, and what is in the rooms is invented | No interiors were modelled |
| 11 | Painted façade textures are sharp to about 1 to 2 m; closer than that they look soft | Texture memory |
| 13 | When the Mac runs slowly the page leaves Full by itself | Measured on 31 December, in this version and the one before |
| 12 | No physical phone, tablet or touchscreen test | None available; layouts were only emulated |

Older open points: [Phase 5C](PHASE5C_DEFECTS.md) and [5B](PHASE5B_DEFECTS.md).

## Found and fixed
**Older faults**
- Founder's Pond often showed plain dark water instead of a reflection, because the page chose another pond as the nearest.
- One could see the sky through the gap under the eaves of roofs that overhang.
- The Holloway statue was a set of plain cones.
- The dark bricks at Founder's repeated in a visible grid.
- With effects off, ponds were pale grey-blue.
- All windows at Founder's lit up alike after dark, nearly white.

- A visitor's journey could end in a standstill where lanes join, both cars waiting for each other. It was found in one run of three and reproduced in a staged test before it was fixed.
- A new sky-light generator was built for the first change of time, which stopped the picture for 0.8 s.

**My own, made and fixed in this phase**
- The Light setting still drew reflections in glass.
- Working out all routes at the start added about 4 s to loading; a faster search brought that to about 0.5 s.
- The first performance comparison was made while the graphics chip changed its speed, and was too favourable.
- Hedges and garden shrubs turned black when the leaf pattern was replaced.
- Ponds that share a picture tried to show it while it was being drawn (a graphics error in the console).
- Small trees showed bare limbs under their crowns.
- Leaves could hang right in front of the camera.
