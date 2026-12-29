# Route tests

Each script is one expression that returns JSON. Open `rhul.html`, wait for it to load, and paste it into the browser console.

| File | What it does |
|---|---|
| `drv.js` | Drives every road segment in each permitted direction, and every permitted turn |
| `ret.js` | Drives from the main gate to all 117 buildings, and from each one out to Bakeham Lane |
| `rounds.js` | Drives every movement through both roundabouts, the roads from the main gate, and checks the two footpaths beside it |
| `gates.js` | Pushes the car at every gate from both sides |
| `walk.js` | Follows every mapped footpath and lists anything solid on it |
| `acc.js` | Walking distance from every building to the Sports Centre, with and without steps |
| `cp9.js` | Drives in and out of every bay line of Car Park 9, there from the main gate and on to the exit; checks headroom, walls and that Car Park 17 is separate |
| `football.js` | Plays ten minutes of the match and checks players, ball and boundaries |
| `fleet.js` | An hour of shuttle, security cars and traffic: stops, doors, passengers, clearances |
| `junction.js` | Every turn at the crossroads, then 100 minutes of traffic at three densities: red lights, overlaps, people |
| `sports.js` | 30 minutes each of tennis and American football: sizes, ball, rackets, overlaps; 20 minutes of people nearby |
| `player.js` | The visitor's car at the crossroads, driving itself and driven into a waiting car |
| `together.js` | The tour and 30 Drive There journeys with every vehicle moving, and driving into the bus |
| `people.js` | 20 minutes of people on campus: crossings, walls, and whether anyone is ever inside a vehicle |
| `explore.js` | On foot: standing at every building, walls, traffic giving way; a car left in the shuttle's way; solid players |
| `soak.js` | 30 minutes of everything, with the hour changing: does memory keep growing? |
| `hit.js` | Names whatever is solid within a car's width of each road |

`../audit_connectivity.py` checks the data itself. Its results are `audit_phase4c.json` and `audit_phase4d.json`.
