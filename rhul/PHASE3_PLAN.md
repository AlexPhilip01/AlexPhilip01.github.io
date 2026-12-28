# Phase 3 plan: architectural reconstruction

**Status: approved to proceed.** Phase 3 work is isolated on `rhul-phase3-architecture`, branched from Phase 2 commit `0f9f860640dbd6e83daaa487aa62496237221d4d`. The live `main` branch is not changed.

**Progress, 28 December 2026.** Terrain, layout realignment, access rules, Founder's Building and eleven photo-based buildings are built and tested.

**Phase 3B, 28 December 2026** (branch `rhul-phase3b-architectural-completion`). All eight priority groups are modelled from surveyed outlines; the Boilerhouse walls are only partly evidenced.
Founder's window rhythm, the Bourne Annexe clash, the Sports Centre road and the long *Drive there* distances are dealt with. **Outstanding:** 33 estimated façades, six
unexplained windows per floor at Founder's, and testing on a real phone. See [`PHASE3_REPORT.md`](PHASE3_REPORT.md).

**Phase 3C, 28 December 2026** (branch `rhul-phase3c-evidence-completion`). Outlines, names and façades rechecked: 66 buildings now follow photographs, 14 an aerial view or description, and
**26 remain estimated**. Founder's fronts are counted at 58 windows per floor; the listing's 65 is unexplained. Building by building: [`EVIDENCE_REGISTER.md`](EVIDENCE_REGISTER.md).

Two things differ from the plan below:

* **Models are built in code, not Blender.** This needed no new loader and kept the download small. Detailed GLB models remain an option.
* **Building-by-building approval was replaced** by the owner's later instruction to carry out the whole phase. Nothing is merged or deployed.

## Approved decisions

- **Campus layout:** realign building positions to independent surveyed control points. Retain the June 2026 official campus map as the authority for building existence, names and traced shapes. Do not apply a simple uniform rescale; use a documented spatial adjustment and retain residual/error reporting.
- **Gardeners Lodge:** model the access as bidirectional (entry and exit), as confirmed by the project owner. Validate the junction geometry, road connection and vehicle collision behaviour before accepting it.
- **Phase 3:** approved, beginning with Founder's Building.

## Remaining inputs before full terrain and facade work

| Input | Purpose | Status |
|---|---|---|
| Environment Agency 1 m DTM and DSM tiles covering SU 997 705 | Ground elevations and surface/building heights | Received and in use |
| Square-on photographs of Founder's four fronts and courtyard sides | Facade proportions and bay/window counts | Partly covered by public photographs; full list in the report |
| Detail photographs of pavilions, towers, windows, roofs and stonework | Architectural detail | Partly covered by public photographs; full list in the report |
| Permission for any university-owned image used on the site | Publication rights | Confirm before use |

## Order

1. **Founder's Building**
2. Emily Wilding Davison Building
3. Shilling Building
4. Windsor Building
5. International Building
6. McCrea Building
7. Moore Building
8. Bedford Building (the 2026 map names no separate Bedford Library)
9. Sports Centre

Each building is a separate commit and is shown for approval before the next starts.

## Founder's Building

1. **Massing.** Main walls 150 x 105 m; overall footprint approximately 155.5 x 110 m including bays and turrets. Place against the OpenStreetMap outline, cross-checked against the Environment Agency laser survey. Check: walls within 1.5 m of the outline; heights within 1 m of the survey where valid surface returns exist.
2. **Rhythm.** Count bays and windows per front from square-on photographs. The listing gives the count for the long fronts; the model must match it.
3. **Roofs and towers.** Mansards, conical and domed roofs, chimneys, Clock Tower, Lantern Tower, Dragon Tower.
4. **Stonework.** Bands, window surrounds, balustrades, entrance arch, colonnades.
5. **Materials.** Brick, stone, slate and lead matched to photographs, using physically based textures.
6. **Review.** Side-by-side with photographs from the same viewpoints.

## Method

- Model in Blender, export compressed GLB, load with the GLTF loader already on `main` (works with Three.js r128). No engine change.
- Three levels of detail per building; repeated parts (windows, dormers, balusters) are instanced.
- The current code-built model stays as the fallback until each replacement is approved.
- Collision and map outlines keep coming from `campus.json`, not from the GLB.
- Working budget, to be confirmed on real hardware: up to 150,000 triangles and 6 MB for Founder's at full detail; up to 40,000 triangles and 2 MB for each other building.

## Evidence rule

Every model gets a short record: what was measured, what was counted from photographs, what is estimated. Anything not visible in a reference is left plain and listed, not invented.

## Photographs needed for Founder's

- Square-on views of all four fronts, and of each courtyard side
- One corner pavilion, one central pavilion, Clock Tower, Dragon Tower and Lantern Tower
- Close-ups of a typical window on each floor, a dormer, a chimney, the balustrade and the entrance arch
- Brick and stone close-ups in even light
