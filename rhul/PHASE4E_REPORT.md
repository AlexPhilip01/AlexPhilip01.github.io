# Phase 4E report: live junction, traffic, shuttle, security cars and the visitor's car

## 1. Summary

* **The Egham Hill crossroads is live.** Its four arms, kerbs, refuges, lanes and stop lines follow the map and aerial photograph. Cars, buses, the shuttle, two security cars and people on foot share one set of signals.

* **A shuttle bus runs the whole journey:** along Egham Hill, in at the main gate, to the stop by car park 12, out at Bakeham Lane and back towards Egham. It opens its doors, people get off and on, and it repeats.
* **Three white security cars patrol three different routes.** Their lettering follows a photograph; their number and routes are invented.
* **The visitor's car is now a black four-door executive saloon.** Controls, cameras, collisions, reset and Drive There work as before.
* **Two requests are not met as written.** The car is not a Volvo S90, and the university's logo is not on the security cars (section 6).
* **An old mistake is fixed:** traffic on Egham Hill had been driving on the right. It now keeps left.

| | |
|---|---|
| Branch | `rhul-phase4e-live-campus-traffic` |
| Starting commit | `716dcd5fb2cfd51c2e48c235b9af6a18d0d18164`, the end of the first Phase 4E branch |
| Final code commit | `c4008da7f945263955b91bbc86e6779cf5832100` |
| Untouched | `main` and every earlier phase |

What is documented and what is invented: [evidence register](PHASE4E_EVIDENCE.md).

## 2. Shuttle

| Stop, in order | Where |
|---|---|
| Chestnut Drive | Egham Hill (A30) |
| Royal Holloway College | A30, just before the main gate |
| **Founder's Building** | **On campus, by car park 12 and the tennis courts** |
| Royal Holloway College | A30, towards Egham |
| Chestnut Drive | A30, towards Egham |

* **Only one stop is on campus, because the sources support only one.** The others are mapped stops on the A30. None was invented.
* One lap is 1.8 km and takes about 7 minutes. Between laps the bus waits off the map for 14 seconds, standing in for Egham Station. It leaves and returns at the same edge of the map.
* The real service also runs on to Hox Park, which is outside the scene.
* The number of people is fixed. Those who board ride in a seat and get off later; those who get off walk away along the footpath and come back to wait. Nobody appears or disappears.
* The **Shuttle** button opens a panel with the next stop, the distance, who is on board and who is waiting. **Watch** follows the bus. The map shows it as a blue dot.

![Shuttle](docs/phase4e-shuttle.jpg)

## 3. Security cars

| Car | Patrol |
|---|---|
| Security 1 | Main entrance, car park 12, Bakeham Lane, the junction, Egham Hill |
| Security 2 | Founder's, the academic roads and The Hub |
| Security 3 | Sports Centre, Prune Hill, Bakeham Lane and the junction |

They pause for 12 seconds at places on the way and obey the signals. All three carry the same livery, after the photograph supplied: white body, dark sills, and a blue band with orange edges reading CAMPUS WATCH SECURITY PATROL on the front doors and the back. Amber beacons stay off. The photograph itself is not in the repository.

## 4. Visitor's car

An original design: 4.96 m long, 1.88 m wide and 1.44 m high, the size of a large executive saloon. It has a level-bar grille, door shut lines, chrome window trim, ten-spoke wheels, seats, steering wheel and a driver. It carries no badge, logo or lettering.

* Head, brake and reversing lights work, on this car, the bus and the security cars. Headlights light the road at sunset and in the evening.
* Speeds, steering and grip are unchanged. The collision outline is now 4.9 by 1.96 m (it was 4.6 by 2.0), to match the new body.
* The shuttle and security cars are solid. Driving into the bus stops the car at its bodywork.

![Vehicles](docs/phase4e-vehicles.jpg)

## 5. The junction

![Junction](docs/phase4e-junction.jpg)

* **Shape.** Kerbs, the four refuges, hatching, stop lines and lanes were traced from the aerial photograph and fitted to the mapped roads. In open ground the tracing is good to about 0.5 m; under trees, about 1.5 m. It was compared by eye with the Google Maps screenshot supplied: the same four unequal arms, one-way carriageways and side roads.
* **Signals.** Only mapped signals are shown: all four approaches, with a crossing on each arm, and the separate crossing on Egham Hill. None was added.
* **Phases.** Each approach has its own green, so no two streams conflict. A phase for people follows when somebody is waiting. The next green waits until the middle is clear. **The timings are invented.**
* **Traffic setting.** The **Traffic** button gives low (7), normal (14) or high (24) vehicles.
* **The visitor's car.** Driving itself, it takes the proper lane and waits at red. Driven by hand, it may pass a red light, as nothing in the scene enforces it, but it cannot drive through other vehicles or over the refuges.
* **An old fault is fixed:** public roads outside the campus map had been built facing down since Phase 4 and could not be seen.

