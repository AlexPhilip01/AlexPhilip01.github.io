# Phase 5D: people, vehicles, roads and wildlife

Third round, asked for on 31 December 2026. Everything is modelled and painted by the program; no model, texture or library was downloaded. The figures are original designs of no particular make or person.

**Is it photorealistic? No.** From a few metres away people, cars and animals now have the shape, clothing and surface of the real thing, and in ordinary views they no longer stand out. Close to the camera they still look computer-made, faces most of all. This page says for each asset what was done and what is still simple.

## Before and after
![Vehicles](docs/phase5d-assets-vehicles.jpg)
![People](docs/phase5d-assets-people.jpg)
![Roads](docs/phase5d-assets-roads.jpg)
![Wildlife](docs/phase5d-assets-wildlife.jpg)
![Evening and night](docs/phase5d-assets-night.jpg)

## Register
| Asset | State | What was done | Still simple |
|---|---|---|---|
| Visitor's saloon, three security cars | **Rebuilt** | Bowed front and back, arches with lips, shut lines, lamp units with lenses, grille with bars, mirrors with glass, wipers, tyres with grooves, spoked wheels, brake discs, seats, a driver; lacquer over the paint | No opening doors; dashboard is plain |
| Traffic: hatchback, SUV, van, taxi, saloon, estate | **Rebuilt** | The same builder in two levels of detail (about 30,000 and 7,500 triangles; before 13,500 at any distance) | Dark glass without an interior; the family look is the same for all |
| Campus shuttle | **Rebuilt** | Curved ends and roof, round wheel openings, panel joints, lamp units, mirrors, wipers, seats, driver | |
| Route 8 bus | **Rebuilt** | Real wheel openings (before, wheels stood behind painted black discs), curved nose, steel wheels, lacquer | Side windows are painted, nobody inside |
| Students, walkers, dog owners, passengers, people at the crossing, onlookers | **Rebuilt** | One smooth body on 13 bones: face with eyes, brows and lips, hands with fingers, seven kinds of hair, about a dozen kinds of clothes, bags, glasses, beards, head scarves. Every person is put together differently | Faces have no expression; hair is one surface; clothes do not hang freely |
| Footballers, tennis players, American footballers | **Rebuilt** | The same bodies in their kits, at the same places and with the same moves | |
| Way of walking | **New** | Hip, knee, foot, elbow and trunk angles follow the usual course of a human stride; feet roll from heel to toe; people waiting shift their weight, some look at a phone | Small slips of the feet in curves |
| Sitting, lying, reading | **Improved** | Crossed legs, bent elbows, hands in the lap | |
| Roads | **Improved** | Mended patches, narrow trenches, fine cracks, oil marks, leaves at the kerb | Only colour and roughness; no real unevenness |
| Kerbs | **Improved** | Single stones with joints | |
| Lines and crossings | **Improved** | Worn paint | |
| Gullies and covers | **New** | Drain grates along kerbs, iron covers | Their places are invented |
| Paving | **Improved** | Damp and stained areas | |
| Foxes and six dogs | **Rebuilt** | New bodies and heads, single hairs within 16 m, paws with toes, eyes with pupils | Legs are still straight tubes in shape |
| Birds, nine kinds | **Improved** | Rows of feathers, folded wings, single flight feathers | Legs and bills are simple |
| Minnow | **Improved** | Fins; the body bends as it swims | |
| Statue, bear, buildings, furniture | Not part of this round | | |

## What did not change
Routes, seats, stops, bus doors, collisions, traffic rules, road and path geometry, places of animals. Colours of the vehicles, the route number and destination, the "CAMPUS WATCH SECURITY PATROL" bands, "University shuttle" and "RHU Campus" are as before. No badge, crest or operator's mark was added. Road wear, ironwork, faces and clothes are **invented**.

## How it works
- `js/crowd.js`: bodies, clothes, shading and stride. The pose of each person is a row in a small table on the graphics card; a crowd is three draws (about 19,600, 6,900 and 1,400 triangles a person: up to 13 m, up to 48 m, beyond). Far or unseen people are moved every third or eighth frame. `figures.js`, `students.js`, `athletes.js`, `football.js` and `traffic.js` only pose them.
- `js/vehicles.js`, `js/bus8.js`: bodies from sections, with patches for lamps and grilles laid on the surface.
- `js/ground.js`: wear, kerb stones, worn paint, ironwork.
- `js/wildlife.js`: hair as eight thin shells, feathers as a pattern that follows the size of the bird.
- All use the same lights, shadows, reflections, glow and colour profiles as the rest, in Full, Light and Off. The narrow phone layout starts with the simpler bodies.
