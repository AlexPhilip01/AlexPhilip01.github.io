# Phase 5F: road signs

Designs follow the Traffic Signs Regulations and General Directions 2016 and "Know Your Traffic Signs". Checked by `tools/tests/signs.js`: on the ground, clear of road and walls, face turned to the viewer, and a free line of sight from 6 to 26 m along the approaches.

![Picture 4](docs/phase5f-picture-4.jpg)
![Picture 5](docs/phase5f-picture-5.jpg)

| ID | Sign and place | Fault | Severity | Correction | Result |
|---|---|---|---|---|---|
| S1 | Zebra crossing ahead with "Humped crossing", 14 signs, among them the Students' Union (picture 4) | Stood beyond the crossing, where the driver has already passed; the back showed the face as a mirror image | Major | One sign on the left before each crossing, for each direction; grey back; lower edge 2.1 m up | 14 of 14 readable |
| S2 | The same sign at McCrea (picture 5) | Stood inside the wall of the McCrea Building | Major | As S1: now on the footway before the crossing | Readable from the approach |
| S3 | Two warning signs 1 m apart near (−182, −97) | One mapped, one added by the model | Minor | The mapped place is kept, once | |
| S4 | Car park signs | Six on the carriageway (3, 6, 6A, 8, 12, 14), one in a wall (4); most turned north whatever the road | Major | Moved 0.1 to 4.2 m to clear ground, turned square to the road | 12 of 12 readable |
| S5 | 15 mph sign at the main gate | On the edge of the road | Medium | Moved 0.3 m | Readable |
| S6 | Road and car park signs | Lower edge 1.6 to 1.9 m up | Minor | 2.1 m | |
| S7 | Mini-roundabout | Arcs without arrow heads | Minor | Three arrows, clockwise | |

**36 signs checked: 0 on a road, in a wall, turned away or hidden.** Before, 8 of the 37 were faulty on this check, besides the old warning signs, which were replaced before the check existed.

## Not known

- No sign was added at crossings where the map shows no zebra.
- **The model has no speed limit, ban or permission that is not mapped.**
- The warning signs at the crossings and the yellow board come from pictures of the campus. That each crossing has one in both directions is an assumption.
- Where a car park sign stands is a judgement. Its number is on the campus map.
