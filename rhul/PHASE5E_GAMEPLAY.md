# Phase 5E: walking, driving and moving round the campus

What the visitor can do, how it works, and where it stops short. Test results are in [PHASE5E_GAMEPLAY_EVIDENCE.md](PHASE5E_GAMEPLAY_EVIDENCE.md).

## On foot

Before this phase the campus could only be seen from the car, the drone, the orbit view or the tour.

| | How it works |
|---|---|
| Getting out | **X**, or "Get out and walk". The car brakes to a stop, and the visitor steps out on the driver's side, on the right as in the UK. If something is in the way it is the other side, or the nearest free place |
| Getting in | **X** within 9 m of the car: the visitor walks to the door and gets in. Further away, **X** brings the car to the nearest road, so nobody has to walk back |
| Walking | 1.65 m/s, reached in 0.4 s; running (Shift, or the Run button) 4.3 m/s, reached in another 0.5 s; from a run to a stand in 0.8 s |
| Turning | The body turns towards where it is going, more slowly at a run, leans into the turn, and the head follows the camera |
| From behind | The camera stands 3.7 m back over the right shoulder (scroll: 1.6 to 9 m) and comes round by itself while one walks by keyboard alone |
| First person | Eye height 1.62 m. Left and right arrows turn, A and D step sideways |
| Camera and walls | The camera comes nearer when something solid or the ground is in the way, and goes back slowly |
| Limits | Buildings, walls, fences, trees, posts, water, vehicles and people stop the visitor. He goes round slim things. Kerbs and steps up to 42 cm can be climbed, and drops of more than 75 cm cannot be walked off. Three gates open for people on foot |
| Levels | Outdoor steps, ramps and door landings, the path under the campus road, and the footbridge over Egham Hill with its steps |

The visitor is drawn with the same figures as everybody else (Phase 5D): an invented person in plain clothes.

## The car

It is still the black saloon, and its shape is unchanged. The changes apply when a person drives. The self-driving car of the tour and of "Drive there" keeps its earlier, tested driving model.

| | Now |
|---|---|
| Pedals | Keys press and release the pedals over a moment. 0 to 20 mph takes about 3.1 s |
| Brakes | From 11 m/s (25 mph) to a stand in 1.5 s and 8 m. The car then waits about 0.4 s before it reverses |
| Steering | Slower at speed, returns by itself, and never asks more of the tyres than 5.2 m/s² sideways |
| Suspension | A sprung body: dips when braking (up to 2.5°), squats when pulling away, leans out of bends (up to 2.2°), rocks over kerbs. The wheels stay on the road. The shuttle, the number 8 and the security cars have it too |
| Kerbs and rough ground | Each wheel notices a kerb: a jolt, a thump and a little speed lost. Off the road the car shakes slightly |
| Indicators | `,` left, `.` right, `/` hazard lights, or the two arrows beside the speed. 90 flashes a minute. The steering cancels them after the turn. They light on the front, back and mirrors |
| Other vehicles | Every car, the shuttle, the security cars and the number 8 now signal before they turn. Buses signal when they draw in and pull out |
| Lights | Headlights automatic, on or off (**J**); brake and reversing lamps as before |
| Keep left | Driving on the right of a two-way road for a few seconds brings a reminder |
| Parking | The page says when the car stands in a bay, whether it is straight, and in which car park |
| People | The car stops by itself for somebody in front of it, whoever is driving |

## Being shown the way

Choose a place on the map, in the search or by tapping it, and the panel gives the distance and time on foot and by road.

- **Walk there**: arrows on the ground, a marker at the destination, and the next turn in words. "Walk for me" (**B**) walks the route by itself. "Avoid steps" uses only ways without steps, and says so if none is known.
- **Drive there**: the car drives itself, as before. If the last part is on foot, the page offers to lead you.
- **Drive it myself**: arrows on the left side of the road.
- Leaving the way for a couple of seconds brings a new one from where you are.
- The walking network is the one checked in Phase 5B (`data/walk.json`, 1,635 points, 2,557 links). Times assume 1.4 m/s on the level and 0.65 m/s on steps; driving times are estimates from the speed limits.
- **Main entrance** in the ⋯ panel goes back there at once, on foot or in the car.

## The tour

The 17 stops are unchanged. New: go back a stop, choose any stop from a list, and "Look round on foot": the tour waits and goes on from the same stop.

## Controls

Keyboard and mouse, or touch: driving pads that also walk, and a Run button. All buttons are at least 44 by 44 CSS pixels. The settings have moved from the toolbar into one panel behind **⋯**.

## Pictures

![On foot](docs/phase5e-on-foot.jpg)
![Driving and settings](docs/phase5e-driving.jpg)
![The map with the ways to a place](docs/phase5e-map.jpg)
![Layout at phone size, in a desktop browser](docs/phase5e-phone-layout.jpg)
