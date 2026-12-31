# Phase 6A: design

## The idea

One paper-white screen while the campus is built, then a film of forty-two seconds over the finished campus, then a door into it. The same crest, the same name and the same orange line run through all three. There is no separate slideshow page: the introduction is a layer inside the application, drawn by the application's own frame loop, with the real 3D campus behind it.

## Loading screen

| Element | How |
|---|---|
| Ground | Warm off-white (`#fbf8f3`), white in the middle, because the supplied crest file has a white ground |
| Contours | The real contour lines of the campus (laser survey, 3 m apart). They drift slowly; the orange set becomes stronger as stages finish |
| Crest | The supplied file, unaltered, in its own proportions (measured: 1.400 shown, 1.400 in the file) |
| Words | ROYAL HOLLOWAY, UNIVERSITY OF LONDON, RHUL DIGITAL CAMPUS |
| Progress | Six segments, one for each stage, with its name and “3 of 6” |
| Corners | “Built by Alex Philip” bottom right; “An independent project. Not an official university service.” bottom left |

**No percentage is shown.** The old figure was a guess: nobody knows how long the next stage will take on a visitor's computer. A segment fills only when that stage's work has finished. The running segment moves without claiming how far it is.

The order of the stages follows the order of the work, which differs a little from the example in the brief (the grounds and trees are built before the road network is connected):

1. Preparing the campus: survey data, terrain, ground, kerbs, markings, ponds
2. Loading buildings: Founder's Building, the campus buildings, doors, stairs, library
3. Preparing the campus environment: trees, lamps, benches, gardens, surroundings, ground cover
4. Preparing roads and pathways: collision map, routes, access rules
5. Loading vehicles and people: car, traffic, shuttle, walkers, students, sport, wildlife, controls, routes for the traffic
6. Finalising the experience: every shape and texture sent to the graphics card, then the narration fetched

## The introduction, second by second

The pictures are timed from the narration itself (`rhul/assets/intro/narration.json` holds the time of every phrase).

| Time | Spoken | Seen |
|---|---|---|
| 0.0–6.3 | Welcome to RHUL Digital Campus. Explore a detailed interactive representation of | Crest and name over the 3D campus, Founder's Building from the air |
| 6.3–14.4 | Royal Holloway, University of London. Discover its iconic architecture, campus landmarks, | Photograph: FOUNDER’S BUILDING, An iconic landmark of Royal Holloway. |
| 14.4–18.2 | academic buildings, | Supplied photograph: PROFESSOR CHRIS MITCHELL, Information Security Professor |
| 18.2–21.9 | library and surrounding environment. | Photograph: ROYAL HOLLOWAY LIBRARY, A place for learning, research and discovery. |
| 21.9–24.0 | Drive through the campus, | 3D campus: the visitor's car at the main gate |
| 24.0–28.5 | explore on foot and discover the places that make this university distinctive. | 3D campus: Founder's Square at eye level |
| 28.5–35.0 | This independent digital campus experience was designed and developed by Alex Philip. | Built by Alex Philip |
| 35.0–end | Welcome to RHUL Digital Campus. Your exploration begins here. | Crest, name, and the button ENTER RHUL DIGITAL CAMPUS |

The script does not mention Professor Mitchell. His picture therefore stands on the words “academic buildings”, with a pause on either side, so that it is on screen for about four seconds and neither the Founder's nor the library words are spoken over it.

## Movement

* Crossfades take 0.9 seconds. Each photograph fades in over the one before, so there is never a flash of the background.
* Founder's Building: a zoom from 103 % to 110 % with a slight drift. Library: the opposite, 111 % to 103 %. Professor: a zoom of 4.5 %. The camera in the 3D shots moves slowly.
* A title is an orange line that draws itself and words that rise 16 pixels.
* One soft dip to dark separates the drive from the walk, because the same 3D camera cannot crossfade with itself.
* With “reduce motion” switched on in the system, nothing moves; pictures only fade.

## Type

Manrope, the typeface of the application, in its light weight for the large capitals. White on the photographs, over a gradient that darkens only the lower half.

## Controls

Mute, volume, captions, replay, skip, and Continue to campus, in one quiet bar along the bottom. `M` mutes. `Esc` goes straight to the campus. *Skip* leads to the last screen; *Continue to campus* goes straight in. Later: Settings, Replay introduction.

## Into the campus

The first time, the overlay fades while the camera flies on from where the film ended to its place behind the car. After a replay, the picture dips to dark and returns to exactly where the visitor was. Nothing is reloaded or reset.
