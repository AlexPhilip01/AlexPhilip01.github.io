# Phase 3 terrain data preparation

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

The terrain sample is prepared locally but is **not yet integrated into the website**.

## Check elevations at project control points

- Founder’s Building listing point: 54.43 m ODN (E 499748, N 170506).
- Queen Victoria statue / North Quad: 55.70 m ODN (E 499725, N 170529).
- Holloway statues / South Quad: 53.69 m ODN (E 499772, N 170480).
- Main gate and lodge: 58.78 m ODN (E 499644, N 170594).
- 1893 swimming pool: 38.97 m ODN (E 499864, N 170373).
