# Phase 4D road, wall and gate register

One row for each mapped road, barrier and gate in the model. Made by `tools/write_network_register.py`.

* Coordinates are scene metres: x = Easting − 499900, z = 170500 − Northing. Elevations are metres above Ordnance Datum, from the 2023 laser survey.
* "Way" is the line number in `tools/source/osm2026d.txt.gz` (OpenStreetMap, 29 December 2026, © OpenStreetMap contributors, ODbL).
* **Every line below is a real mapped feature, so its existence and position are verified. Road widths are estimates**, except the two marked "outline", where the tarmac itself is mapped.

## Roads

| Way | Road | From | To | Length | Width | Elevation | Direction | Access | Joined at | Line eased | Mapped |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | South Road | (-548, -171) | (-205, -303) | 368 m | 6.5 m | 62.2 to 59.2 | both | public | both ends | – | 2025-05-05 |
| 4 | Greenacre Court | (-497, -195) | (-480, -235) | 52 m | 6 m | 61.9 to 58.6 | both | public | one end | – | 2020-02-04 |
| 5 | Alexandra Road | (-426, -222) | (-568, -404) | 275 m | 6 m | 61.4 to 63.7 | both | public | one end | – | 2026-07-10 |
| 6 | Armstrong Road | (-365, -243) | (-452, -474) | 247 m | 6 m | 59.5 to 63.8 | both | public | both ends | – | 2025-05-05 |
| 7 | Victoria Street | (-577, -458) | (-254, -498) | 326 m | 7 m | 64.1 to 61.7 | both | public | one end | – | 2025-05-05 |
| 8 | Albert Road | (-275, -279) | (-331, -489) | 220 m | 6 m | 58.6 to 62.5 | both | public | both ends | – | 2025-05-05 |
| 12 | Prune Hill | (-270, 230) | (-244, 228) | 26 m | 7 m | 55.6 to 55.0 | one way | public | both ends | – | 2018-11-05 |
| 16 | Simons Walk | (-401, 54) | (-415, 62) | 16 m | 6 m | 59.1 to 59.1 | both | public | both ends | – | 2025-01-04 |
| 18 | St. Cuthbert's Close | (-235, -445) | (-116, -476) | 129 m | 5 m | 59.9 to 60.0 | both | public | both ends | – | 2021-05-09 |
| 22 | Harvest Road | (-205, -303) | (-254, -498) | 203 m | 6 m | 59.2 to 61.7 | both | public | both ends | – | 2025-05-05 |
| 23 | Chestnut Drive | (-1, -327) | (-10, -340) | 16 m | 7 m | 53.7 to 54.9 | both | public | both ends | – | 2018-11-05 |
| 28 | Egham Hill | (29, -341) | (194, -434) | 191 m | 8 m | 53.2 to 46.5 | both | public | both ends | – | 2026-02-25 |
| 88 | Alexandra Court | (-511, -280) | (-452, -294) | 61 m | 6 m | 59.4 to 59.6 | both | public | one end | – | 2026-03-22 |
| 107 | Harvest Road | (-254, -498) | (-320, -690) | 203 m | 6 m | 61.7 to 66.5 | both | public | one end | – | 2022-03-04 |
| 114 | Egham Hill | (-342, -57) | (-429, 9) | 109 m | 9 m | 60.4 to 60.5 | one way | public | both ends | – | 2025-01-04 |
| 115 | Egham Hill | (-413, -12) | (-342, -57) | 84 m | 9 m | 60.6 to 60.4 | one way | public | both ends | – | 2025-01-04 |
| 207 | St Jude's Road | (-568, -201) | (-478, -63) | 164 m | 10 m | 62.5 to 61.2 | both | public | one end | – | 2025-01-04 |
| 208 | Victoria Mews | (-478, -63) | (-519, -37) | 49 m | 6 m | 61.2 to 60.7 | both | public | one end | – | 2025-01-04 |
| 209 | London Road | (-477, 35) | (-433, 3) | 54 m | 10 m | 60.5 to 60.5 | one way | public | both ends | – | 2025-01-04 |
| 210 | London Road | (-525, 74) | (-477, 35) | 62 m | 8 m | 60.5 to 60.5 | one way | public | both ends | – | 2025-01-04 |
| 217 | Prune Hill | (96, 243) | (-239, 226) | 338 m | 6.5 m | 37.9 to 54.8 | both | public | both ends | – | 2026-05-10 |
| 223 | Bakeham Lane | (-381, 88) | (-258, 430) | 399 m | 7 m | 58.6 to 53.0 | both | public | one end | – | 2026-05-10 |
| 224 | Bakeham Lane | (-383, 86) | (-401, 54) | 37 m | 8 m | 58.6 to 59.1 | both | public | both ends | – | 2026-05-10 |
| 225 | Simons Walk | (-415, 62) | (-385, 430) | 420 m | 6 m | 59.1 to 56.6 | both | public | both ends | – | 2022-05-14 |
| 270 | London Road | (-429, 9) | (-525, 74) | 116 m | 8 m | 60.5 to 60.5 | one way | public | both ends | – | 2025-01-04 |
| 272 | Bakeham Lane | (-401, 54) | (-429, 9) | 53 m | 8 m | 59.1 to 60.5 | both | public | both ends | – | 2026-05-10 |
| 274 | Prune Hill | (-239, 226) | (-255, 240) | 22 m | 7 m | 54.8 to 55.4 | both | public | both ends | – | 2018-11-05 |
| 275 | Harvest Road | (-190, -197) | (-165, -184) | 30 m | 5.5 m | 57.7 to 57.2 | one way | public | both ends | – | 2026-02-08 |
| 276 | Harvest Road | (-181, -172) | (-190, -197) | 27 m | 5.5 m | 57.7 to 57.7 | one way | public | both ends | – | 2026-02-25 |
| 277 | Harvest Road | (-190, -197) | (-196, -246) | 50 m | 6 m | 57.7 to 58.3 | both | public | both ends | – | 2018-11-05 |
| 279 | Harvest Road | (-196, -246) | (-205, -303) | 58 m | 5.5 m | 58.3 to 59.2 | one way | public | both ends | – | 2022-05-14 |
| 301 | St. Cuthbert's Close | (-116, -476) | (-99, -440) | 44 m | 5 m | 60.0 to 59.7 | both | public | one end | – | 2020-02-04 |
| 368 | Bakeham Lane | (-383, 86) | (-381, 88) | 3 m | 6 m | 58.6 to 58.6 | both | public | both ends | – | 2021-09-20 |
| 415 | Chestnut Drive | (-10, -340) | (-19, -388) | 52 m | 7 m | 54.9 to 57.6 | both | public | one end | – | 2023-12-17 |
| 433 | St Jude's Road | (-456, -29) | (-433, 3) | 41 m | 8 m | 60.8 to 60.5 | one way | public | both ends | – | 2025-12-04 |
| 434 | Egham Hill | (-433, 3) | (-413, -12) | 25 m | 9 m | 60.5 to 60.6 | one way | public | both ends | – | 2025-01-04 |
| 435 | Egham Hill | (-342, -57) | (-257, -118) | 105 m | 9 m | 60.4 to 59.3 | both | public | both ends | – | 2025-01-05 |
| 436 | St Jude's Road | (-433, 3) | (-429, 9) | 7 m | 10 m | 60.5 to 60.5 | both | public | both ends | – | 2025-01-05 |
| 441 | St Jude's Road | (-478, -63) | (-456, -29) | 40 m | 10 m | 61.2 to 60.8 | both | public | both ends | – | 2025-12-04 |
| 442 | Primary | (-433, 3) | (-456, -29) | 42 m | 8 m | 60.5 to 60.8 | one way | public | both ends | – | 2025-12-04 |
| 443 | Egham Hill | (-1, -327) | (29, -341) | 33 m | 9 m | 53.7 to 53.2 | both | public | both ends | – | 2026-02-25 |
| 444 | Egham Hill | (-151, -196) | (-1, -327) | 199 m | 9 m | 56.7 to 53.7 | both | public | both ends | – | 2026-02-25 |
| 445 | Egham Hill | (-181, -172) | (-151, -196) | 39 m | 9.5 m | 57.7 to 56.7 | both | public | both ends | – | 2026-02-25 |
| 446 | Egham Hill | (-257, -118) | (-181, -172) | 92 m | 9 m | 59.3 to 57.7 | both | public | both ends | – | 2026-02-25 |
| 545 | Spring Rise | (468, -59) | (767, -561) | 757 m | 4.9 m | 17.0 to 16.9 | both | public | one end | – | 2026-07-09 |
| 546 | Ripley Avenue | (443, -244) | (680, -188) | 244 m | 6 m | 20.0 to 17.0 | both | public | both ends | – | 2020-01-15 |
| 547 | Lynwood Avenue | (468, -59) | (577, -213) | 191 m | 6 m | 17.0 to 16.7 | both | public | both ends | – | 2020-01-15 |
| 548 | The Crescent | (481, -362) | (733, -542) | 424 m | 4.7 m | 20.5 to 16.8 | both | public | both ends | – | 2022-03-13 |
| 549 | Spring Avenue | (733, -542) | (573, -332) | 284 m | 6 m | 16.8 to 16.9 | both | public | both ends | – | 2022-03-13 |
| 550 | Nobles Way | (511, 34) | (680, -188) | 281 m | 6 m | 16.5 to 17.0 | both | public | one end | – | 2023-04-22 |
| 551 | Moore Grove Crescent | (581, -50) | (526, 20) | 246 m | 6 m | 16.4 to 16.4 | both | public | both ends | – | 2023-04-22 |
| 552 | Nightingale Shott | (631, -109) | (676, -80) | 53 m | 6 m | 16.9 to 16.6 | both | public | one end | – | 2020-11-17 |
| 567 | Prune Hill | (619, 430) | (544, 340) | 120 m | 5 m | 15.6 to 16.6 | both | public | one end | – | 2026-05-10 |
| 693 | Prune Hill | (544, 340) | (323, 274) | 232 m | 5 m | 16.6 to 18.7 | both | public | both ends | – | 2026-05-10 |
| 694 | Prune Hill | (323, 274) | (96, 243) | 231 m | 4.5 m | 18.7 to 37.9 | both | public | both ends | – | 2026-05-10 |
| 714 | Egham Hill | (194, -434) | (400, -559) | 241 m | 9 m | 46.5 to 37.7 | both | public | one end | – | 2025-05-21 |
| 2 | Highfield Road | (-469, -206) | (-260, -178) | 315 m | 4.5 m | 61.8 to 59.4 | one way | campus | both ends | – | 2026-10-23 |
| 14 | Service road | (46, -276) | (69, -253) | 33 m | 5 m | 50.2 to 49.5 | both | public | one end | – | 2026-03-13 |
| 21 | Service road | (-143, 88) | (-209, -65) | 214 m | 7 m | 53.1 to 56.7 | both | restricted | one end | – | 2026-11-13 |
| 46 | Service road | (-209, -65) | (-226, -81) | 23 m | 7 m | 56.7 to 57.5 | both | campus | both ends | – | 2026-03-02 |
| 47 | Service road | (-242, -98) | (-243, -83) | 16 m | 4.5 m | 58.5 to 58.3 | one way | campus | both ends | – | 2026-03-02 |
| 48 | Service road | (-301, -24) | (-361, 36) | 85 m | 4.5 m | 58.9 to 58.8 | one way | campus | both ends | – | 2026-02-25 |
| 51 | Car park aisle | (-301, -24) | (-364, 24) | 84 m | 4.5 m | 58.9 to 59.0 | one way | campus | both ends | 0.5 m | 2026-02-25 |
| 87 | Car park aisle | (-364, 24) | (-337, -27) | 112 m | 6 m | 59.0 to 59.2 | both | campus | one end | – | 2026-02-25 |
| 104 | Service road | (-4, -276) | (38, -267) | 53 m | 6 m | 49.9 to 51.4 | both | public | one end | – | 2026-03-02 |
| 116 | Service road | (-167, -107) | (136, -306) | 394 m | 7 m | 56.6 to 45.6 | both | campus | both ends | – | 2026-03-27 |
| 119 | Highfield Court | (-377, -75) | (-390, -100) | 28 m | 6 m | 60.2 to 61.0 | both | campus | one end | – | 2026-10-09 |
| 121 | Highfield Court | (-407, -67) | (-382, -82) | 30 m | 6 m | 60.2 to 60.3 | both | campus | one end | – | 2026-10-09 |
| 159 | Car park aisle | (-464, -137) | (-432, -156) | 37 m | 6 m | 61.1 to 61.3 | both | campus | one end | – | 2026-10-09 |
| 168 | Car park aisle | (-436, -86) | (-408, -103) | 32 m | 6 m | 60.8 to 61.1 | both | campus | one end | – | 2026-10-09 |
| 193 | Service road | (-242, -98) | (-226, -81) | 24 m | 4.5 m | 58.5 to 57.5 | one way | campus | both ends | – | 2026-03-02 |
| 250 | Service road | (-196, -246) | (-193, -247) | 4 m | 5 m | 58.3 to 58.3 | both | public | both ends | – | 2018-11-05 |
| 255 | Service road | (-145, -318) | (-141, -289) | 29 m | 5 m | 57.7 to 57.3 | both | restricted | both ends | – | 2021-11-14 |
| 257 | Service road | (-145, -318) | (-123, -297) | 36 m | 5 m | 57.7 to 57.0 | both | restricted | both ends | 1.3 m | 2021-11-14 |
| 273 | Service road | (-361, 36) | (-381, 88) | 62 m | 7 m | 58.8 to 58.6 | one way | campus | both ends | – | 2026-02-08 |
| 278 | Service road | (-123, -297) | (-10, -342) | 140 m | 4.5 m | 57.0 to 55.2 | one way | restricted | both ends | 0.6 m | 2023-12-17 |
| 284 | Service road | (-144, -144) | (-158, -175) | 34 m | 7 m | 57.1 to 57.6 | both | campus | both ends | – | 2026-03-02 |
| 287 | Car park aisle | (29, -341) | (28, -347) | 6 m | 5 m | 53.2 to 53.3 | both | public | both ends | – | 2025-01-04 |
| 290 | Service road | (58, -358) | (60, -351) | 7 m | 5 m | 52.5 to 52.4 | both | public | both ends | – | 2024-06-28 |
| 302 | Service road | (-257, -118) | (-251, -110) | 9 m | 5 m | 59.3 to 59.1 | one way | public | both ends | – | 2026-02-25 |
| 319 | Car park aisle | (-249, -264) | (-234, -214) | 52 m | 5 m | 59.4 to 58.7 | both | campus | one end | – | 2026-10-09 |
| 320 | Car park aisle | (-266, -258) | (-240, -187) | 76 m | 4 m | 59.6 to 58.9 | one way | campus | both ends | – | 2026-10-09 |
| 321 | Car park aisle | (-260, -178) | (-266, -258) | 94 m | 4.5 m | 59.4 to 59.6 | one way | campus | both ends | – | 2026-10-09 |
| 328 | Driveway | (146, 174) | (6, 199) | 175 m | 5 m | 36.0 to 40.2 | both | restricted | along its length | – | 2021-06-30 |
| 333 | Service road | (-145, -146) | (-88, -196) | 76 m | 4 m | 57.1 to 56.5 | both | campus | one end | – | 2026-03-02 |
| 350 | Car park aisle | (24, -112) | (16, -101) | 88 m | 6 m | 51.0 to 51.1 | both | campus | both ends | – | 2026-03-02 |
| 369 | Service road | (-243, -83) | (-280, -45) | 53 m | 4.5 m | 58.3 to 58.9 | one way | campus | both ends | – | 2026-03-02 |
| 370 | Service road | (-226, -81) | (-243, -83) | 19 m | 4.5 m | 57.5 to 58.3 | one way | campus | both ends | – | 2026-03-02 |
| 371 | Service road | (-251, -110) | (-242, -98) | 16 m | 5.5 m | 59.1 to 58.5 | one way | campus | both ends | – | 2026-03-27 |
| 373 | Car park aisle | (-266, -258) | (-224, -235) | 67 m | 6 m | 59.6 to 58.7 | both | campus | one end | – | 2026-10-09 |
| 377 | Service road | (-193, -247) | (-123, -297) | 94 m | 5 m | 58.3 to 57.0 | both | restricted | both ends | 0.2 m | 2021-11-14 |
| 418 | Highfield Road | (-260, -178) | (-196, -240) | 98 m | 4.5 m | 59.4 to 58.3 | both | campus | both ends | – | 2026-11-08 |
| 430 | Service road | (49, -382) | (58, -358) | 26 m | 5 m | 53.7 to 52.5 | both | private road, destinations only | one end | – | 2024-06-28 |
| 431 | Car park aisle | (28, -347) | (27, -360) | 13 m | 5 m | 53.3 to 53.6 | both | private road, destinations only | one end | – | 2024-06-28 |
| 440 | Car park aisle | (-424, -148) | (-407, -160) | 21 m | 6 m | 61.2 to 61.0 | both | campus | one end | – | 2026-10-09 |
| 461 | Service road | (-209, -65) | (-167, -107) | 59 m | 7 m | 56.7 to 56.6 | both | campus | both ends | – | 2026-03-27 |
| 462 | Service road | (-280, -45) | (-301, -24) | 29 m | 4.5 m | 58.9 to 58.9 | one way | campus | both ends | – | 2026-02-25 |
| 463 | Car park aisle | (-364, 24) | (-357, 32) | 11 m | 4 m | 59.0 to 58.9 | one way | campus | both ends | – | 2026-03-05 |
| 467 | Service road | (-147, -127) | (-135, -138) | 32 m | 4 m | 56.9 to 56.9 | one way | campus | both ends | – | 2026-03-02 |
| 468 | Service road | (-158, -175) | (-165, -184) | 12 m | 6 m | 57.6 to 57.2 | both | public | both ends | – | 2026-03-02 |
| 472 | Service road | (25, -114) | (-66, -157) | 116 m | 7 m | 51.0 to 55.8 | both | campus | one end | – | 2026-03-02 |
| 526 | Service road | (-326, -100) | (-329, -116) | 18 m | 4.5 m | 60.6 to 60.6 | both | campus | one end | – | 2026-10-17 |
| 553 | Car park aisle | (92, -340) | (140, -363) | 53 m | 5 m | 49.9 to 48.4 | both | campus | along its length | – | 2026-03-02 |
| 554 | Service road | (136, -306) | (202, -410) | 125 m | 7 m | 45.6 to 46.8 | both | campus | both ends | – | 2026-08-13 |
| 555 | Service road | (136, -306) | (148, 74) | 415 m | 7 m | 45.6 to 31.6 | both | campus | both ends | 0.5 m | 2026-08-25 |
| 556 | Service road | (288, 58) | (303, -38) | 127 m | 6 m | 29.4 to 34.8 | both | private road, destinations only | one end | – | 2026-08-13 |
| 557 | Service road | (182, -102) | (306, -97) | 125 m | 6 m, outline | 42.0 to 35.1 | both | restricted | both ends | – | 2022-09-24 |
| 558 | Service road | (179, -70) | (303, -38) | 138 m | 6 m | 41.0 to 34.8 | both | campus | both ends | – | 2026-05-06 |
| 562 | Service road | (185, -62) | (173, 12) | 94 m | 6 m | 40.6 to 32.7 | both | campus | one end | – | 2026-05-06 |
| 565 | Driveway | (346, 199) | (394, 54) | 159 m | 6 m, outline | 18.8 to 17.7 | both | private road, destinations only | both ends | 1.2 m | 2022-10-10 |
| 571 | Service road | (180, -424) | (176, -430) | 6 m | 5 m | 47.3 to 47.3 | both | public | both ends | – | 2018-11-05 |
| 572 | Service road | (202, -410) | (215, -415) | 14 m | 5 m | 46.8 to 46.6 | both | campus | both ends | – | 2026-08-13 |
| 588 | Service road | (109, -429) | (127, -440) | 22 m | 6 m | 50.9 to 49.8 | both | private road, destinations only | one end | – | 2024-06-28 |
| 589 | Service road | (182, -362) | (190, -356) | 11 m | 5 m | 46.2 to 45.7 | both | campus | both ends | – | 2026-08-13 |
| 590 | Car park aisle | (196, -315) | (180, -343) | 31 m | 5 m | 43.5 to 45.6 | both | campus | both ends | – | 2026-08-13 |
| 591 | Car park aisle | (199, -370) | (199, -370) | 211 m | 5 m | 45.9 to 45.9 | both | campus | both ends | – | 2026-08-13 |
| 592 | Car park aisle | (222, -327) | (199, -370) | 49 m | 5 m | 44.6 to 45.9 | both | campus | both ends | – | 2026-08-13 |
| 605 | Service road | (249, 158) | (152, 87) | 129 m | 6 m | 29.3 to 31.4 | both | campus | both ends | 0.9 m | 2026-02-07 |
| 614 | Service road | (152, 87) | (148, 74) | 14 m | 6 m | 31.4 to 31.6 | both | campus | both ends | 0.9 m | 2026-03-27 |
| 619 | Service road | (350, 48) | (322, 28) | 34 m | 6 m | 25.2 to 28.2 | both | campus | both ends | – | 2026-08-13 |
| 621 | Car park aisle | (394, 54) | (444, 34) | 69 m | 5 m | 17.7 to 17.0 | both | private road, destinations only | one end | 1.1 m | 2020-07-23 |
| 624 | Driveway | (336, 140) | (347, 142) | 11 m | 5 m | 19.7 to 19.3 | both | private road, destinations only | one end | – | 2021-06-30 |
| 634 | Service road | (300, -38) | (307, -116) | 82 m | 4 m | 34.8 to 34.5 | both | private road, destinations only | one end | – | 2022-09-24 |
| 636 | Driveway | (175, -228) | (230, -233) | 60 m | 5 m | 43.6 to 40.3 | both | public | one end | 1.8 m | 2026-08-25 |
| 656 | Service road | (181, -220) | (163, -205) | 28 m | 6 m | 43.5 to 43.5 | both | private road, destinations only | one end | 0.2 m | 2026-08-25 |
| 686 | Service road | (176, -430) | (132, -462) | 86 m | 6 m | 47.3 to 49.6 | both | private road, destinations only | one end | 0.3 m | 2024-06-28 |
| 687 | Service road | (200, -429) | (194, -434) | 8 m | 5 m | 46.5 to 46.5 | both | public | both ends | – | 2026-02-08 |
| 698 | Service road | (263, 166) | (273, 154) | 15 m | 5 m | 29.1 to 28.8 | both | campus | one end | – | 2026-02-07 |
| 716 | Service road | (202, -410) | (200, -429) | 19 m | 7 m | 46.8 to 46.5 | both | closed (Piggery Gate) | both ends | – | 2026-08-13 |
| 717 | Car park aisle | (350, 48) | (363, 3) | 46 m | 5 m | 25.2 to 24.9 | both | campus | one end | – | 2026-08-13 |
| 718 | Service road | (176, -41) | (205, -42) | 38 m | 4 m | 39.3 to 39.5 | one way | campus | both ends | – | 2026-10-09 |
| 723 | Service road | (217, -37) | (272, -5) | 78 m | 5 m | 39.3 to 37.5 | both | campus | one end | 0.4 m | 2026-03-27 |
| 727 | Car park aisle | (120, -453) | (101, -452) | 19 m | 5 m | 50.4 to 51.0 | both | private road, destinations only | one end | – | 2020-07-23 |
| 749 | Service road | (115, -318) | (114, -349) | 32 m | 7 m | 47.4 to 49.1 | both | campus | both ends | – | 2026-03-02 |
| 759 | Car park aisle | (335, 236) | (346, 199) | 38 m | 5 m | 18.9 to 18.8 | both | private road, destinations only | both ends | – | 2021-02-28 |
| 760 | Driveway | (323, 274) | (335, 236) | 40 m | 6 m | 18.7 to 18.9 | both | private road, destinations only | both ends | – | 2021-02-28 |
| 761 | Car park aisle | (346, 199) | (329, 256) | 84 m | 4.5 m | 18.8 to 18.9 | one way | private road, destinations only | both ends | – | 2021-06-30 |
| 763 | Driveway | (96, 243) | (97, 220) | 24 m | 5 m | 37.9 to 38.5 | both | restricted | both ends | 0.2 m | 2021-07-02 |
| 770 | Car park aisle | (329, 87) | (350, 48) | 56 m | 5 m | 25.2 to 25.2 | both | campus | one end | – | 2026-08-13 |
| 823 | Service road | (190, -154) | (231, -154) | 41 m | 5 m | 43.1 to 41.8 | both | private road, destinations only | one end | – | 2022-09-24 |
| 854 | Car park aisle | (232, -393) | (232, -393) | 89 m | 4.5 m | 46.3 to 46.3 | one way | campus | both ends | – | 2026-08-13 |
| 855 | Car park aisle | (243, -399) | (250, -384) | 17 m | 4 m | 46.3 to 46.2 | one way | campus | both ends | – | 2026-08-13 |
| 865 | Service road | (268, 187) | (249, 158) | 49 m | 6 m | 28.9 to 29.3 | both | campus | one end | – | 2026-02-08 |
| 896 | Car park aisle | (190, -356) | (209, -322) | 39 m | 5 m | 45.7 to 44.0 | both | campus | both ends | – | 2026-08-13 |
| 899 | Car park aisle | (212, -383) | (232, -393) | 22 m | 5 m | 46.0 to 46.3 | both | campus | both ends | – | 2026-08-13 |
| 904 | Service road | (222, -419) | (242, -433) | 25 m | 5 m | 46.6 to 46.6 | both | restricted | one end | – | 2026-08-13 |