## 6. Not done as asked

| Request | What was done | What would settle it |
|---|---|---|
| Volvo S90 shape, grille, emblem and lights | An original black saloon of the same outside size | A licensed S90 model file |
| Coat of arms and university name on the security cars | A space is left for them above the band. A supplied file is shown whole and unaltered ([`assets/README.md`](assets/README.md)) | The official file, with permission |
| Telephone number on the security cars | Left out. The photograph shows one, but the brief also asks for the owner's authorisation | A plain yes from the owner |

## 7. Tests

Run in an emulated browser on the final code, except where marked *: those were also seen on the hosted page, in Chrome on the owner's Mac.

| Check | Result |
|---|---|
| All 12 turns, with car, bus, shuttle and patrols | On the road, clear of refuges and walls |
| One hour, normal traffic | 317 journeys, 223 people across; no red light passed, no overlap, nobody hit |
| 20 minutes each, low and high | The same: none, none, none |
| Visitor's car driving itself, all 12 turns | Waited at every red; no contact |
| Visitor's car driven into a waiting car | Stops at its bodywork |
| One hour of shuttle service | 7 laps; people on and off at every stop; doors never open while moving; largest step 0.32 m |
| Wheels on the road | Within 1 cm for the shuttle, 3 cm for the patrols, 8 cm for the visitor's car on steep bends |
| Roads, each direction, and turns | 279 of 279; 384 of 384 |
| Drive There, to and from every building | 117 of 117, both ways. Three return journeys had to free themselves once near Bakeham Lane (four before) |
| Drive There with everything moving | 30 of 30 arrived. **Two light brushes, about 10 cm**, with a waiting patrol and a car on narrow campus roads |
| Guided tour with everything moving | 17 of 17 |
| Gates, roundabouts, Car Park 9, football, footpaths | As before |
| Buttons on five emulated screens | No overlap |
| Script errors * | None |
| Traffic setting * | Changes as labelled |

## 8. Performance

Chrome on the owner's Mac (Apple M4 Pro). Milliseconds of work per frame, median of 50 frames; lower is better.

| Full effects | Before | After |
|---|---|---|
| Main gate | 11.8 | 12.4 |
| Founder's Square | 10.2 | 10.8 |
| Shuttle stop | 10.9 | 11.4 |
| Junction, at the kerb | 9.1 | 9.7 |
| Junction, from above | 10.1 | 10.0 |

* Light effects: about 0.5 ms more at most places. With effects off, the comparison was spoiled: the Mac slowed down part-way through. The new build took 9.9 to 12.9 ms.
* Other rounds that day ran at half this speed for both builds, so only rounds taken back to back are compared.
* **Loading, files already cached:** 2.9 s before, 2.5 s after. The first visit to the new build took 12.9 s; there is no matching first-visit figure for the old one.
* **Frame rate at the junction:** 118 a second over eight seconds.
* An early version froze for up to 0.1 s when a new journey was worked out. Journeys are now prepared just after loading.

## 9. Limitations

1. The two brushes above.
2. Signal timings, traffic numbers and people are invented.
3. Buildings round the junction keep their Phase 4 detail: mapped plan and surveyed height, illustrative fronts.
4. If you park on the one-way road by car park 12, the shuttle waits behind you.
5. With reduced motion switched on, vehicles and people stand still.
6. No phone, tablet or touchscreen was tested.

## 10. Contribution Wall

Done on its own branch, `rhul-contribution-wall`. The brief's "Contribution Wall" is taken to be the stone plaque reading "Campus Drive by Alex Philip", the only such object in the model.

| | |
|---|---|
| Before | Right of the main gate, on the grass by the lodge |
| Now | On the coping of the small white wall left of the drive, centred on its open length and turned with it |
| Unchanged | Size (2.7 by 1.2 by 0.3 m), wording, colours and stone; the white wall, signs, trees, roads and paths |

* It is stood level on the coping, whose full depth carries it. Nothing overhangs.
* It faces people coming in from Egham Hill and is readable from the starting position. Before, it was out of view there.
* The first stop of the guided tour looks at it from the front throughout.
* The old plaque is gone; there is one copy. It never had a click action.
* Vehicles still pass the gate, and the footpath test is unchanged.

![Before and after](docs/contribution-wall.jpg)

## 11. Sports facilities

Done on its own branch, `rhul-phase4e-sports-activities`: games on the tennis courts and American football on Eastfield. See [report and evidence](PHASE4E_SPORTS.md).
