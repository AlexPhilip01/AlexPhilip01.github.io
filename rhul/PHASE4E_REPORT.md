# Phase 4E report: shuttle bus, security cars and the visitor's car

## 1. Summary

* **A shuttle bus runs the whole journey:** along Egham Hill, in at the main gate, to the stop by car park 12, out at Bakeham Lane and back towards Egham. It opens its doors, people get off and on, and it repeats.
* **Three white security cars patrol three different routes.** They are invented for this scene, not the university's real fleet.
* **The visitor's car is now a black four-door executive saloon.** Controls, cameras, collisions, reset and Drive There work as before.
* **Two requests are not met as written.** The car is not a Volvo S90, and the university's logo is not on the security cars (section 5).
* **An old mistake is fixed:** traffic on Egham Hill had been driving on the right. It now keeps left.

| | |
|---|---|
| Branch | `rhul-phase4e-transport-vehicles` |
| Starting commit | `032570847904a34fc0173217659b03bf2d9c490e`, the end of Phase 4D |
| Final code commit | `875d53e27c89b3bb65b58f237a2ed53009652221` |
| Untouched | `main` and every earlier phase |

The brief named `e389154` as the starting commit. That is an earlier Phase 4D commit, from before the entrance, Car Park 9, building names and football pitch. The latest one was used, so that none of that was lost.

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

| Car | Starts | Patrol |
|---|---|---|
| Security 1 | Just inside the main gate | Main entrance, car park 12, Bakeham Lane, Egham Hill |
| Security 2 | The academic roads | Founder's front to the Students' Union and back, turning at the two roundabouts |
| Security 3 | North of The Hub | The Hub, the science buildings, the Students' Union roundabout |

White compact estates, 4.42 m long, with SECURITY on both front doors and the back. Amber beacons are on the roof and stay off. There is no lettering on the bonnet, because no photograph of a university vehicle was found.

## 4. Visitor's car

An original design: 4.96 m long, 1.88 m wide and 1.44 m high, the size of a large executive saloon. It has a level-bar grille, door shut lines, chrome window trim, ten-spoke wheels, seats, steering wheel and a driver. It carries the project's own AP badge.

* Head, brake and reversing lights work, on this car, the bus and the security cars. Headlights light the road at sunset and in the evening.
* Speeds, steering and grip are unchanged. The collision outline is now 4.9 by 1.96 m (it was 4.6 by 2.0), to match the new body.
* The shuttle and security cars are solid. Driving into the bus stops the car at its bodywork.

![Vehicles](docs/phase4e-vehicles.jpg)

## 5. Not done as asked

| Request | What was done | What would settle it |
|---|---|---|
| Volvo S90 with Volvo grille and badge | An original saloon of the same outside size, not labelled as a Volvo | A licensed S90 model file |
| Official logo on the security cars | A place for it on both front doors and the back, empty for now. A supplied file is shown whole, in its own colours and proportions; tested with a dummy image | The file, once you have permission. The university asks outside partners to request it from its design studio. See [`assets/README.md`](assets/README.md) |

## 6. Tests

Run in an emulated browser on the final code or the commit before it, which differs only in how far away the security cars are drawn. Those marked * were also run on the hosted page, in Chrome on the owner's Mac.

| Check | Result |
|---|---|
| One hour of service * | 44 stops emulated and 44 in Chrome; every one with people off and on |
| Doors open while moving * | Never |
| Shuttle or security car touching a wall, hedge, fence or each other * | Never |
| Jumps between stops * | None: at most 0.32 m in a thirtieth of a second |
| In by the main gate, out at Bakeham Lane | Every lap |
| Tightest steering needed | 44°, the limit set for the bus |
| Wheels on the road | Within 1.4 cm for the bus and security cars, 8 cm for the visitor's car on steep bends |
| People on the road | Only the step between kerb and door |
| Roads by car, each direction | 273 of 273 |
| Turns | 370 of 370 |
| Drive There, to and from every building | 117 of 117, both ways |
| Drive There with all vehicles moving | 30 of 30 tried |
| Guided tour with all vehicles moving | 17 of 17 |
| Gates, roundabouts, Car Park 9, football match | As in Phase 4D |
| Script errors * | None |
| Buttons on five emulated screens | No overlap |

## 7. Performance

Chrome on the owner's Mac (Apple M4 Pro). Milliseconds of work per frame, median of 50 frames, second of two rounds; lower is better.

| | Full, before → after | Light | Off |
|---|---|---|---|
| Main gate | 8.7 → 8.6 | 8.4 → 8.6 | 7.8 → 8.1 |
| Founder's Square | 7.8 → 7.9 | 7.7 → 7.9 | 7.0 → 7.2 |
| Shuttle stop | 8.0 → 8.3 | 8.0 → 8.2 | 7.2 → 7.6 |
| Students' Union roundabout | 8.0 → 8.3 | 7.9 → 8.2 | 7.3 → 7.6 |

* In the first round the new build took up to 1.6 ms more at the main gate and 1.0 ms more at the stop.
* Chrome again held both builds at about 30 frames a second, as in Phase 4D (U21), so frame rates could not be compared.

## 8. Other changes

* **The hedge beside the Bakeham Lane exit drive** stands 0.8 m nearer car park 12 than mapped. On its mapped line the lane was 3.2 m wide, too tight for a bus, although about 2,150 vehicles leave there each day. The 0.8 m is an estimate.
* That also eases Phase 4D's open item U20. Automatic driving brushed the edge there 18 times on the smoothed test route; it is now 11.
* Vehicles on Egham Hill keep their distance from each other, from the shuttle and from the security cars.

## 9. Limitations

1. When the car drives itself it uses the middle of the road. In about an hour of automatic driving it brushed the bus on one stretch of Egham Hill, twice, for about a second in all.
2. If you park on the one-way road by car park 12, the shuttle waits behind you.
3. Security 1 often follows the shuttle on that road and waits at the stop.
4. With reduced motion switched on, vehicles and passengers stand still.
5. Headlights are drawn as a pool of light on the road; they do not light walls.
6. No phone, tablet or touchscreen was tested.