## Walls, fences and hedges

Position and length: verified (mapped). Wall heights come from the laser survey where it shows the wall, otherwise 1.5 m (0.9 m for short garden walls). Fence heights are typical, not measured.

| Way | Kind | From | To | Mapped | Built | Height | Material | Material confidence | Openings | Nearest road | Mapped on |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 29 | wall | (-376, 80) | (-252, -104) | 282 m | 282 m | 1.3 m | brick | verified (mapped) | – | 0.6 m from way 273 | 2026-03-27 |
| 33 | hedge | (44, -235) | (29, -246) | 18 m | 18 m | 1.4 m | – | – | – | 2.8 m from way 116 | 2021-02-27 |
| 43 | retaining wall | (-40, 10) | (-67, -58) | 110 m | 110 m | 0.5 m | brick | estimated | – | – | 2020-07-23 |
| 50 | hedge | (-357, 27) | (-312, -20) | 66 m | 66 m | 1.4 m | – | – | – | 0.4 m from way 48 | 2026-03-27 |
| 72 | retaining wall | (0, -178) | (26, -185) | 28 m | 28 m | 0.5 m | brick | estimated | – | – | 2011-11-10 |
| 79 | retaining wall | (-20, -162) | (-20, -162) | 13 m | 13 m | 0.5 m | brick | estimated | – | – | 2014-02-02 |
| 86 | hedge | (-349, -8) | (-343, -2) | 9 m | 9 m | 1.4 m | – | – | – | 0.0 m from way 51 | 2013-10-23 |
| 103 | hedge | (41, -234) | (27, -244) | 17 m | 17 m | 1.4 m | – | – | – | 2.2 m from way 116 | 2012-03-25 |
| 129 | retaining wall | (-132, 105) | (-41, 14) | 165 m | 165 m | 0.5 m | brick | estimated | – | – | 2014-02-06 |
| 130 | retaining wall | (-103, -97) | (-84, -97) | 52 m | 52 m | 0.5 m | brick | estimated | – | – | 2026-03-31 |
| 131 | retaining wall | (-105, -100) | (-115, -111) | 30 m | 30 m | 0.5 m | brick | estimated | – | – | 2017-09-18 |
| 132 | retaining wall | (-116, -112) | (-121, -116) | 9 m | 7 m | 0.5 m | brick | estimated | (-117, -114) 2.3 m way through | – | 2013-10-23 |
| 133 | wall | (197, -419) | (-155, -177) | 437 m | 435 m | 1.2 m | brick | verified (mapped) | (-135, -196) 2.3 m way through | 0.0 m from way 284 | 2026-08-13 |
| 153 | retaining wall | (-140, 104) | (-160, 92) | 29 m | 29 m | 0.5 m | brick | estimated | – | 10.1 m from way 21 | 2014-02-06 |
| 171 | wall | (-373, 87) | (322, 261) | 802 m | 794 m | 1.3 m | brick | Bakeham Lane part verified by photographs; Prune Hill part estimated | (-334, 160) 2.3 m gate; (97, 226) 5.6 m gate, locked | 0.0 m from way 763 | 2026-04-06 |
| 177 | wall | (-36, -193) | (-34, -191) | 4 m | 4 m | 0.9 m | brick | estimated | – | 2.1 m from way 116 | 2014-05-23 |
| 180 | fence | (-23, -213) | (-22, -208) | 8 m | 8 m | 1.25 m | metal railing | estimated | – | 2.7 m from way 116 | 2014-05-23 |
| 346 | fence | (-204, 44) | (-199, 40) | 6 m | 6 m | 1.25 m | metal railing | estimated | – | 3.6 m from way 21 | 2026-07-29 |
| 347 | fence | (-201, 47) | (-197, 43) | 5 m | 5 m | 1.25 m | metal railing | estimated | – | 3.8 m from way 21 | 2026-11-13 |
| 405 | hedge | (-75, -322) | (-67, -332) | 13 m | 13 m | 1.4 m | – | – | – | 5.9 m from way 278 | 2023-12-17 |
| 408 | wall | (-131, -224) | (-15, -328) | 156 m | 155 m | 1.1 m | brick | verified (mapped) | (-131, -224) 2.3 m gate, private | 3.3 m from way 444 | 2023-12-17 |
| 409 | wall | (-192, -244) | (-131, -224) | 116 m | 115 m | 1.0 m | brick | verified (mapped) | (-131, -224) 2.3 m gate, private | 0.2 m from way 377 | 2023-12-17 |
| 410 | wall | (-192, -252) | (-203, -346) | 95 m | 95 m | 1.5 m | brick | verified (mapped) | – | 1.6 m from way 22 | 2023-12-17 |
| 413 | fence | (-202, -333) | (-203, -346) | 53 m | 53 m | 1.25 m | metal railing | estimated | – | 1.9 m from way 22 | 2023-12-17 |
| 416 | fence | (-15, -328) | (-16, -339) | 10 m | 10 m | 1.25 m | metal railing | estimated | – | 1.5 m from way 278 | 2023-12-17 |
| 417 | fence | (-185, -253) | (-192, -252) | 7 m | 4 m | 1.25 m | metal railing | estimated | (-189, -252) 2.3 m way through | 2.4 m from way 279 | 2025-10-22 |
| 432 | wall | (33, -351) | (55, -358) | 23 m | 23 m | 1.0 m | brick | estimated | – | 0.4 m from way 430 | 2025-01-03 |
| 481 | fence | (-27, -161) | (-29, -159) | 3 m | 3 m | 1.25 m | wood | verified (mapped) | – | – | 2026-03-13 |
| 490 | wall | (-245, -109) | (-245, -112) | 4 m | 4 m | 0.9 m | brick | verified (mapped) | – | 1.0 m from way 371 | 2026-03-27 |
| 493 | fence | (-236, -104) | (-186, -98) | 56 m | 56 m | 1.25 m | wood | verified (mapped) | – | 4.3 m from way 461 | 2026-03-27 |
| 494 | fence | (-181, -104) | (-212, -106) | 32 m | 32 m | 1.25 m | wood | verified (mapped) | – | 4.5 m from way 461 | 2026-03-27 |
| 495 | wall | (-162, -171) | (-243, -113) | 100 m | 100 m | 1.3 m | brick | verified (mapped) | – | 1.8 m from way 284 | 2026-03-27 |
| 496 | fence | (-241, -105) | (-245, -108) | 5 m | 5 m | 1.25 m | wood | verified (mapped) | – | 1.0 m from way 371 | 2026-03-27 |
| 516 | fence | (-134, 162) | (-134, 163) | 30 m | 30 m | 1.25 m | metal | verified (mapped) | – | – | 2026-04-06 |
| 593 | wall | (271, -83) | (273, -87) | 5 m | 5 m | 0.9 m | brick | estimated | – | 9.3 m from way 557 | 2013-10-23 |
| 594 | wall | (260, -87) | (262, -84) | 5 m | 5 m | 0.9 m | brick | estimated | – | 8.3 m from way 557 | 2013-10-23 |
| 626 | hedge | (358, 206) | (367, 190) | 18 m | 18 m | 1.3 m | – | – | – | 0.0 m from way 761 | 2021-06-30 |
| 628 | fence | (145, 40) | (146, 14) | 26 m | 26 m | 1.25 m | metal railing | estimated | – | 0.0 m from way 555 | 2011-12-02 |
| 629 | fence | (138, -10) | (132, 38) | 49 m | 49 m | 1.25 m | metal railing | estimated | – | 3.4 m from way 555 | 2011-12-02 |
| 630 | guard rail | (141, 66) | (145, 74) | 9 m | 9 m | 1.25 m | metal railing | estimated | – | 0.0 m from way 555 | 2026-02-07 |
| 631 | fence | (575, 222) | (322, 261) | 337 m | 329 m | 1.25 m | metal railing | estimated | (326, 262) 6.6 m gate | 0.0 m from way 760 | 2021-06-30 |
| 638 | fence | (183, 60) | (183, 60) | 104 m | 100 m | 1.25 m | metal railing | estimated | (149, 40) 2.3 m way through; (161, 56) 2.3 m way through | 0.0 m from way 555 | 2026-02-28 |
| 650 | fence | (540, 334) | (620, 174) | 178 m | 178 m | 2.0 m | metal railing | photographs | – | 2.3 m from way 693 | 2021-03-02 |
| 673 | guard rail | (150, 73) | (148, 64) | 9 m | 9 m | 1.25 m | metal railing | estimated | – | 0.0 m from way 555 | 2026-02-07 |
| 677 | hedge | (127, -255) | (107, -275) | 30 m | 30 m | 1.7 m | – | – | – | 12.8 m from way 555 | 2021-02-27 |
| 683 | wall | (154, -25) | (152, -26) | 3 m | 3 m | 0.9 m | brick | estimated | – | 0.0 m from way 555 | 2014-02-06 |
| 684 | wall | (155, -26) | (153, -27) | 3 m | 3 m | 0.9 m | brick | estimated | – | 0.0 m from way 555 | 2014-02-06 |
| 751 | fence | (326, -112) | (326, -124) | 14 m | 14 m | 1.25 m | metal | verified (mapped) | – | – | 2021-02-19 |
| 766 | wall | (209, -28) | (222, -19) | 18 m | 18 m | 1.5 m | brick | estimated | – | 2.8 m from way 723 | 2021-03-02 |
| 767 | wall | (209, -31) | (218, -21) | 33 m | 33 m | 1.5 m | brick | estimated | – | 0.0 m from way 723 | 2026-11-21 |
| 782 | fence | (407, 60) | (455, 43) | 67 m | 67 m | 1.25 m | metal railing | estimated | – | 6.0 m from way 621 | 2021-06-30 |
| 783 | fence | (379, 92) | (396, 56) | 43 m | 40 m | 1.25 m | metal railing | estimated | (393, 62) 2.3 m gate, locked | 0.0 m from way 565 | 2021-06-30 |
| 784 | fence | (376, 106) | (379, 98) | 8 m | 8 m | 1.25 m | metal railing | estimated | – | 4.4 m from way 565 | 2021-06-30 |
| 785 | fence | (362, 124) | (371, 118) | 11 m | 11 m | 1.25 m | metal railing | estimated | – | 2.5 m from way 565 | 2021-06-30 |
| 787 | fence | (361, 203) | (351, 276) | 92 m | 90 m | 1.25 m | metal railing | estimated | (369, 206) 2.3 m gate | 3.1 m from way 693 | 2021-06-30 |
| 788 | fence | (460, -52) | (457, 26) | 142 m | 142 m | 1.25 m | metal railing | estimated | – | 6.3 m from way 545 | 2022-03-04 |
| 789 | fence | (402, -40) | (456, -54) | 57 m | 57 m | 1.25 m | metal railing | estimated | – | 7.3 m from way 545 | 2021-06-30 |
| 790 | fence | (407, -5) | (396, -34) | 48 m | 45 m | 1.25 m | metal railing | estimated | (401, -10) 2.3 m gate | – | 2021-06-30 |
| 860 | wall | (171, -434) | (133, -403) | 50 m | 50 m | 1.5 m | brick | estimated | – | 0.0 m from way 686 | 2025-08-10 |
| 861 | wall | (174, -437) | (210, -454) | 40 m | 40 m | 1.1 m | brick | estimated | – | 0.0 m from way 686 | 2025-08-10 |
| 867 | guard rail | (149, 88) | (149, 93) | 5 m | 5 m | 1.25 m | metal railing | estimated | – | 0.0 m from way 605 | 2026-02-07 |
| 868 | fence | (145, 74) | (149, 88) | 14 m | 14 m | 1.25 m | metal railing | estimated | – | 0.0 m from way 555 | 2026-02-07 |
| 869 | fence | (153, 86) | (150, 73) | 14 m | 14 m | 1.25 m | metal railing | estimated | – | 0.0 m from way 555 | 2026-02-07 |
| 870 | guard rail | (156, 96) | (153, 86) | 10 m | 10 m | 1.25 m | metal railing | estimated | – | 0.0 m from way 605 | 2026-02-07 |
| 902 | fence | (220, -414) | (242, -456) | 123 m | 123 m | 1.25 m | metal railing | estimated | – | 0.4 m from way 572 | 2026-08-21 |
| 903 | fence | (214, -417) | (212, -436) | 23 m | 23 m | 1.25 m | metal railing | estimated | – | 0.4 m from way 572 | 2026-08-13 |
| 905 | wall | (210, -423) | (242, -456) | 53 m | 53 m | 1.1 m | brick | verified (mapped) | – | 2.8 m from way 714 | 2026-08-21 |

