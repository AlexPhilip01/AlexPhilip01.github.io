# Phase 5F: vehicle defects

Every kind was looked at from the front, rear, left, right and above, standing and moving, by day and at night, in the running application, and taken apart by `tools/tests/vehicles.js`.

![Before and after](docs/phase5f-vehicles-traffic-before-after.jpg)
![Vehicles a visitor can drive](docs/phase5f-vehicles-own.jpg)

## V1. Cars in traffic without a body (reported, picture 1)

| | |
|---|---|
| Where | All 6 kinds in the traffic: patrol, saloon, hatchback, SUV, van, taxi |
| Seen | Body missing or black at night, tail lamps white; wheels, glass and trim left hanging |
| Severity | Major |
| Cause | The cars are drawn in batches; each batch has a list of colours. The library makes that list as long as the number of cars shown *at that moment*, and the list was made while none was shown. It had room for no car at all, so paint, tail lamps and indicators were read from an empty list. The graphics card decides what that means: nothing drawn on the owner's Mac, black in the software renderer |
| Correction | The list is made with room for every car before the first picture (`js/vehicles.js`). No part was hidden |
| Result | Lists too short: 18 before (6 kinds, 3 materials), 0 after. Body, colour, red tail lamps, headlamps and plate seen on the hosted page on the owner's Mac, by day and at night |
| Remains | None known |

A first correction (making the colours early, but still with an empty list) passed a reading of the code and failed the pictures. Only the picture showed it.

## V2. Two vehicles in one place

| | |
|---|---|
| Where | Vehicle choice, where there is no room for the larger one |
| Seen | The shuttle was refused, yet stood over the security car |
| Severity | Major. Came with the new vehicles on the gameplay branch, never merged |
| Cause | The new model was made visible before the check for room |
| Correction | It is shown only once it is taken (`js/garage.js`) |
| Result | Refused choice: 1 vehicle in view |

## V3. Dashboard through the bonnet

| | |
|---|---|
| Where | Security car, hatchback, SUV, van |
| Seen | Small dark triangles on the bonnet and dark patches at the foot of the windscreen |
| Severity | Minor |
| Cause | One dashboard and bulkhead for all bodies; the shorter cars have less room |
| Correction | Shorter dashboard, and a shelf that follows the windscreen's curve (`js/cars.js`) |
| Result | Clean from outside, closed from the driver's seat, in all four |

## V4. Blank number plates

| | |
|---|---|
| Where | Hatchback, SUV and van to drive; traffic; buses |
| Correction | The three to drive carry "ALEX P". The black saloon was overlooked here and got the same in Phase 5G |
| Remains | **Partly corrected.** Plates in the traffic and on the buses are there, white in front and yellow behind, but blank. An invented registration may belong to somebody |

## Parts found

| Vehicle | Parts | Loose | Wheels | Plates | Lamps, glass |
|---|---|---|---|---|---|
| Black saloon | 49 | 0 | 4 | 2 | all |
| Security car, to drive | 54 | 0 | 4 | 2 | all |
| Security 1, 2, 3 on patrol | 49 each | 0 | 4 | 2 | all |
| Shuttle, to drive and in service | 42 | 0 | 4 | 2 | all |
| Hatchback, SUV, van | 53 each | 0 | 4 | 2 | all |

"Loose" is a part that touches nothing else of the vehicle.
