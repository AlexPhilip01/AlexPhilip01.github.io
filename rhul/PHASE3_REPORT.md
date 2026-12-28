# Phase 3 completion report

28 December 2026 · Phase 3 on `rhul-phase3-architecture`, Phase 3B on `rhul-phase3b-architectural-completion`, Phase 3C on `rhul-phase3c-evidence-completion` · none merged or deployed. The live
`main` branch is unchanged.

**Overall: not finished.** Of the 106 buildings on the campus map, 66 now follow photographs, 14 take their colour and roof form from an aerial photograph or a
published description, and **26 still have an estimated façade**. Every photo-based façade is simplified. The listing's 65 windows on Founder's long fronts are still not
explained. Nothing has been tested on a real phone. Building by building: [`EVIDENCE_REGISTER.md`](EVIDENCE_REGISTER.md).

![Buildings before and after Phase 3C](docs/phase3c-buildings.jpg)
![Founder's south-west front before and after Phase 3C](docs/phase3c-founders.jpg)

## 1. Work completed and outstanding

| Brief | Status | Note |
|---|---|---|
| Coordinate system kept | Done | `x = Easting − 499900`, `z = 170500 − Northing`, `y` = metres above Ordnance Datum Newlyn, no offset |
| Full-campus terrain | Done | 3 m grid over 1,500 × 1,140 m, 25 m grid over the surroundings |
| Everything placed on the terrain | Done | The Bourne Annexe clash with the bank is fixed (section 3B.3) |
| Layout realigned to survey control | Done | Buildings moved 30.8 m (median), 70.5 m (largest) |
| Founder's Building | Done, simplified | Built 155.4 × 110.4 m. Checked by eye against photographs, not measured from them |
| Davison, Shilling, Windsor, McCrea, Moore, Bedford | Done, simplified | Main visible fronts follow photographs; other sides repeat the same pattern |
| International, Sports Centre, Students' Union, Hub, Bourne and Annexe, Arts, Tolansky, Wilson | Done, simplified (3B) | Surveyed outlines; façades from photographs |
| John Bowyer, Omnidrome, Munro Fox, Electron Microscopy Unit, Woodlands, Sutherland House, theatre, Williams | Done, simplified (3C) | Façades from photographs. The Omnidrome's size is the published one, not surveyed |
| Chestnuts | Partly done | Surveyed form; Victorian brickwork and roof lantern from published descriptions. Windows and the larch cladding are not evidenced |
| Boilerhouse | Partly done (3B) | Form surveyed, colours from the air. Its windows and one chimney position are inferred |
| Remaining buildings | **Partly done** | 26 façades are still estimates (`EVIDENCE_REGISTER.md`) |
| Gardeners Lodge entry and exit | Done | Driven both ways in simulation |
| Restricted and pedestrian areas | Done | South and south-east of Founder's blocked to cars; south-west side avoided by routing |
| Desktop and phone layouts | Tested in emulation | **Not tested on a real phone** |
| Blender/GLB models | Not used | The plan proposed them. Models stay in code, which kept the download small and needed no new library |

## 3C. What Phase 3C changed

### 3C.1 Buildings

Checking each building against photographs showed mistakes in Phase 3B. These are corrected:

| Building | Was | Now |
|---|---|---|
| John Bowyer, Munro Fox (both) | Red brick | Pale modular panels |
| Omnidrome | Brick, wrong size | Pale panels between grey columns; 35 × 25 × 10 m as published |
| Woodlands | White | Red brick with gables and tall chimneys |
| Sutherland House | Red brick | White-painted |
| George Eliot | One finish per block, picked by number | The finish at each block's photographed door. Blocks A, H, Q, R and S, whose finish is not confirmed, are a neutral colour |
| Butler, Tuke, Williamson | Alternating colours | Cladding in the order photographed; unphotographed sides are plain pale render |
| Electron Microscopy Unit, Williams, theatre, Runnymede, Highfield and Penrose Courts | Generic or from the air | From photographs |
| Geochronology | About 17 m from its surveyed position | Surveyed outline; the Spine Road beside it realigned |
| Williamson | About 6 m too short | Surveyed length |
| Greenhouses, Estates, Arts Annexe, Community Garden, George Eliot Block C, two unnamed service buildings | Loose outlines | Surveyed outlines |
| Two unnamed structures west of Bourne | Drawn as buildings | A structure 1.9 m high, and walls 1.3 m high round a yard, as surveyed |

**Block names** come from OpenStreetMap and the August 2025 campus map: George Eliot blocks A to V, Medicine, Geochronology, Penrose and Highfield Courts. OpenStreetMap is
made by volunteers, and the block letters have not been checked on the ground.

### 3C.2 Photographs used

Viewed for reference only; none is copied into the project.

* [AccessAble](https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/) guides: John Bowyer, George Eliot (A to C, E and F, G to M, N to V), Butler, Tuke, Williamson, Munro Fox laboratory,
  lecture room and seminar room, Electron Microscopy Unit, Williams, Moore Annex, Katharine Worth, Caryl Churchill Theatre, Woodlands, Runnymede 1 and 2, Highfield Court, Penrose Court.
* Omnidrome: Royal Holloway's infrastructure and planning pages, and car-park photographs in the Munro Fox guide.
* Chestnuts: Royal Holloway's news and case-study pages.
* Founder's: Commons "Royal Holloway, University of London (5)" and "(6)", "West elevation of Founders Building at Royal Holloway College"; Geograph 2950681, 7408830, 7408832 and 8287773.

### 3C.3 Founder's: 59 or 65 windows

**The model now has 58 sash windows on each upper floor of a long front. The listing's 65 is still not explained.** Phase 3B's 59 was a miscount. Its idea that the missing six
were in the doorway bays is wrong: those bays hold a statue niche between columns, with small oval openings either side, and no sash windows.

| Part of the front | Sash windows per upper floor |
|---|---|
| Two wings, each 3 + bay of 3 + 3, doorway bay, 2 + bay of 3 + 3 | 2 × 17 = 34 |
| Three pavilions, each 2 + 4 + 2 | 24 |
| **Total** | **58** (62 with the four small ovals) |

* The count is from photographs of one wing of the south-west front. The other wing, and the whole north-east front, are assumed to match.
* Statues are drawn on the upper two floors of each doorway bay, as photographed. Where the recess spans a third floor, that one is left empty.
* The court fronts now have three windows, a splayed bay and three windows each side of the centrepiece, as photographed on one front and repeated on the rest.
* The surveyed size is unchanged: 155.4 × 110.4 m.
* The best sources to settle it are Crossland's drawings at the RIBA (among them RIBA41542, principal front, and RIBA41549, quadrangle elevation) and Royal Holloway Archives. The RIBA site
  blocks automated access, so they have not been consulted.

### 3C.4 Footprints and heights

All outlines were compared with the roofs in the 2023 laser survey. The median building has 96% of its footprint on a surveyed roof. Exceptions:

* **An unnamed building north-east of the Spine Road (`service-2`)** has no roof in the survey and is not on OpenStreetMap. It is kept because the campus map shows it.
* **Highfield Cottage**: OpenStreetMap puts the name on a different, smaller building nearby.
* **Omnidrome**: built after the survey, so its position is from the campus map.
* Several small Penrose and Highfield buildings, and the Munro Fox lecture room, may be out by about 1 m.

## 3B. What Phase 3B changed

*Kept as the record of that phase; section 3C corrects parts of it.*

### 3B.1 Buildings

Outlines of 59 blocks were read again from the 2023 laser survey, replacing outlines drawn on the campus map. Buildings with several roof levels are now modelled
part by part, each part at its own surveyed height. Penrose and Highfield Courts turned out to be seven separate blocks. The 106 buildings are therefore stored
as 116 records. Outlines are in `tools/building_parts.py`; façades are in `js/facades.js`.

| Façade basis | Buildings | Which |
|---|---|---|
| Photographs | 46 (was 12) | Founder's; International; Sports Centre; Students' Union; The Hub; Bourne; Bourne Annexe; Arts; Tolansky; Wilson; Computer Centre; Packhorse; 1893 pool; Wetton's Terrace and Annexe; George Eliot (15 blocks); Reid (3); Butler; Tuke; Williamson; the 11 other buildings of Phase 3 |
| Aerial photograph or published description | 27 | Boilerhouse; Moore Annexe; Williams; Caryl Churchill Theatre group; the two blocks beside The Hub; Runnymede (8); Harvest Road (3); Woodlands; Nursery; Penrose, Highfield and nearby halls (8) |
| Estimated | 33 | John Bowyer; Omnidrome; Futures; Chestnuts; Derbyshire; Munro Fox and its lab; Lamarr; George Eliot main building; Library Depository; Gym; Arts Annexe; Estates; Greenhouses; Highfield Cottage; Gardeners Lodge; Community Garden; the building beside Wilson; 15 unnamed small ones |

The information panel states which of the three applies. **Some details within evidence-based façades are still assumptions:**

* George Eliot: the materials (red brick, buff brick, render, coloured panels) are documented, but *which block has which* is not, so they are shared out in turn.
* Butler, Tuke and Williamson: the order of the coloured cladding along each wall.
* Boilerhouse: arched windows, and the position and height of the second chimney (from the aerial view). The first chimney is surveyed at 23.8 m.
* Sides that no photograph shows repeat the sides that are shown.

### 3B.2 Founder's Building

* Long fronts now follow a counted rhythm: from each doorway bay outwards, three windows, a splayed bay, three windows, then the pavilion. Pavilions have 2 + 3 + 2 windows, as the
  list entry describes. Dormers line up with the windows and have curved pediments, ball finials and urns.
* **Unresolved:** this gives 59 windows per floor on each long front. The list entry gives 65. The other six may be in the doorway bays; no photograph found shows this.
* Surveyed sizes are unchanged: 155.4 × 110.4 m as built. Window positions on the courtyard fronts, and the north-east front, are inferred from the south-west one.

### 3B.3 Geography

| Problem | Result |
|---|---|
| Bourne Annexe roof meeting the bank | Fixed. The survey shows three separate units and a link, not one wing running into the slope |
| Sports Centre cut off | Fixed. Its car park leads to Prune Hill and Bakeham Lane, which join Egham Hill, as on OpenStreetMap. There is still no direct campus road |
| Long *Drive there* distances | Furthest 96 m (was 189 m); median 26 m (was 32 m). Where the last stretch is over 60 m the arrival message says it is on foot |
| Highfield Road, South Road, service road north of Gowar Hall | Added at OpenStreetMap positions. Widths are estimates; one-way arrows are not enforced |
| Uneven kerbs | Smoothed |
| A lodge standing in Bakeham Lane | Moved about 35 m. It had been placed by hand from the original video. The survey shows open road there and one house nearby, so it now stands on that house; **that they are the same building is an inference** |

No building was moved to suit a road. Prune Hill and Bakeham Lane, placed independently, follow the campus boundary closely, which supports the alignment. The low
boundary wall is no longer drawn where these two roads run along it.

## 2. Files

* **New:** `js/terrain.js`, `tools/build_terrain.py`, `data/terrain.json`, `data/terrain_near.bin`, `data/terrain_far.bin`,
  `tools/source/alignment.json`, `tools/source/dtm_1m.png`, `dsm_1m.png`, `dtm_far.png`, this report and its two images.
* **Rewritten:** `js/founders.js`.
* **Changed:** `js/buildings.js`, `ground.js`, `landscape.js`, `collision.js`, `vehicle.js`, `cameras.js`, `traffic.js`, `tour.js`,
  `main.js`, `materials.js`, `info.js`, `tools/build_data.py`, `tools/source/map2026.json`, `data/campus.json`, `data/landcover.png`,
  `../rhul.html`, `README.md`, `PHASE3_PLAN.md`, `PHASE3_TERRAIN_DATA.md`.

## 3. Terrain source and coverage

* **Ground:** Environment Agency LIDAR Composite DTM 2022, 1 m, tiles SU97se and TQ07sw. Bare earth only.
* **Roofs and trees:** Environment Agency National LIDAR Programme DSM 2023, 1 m, tiles SU9570 (flown April 2023) and TQ0070 (January
  2023). Kept separate. It enters the ground in one place only, the bridge below.
* **Coverage:** E 499,200–500,700, N 170,060–171,200. The 1 m source has no missing cells there, and every campus feature lies inside it.
* **Fallback:** more than about 2 km out, the nearest surveyed edge height is repeated. No campus feature is there.
* **Bridge:** a bare-earth model removes bridge decks, so the road over the stream south of the Medicine building fell to 27.0 m.
  The deck is restored at 31.6 m from the 2023 surface model (75% of cells; the rest is a straight line between the banks).

## 4. Resolution and elevation

| | Campus grid | Surroundings |
|---|---|---|
| Spacing | 3 m | 25 m |
| Posts | 501 × 381 | 161 × 121 |
| Lowest / highest | 15.21 / 67.18 m | 12.97 / 86.63 m |
| Mean | 42.31 m | – |
| File | 382 KB | 39 KB |

Going from 1 m to 3 m changes heights by 6 mm (median) and 5 cm (95th percentile). Heights are read by bilinear interpolation. Kerbs, markings
and wheels use the exact drawn triangles.

**Deliberate changes to surveyed ground:** easing under roads (median 3.7 cm, 95th percentile 27 cm, largest 3.06 m, which includes blending at steep
edges beside the carriageway); levelling the tennis courts; removing cross-fall from the two courtyards while keeping their real slope; sinking the ponds.

## 5. Coordinate validation

| Point | Survey (1 m) | Prepared earlier | In the website |
|---|---|---|---|
| Founder's listing point | 54.47 | 54.43 | 54.48 |
| Queen Victoria statue | 55.74 | 55.70 | 55.69 |
| Holloway statues | 53.67 | 53.69 | 53.42 (courtyard levelling) |
| Main gate and lodge | 58.77 | 58.78 | 58.77 |
| 1893 swimming pool | 38.96 | 38.97 | 38.96 |

**Horizontal.** The campus map is a drawing, so a smooth correction was fitted through 131 matched points (OpenStreetMap and the laser survey).
Predicting each point from all the others gives a typical error of 1.4 m (median), 2.9 m (75%), 7.3 m (95%) and 22 m (largest). These are
estimates of the correction's error between control points; matched buildings were then also fitted to their own outline.
Eleven small buildings had no reliable individual match and rely on the correction alone: B26, B27, B36, B38, B39, B40, B42, B46, B59, service-2 and service-3.

## 6. Architecture

**Founder's Building** (`js/founders.js`). Main walls 150 × 105 m; built overall size 155.4 × 110.4 m (was 160 × 115). Tower, ridge, wing and turret heights
are read from the 2023 survey. New: corner and centre pavilions with round turrets, bay windows, gatehouse towers with
stone crowns, arched and round windows, colonnades, the octagonal lantern, chimneys, dormers, balustrades, courtyard centrepieces and statues.
Fine parts hide beyond 330 m and 620 m.

**Others.** Roof heights were read for 107 of the 116 records; most of the rest are small, or built after the survey. Floors are level, with foundations
down to the lowest ground. Each building's record in `campus.json` says whether its position, height and façade are surveyed, photographed or estimated.

**Photographs.** Viewed on Wikimedia Commons and Geograph as reference only; none is copied into the project. The main ones:

* Founder's: "Founder's Building, Royal Holloway… Diliff", "West elevation of Founders Building", "…in early morning sun", "…south quad",
  and Geograph 2609714, 4359434, 3892277, 3670143, 3670145, 7408823, 3614099, 7408829, 7408830, 2580629 and 3015613.
* Others: Commons, September 2026 series (Shilling, Windsor, McCrea, Moore, Bedford, Queen's, Horton, Wolfson, Gowar and Wedderburn);
  Geograph 7408825 (Davison); "Royal Holloway Library".
* Written descriptions: [Associated Architects](https://associated-architects.co.uk/?p=2165) and [Proteus](https://proteusfacades.com/?p=2178)
  (Davison), [Stride Treglown](https://stridetreglown.com/?p=19115) (Shilling).

**Added in Phase 3B**, again for reference only:

* Commons, "Aerial photograph of Royal Holloway University of London (from the west), Surrey - September 2025"; the September 2026 series for Arts, the Computer
  Centre, Butler, Williamson, Tuke and the 1893 pool.
* [AccessAble](https://www.accessable.co.uk/royal-holloway-university-of-london) guides: International, Sports Centre, Students' Union, The Hub, Bourne, Bourne Annexe, Wilson, Tolansky, Reid,
  George Eliot, Wetton's Terrace and Annexe.
* Geograph 8204276 (Packhorse), 2609708 (Butler, Tuke and The Hub) and 497992 (Windsor).
* Written descriptions: [Boilerhouse](https://mail.e-architect.com/london/boilerhouse-for-royal-holloway-university-of-london),
  [Caryl Churchill Theatre](https://www.e-architect.com/england/caryl-churchill-theatre-royal-holloway) and
  [George Eliot](https://stridetreglown.com/projects/george-eliot-royal-holloway-university-of-london/).

## 7. Roads and access

| Place | Now |
|---|---|
| Gardeners Lodge | Open for entry and exit; the wall on Egham Hill has an opening there |
| McCrea to Students' Union | The Spine Road, open |
| Highfield Road | Vehicle road. Permit parking is recorded in the data but not signed or enforced; one-way working is not modelled |
| Founder's, south-west side | Restricted; routes avoid it |
| Founder's, south and south-east | Pedestrians only; the car is stopped in every driving mode |
| Sports Centre | Reached by public road: Egham Hill, Bakeham Lane and Prune Hill. No direct campus road |

Phase 3B added seven more stretches of road from OpenStreetMap (section 3B.3). In Phase 3, five short links were placed from OpenStreetMap positions because the map trace was broken or squeezed there: the Gardeners Lodge entrance and its
two arms, the road between the Davison and Arts buildings, and the way into car park 8. Their widths (5–6 m) are estimates.

## 8. Functional tests

Phase 3C code and data. **Emulated** means headless Chrome with software rendering, driving the real page. Real-device results are listed separately below.

| Test (emulated) | Result |
|---|---|
| Script errors, failed local files, JavaScript syntax | None (24 files loaded) |
| Data build repeated | Byte-identical |
| Guided tour, start to finish | All 17 stops in 8.8 simulated minutes; largest single-step move 0.29 m; never inside a building |
| *Drive there*, every map item | 115 of 115 arrived at the nearest clear road; median 25 m from the building's centre, furthest 96 m (1893 pool) |
| Gardeners Lodge | In: 14 s. Out: 13 s. No contact |
| Driving at the pedestrian zone from all around | 0 entries, in roads-only and free-roam modes |
| Random driving, 10 minutes | Never inside a building; never off the road in roads-only mode |
| Road centre lines blocked by an obstacle | 0 of 6,391 m |
| Road network | One connected network, apart from the tip of the restricted road south-west of Founder's, which is closed to routing |
| Building collision | Every building: each sampled point more than 0.4 m inside a wall is solid |
| Foundations | None floating; no roof below the ground beside it |
| Tree trunks | 8,542 checked; all set 0.25 m into the ground |
| Wheels / kerbs against the drawn road | Within 0.02 m / 0.21 m |
| Road gradient | Median 2.0%, 95th percentile 9.3%, steepest 17.3% |
| Road cross-fall | Median 0.8%, 95th percentile 6.6%, steepest 17.3% |
| Survey control points | Five checked; ground within 0.27 m, largest at the Holloway statues |
| Cameras (chase, driver, drone, orbit) | None below ground or in a building |
| Tour views against tree crowns | 16 of 17 stops clear. At the Shilling Building a crown is in the way for 22% of the stop; Phase 3B measures the same, although its report said all were clear. 4% of driving time has a crown between camera and car |
| Map search | 60 of 60 names open the right panel |
| Desktop, 1366 × 768 | W key drives (20.6 m in 4 s); map, help, Escape and tour keys work; nothing off screen |
| Phone layout, 390 × 844, touch emulated | Touch pedal drives (20.6 m); menu and tour work; nothing off screen. Two long map labels were cut at the edge in Phase 3; not rechecked |

**Real device:** the hosted preview of commit `3482121` in desktop Chrome on an Apple M4 Pro. It loaded with no console errors and ran at 104 frames per second parked and 116 at the
start of the tour (Phase 3B: 119–121). The whole tour and every *Drive there* were run only in emulation.
**No phone, tablet or slower computer has been tested.**

Problem found and fixed during Phase 3C: the Spine Road overlapped Geochronology once that building was in its surveyed place.

## 9. Performance

Emulated runs, without a graphics card.

| | Desktop, Phase 3 | Desktop, Phase 3C | Phone layout, Phase 3 | Phone layout, Phase 3C |
|---|---|---|---|---|
| Load, local files | 1.9–2.0 s | 2.5–2.9 s | 1.9–2.4 s | 2.4–2.8 s |
| Draw calls | 388–395 | 440–465 | 280–329 | 302–383 |
| Triangles, ordinary frame | 1.15–1.34 million | 1.18–1.37 million | 0.78–0.81 million | 0.82–0.84 million |

Frames that also redraw shadows count about 0.6 million more triangles. Desktop draw calls
were 426–433 in Phase 3B; the added materials are the reason for the rise. Trees are halved in the phone layout, and resolution drops if frames are slow.

## 10. Known limitations

1. 26 façades are estimates, and parts of the others are assumed (`EVIDENCE_REGISTER.md`).
2. The photo-based façades are simplified; unseen sides repeat the seen ones.
3. Founder's: 58 windows per floor against the listing's 65; the north-east front and three of the four court fronts are assumed to match those photographed.
4. New roads have estimated widths. One-way working on Highfield Road is not modelled. The Sports Centre car park is one broad strip.
5. Seven places are more than 50 m from a drivable road: the 1893 pool, two unnamed sheds beside Bourne, two George Eliot blocks and two Highfield Close houses.
6. Sports pitches are not modelled. Tree species, lamps, bollards, traffic and pedestrians are illustrative.
7. Buildings and trees outside the campus are not modelled, apart from the one house by Bakeham Lane.

## 11. Evidence still needed

**Founder's Building:** Crossland's elevations (RIBA or Royal Holloway Archives), or square-on photographs of the whole north-east front and the other half of the south-west front; all four
sides of each courtyard.

**No photograph found:** the southern Derbyshire block, Futures, Lamarr, Library Depository, Gym, Estates, greenhouses, Arts Annexe, Geochronology, Community Garden, Gardeners Lodge, Highfield
Cottage and the unnamed service and sports buildings.

**Partly evidenced:** the Boilerhouse's walls and second chimney; Chestnuts' windows and larch cladding; George Eliot blocks A, H, Q, R and S; the unphotographed sides of Butler, Tuke and Williamson.

**On the ground:** whether the unnamed building north-east of the Spine Road exists; road widths; whether the Highfield Road permit area has a barrier; and whether the brick lodge in the
original video is the house by Bakeham Lane.

## Licences

Contains Environment Agency information © Environment Agency and database right 2022 and 2023 (Open Government Licence v3.0). Contains OpenStreetMap data
© OpenStreetMap contributors (ODbL).
