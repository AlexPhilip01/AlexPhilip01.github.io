# Phase 4E sports facilities: report and evidence

## 1. Summary

* **The four tennis courts have games on them:** singles on one, doubles on another. Players serve, run, hit forehands and backhands, and pick up the ball between points.
* **Eastfield, the grass pitch west of Gowar, is now an American football field** with full markings, two goals and two teams of 11 running plays.
* **24 people watch and 9 walk** on the paths nearby. None stands on a road or path.
* **The field is full size.** On the aerial photograph the two crossbars are 109.5 m apart; the standard is 109.7 m (120 yards). No scaling was needed.
* **An old mistake is fixed:** the information card said there were two tennis courts. There are four.

| | |
|---|---|
| Branch | `rhul-phase4e-sports-activities` |
| Starts from | `rhul-contribution-wall`, which starts from `rhul-phase4e-live-campus-traffic` |
| Final code commit | `b5d3f19fa4c1a4373a41447b048ff344fb770cbe` |
| Untouched | `main` and every earlier phase |

![Tennis](docs/phase4e-tennis.jpg)

![American football](docs/phase4e-american-football.jpg)

## 2. What is real and what is invented

Read on 29 December 2026. "Aerial" is Google's aerial photograph; no image is stored.

### Tennis courts

| Item | Basis | Confidence |
|---|---|---|
| Four courts, by car park 12 | Aerial; [university sports page](https://www.royalholloway.ac.uk/about-us/more/local-community/royal-holloway-sport/sports-facilities/) lists eight tennis courts on campus in all | High |
| Position and direction | Traced from the aerial, 45° east of the grid's east axis; the enclosure is OpenStreetMap's and lies within about 1 m of it | High, ± 0.5 m |
| Size | Measured 23.5 to 23.9 by 9.9 to 10.7 m; built at the standard 23.77 by 10.97 m | High |
| Netball lines on two courts | Aerial | High |
| Red surround, green courts | Aerial; exact shades estimated | Medium |
| Fence | Mapped line; 3 m height estimated | Medium |
| Gate, north corner | A mapped footpath ends there. The gate itself could not be made out | Low |
| Floodlights | None seen on the aerial, so none added | Medium |
| Players, games, clothing, watchers | **Invented** | – |

### American football field

| Item | Basis | Confidence |
|---|---|---|
| The university has one American football field, apart from its two football pitches | The same sports page | High |
| It is Eastfield, west of Gowar | Aerial: single-post American football goals at both ends. A [student-run map](https://rhulmobile.com/features/campus-map/) also calls Eastfield an American football pitch. An [older wiki](https://britball.fandom.com/wiki/Royal_Holloway_Bears) gives Nobles Field as the team's home ground | High that the field is here; where the team plays now is not confirmed |
| Centre (73.1, 166.8), 3.6° south of east | Midpoint and line of the two crossbars | High, ± 1 m |
| Length, 120 yards | Crossbars 109.5 m apart | High |
| Goals: one post, set back behind the crossbar | Aerial | High |
| Post 1.9 m back | Measured on the aerial | Medium |
| Goal colour, padding, upright height | Pale yellow after the aerial; the rest standard | Low |
| Width, yard lines, numbers, hash marks, end zones | **Standard**, to the college rules (hash marks 20 yards in). No field lines could be read on the aerial | Standard, not surveyed |
| Short white ticks along the north edge | Seen on the aerial, about 5 m apart and 6 m outside the sideline. Purpose unknown; not drawn | Open |
| Fence or path round the pitch | A grey strip shows on the aerial; its height and type are not known; not drawn | Open |
| Teams, colours, numbers, plays, score, watchers | **Invented** | – |

The ground was not levelled or moved: it falls about 1.3 m from west to east. Trees, paths, roads and car parks are as they were.

## 3. How it works

* **Tennis.** Each shot is worked out as an exact flight, bounce and rise, so the ball meets the racket. The ball is drawn at 8 cm instead of 6.7 cm so that it can be followed.
* **American football.** Huddle, line up, snap, then a pass or a hand-off. Receivers run routes, linemen block, defenders chase and tackle, the whistle goes and the teams reset. Downs, first downs and touchdowns are kept. There is no kicking.
* **Tackles** are simplified: both players go to the ground and get up again.
* Each group is drawn only when it is in view: up to 330 m for tennis and 400 m for American football.
* Players are not solid, as with the football match: in free roam a car passes through them. "Roads only" keeps cars off.

## 4. Tests

Run in an emulated browser on the final code.

| Check | Result |
|---|---|
| Tennis, 30 minutes of play on two courts | 146 serves, 1,390 shots: 775 forehands and 615 backhands |
| Ball lands inside the lines | 1,335 of 1,335 bounces during rallies. 55 shots were hit into the net, on purpose |
| Ball and players inside the fence | Always |
| Racket meets the ball | Middle of the strings within 11 cm on average, 18 cm at most |
| American football, 30 minutes | 93 plays: 63 passes, 48 of them caught, 29 runs, 64 tackles, 12 touchdowns |
| Ball | Never below the ground, never lost, never jumps |
| Field | 109.73 by 48.77 m |
| Feet | The lower foot is set on the ground in every frame |
| People watching and walking, 20 minutes | Never on a road, never inside anything solid |
| Drive There, to and from every building | 117 of 117, both ways |
| Guided tour with everything moving | 17 of 17 |
| Roads, each direction, and turns | 279 of 279; 384 of 384 |
| Footpaths, gates, roundabouts, Car Park 9, football, junction, shuttle, security cars | Same results as before |
| Buttons on five emulated screens | No overlap |
| Script errors | None |

## 5. Performance

Chrome on the owner's Mac (Apple M4 Pro), hosted page. Milliseconds of work per frame, median of 50 frames, before → after; lower is better.

| | Full | Light | Off |
|---|---|---|---|
| Main gate | 12.4 → 12.8 | 12.3 → 12.5 | 12.8 → 13.0 |
| Tennis, at the fence | 10.7 → 11.3 | 10.7 → 11.2 | 11.0 → 11.5 |
| Tennis, from above | 10.3 → 10.7 | 10.2 → 10.5 | 10.3 → 10.6 |
| Eastfield, at the sideline | 11.1 → 11.8 | 11.1 → 11.7 | 11.5 → 12.2 |
| Eastfield, from above | 10.1 → 10.7 | 9.9 → 10.6 | 10.1 → 10.9 |

* The cost is about 0.3 to 0.8 ms a frame. The rendering settings are unchanged.
* An earlier round, taken while the Mac ran at half speed, gave 20 to 25 ms for both builds and up to 3.8 ms more at Eastfield.
* First visits took 17 s before and 11 s after. The preview host was slow and had stopped answering a few minutes earlier, so these say nothing about the scene itself.
* No script errors.

## 6. Limitations

1. The markings on Eastfield are the standard ones, not a survey of what is painted there.
2. People watching stand and turn; they do not clap or cheer.
3. Players can brush past each other in a pile-up after a tackle.
4. No phone, tablet or touchscreen was tested.
