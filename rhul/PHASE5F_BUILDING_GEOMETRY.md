# Phase 5F: building geometry

Outlines are compared as the shapes they are, not as boxes, by `tools/tests/overlaps.py`. Evidence: the national laser survey of 2023 (roof edges), the campus map and OpenStreetMap. No building was moved to make room.

![Queen's Building](docs/phase5f-picture-2.jpg)

| ID | Buildings | Shared before | After | Kind | Severity | What was done | Evidence |
|---|---|---|---|---|---|---|---|
| B1 | Long service store and Queen's Building (picture 2) | 15.7 m² | 0 | Error in the model | Major | The store ends at x = 197, 4 m shorter: 170.4 to 151.9 m² | Laser survey: store ends at 197, Queen's west eave at 199 |
| B2 | Queen's Building | | | Skewed tracing | Major | New outline with its courtyard, 2,606 to 2,428 m² | Laser survey; its three known doors lie on the new walls |
| B3 | Tolansky Lab and Wilson Lab | 3.4 m² | 0, they touch | Joined buildings, drawn twice | Minor | The link ends at Wilson's wall | Laser survey |
| B4 | George Eliot, Blocks A and B | 8.8 m² | 0, they touch | Joined terrace | Minor | Cut at the shared wall | Campus map fitted to the survey |
| B5 | George Eliot, Blocks G and H | 2.2 m² | 0, they touch | Joined terrace | Minor | The same | The same |
| B6 | Wolfson Building | | | Outline too small | Minor | New outline, 773 to 913 m² | Laser survey |

**Of 119 buildings, 6 pairs shared ground in the raw count. Four were faults and are corrected. The other two are the kiosks in Founder's courtyards, which lie inside its outer outline but not in its walls.** Four pairs now touch, as joined buildings do. No footway beside a road runs through a building. Founder's archways are the only place where a road passes through one, as in reality.

The names of the buildings in picture 2 were right: Queen's Building, Bourne Building opposite, and a service store with no name on the map. It showed "null" as its name and now reads "Service building".

## Not corrected

| ID | What | Why |
|---|---|---|
| B7 | Three links between Bourne and Wolfson, seen in the survey | A mapped footpath runs there. Whether it passes under them is not known |
| B8 | A low block south of Queen's, about 3 m high | In the survey, unnamed on every map |
| B9 | Omnidrome and service buildings 5 and 6 | On the 2026 map but not in the 2023 survey, so their outlines cannot be checked against it |
| B10 | Outlines in Penrose Court, Highfield Close, and the Boilerhouse's north part differ from the survey by up to a quarter, or more for the smallest | Trees and low roofs blur the survey there. No overlap |
