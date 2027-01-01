# Phase 5G: geographical and architectural accuracy

Measured by `tools/tests/accuracy.py` against the national laser survey (ground 2022, surfaces 2023), OpenStreetMap and the university's campus maps. The coordinate system is unchanged: British National Grid, `x = Easting − 499900`, `z = 170500 − Northing`, height above Ordnance Datum Newlyn.

## Numbers

| What | Compared with | Result |
|---|---|---|
| Ground, 37,645 points on the campus | Laser survey, 1 m | Half within 0.03 m, 95% within 0.20 m, largest 3.6 m |
| Outlines, 116 buildings | Roofs in the survey | A roof stands over 90% or more of 111. The shift that would fit better: half under 0.5 m, 90% under 1.1 m, largest 2.5 m |
| Height of roofs | Survey | Half within 0.08 m, 90% within 0.23 m |
| Roads, 14.4 km | OpenStreetMap | 95% within 0.01 m, largest 4.1 m |
| Footpaths, 18.5 km | OpenStreetMap | 95% within 0.44 m; the largest, 23 m, is a link added from photographs |
| Buildings sharing ground | Each other | 0 |

Matching the map is not the same as being right: volunteers draw OpenStreetMap from aerial pictures, usually to a metre or two.

## Classes

| Class | What |
|---|---|
| **1. Verified accurate** | Ground levels. Heights of 115 of 119 buildings. Outlines of the buildings the survey shows. Names of 97 buildings. The bear, statues, tennis courts, sports pitches and American football field in place |
| **2. Supported but simplified** | 78 façades from photographs, 20 from an aerial picture or a description: right in kind, repeated round the back. Founder's Building. Roads and paths in line. 46 doors seen in photographs or access guides |
| **3. Estimated** | Widths of 140 of 146 road sections. 21 façades. 41 doors placed approximately. Numbers and places of some parking bays. Places of car park signs and warning signs |
| **4. Unverified** | 31 doors whose place is a guess. 16 buildings without a known name. Outline of the Omnidrome and of two service buildings, newer than the survey. Eastern boundary |
| **5. Incorrect, corrected now** | One block of Highfield Court reached 4 m past its roof; it now follows the survey. The name board of Queen's Building stood inside its new wall |

## Still open

| What | Why |
|---|---|
| George Eliot, Block G, 2.5 m, and a wing of Penrose Court, about 3 m from the survey | Trees touch the roofs there, or the two roofs join. No sure edge |
| Links between Bourne and Wolfson, low block south of Queen's | In the survey, on no map |
| 21 façades | No photograph found |
| True north | Differs from grid north by about 1.1°, ignored |

No building or road was moved for convenience.
