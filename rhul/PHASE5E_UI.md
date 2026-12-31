# Phase 5E, visual and audio upgrade: opening screen and interface

## Opening screen

White, with the university's orange. The lines in the background are the real contour lines of the campus, three metres apart, from the same laser survey as the 3D ground; they fill with orange from the left as the campus is built. That is the progress indicator, with a thin line, a percentage and a plain status such as "Planting the trees".

- **Crest:** the owner's file, directly, whole, in its own proportions (350 by 250, shown at 294 by 210 on a computer). Not redrawn, recoloured, cropped or stretched. It is a small file: on a high-density screen it is enlarged by the browser and slightly soft. A larger original or an SVG under the same name would fix that.
- **Text:** ROYAL HOLLOWAY, UNIVERSITY OF LONDON, RHUL 3D CAMPUS EXPERIENCE.
- **Below:** "An independent project by alumnus Alex Philip. Not an official university service." Kept on purpose, now that the crest makes the page look official.
- **Into the campus:** the screen fades and opens over about a second while the camera is already flying in.

The motion keeps gliding while the page is busy, because it uses transforms only. The crest is used here and on the security cars, nowhere else in the interface.

![Opening screen](docs/phase5e2-loading.jpg)

## Interface

One system replaces the squared boxes, hard black shadows, thick orange borders and pixel lettering.

| | |
|---|---|
| Surfaces | Dark glass, 74% to 92% dark, 16 px blur, fine light border, soft shadow, corners of 11 to 22 px |
| Accent | Orange only for what is chosen or most wanted |
| Lettering | Manrope throughout; the two other typefaces are gone |
| Icons | 31, one family, drawn for this project |
| States | Hover, pressed, chosen, focused and disabled for every control |

- **Bar:** Search, Map, Guided tour, Get out and walk, View, sound, Settings. Icons alone on narrow screens.
- **Settings:** every choice is visible, instead of buttons that had to be pressed round: time of day (7), visual effects (3), colour (3), headlights (3), traffic (3), free roam, four volumes, birdsong.
- **Walk there and Drive there** with time and distance, on the panel and on the map; guided tour with previous, pause, next and end; information panels, map with search and legend, shuttle panel, help.

![Interface before and after](docs/phase5e2-interface-before-after.jpg)

![Interface](docs/phase5e2-interface.jpg)

## Access

- Every control measures at least 44 by 44 px, checked in the page in eight states on a computer and seven at phone size.
- Everything works by keyboard. Rows of choices follow the arrow keys. Focus is a white ring with a dark halo. Icon buttons carry words for screen readers.
- White on the orange used for buttons (#c5500f) has a contrast of 4.6 to 1. The brighter brand orange is not used behind text.
- Motion is cut when the system asks for less. Blur is dropped with effects off, on phones, and when the system asks for less transparency.

## Phone sizes

Laid out and checked at 320, 390 and 844 by 390 px in a desktop browser with touch simulated. **No real phone or tablet was used.**

![Phone sizes](docs/phase5e2-phone.jpg)
