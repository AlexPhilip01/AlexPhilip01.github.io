# Phase 3 terrain data

**Status: in use on this branch.** The full-campus terrain replaces the 4 m sample described further down. Results and checks are in
[`PHASE3_REPORT.md`](PHASE3_REPORT.md).

## What the website loads

| File | Content |
|---|---|
| `data/terrain_near.bin` | 501 × 381 heights, 3 m apart, x −700 to 800, z −700 to 440 (E 499,200–500,700; N 170,060–171,200) |
| `data/terrain_far.bin` | 161 × 121 heights, 25 m apart, x −2000 to 2000, z −2500 to 500 |
| `data/terrain.json` | Origin, spacing, size, vertical reference, licence, adjustments and control-point checks |

* **Format:** unsigned 16-bit little-endian, centimetres above Ordnance Datum Newlyn. Rows run north to south, columns west to east.
* **Vertical reference:** scene `y` is the elevation itself, with no offset.
* **Reading heights** (`js/terrain.js`): `sample(x, z)` is bilinear; `surface(x, z)` is the exact drawn triangle; `tilt()` gives the slope for vehicles;
  `range()` gives the lowest and highest ground under an outline.
* **The DSM is not used as ground.** It gives roof and tree heights. The one exception is the deck of the road bridge over the stream, which a bare-earth model leaves out.

## Rebuilding

```bash
pip install numpy scipy opencv-python-headless tifffile imagecodecs
python3 rhul/tools/build_terrain.py --tiles <folder with the four GeoTIFFs>   # only if the survey tiles change
python3 rhul/tools/build_data.py
python3 rhul/tools/build_terrain.py                                           # always after build_data.py
```

The GeoTIFFs are not in the repository. The campus crops (1 m, `tools/source/dtm_1m.png` and `dsm_1m.png`) are, so the last two commands work without them.

---

# Earlier preparation (superseded)

`data/terrain_4m.json` describes the sample below. Its binary was never added to the repository and nothing loads it.

## Source files received

- Environment Agency LiDAR Composite DTM 2022, 1 m: `SU97se_DTM_1m.tif` and `TQ07sw_DTM_1m.tif`.
- National LiDAR Programme DSM 2023: `SU9570` and `TQ0070` tiles (retained as separate surface-height evidence; not merged into the DTM).

## Validation

- Both DTM tiles are EPSG:27700, 5,000 × 5,000 pixels, 1 m resolution, float32 elevation.
- DTM tiles are adjacent east-west: SU tile covers E 495,000–500,000 m; TQ tile covers E 500,000–505,000 m; both cover N 170,000–175,000 m.
- Both supplied DTM rasters have valid elevation data across their full tile extents.
- Vertical elevations are in metres relative to Ordnance Datum Newlyn, according to supplied dataset metadata.

## Prepared terrain sample

- Campus-area crop: E 499,350–500,350 m; N 170,050–170,850 m (1,000 × 800 m).
- Sampled from the 1 m DTM to a 4 m grid (250 × 200 vertices) for a compact browser terrain mesh input.
- Binary `terrain_4m.f32` stores row-major little-endian float32 absolute elevations; rows run north-to-south, columns west-to-east.
- Metadata records coordinate system, extent, spacing, dimensions and elevation statistics.
- Elevation range in this crop: 16.055–62.736 m ODN; mean 44.828 m ODN.

## Important integration constraint

The current website builds the ground as a flat plane and builds most campus structures and ground props relative to y=0. The DTM shows a substantial elevation change across the campus. Replacing the plane alone would leave buildings, roads, paths, trees and props incorrectly placed. The next code stage must sample the DTM at building/feature locations and apply consistent vertical offsets, while preserving road connectivity and collision behaviour.

At that stage the sample was not integrated. It has since been replaced by the full-campus terrain above.

## Check elevations at project control points

- Founder’s Building listing point: 54.43 m ODN (E 499748, N 170506).
- Queen Victoria statue / North Quad: 55.70 m ODN (E 499725, N 170529).
- Holloway statues / South Quad: 53.69 m ODN (E 499772, N 170480).
- Main gate and lodge: 58.78 m ODN (E 499644, N 170594).
- 1893 swimming pool: 38.97 m ODN (E 499864, N 170373).
