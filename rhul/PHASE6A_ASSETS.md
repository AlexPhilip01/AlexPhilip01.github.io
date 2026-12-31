# Phase 6A: pictures and other files

The repository was searched first. It held the crest and the contour lines, and **no photograph** of Founder's Building, Professor Mitchell or the library.

| File (`rhul/assets/`) | Source | Licence or permission | What was done |
|---|---|---|---|
| `Royal-Holloway-RHUL-logo.png` | Supplied by Alex Philip | He reports the university's permission | Nothing. It lies on white, as in the file |
| `intro/founders-building-1280.webp`, `-2240.webp` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Founder%27s_Building,_Royal_Holloway,_University_of_London_-_Diliff.jpg), photograph by David Iliff (Diliff), 17 February 2015: the South Quadrangle | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Made smaller; a few pixels lost at the edges; the screen crops it to its shape. Colours untouched |
| `intro/library-night-1280.webp`, `-2240.webp` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:View_of_Davidson_Building_at_night,_RHUL.jpg), photograph by GeorgeHoneywood, 31 October 2022: the Emily Wilding Davison Building from Founder's Square | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | The same |
| `intro/professor-chris-mitchell.jpg` | `chris3.jpg`, supplied by Alex Philip on 31 December 2026 | See below | Nothing: the same file, byte for byte |
| `intro/narration.mp3`, `.json` | Made here, see `PHASE6A_AUDIO.md` | Voice model Apache 2.0, script by Alex Philip | |
| `../../rhul-digital-campus-og.jpg` | A picture of this 3D campus | This project | New sharing picture; the old one had the old name in it |

Both Commons pages were opened and their licences read on 1 January 2027. The photographer, the licence and the word “cropped” stand on the photograph while it is shown, with links, and in *Controls and about*. Under the share-alike condition the made-smaller copies are offered under the same licences as the originals. The copies were taken from the pages as they were displayed in a browser, at 2,673 and 2,353 pixels wide, because this computer's command line cannot reach Wikimedia; they are therefore smaller than the originals (8,433 and 4,624).

## Open: Professor Mitchell's photograph

* **It is small: 240 by 320 pixels.** It is shown whole at 270 by 360 on a dark panel, not across the screen, where it would be blurred. A larger original would let it be larger.
* **Its photographer and licence are not known to me, and nothing in the files shows that he has agreed.** It is used because the brief asks for it. It is now in a public repository. Please confirm his written consent and the right to use the photograph before this goes to the public site. To take it out: delete the file, and the scene shows his name and title only; or delete the scene from `SCENES` in `intro.js`.
* The panel says: “Shown as a tribute. No endorsement of this project, or part in it, is implied.”

## Not used

The two daylight photographs of the library that were supplied earlier look professional and carry no source or licence, so they were not published. If they are yours or licensed, either can replace the night photograph.

## Missing

Nothing the brief requires is missing. Welcome: a larger crest (or SVG), a larger portrait, a human recording of the narration.

## Weight and loading

| When | What | Size |
|---|---|---|
| Loading screen | crest, contours, `intro.css` | as before, + 11 KB |
| First visit, when the campus is ready | narration | 420 KB |
| Introduction starts | Founder's Building | 105 KB, or 300 KB on large or dense screens |
| After 4 s | portrait | 13 KB |
| After 8.5 s | library | 103 KB, or 228 KB |
| Returning visitor who goes straight in | nothing | 0 |

A photograph that is late fades in when it arrives. One that is missing leaves the same place in the 3D campus to be seen, without the credit.