## Gates

Driven at from both sides with collisions on. Openings follow the mapped way; no source gives a gate width.

| Gate | Location | Clear width | Mapped as | Cars | On foot | Appearance |
|---|---|---|---|---|---|---|
| Main gate | (−248, −106) | 5.5 m | gate, one way in | In: passes. Out: stopped, with a message | open | photographs |
| Bakeham Lane exit | (−375, 84) | gap of 8 m between two walls | one way out, no gate mapped | Out: passes. In: stopped, with a message | open | photograph, 2009 |
| Sports Centre, Prune Hill | (326, 262) | 6.6 m | gate, no other detail | Passes both ways | open | plain posts; design not known |
| Gardeners Lodge | (−158, −175) | road width | gate, "no access"; the owner says open | Passes both ways | open | photographs |
| Piggery Gate | (201, −427) | – | rising bollards | Stopped both ways | open | bollards up |
| Estates | (219, −416) | – | gate, locked | Stopped both ways | closed | railing gate; design not known |
| Pitches drive, Prune Hill wall | (97, 226) | – | gate, locked, no access | Stopped both ways | closed | railing gate; design not known |
| Behind Gowar | (268, 187) | – | swing gate, no motor vehicles | Stopped both ways | open at the side | swing gate |
| Davison lift gate | (−34, −133) | road width | lift gate, locked, by permit | Passes, with a notice | open | arm down, lifts for a car |
| Queen's lift gate | (196, −101) | road width | lift gate, not locked, by permit | Passes, with a notice | open | arm up |
| George Eliot, west | (−162, −268) | road width | lift gate, locked | Passes, with a notice | open | arm down, lifts for a car |
| George Eliot, north | (−24, −348) | road width | lift gate, locked | Passes, with a notice | open | arm down, lifts for a car |
| Bakeham Lane footpath | (−334, 160) | 2.3 m | gate | No road | open | plain posts |
| Spring Rise Gate | (401, −10) | 2.3 m | gate, open to walkers | No road | open | plain posts |
| Harvest Road halls | (−131, −224) | 2.3 m | gate, private | No road | residents | plain posts |
| Sports Centre, north cabins | (393, 62) | 2.3 m | gate, locked | No road | closed | railing gate; design not known |
| Sports pitches | (369, 206) | 2.3 m | gate | No road | open | plain posts |
