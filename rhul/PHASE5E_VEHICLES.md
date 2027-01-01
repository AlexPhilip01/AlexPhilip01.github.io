# Phase 5E, visual and audio upgrade: vehicles

## Finding

The models were inspected in the running page and in close-up. The owner's criticism was fair. A car was one soft skin stretched through cross-sections, with lamps, grille and intakes stuck on it as flat patches. It had no creases, no real gaps round the doors, no inside of the roof, and from the driver's seat hardly a dashboard.

## The bodies are new

The old builder is deleted. Every car, taxi and van now comes from two new files:

- `carbody.js`, a small surface modeller. A body is four kinds of surface: a ring round the lower body, bonnet and boot stretched between it and the cabin, the shoulder below the windows, and the cabin itself. They meet in sharp creases. Everything else is a polygon cut out of the surface, with an edge that turns inward and something real behind.
- `cars.js`, which puts a car together.

| Part | Before | Now |
|---|---|---|
| Body | One rounded shape, sloping nose | Upright nose, long bonnet with two ridges, a crease along the side, tucked sills |
| Doors | Lines drawn on top | Real gaps that follow the wheel arch; handles in hollows |
| Bonnet, boot | Lines | Cut out, with their own shut lines |
| Headlamps | Flat dark patch, two discs | Hollow 4.5 cm deep, two lenses in bright bowls, a line of light, indicator, clear cover |
| Grille | Flat patch with bars | 5 cm deep; curved upright slats in the visitor's car, level bars in the others; bright frame |
| Bumpers | Part of the skin | Lower intake, corner intakes with trim, rear panel with exhausts, reflectors |
| Tail lamps | Flat patch | Let in, wrapping the corner, separate lines for tail, indicator and reverse |
| Glass | Skin of another colour | Set back behind a dark edge; windscreen, rear and side windows in pillars |
| Wheels | Thin rounded spokes | Wider machined spokes, larger rims, nuts, tread, discs and calipers |
| Mirrors | Ellipsoids | Shaped housing on a foot, flat glass, indicator |
| Inside | A block, a ring, plain seats | Dashboard in two layers, vents, dials, central screen, console with selector and armrest, door panels, seats with bolsters, headrests on posts, roof mirror, headlining and pillar trim |
| Paint | Lacquer over colour | The same, deeper black for the visitor's car |

## Triangles

| Kind | Close, before → now | Traffic near, before → now | Traffic far, before → now |
|---|---|---|---|
| Visitor's saloon | 43,814 → 66,640 | not used | not used |
| Security car | 42,382 → 64,810 | not used | not used |
| Hatchback | not used | 29,382 → 23,876 | 7,540 → 7,732 |
| Tall family car | not used | 31,130 → 24,832 | 7,944 → 7,946 |
| Ordinary saloon | not used | 31,418 → 24,636 | 7,816 → 7,540 |
| Van | not used | 30,656 → 22,720 | 8,244 → 7,852 |
| Taxi | not used | 30,572 → 24,302 | 7,532 → 7,562 |

Triangles alone prove nothing; the pictures do. Traffic is better shaped **and** lighter. The three security cars now share one set of shapes.

![Visitor's car, before and after](docs/phase5e2-vehicle-saloon-before-after.jpg)

![Security car, before and after](docs/phase5e2-vehicle-security-before-after.jpg)

![In the campus, by day, evening and night](docs/phase5e2-vehicle-campus.jpg)

## Identities kept

- **The visitor's car** is a black executive saloon, 4.96 m by 1.88 m by 1.44 m, wheels 2.96 m apart, close to the published size of a Volvo S90, which the brief named as the look to aim for. It was modelled for this project from general proportions. No licensed model was found or bought. **No Volvo badge, name, iron mark or lamp signature is used**, so it resembles that class of car and is not a copy of one.
- **The three security cars** stay white with the blue and orange CAMPUS WATCH SECURITY PATROL band. The band now follows the curve of the door. The university's crest, from the file the owner supplied, is on the front doors and the back, unaltered. No telephone number is shown.
- **The shuttle** keeps its design and lettering. Its body was not rebuilt; neither was the number 8 bus.
- **Other traffic** has five shapes, 14 colours, different sizes: small hatchback, ordinary saloon, tall family car, panel van, taxi. The ordinary saloon now has a face of its own.

![Traffic and security shapes](docs/phase5e2-vehicle-traffic.jpg)

## Limits

- The shapes are drawn by formula, not scanned. Close up, a real car has more small parts, and the seats and dashboard are simple.
- The dials and screen are pictures: the needles do not move and the mirrors do not show what is behind.
- The doors do not open.
