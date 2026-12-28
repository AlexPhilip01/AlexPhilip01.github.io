# Phase 3 plan: architectural reconstruction (proposal, not started)

## Before modelling starts

| Gate | Why | Who |
|---|---|---|
| Decide on the layout realignment | Buildings should be modelled in their final positions | Alex |
| LIDAR terrain and surface tiles (1 m) | Ground slopes and real heights for eaves, ridges and towers | Alex to download |
| Photographs of each priority building | Facades cannot be modelled accurately from maps | Alex |
| Permission for any university image used on the site | Reference use and publication are different things | Alex |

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

Each is a separate commit and is shown for approval before the next starts.

## Founder's Building

1. **Massing.** Ranges at 150 x 105 m, courtyards, corner pavilions and central pavilions placed on the OpenStreetMap outline; heights from the laser survey. Check: walls within 1.5 m of the outline, heights within 1 m of the survey.
2. **Rhythm.** Count bays and windows per front from square-on photographs. The listing gives the count for the long fronts; the model must match it.
3. **Roofs and towers.** Mansards, conical and domed roofs, chimneys, Clock Tower, Lantern Tower, Dragon Tower.
4. **Stonework.** Bands, window surrounds, balustrades, entrance arch, colonnades.
5. **Materials.** Brick, stone, slate and lead matched to photographs, using physically based textures.
6. **Review.** Side-by-side with photographs from the same viewpoints.

## Method

* Model in Blender, export compressed GLB, load with the GLTF loader already on `main` (works with Three.js r128). No engine change.
* Three levels of detail per building; repeated parts (windows, dormers, balusters) instanced.
* The current code-built model stays as the fallback until each replacement is approved.
* Collision and map outlines keep coming from `campus.json`, not from the GLB.
* Working budget, to be confirmed on real hardware: up to 150,000 triangles and 6 MB for Founder's at full detail; up to 40,000 and 2 MB for each other building.

## Evidence rule

Every model gets a short record: what was measured, what was counted from photographs, what is estimated. Anything not visible in a reference is left plain and listed, not invented.

## Photographs needed for Founder's

* Square-on views of all four fronts, and of each courtyard side
* One corner pavilion, one central pavilion, Clock Tower, Dragon Tower and Lantern Tower
* Close-ups of a typical window on each floor, a dormer, a chimney, the balustrade and the entrance arch
* Brick and stone close-ups in even light
