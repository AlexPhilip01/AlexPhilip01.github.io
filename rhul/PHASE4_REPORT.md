# Phase 4 report: campus environment

Branch `rhul-phase4-campus-environment`, started from Phase 3C (`c61351e`). Nothing has been merged or deployed.

![Before and after, at ground level](docs/phase4-before-after-ground.jpg)
![Before and after, wider views](docs/phase4-before-after-wide.jpg)
![Sunset and evening](docs/phase4-light.jpg)

The images are screenshots of the model from the same camera positions in both versions.

## 1. What was done

| Area | Work |
|---|---|
| Light and sky | New sky with shaded cloud, rebalanced sun, sky light and exposure (white walls and stone no longer burn out), haze matched to the horizon. Optional **sunset** and **evening** settings (button, or `L`). |
| Materials | Even tarmac instead of the dark blotches; grey tarmac paths on campus, buff paths near Founder's; reddish-buff block paving; darker kerbs; path edgings; less mirror-like pond water. |
| Trees | Rebuilt: forked trunks with bark, lobed broadleaf and oak crowns, birch, layered conifers, flat-plated cedars, cypresses, and leaf sprays on nearby trees. Three mapped Cedars of Lebanon, three copper beeches and 41 other mapped trees. 7,222 trees outside the campus, from the surface model. |
| Planting | 19 beds with grasses, lavender, clipped shrubs and flowers; 5 mapped hedges; two cypresses at Bedford. |
| Furniture | 36 benches, 57 bins, 13 groups of cycle stands, 8 picnic tables, 7 finger posts, 6 map boards, 4 building signs, 7 grit bins, a post box, 26 more lamps, 7 more bollards, 4 lift gates. |
| Bus stops and signs | 4 stops with their mapped names (3 with shelters); 10 car-park number signs. |
| Boundaries and level changes | Mapped walls, retaining walls and railings replace the generic boundary wall. Outdoor steps follow the surveyed ground, with handrails where mapped. |
| Main entrance | The name board now sits flat against the balustrade where it can be read; the gate leaves, whose rails were on the wrong side, are repaired. Mapped walls within 18 m of the gates are left out, because the entrance is modelled with its own. |
| Moved | The footbridge and tennis courts now stand where they are mapped, instead of at guessed positions. |
| Roads | Bay lines in the mapped car parks. Crossings, centre lines and access rules are unchanged. |
| Surroundings | 858 neighbouring buildings and 45 stretches of public road. |
| Guided tour | The camera checks each move more finely. No tour stop is now obscured by trees (the Shilling stop was 18% obscured). |

## 2. Evidence

| Source | Used for |
|---|---|
| OpenStreetMap, read 28 December 2026 (© OpenStreetMap contributors, ODbL 1.0; extract in `tools/source/osm2026.json`) | Positions of furniture, walls, hedges, steps, 15 of the beds, courts, bus stops, car parks, neighbours and outside roads |
| Environment Agency terrain and surface models | Ground levels, heights of neighbours, heights and positions of outside trees |
| Wikimedia Commons campus photographs, September 2026 | Style of planting, paving, benches, lamps, signs and bollards; four beds and the Bedford cypresses |
| September 2025 aerial photograph | Court colours, path colour near Founder's, copper beeches |

Photographs were only looked at. None is stored in the repository or used as a texture.

`tools/build_environment.py` checks every mapped item against the survey and land cover, and moves or drops items that would stand in a road or building. Six of 866 neighbouring buildings had no usable surveyed roof and were left out, as were two others that failed those checks.

## 3. What is illustrative, not verified

* Species of all trees except the three cedars; plants in each bed; exact design of every bench, bin, lamp and sign.
* Colours, windows and roof direction of neighbouring buildings. Their plan and height are mapped and surveyed.
* Positions of the four photograph-based beds and the two cypresses.
* Bay lines: the car parks are mapped, the layout of bays is not.
* Height of the footbridge deck (5.7 m above the ground), and walls whose material is not mapped, which are shown in brick.
* Finger posts carry no wording, because it could not be read.
* Lit windows in the evening setting.

## 4. Test results

**Real computer** (Chrome on the owner's Apple M4 Pro, 1728 × 962 at double resolution, hosted preview of commit `e4adcb7`):

| | Phase 3C | Phase 4 |
|---|---|---|
| Frames per second, daytime driving views | 113 to 120 | 101 to 117 |
| Frames per second, evening | – | 100 |
| Longest single frame | not recorded | 25 ms in steady driving, 50 ms on first arriving somewhere new |
| Page errors | none | none |

This is a small slowdown, up to about 10% in the busiest view. An earlier Phase 4 build paused for up to 0.16 s in new areas. The page now prepares its shaders and textures while loading, which removed those pauses and added about a second to the load.

**Emulated** (headless Chrome with software rendering; this checks behaviour and workload, not real frame rates, and the "phone" is only a phone-sized window):

| Check | Phase 3C | Phase 4 |
|---|---|---|
| Guided tour | 17 of 17 | 17 of 17 |
| Drive There | 117 of 117 | 117 of 117 |
| Distance to destination, median / largest | 25 m / 96 m | 25 m / 102 m |
| Road metres blocked | 0 of 6,391 | 0 of 6,391 |
| Gaps in building collision | none | none |
| Car entering pedestrian zones | 0 | 0 |
| Gardeners Lodge, in and out | pass | pass |
| Ten-minute random drive | pass | pass |
| Search and information panels | 61 of 61 | 61 of 61 |
| Page errors | none | none |
| Founder's size, terrain and control points | – | unchanged |
| Load time (local) | 2.5 to 2.9 s | 4.5 to 5.4 s |

Drawing work, measured in both versions from the same seven fixed positions (six driving views and one aerial):

| Per frame | Phase 3C | Phase 4 | Change |
|---|---|---|---|
| Triangles, desktop | 1.4 to 2.2 million | 2.3 to 3.3 million | +23% to +65% |
| Draw calls, desktop | 238 to 396 | 318 to 500 | +22% to +36% |
| Triangles, phone layout | 0.8 to 1.7 million | 1.0 to 1.7 million | about the same (-4% to +8%), except +26% at Queen's |
| Draw calls, phone layout | 204 to 307 | 262 to 346 | +13% to +28% |

An earlier edition of this report, and the Phase 3C report, gave lower triangle counts for the phone layout. Those were read while the opening camera was still moving, so they do not describe driving.

The one destination that changed is the 1893 swimming pool, where the car now stops 6 m further away.

On slower computers the page lowers its resolution, as before, and now also shortens the range of the leaf sprays.

## 5. Remaining limitations

* **No phone was tested.** Draw calls on the phone layout rose by 13% to 28%, so a real phone should be tried before release.
* Trees are still simplified up close, and dense woodland is dark at eye level.
* Mapped positions are good to about a metre; a few posts stand at the very edge of a road and do not block it.
* Zebra crossings, centre lines, yellow lines and junction markings keep their Phase 3 positions and layout. No survey or photograph good enough to correct or add to them was found, so none were invented; only their surface and paint colour changed.
* No parked cars. The mapped artwork and fountain are left out because their appearance was not found.
* The 21 buildings with estimated façades are unchanged.

## 6. Files

New: `js/sky.js`, `js/trees.js`, `js/environment.js`, `tools/build_environment.py`, `tools/source/osm2026.json`, `data/environment.json`.
Changed: `js/main.js`, `js/ground.js`, `js/materials.js`, `js/landscape.js`, `js/tour.js`, `rhul.html`.
