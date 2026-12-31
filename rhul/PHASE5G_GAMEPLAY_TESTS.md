# Phase 5G: gameplay tests

Simulated in the running page on commit `f90a4e5`, in a software-drawn Chrome. The commits after it change only how walkers choose their path, a test and one panel on tablets; the walkers' test was repeated on `8f72bcd`.

## Driving

| Test | Result |
|---|---|
| Guided tour | **17 of 17 stops**, 8.8 minutes, never in a building |
| Drive There | **117 of 117** |
| There and back | 117 of 117, 164 km. Three stopped once and went on |
| Public streets | 17 of 17 |
| Car Park 9 | 33 of 33 bays, 0 touches on the way in and out |
| Bays in 12 car parks | 233 of 235 free ones can be used |
| Six vehicles | Run at walls about 100 times, 0 inside one |
| Random driving, 10 minutes | 0 times inside a building |
| Traffic lights, 100 minutes | 0 runs at red |
| Gates and one-way roads | Open, barred or one way, as mapped |
| Underpass | Through in both directions, touching the wall from the east |

## Walking

| Test | Result |
|---|---|
| Walk to every destination | **182 of 182**, 81 km, never in a wall. At Munro Fox Lab it ends near the door, not at it |
| Routes with a step in height at the door | 3: Bourne (east), Williams, Woodlands |
| In and out of the vehicle | 24 of 24 |
| Camera | 1,572 of 1,572 clear while walking |
| Seats | 235 of 235 |
| Doors, name and panel agree | 131 of 131 |
| Stairs | 85 flights, 603 steps |

## Real key presses

| Test | Result |
|---|---|
| `keyboard.py`, 41 steps: lights, walking, running, camera, map, search, volume, mute, effects, Professor Mitchell, tour, choosing a stop | 38 passed. Three ran out of time, because the software-drawn browser made one picture every 6 seconds. All three (W drives, B walks by itself, night) passed with more time |
| `keyboard5f.py`: pause, vehicles, parking, sitting, watching a game | Passed, but for the tennis score, which does not change in the time watched |

## Professor Mitchell, wildlife, sport

He turns to the visitor, answers a subject, and Goodbye or `Esc` ends it. The fox keeps 12.5 m away. Tennis, football and American football play and score.

## Failed or not clean

| What | How often |
|---|---|
| A vehicle touches a person | 16 times in 100 simulated minutes; 11 and 15 in two runs before |
| Two vehicles overlap | 6 pairs in the same time; 4 and 4 before |
| Way from Founder's north gate brushes the arch | 1 of 18 library routes |

**Not tested:** a real hand on a real keyboard, other than on the software-drawn browser, for the last commit.
