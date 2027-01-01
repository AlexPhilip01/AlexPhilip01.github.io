# Phase 5D: how the picture is made

Three.js r128, no new library, no downloaded texture or model. All textures are painted by the program at start-up.

## What was there and what is new
Phases 4B and 5A had already built instancing, painted material maps, reflections, glow, light shafts and colour profiles. This phase kept that pipeline and changed the parts that looked artificial.

| System | Kept | New in 5D | Files |
|---|---|---|---|
| 1 Instancing | Façade parts, furniture, people, markings | **All trees rebuilt**, undergrowth, shrubs, grass blades, four levels of detail | `trees.js`, `detail.js` |
| 2 Materials | Colour, normal, roughness, shading and metal maps; sunk windows | Relief on the ground, larger brick pattern at Founder's, fine grain close by, bark, leaf litter, hedges | `materials.js`, `ground.js`, `founders.js` |
| 3 Reflections | Ponds, large glass fronts | Nearest pond is now always the one that reflects, ponds at one level share a picture, reflections in Light | `render.js` |
| 4 Light sources and glow | Selective glow | Each window lit or dark by itself, warmer light, less sky in lit panes | `materials.js` |
| 5 Air | Shafts through the sun's shadow map, morning mist | Sharper shadow map, so light falls between leaves; thinner mist; shafts in Light | `render.js` |
| 6 Colour | ACES, three profiles | Eye adaptation, clearer difference between profiles | `render.js` |

## 1. Trees and plants
- A crown is a cloud of leaf sprays on limbs, not a solid lump. Nine kinds: two round forms, oak, birch, copper beech, conifer, cedar, cypress and low bushes. Leaf shapes are painted for each kind.
- Four levels: 620, 210, 40 and 14 sprays for a broad-leaved tree. The change happens in the vertex shader: some sprays shrink while the others grow, so nothing jumps.
- Sprays cast their own shadows and let sunlight through.
- Positions, heights and the choice of species are the same as before, fixed by data and by a hash. Height comes from the survey. **Species are illustrative** except the mapped cedars and three copper beeches.
- 712 low bushes were added inside the mapped woods, at least 4 m from any path, door, bed or water, so that people and animals stay visible. Their places are illustrative.
- Lawns have single blades of grass within 13 m of the eye.

## 2. Materials
- Ground: the height of chippings, blocks, gravel, grass and leaves is stored with the colour and gives relief within 32 m (Full).
- Founder's brick now repeats every 2.7 m instead of 0.9 m, which removes the visible grid of dark bricks. Its colour was compared with sunlit photographs.
- Roughness, metalness and shading maps as in 5A. Surfaces painted in one colour (metal, render, timber) get a fine grain and small differences in roughness. Colours of other buildings were not changed. Lawns were darkened to match photographs.
- No displacement of geometry is used; depth is relief worked out per pixel.

## 3. Reflections
One reflection is drawn at a time, the most relevant one: a third of the screen's size in Full, a sixth for ponds in Light (every third frame). Nothing reflects inside a reflection, and everything behind the surface is cut away. Reflections are renewed every other frame and laid on in the right place between times. Water has slow waves and fine ripples in patches, as wind makes them; the mirror picture is drawn out a little up and down, the sun glints, and one sees into the water when looking steeply.

## 4. Glow
Only light sources and very bright glints glow. The glow is this project's own version of UnrealBloomPass. Which windows are lit is random but fixed, and illustrative. A lit window shows a simple room worked out per pixel: walls, floor, ceiling, a lamp and dark furniture that shift as one walks past, some with curtains or blinds. Rooms are invented, not modelled interiors. No floodlights were added at the sports grounds, because none were found in evidence.

## 5. Air
Shafts appear only where the shadow map says that light passes. Mist lies near the ground early in the morning, very faintly at dusk, and is absent the rest of the day.

## 6. Colour and exposure
Linear light, ACES curve, three profiles (button **Colour** or K). Each sets exposure, contrast, saturation, white balance (colour temperature), how far shadows are lifted and how highlights are held. New: the picture's mean brightness is followed over about a second, on the graphics card, within limits (0.92 to 1.9 times by day). Woods are readable, and night stays dark.

## Time of day
Seven steps on the existing button (L): Morning 08:00, Midday 12:45, Afternoon 14:15, Golden hour 18:21, Sunset 19:09, Dusk 20:00, Night 22:00. The change glides forwards over about three seconds and moves the sun, sky, shadows, lamps, windows, vehicle lights, reflections and mist together. Visitors who ask for reduced motion get it at once. There is no running clock, so nothing competes with the button.

## People, vehicles, roads and wildlife
See [PHASE5D_ASSETS.md](PHASE5D_ASSETS.md).

## Settings
| | Full | Light | Off |
|---|---|---|---|
| Material maps, trees, grass | yes | yes | yes, grass off |
| Relief of ground and windows | yes | no | no |
| Reflections | ponds and glass | ponds, small | none |
| Shafts and mist | 16 steps | 7 steps, smaller | none |
| Glow, colour profiles, adaptation | yes | yes | no |
| Contact shading | yes | no | no |
| Sun shadow map | 4096 | 2048 | 1024 |

Narrow phone screens start with Off, as before; larger screens start with Full. If frames stay slow it now lowers the resolution first and the setting second. The sun's shadow map is drawn on every other frame.

![Settings](docs/phase5d-settings.jpg)
![Times of day](docs/phase5d-times-of-day.jpg)
![Materials](docs/phase5d-materials.jpg)
