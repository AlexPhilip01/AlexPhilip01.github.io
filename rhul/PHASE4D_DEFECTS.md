# Phase 4D defect register

Made by `tools/audit_connectivity.py` from the Phase 4C data, then checked again on Phase 4D. 548 separate findings are grouped into 434 entries, by the feature affected. Rows after D434 were found by driving, walking and looking, or reported by the owner. Rows marked U are still open.

Location is in scene metres: x = Easting − 499900, z = 170500 − Northing. It marks the longest part of each entry. "Way" numbers are lines of `tools/source/osm2026d.txt.gz` (OpenStreetMap, read 29 December 2026, © OpenStreetMap contributors, ODbL).

"Clear" means that the same check finds nothing within 15 m in Phase 4D.

| ID | Location | Infrastructure | Problem | Evidence | Correction | Test result | Confidence |
|---|---|---|---|---|---|---|---|
| D001 | (12, -324) | Wall: wall egham-hill-east crosses a driven line | wall across a road in 2 places | no road passes a wall there on OpenStreetMap | Wall rebuilt on its mapped line; road moved to its true line | Clear | Medium (absence from the map) |
| D002 | (-126, 228) | Wall: wall bakeham-prune-hill crosses a driven line | wall across a road in 3 places | no road passes a wall there on OpenStreetMap | Wall rebuilt on its mapped line; road moved to its true line | Clear | Medium (absence from the map) |
| D003 | (302, 264) | Wall: wall prune-hill-east crosses a driven line | wall across a road in 2 places | no road passes a wall there on OpenStreetMap | Wall rebuilt on its mapped line; road moved to its true line | Clear | Medium (absence from the map) |
| D004 | (23, -332) | Wall: wall egham-hill-east | wall on road surface, 16 m in 2 places | the two overlap in the model | Wall rebuilt on its mapped line; no tarmac under it | Clear | High (model geometry) |
| D005 | (-102, 228) | Wall: wall bakeham-prune-hill | wall on road surface, 22 m in 3 places | the two overlap in the model | Wall rebuilt on its mapped line; no tarmac under it | Clear | High (model geometry) |
| D006 | (322, 262) | Wall: wall prune-hill-east | wall on road surface, 16 m in 2 places | the two overlap in the model | Wall rebuilt on its mapped line; no tarmac under it | Clear | High (model geometry) |
| D007 | (219, -416) | Wall: fence | wall on road surface | the two overlap in the model | Wall rebuilt on its mapped line; no tarmac under it | Clear | High (model geometry) |
| D008 | (-135, -196) | Gate or opening: wall 133: way through for a path is shut | missing opening | OpenStreetMap way 298 of the extract, edited 2026-03-02 | Opened where the mapped way passes | Clear | High (mapped) |
| D009 | (-131, -224) | Gate or opening: wall 408: way through for a path is shut | missing opening in 2 places | OpenStreetMap way 251 of the extract, edited 2021-11-14 | Opened where the mapped way passes | Clear | High (mapped) |
| D010 | (161, 56) | Gate or opening: fence 638: way through for a path is shut | missing opening | OpenStreetMap way 713 of the extract, edited 2026-02-07 | Opened where the mapped way passes | Clear | High (mapped) |
| D011 | (369, 206) | Gate or opening: fence 787: way through for a path is shut | missing opening | OpenStreetMap way 786 of the extract, edited 2021-06-30 | Opened where the mapped way passes | Clear | High (mapped) |
| D012 | (401, -10) | Gate or opening: fence 790: way through for a path is shut | missing opening | OpenStreetMap way 579 of the extract, edited 2023-04-28 | Opened where the mapped way passes | Clear | High (mapped) |
| D013 | (-332, 154) | Wall: wall bakeham-prune-hill | wall across a footpath | OpenStreetMap way 126 of the extract, edited 2026-04-06 | Rebuilt; path clear | Clear | High (mapped) |
| D014 | (10, -326) | Wall: wall egham-hill-east | wall across a footpath in 2 places | OpenStreetMap way 296 of the extract, edited 2019-05-18 | Rebuilt; path clear | Clear | High (mapped) |
| D015 | (214, -29) | Wall: wall hub-b | wall across a footpath in 5 places | OpenStreetMap way 721 of the extract, edited 2026-03-27 | Rebuilt; path clear | Clear | High (mapped) |
| D016 | (-431, 6) | Road: St Jude's Road | mapped road missing, 8 m | OpenStreetMap way 436 of the extract, edited 2025-01-05 | Added from the map | Clear | High (mapped) |
| D017 | (11, -333) | Road: Egham Hill | mapped road missing, 26 m | OpenStreetMap way 443 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D018 | (-118, -225) | Road: Egham Hill | mapped road missing, 5 m | OpenStreetMap way 444 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D019 | (223, -453) | Road: Egham Hill | mapped road missing, 32 m | OpenStreetMap way 714 of the extract, edited 2025-05-21 | Added from the map | Clear | High (mapped) |
| D020 | (-427, 13) | Road: Bakeham Lane | mapped road missing, 10 m | OpenStreetMap way 272 of the extract, edited 2026-05-10 | Added from the map | Clear | High (mapped) |
| D021 | (-360, 125) | Road: Bakeham Lane | mapped road missing, 68 m in 4 places | OpenStreetMap way 223 of the extract, edited 2026-05-10 | Added from the map | Clear | High (mapped) |
| D022 | (-250, 245) | Road: Bakeham Lane | mapped road missing, 40 m | OpenStreetMap way 223 of the extract, edited 2026-05-10 | Added from the map | Clear | High (mapped) |
| D023 | (-252, 236) | Road: Prune Hill | mapped road missing, 11 m | OpenStreetMap way 274 of the extract, edited 2018-11-05 | Added from the map | Clear | High (mapped) |
| D024 | (-110, 234) | Road: Prune Hill | mapped road missing, 35 m | OpenStreetMap way 217 of the extract, edited 2026-05-10 | Added from the map | Clear | High (mapped) |
| D025 | (313, 271) | Road: Prune Hill | mapped road missing, 20 m | OpenStreetMap way 694 of the extract, edited 2026-05-10 | Added from the map | Clear | High (mapped) |
| D026 | (334, 277) | Road: Prune Hill | mapped road missing, 23 m | OpenStreetMap way 693 of the extract, edited 2026-05-10 | Added from the map | Clear | High (mapped) |
| D027 | (-177, -186) | Road: Harvest Road | mapped road missing, 15 m | OpenStreetMap way 275 of the extract, edited 2026-02-08 | Added from the map | Clear | High (mapped) |
| D028 | (-197, -252) | Road: Harvest Road | mapped road missing, 12 m | OpenStreetMap way 279 of the extract, edited 2022-05-14 | Added from the map | Clear | High (mapped) |
| D029 | (-5, -333) | Road: Chestnut Drive | mapped road missing, 14 m | OpenStreetMap way 23 of the extract, edited 2018-11-05 | Added from the map | Clear | High (mapped) |
| D030 | (-13, -380) | Road: Chestnut Drive | mapped road missing, 24 m | OpenStreetMap way 415 of the extract, edited 2023-12-17 | Added from the map | Clear | High (mapped) |
| D031 | (-459, -180) | Road: Highfield Road | mapped road missing, 50 m | OpenStreetMap way 2 of the extract, edited 2026-10-23 | Added from the map | Clear | High (mapped) |
| D032 | (-302, -122) | Road: Highfield Road | mapped road missing, 77 m in 4 places | OpenStreetMap way 2 of the extract, edited 2026-10-23 | Added from the map | Clear | High (mapped) |
| D033 | (-240, -187) | Road: Highfield Road | mapped road missing, 69 m in 3 places | OpenStreetMap way 418 of the extract, edited 2026-11-08 | Added from the map | Clear | High (mapped) |
| D034 | (-449, -145) | Road: service | mapped road missing, 35 m | OpenStreetMap way 159 of the extract, edited 2026-10-09 | Added from the map | Clear | High (mapped) |
| D035 | (-422, -94) | Road: service | mapped road missing, 31 m | OpenStreetMap way 168 of the extract, edited 2026-10-09 | Added from the map | Clear | High (mapped) |
| D036 | (-415, -155) | Road: service | mapped road missing, 20 m | OpenStreetMap way 440 of the extract, edited 2026-10-09 | Added from the map | Clear | High (mapped) |
| D037 | (-242, -189) | Road: service | mapped road missing, 7 m | OpenStreetMap way 320 of the extract, edited 2026-10-09 | Added from the map | Clear | High (mapped) |
| D038 | (-263, -190) | Road: service | mapped road missing, 8 m | OpenStreetMap way 321 of the extract, edited 2026-10-09 | Added from the map | Clear | High (mapped) |
| D039 | (-227, -242) | Road: service | mapped road missing, 10 m | OpenStreetMap way 373 of the extract, edited 2026-10-09 | Added from the map | Clear | High (mapped) |
| D040 | (-241, -87) | Road: service | mapped road missing, 9 m | OpenStreetMap way 47 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D041 | (-247, -79) | Road: service | mapped road missing, 13 m | OpenStreetMap way 369 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D042 | (-344, 18) | Road: service | mapped road missing, 39 m | OpenStreetMap way 48 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D043 | (-313, -24) | Road: service | mapped road missing, 10 m | OpenStreetMap way 51 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D044 | (-187, -86) | Road: service | mapped road missing, 60 m | OpenStreetMap way 461 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D045 | (-158, -116) | Road: service | mapped road missing, 32 m in 2 places | OpenStreetMap way 116 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D046 | (-72, -154) | Road: service | mapped road missing, 71 m | OpenStreetMap way 116 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D047 | (95, -320) | Road: service | mapped road missing, 38 m | OpenStreetMap way 116 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D048 | (-115, -174) | Road: service | mapped road missing, 71 m | OpenStreetMap way 333 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D049 | (24, -111) | Road: service | mapped road missing, 6 m | OpenStreetMap way 472 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D050 | (-63, -154) | Road: service | mapped road missing, 10 m | OpenStreetMap way 472 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D051 | (32, -108) | Road: service | mapped road missing, 16 m | OpenStreetMap way 350 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D052 | (59, -264) | Road: service | mapped road missing, 31 m | OpenStreetMap way 14 of the extract, edited 2026-03-13 | Added from the map | Clear | High (mapped) |
| D053 | (16, -287) | Road: service | mapped road missing, 49 m | OpenStreetMap way 104 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D054 | (163, -210) | Road: service | mapped road missing, 11 m | OpenStreetMap way 656 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D055 | (202, -232) | Road: service | mapped road missing, 57 m | OpenStreetMap way 636 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D056 | (114, -338) | Road: service | mapped road missing, 23 m | OpenStreetMap way 749 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D057 | (126, -356) | Road: service | mapped road missing, 31 m | OpenStreetMap way 553 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D058 | (134, -273) | Road: service | mapped road missing, 6 m | OpenStreetMap way 555 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D059 | (194, -193) | Road: service | mapped road missing, 19 m | OpenStreetMap way 555 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D060 | (159, -43) | Road: service | mapped road missing, 55 m | OpenStreetMap way 555 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D061 | (255, -405) | Road: service | mapped road missing, 19 m in 2 places | OpenStreetMap way 854 of the extract, edited 2026-08-13 | Added from the map | Clear | High (mapped) |
| D062 | (203, -415) | Road: service | mapped road missing, 5 m | OpenStreetMap way 716 of the extract, edited 2026-08-13 | Added from the map | Clear | High (mapped) |
| D063 | (166, 12) | Road: service | mapped road missing, 15 m | OpenStreetMap way 562 of the extract, edited 2026-05-06 | Added from the map | Clear | High (mapped) |
| D064 | (191, -32) | Road: service | mapped road missing, 20 m | OpenStreetMap way 718 of the extract, edited 2026-10-09 | Added from the map | Clear | High (mapped) |
| D065 | (248, -39) | Road: service | mapped road missing, 73 m in 4 places | OpenStreetMap way 558 of the extract, edited 2026-05-06 | Added from the map | Clear | High (mapped) |
| D066 | (307, -114) | Road: service | mapped road missing, 19 m in 3 places | OpenStreetMap way 634 of the extract, edited 2022-09-24 | Added from the map | Clear | High (mapped) |
| D067 | (295, 52) | Road: service | mapped road missing, 19 m in 2 places | OpenStreetMap way 556 of the extract, edited 2026-08-13 | Added from the map | Clear | High (mapped) |
| D068 | (313, -36) | Road: service | mapped road missing, 9 m | OpenStreetMap way 556 of the extract, edited 2026-08-13 | Added from the map | Clear | High (mapped) |
| D069 | (213, -153) | Road: service | mapped road missing, 37 m | OpenStreetMap way 823 of the extract, edited 2022-09-24 | Added from the map | Clear | High (mapped) |
| D070 | (185, 131) | Road: service | mapped road missing, 65 m in 2 places | OpenStreetMap way 605 of the extract, edited 2026-02-07 | Added from the map | Clear | High (mapped) |
| D071 | (262, 165) | Road: service | mapped road missing, 29 m in 2 places | OpenStreetMap way 865 of the extract, edited 2026-02-08 | Added from the map | Clear | High (mapped) |
| D072 | (271, 156) | Road: service | mapped road missing, 8 m | OpenStreetMap way 698 of the extract, edited 2026-02-07 | Added from the map | Clear | High (mapped) |
| D073 | (324, 270) | Road: service | mapped road missing, 15 m in 2 places | OpenStreetMap way 760 of the extract, edited 2021-02-28 | Added from the map | Clear | High (mapped) |
| D074 | (345, 254) | Road: service | mapped road missing, 38 m in 2 places | OpenStreetMap way 761 of the extract, edited 2021-06-30 | Added from the map | Clear | High (mapped) |
| D075 | (345, 170) | Road: service | mapped road missing, 36 m | OpenStreetMap way 565 of the extract, edited 2022-10-10 | Added from the map | Clear | High (mapped) |
| D076 | (386, 68) | Road: service | mapped road missing, 28 m | OpenStreetMap way 565 of the extract, edited 2022-10-10 | Added from the map | Clear | High (mapped) |
| D077 | (339, 141) | Road: service | mapped road missing, 6 m | OpenStreetMap way 624 of the extract, edited 2021-06-30 | Added from the map | Clear | High (mapped) |
| D078 | (53, -372) | Road: service | mapped road missing, 23 m | OpenStreetMap way 430 of the extract, edited 2024-06-28 | Added from the map | Clear | High (mapped) |
| D079 | (157, -442) | Road: service | mapped road missing, 70 m in 2 places | OpenStreetMap way 686 of the extract, edited 2024-06-28 | Added from the map | **Remains** | High (mapped) |
| D080 | (104, -452) | Road: service | mapped road missing, 8 m | OpenStreetMap way 727 of the extract, edited 2020-07-23 | Added from the map | Clear | High (mapped) |
| D081 | (-185, 45) | Road: founders-sw | mapped road missing, 120 m | OpenStreetMap way 21 of the extract, edited 2026-11-13 | Added from the map | Clear | High (mapped) |
| D082 | (-230, -46) | Road: founders-sw | mapped road missing, 57 m | OpenStreetMap way 21 of the extract, edited 2026-11-13 | Added from the map | Clear | High (mapped) |
| D083 | (-154, -275) | Road: george-eliot | mapped road missing, 82 m | OpenStreetMap way 377 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D084 | (-78, -333) | Road: george-eliot | mapped road missing, 125 m in 2 places | OpenStreetMap way 278 of the extract, edited 2023-12-17 | Added from the map | Clear | High (mapped) |
| D085 | (-144, -303) | Road: george-eliot | mapped road missing, 29 m | OpenStreetMap way 255 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D086 | (-134, -312) | Road: george-eliot | mapped road missing, 37 m | OpenStreetMap way 257 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D087 | (97, 228) | Road: pitches-drive | mapped road missing, 18 m | OpenStreetMap way 763 of the extract, edited 2021-07-02 | Added from the map | Clear | High (mapped) |
| D088 | (90, 218) | Road: pitches-drive | mapped road missing, 175 m | OpenStreetMap way 328 of the extract, edited 2021-06-30 | Added from the map | Clear | High (mapped) |
| D089 | (240, -432) | Road: estates-yard | mapped road missing, 6 m | OpenStreetMap way 904 of the extract, edited 2026-08-13 | Added from the map | **Remains** | High (mapped) |
| D090 | (46, -347) | Road: Egham Hill: driven line 4.8 m from the mapped road | road out of place, 27 m | OpenStreetMap way 28 of the extract, edited 2026-02-25 | Moved to its mapped line | Clear | High (mapped) |
| D091 | (172, -419) | Road: Egham Hill: driven line 4.9 m from the mapped road | road out of place, 11 m | OpenStreetMap way 28 of the extract, edited 2026-02-25 | Moved to its mapped line | Clear | High (mapped) |
| D092 | (-414, -2) | Road: Egham Hill: driven line 3.5 m from the mapped road | road out of place, 16 m | OpenStreetMap way 114 of the extract, edited 2025-01-04 | Moved to its mapped line | Clear | High (mapped) |
| D093 | (-380, -35) | Road: Egham Hill: driven line 4.1 m from the mapped road | road out of place, 50 m in 2 places | OpenStreetMap way 115 of the extract, edited 2025-01-04 | Moved to its mapped line | Clear | High (mapped) |
| D094 | (-422, -5) | Road: Egham Hill: driven line 3.8 m from the mapped road | road out of place, 24 m | OpenStreetMap way 434 of the extract, edited 2025-01-04 | Moved to its mapped line | Clear | High (mapped) |
| D095 | (-328, 178) | Road: Bakeham Lane: driven line 3.5 m from the mapped road | road out of place, 25 m in 2 places | OpenStreetMap way 223 of the extract, edited 2026-05-10 | Moved to its mapped line | Clear | High (mapped) |
| D096 | (-199, -263) | Road: Harvest Road: driven line 3.6 m from the mapped road | road out of place, 22 m in 2 places | OpenStreetMap way 279 of the extract, edited 2022-05-14 | Moved to its mapped line | Clear | High (mapped) |
| D097 | (-369, -241) | Road: South Road: driven line 3.2 m from the mapped road | road out of place, 25 m | OpenStreetMap way 3 of the extract, edited 2025-05-05 | Moved to its mapped line | Clear | High (mapped) |
| D098 | (-9, -360) | Road: Chestnut Drive: driven line 6.1 m from the mapped road | road out of place, 9 m | OpenStreetMap way 415 of the extract, edited 2023-12-17 | Moved to its mapped line | Clear | High (mapped) |
| D099 | (-354, -108) | Road: Highfield Road: driven line 5.9 m from the mapped road | road out of place, 10 m | OpenStreetMap way 2 of the extract, edited 2026-10-23 | Moved to its mapped line | Clear | High (mapped) |
| D100 | (-397, -73) | Road: Highfield Court: driven line 3.1 m from the mapped road | road out of place, 9 m | OpenStreetMap way 121 of the extract, edited 2026-10-09 | Moved to its mapped line | Clear | High (mapped) |
| D101 | (-260, -65) | Road: service: driven line 3.5 m from the mapped road | road out of place, 16 m | OpenStreetMap way 369 of the extract, edited 2026-03-02 | Moved to its mapped line | Clear | High (mapped) |
| D102 | (-321, -6) | Road: service: driven line 8.8 m from the mapped road | road out of place, 21 m | OpenStreetMap way 48 of the extract, edited 2026-02-25 | Moved to its mapped line | Clear | High (mapped) |
| D103 | (4, -109) | Road: service: driven line 4.5 m from the mapped road | road out of place, 33 m in 2 places | OpenStreetMap way 472 of the extract, edited 2026-03-02 | Moved to its mapped line | Clear | High (mapped) |
| D104 | (170, -216) | Road: service: driven line 5.2 m from the mapped road | road out of place, 9 m | OpenStreetMap way 656 of the extract, edited 2026-08-25 | Moved to its mapped line | Clear | High (mapped) |
| D105 | (181, -362) | Road: service: driven line 15.7 m from the mapped road | road out of place, 71 m in 3 places | OpenStreetMap way 554 of the extract, edited 2026-08-13 | Moved to its mapped line | Clear | High (mapped) |
| D106 | (181, -221) | Road: service: driven line 3.4 m from the mapped road | road out of place, 55 m in 2 places | OpenStreetMap way 555 of the extract, edited 2026-08-25 | Moved to its mapped line | Clear | High (mapped) |
| D107 | (186, -360) | Road: service: driven line 14.1 m from the mapped road | road out of place, 11 m | OpenStreetMap way 589 of the extract, edited 2026-08-13 | Moved to its mapped line | Clear | High (mapped) |
| D108 | (209, -412) | Road: service: driven line 3.2 m from the mapped road | road out of place, 14 m | OpenStreetMap way 572 of the extract, edited 2026-08-13 | Moved to its mapped line | Clear | High (mapped) |
| D109 | (176, -43) | Road: service: driven line 4.0 m from the mapped road | road out of place, 9 m | OpenStreetMap way 562 of the extract, edited 2026-05-06 | Moved to its mapped line | Clear | High (mapped) |
| D110 | (267, -41) | Road: service: driven line 4.1 m from the mapped road | road out of place, 8 m | OpenStreetMap way 558 of the extract, edited 2026-05-06 | Moved to its mapped line | Clear | High (mapped) |
| D111 | (242, -3) | Road: service: driven line 31.7 m from the mapped road | road out of place, 71 m | OpenStreetMap way 723 of the extract, edited 2026-03-27 | Moved to its mapped line | Clear | High (mapped) |
| D112 | (307, -74) | Road: service: driven line 3.8 m from the mapped road | road out of place, 14 m | OpenStreetMap way 634 of the extract, edited 2022-09-24 | Moved to its mapped line | Clear | High (mapped) |
| D113 | (334, 241) | Road: service: driven line 4.4 m from the mapped road | road out of place, 12 m | OpenStreetMap way 760 of the extract, edited 2021-02-28 | Moved to its mapped line | Clear | High (mapped) |
| D114 | (-232, -2) | Road: founders-sw: driven line 3.3 m from the mapped road | road out of place, 13 m | OpenStreetMap way 21 of the extract, edited 2026-11-13 | Moved to its mapped line | Clear | High (mapped) |
| D115 | (246, -100) | Road: north-of-hub: driven line 61.8 m from the mapped road | road out of place, 118 m | OpenStreetMap way 557 of the extract, edited 2022-09-24 | Moved to its mapped line | Clear | High (mapped) |
| D116 | (-25, -350) | Road: george-eliot: driven line 13.5 m from the mapped road | road out of place, 9 m | OpenStreetMap way 278 of the extract, edited 2023-12-17 | Moved to its mapped line | Clear | High (mapped) |
| D117 | (275, -346) | Road: modelled road 5 | road not on the map, 17 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D118 | (254, -348) | Road: modelled road 6 | road not on the map, 28 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D119 | (-243, -75) | Road: modelled road 11 | road not on the map, 11 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D120 | (186, -199) | Road: modelled road 13 | road not on the map, 26 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D121 | (-114, 228) | Road: modelled road 16 | road not on the map, 17 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D122 | (314, 264) | Road: modelled road 16 | road not on the map, 13 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D123 | (-13, -330) | Road: modelled road 19 | road not on the map, 12 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D124 | (220, -437) | Road: modelled road 28 | road not on the map, 18 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D125 | (-112, -223) | Road: modelled road 32 | road not on the map, 8 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D126 | (154, 144) | Road: modelled road 34 | road not on the map, 55 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D127 | (129, -268) | Road: modelled road 35 | road not on the map, 10 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D128 | (-175, -241) | Road: modelled road 37 | road not on the map, 16 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D129 | (-217, -224) | Road: modelled road 39 | road not on the map, 11 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D130 | (135, -423) | Road: modelled road 42 | road not on the map, 42 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D131 | (186, -397) | Road: modelled road 46 | road not on the map, 23 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D132 | (193, -409) | Road: modelled road 47 | road not on the map, 8 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D133 | (187, -415) | Road: modelled road 48 | road not on the map, 14 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D134 | (-412, -55) | Road: modelled road 49 | road not on the map, 8 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D135 | (85, -323) | Road: modelled road 53 | road not on the map, 15 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D136 | (-49, -158) | Road: modelled road 53 | road not on the map, 18 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D137 | (252, 152) | Road: modelled road 65 | road not on the map, 9 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D138 | (-300, -116) | Road: modelled road 74 | road not on the map, 14 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D139 | (310, -31) | Road: modelled road 76 | road not on the map, 8 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D140 | (278, -378) | Road: modelled road 80 | road not on the map, 19 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D141 | (-264, -35) | Road: modelled road 84 | road not on the map, 27 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D142 | (-205, 37) | Road: modelled road 84 | road not on the map, 45 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D143 | (-80, -143) | Road: modelled road 87 | road not on the map, 37 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D144 | (160, -425) | Road: modelled road 89 | road not on the map, 15 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D145 | (-184, -105) | Road: modelled road 94 | road not on the map, 82 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D146 | (14, -325) | Road: modelled road 96 | road not on the map, 33 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D147 | (171, -98) | Road: modelled road 102 | road not on the map, 9 m | no mapped road within 5 m | Removed | Clear | High (mapped) |
| D148 | (-385, -23) | Road rule: Egham Hill | one-way rule missing | OpenStreetMap way 114 of the extract, edited 2025-01-04 | One-way direction taken from the map | Clear | High (mapped) |
| D149 | (-378, -36) | Road rule: Egham Hill | one-way rule missing | OpenStreetMap way 115 of the extract, edited 2025-01-04 | One-way direction taken from the map | Clear | High (mapped) |
| D150 | (-423, -4) | Road rule: Egham Hill | one-way rule missing | OpenStreetMap way 434 of the extract, edited 2025-01-04 | One-way direction taken from the map | Clear | High (mapped) |
| D151 | (-257, 228) | Road rule: Prune Hill | one-way rule missing | OpenStreetMap way 12 of the extract, edited 2018-11-05 | One-way direction taken from the map | Clear | High (mapped) |
| D152 | (-179, -187) | Road rule: Harvest Road | one-way rule missing | OpenStreetMap way 275 of the extract, edited 2026-02-08 | One-way direction taken from the map | Clear | High (mapped) |
| D153 | (-188, -183) | Road rule: Harvest Road | one-way rule missing | OpenStreetMap way 276 of the extract, edited 2026-02-25 | One-way direction taken from the map | Clear | High (mapped) |
| D154 | (-201, -275) | Road rule: Harvest Road | one-way rule missing | OpenStreetMap way 279 of the extract, edited 2022-05-14 | One-way direction taken from the map | Clear | High (mapped) |
| D155 | (-377, -106) | Road rule: Highfield Road | one-way rule missing | OpenStreetMap way 2 of the extract, edited 2026-10-23 | One-way direction taken from the map | Clear | High (mapped) |
| D156 | (-255, -222) | Road rule: service | one-way rule missing | OpenStreetMap way 320 of the extract, edited 2026-10-09 | One-way direction taken from the map | Clear | High (mapped) |
| D157 | (-272, -224) | Road rule: service | one-way rule missing | OpenStreetMap way 321 of the extract, edited 2026-10-09 | One-way direction taken from the map | Clear | High (mapped) |
| D158 | (-336, -7) | Road rule: service | one-way rule missing | OpenStreetMap way 51 of the extract, edited 2026-02-25 | One-way direction taken from the map | Clear | High (mapped) |
| D159 | (-147, -142) | Road rule: service | one-way rule missing | OpenStreetMap way 467 of the extract, edited 2026-03-02 | One-way direction taken from the map | Clear | High (mapped) |
| D160 | (264, -391) | Road rule: service | one-way rule missing | OpenStreetMap way 854 of the extract, edited 2026-08-13 | One-way direction taken from the map | Clear | High (mapped) |
| D161 | (247, -392) | Road rule: service | one-way rule missing | OpenStreetMap way 855 of the extract, edited 2026-08-13 | One-way direction taken from the map | Clear | High (mapped) |
| D162 | (190, -32) | Road rule: service | one-way rule missing | OpenStreetMap way 718 of the extract, edited 2026-10-09 | One-way direction taken from the map | Clear | High (mapped) |
| D163 | (352, 232) | Road rule: service | one-way rule missing | OpenStreetMap way 761 of the extract, edited 2021-06-30 | One-way direction taken from the map | Clear | High (mapped) |
| D164 | (-70, -340) | Road rule: george-eliot | one-way rule missing | OpenStreetMap way 278 of the extract, edited 2023-12-17 | One-way direction taken from the map | Clear | High (mapped) |
| D165 | (-74, -158) | Footpath: footway | mapped path missing, 129 m | OpenStreetMap way 0 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D166 | (6, -236) | Footpath: footway | mapped path missing, 67 m | OpenStreetMap way 0 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D167 | (54, -296) | Footpath: footway | mapped path missing, 54 m | OpenStreetMap way 0 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D168 | (2, 84) | Footpath: footway | mapped path missing, 46 m | OpenStreetMap way 1 of the extract, edited 2026-07-06 | Added from the map | Clear | High (mapped) |
| D169 | (-390, -128) | Footpath: footway | mapped path missing, 28 m in 2 places | OpenStreetMap way 9 of the extract, edited 2026-11-11 | Added from the map | Clear | High (mapped) |
| D170 | (-4, 129) | Footpath: footway | mapped path missing, 28 m | OpenStreetMap way 10 of the extract, edited 2020-11-17 | Added from the map | Clear | High (mapped) |
| D171 | (-76, 84) | Footpath: path | mapped path missing, 61 m | OpenStreetMap way 11 of the extract, edited 2026-07-06 | Added from the map | Clear | High (mapped) |
| D172 | (44, -152) | Footpath: pedestrian | mapped path missing, 86 m | OpenStreetMap way 13 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D173 | (37, -64) | Footpath: footway | mapped path missing, 56 m | OpenStreetMap way 17 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D174 | (121, -61) | Footpath: footway | mapped path missing, 110 m | OpenStreetMap way 17 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D175 | (-242, -143) | Footpath: steps | mapped path missing, 35 m | OpenStreetMap way 25 of the extract, edited 2016-03-29 | Added from the map | Clear | High (mapped) |
| D176 | (-230, -97) | Footpath: footway | mapped path missing, 50 m | OpenStreetMap way 27 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D177 | (-266, -146) | Footpath: steps | mapped path missing, 31 m | OpenStreetMap way 30 of the extract, edited 2026-07-10 | Added from the map | Clear | High (mapped) |
| D178 | (36, -239) | Footpath: footway | mapped path missing, 24 m | OpenStreetMap way 34 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D179 | (73, -294) | Footpath: footway | mapped path missing, 17 m | OpenStreetMap way 35 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D180 | (-69, -16) | Footpath: footway | mapped path missing, 35 m in 2 places | OpenStreetMap way 37 of the extract, edited 2026-11-08 | Added from the map | Clear | High (mapped) |
| D181 | (-130, -81) | Footpath: footway | mapped path missing, 35 m | OpenStreetMap way 38 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D182 | (26, 4) | Footpath: footway | mapped path missing, 81 m | OpenStreetMap way 41 of the extract, edited 2021-06-23 | Added from the map | Clear | High (mapped) |
| D183 | (-31, 12) | Footpath: footway | mapped path missing, 15 m | OpenStreetMap way 42 of the extract, edited 2026-11-13 | Added from the map | Clear | High (mapped) |
| D184 | (-249, -35) | Footpath: footway | mapped path missing, 24 m in 2 places | OpenStreetMap way 45 of the extract, edited 2026-07-29 | Added from the map | Clear | High (mapped) |
| D185 | (-254, 88) | Footpath: pedestrian | mapped path missing, 48 m | OpenStreetMap way 52 of the extract, edited 2026-04-06 | Added from the map | Clear | High (mapped) |
| D186 | (-333, 74) | Footpath: pedestrian | mapped path missing, 85 m | OpenStreetMap way 52 of the extract, edited 2026-04-06 | Added from the map | Clear | High (mapped) |
| D187 | (45, -178) | Footpath: footway | mapped path missing, 75 m in 2 places | OpenStreetMap way 60 of the extract, edited 2022-07-18 | Added from the map | Clear | High (mapped) |
| D188 | (8, -202) | Footpath: footway | mapped path missing, 28 m | OpenStreetMap way 76 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D189 | (99, -122) | Footpath: footway | mapped path missing, 75 m | OpenStreetMap way 78 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D190 | (85, -208) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 80 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D191 | (89, -284) | Footpath: footway | mapped path missing, 59 m | OpenStreetMap way 81 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D192 | (-218, 61) | Footpath: footway | mapped path missing, 41 m | OpenStreetMap way 82 of the extract, edited 2022-05-14 | Added from the map | Clear | High (mapped) |
| D193 | (-232, -126) | Footpath: steps | mapped path missing, 12 m | OpenStreetMap way 89 of the extract, edited 2026-07-10 | Added from the map | Clear | High (mapped) |
| D194 | (-320, 109) | Footpath: steps | mapped path missing, 10 m | OpenStreetMap way 90 of the extract, edited 2022-05-14 | Added from the map | Clear | High (mapped) |
| D195 | (57, -248) | Footpath: footway | mapped path missing, 42 m | OpenStreetMap way 102 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D196 | (20, -164) | Footpath: footway | mapped path missing, 30 m | OpenStreetMap way 105 of the extract, edited 2012-03-25 | Added from the map | Clear | High (mapped) |
| D197 | (-135, 7) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 108 of the extract, edited 2014-02-02 | Added from the map | Clear | High (mapped) |
| D198 | (-141, 33) | Footpath: footway | mapped path missing, 34 m | OpenStreetMap way 109 of the extract, edited 2026-11-08 | Added from the map | Clear | High (mapped) |
| D199 | (-112, 4) | Footpath: footway | mapped path missing, 34 m | OpenStreetMap way 110 of the extract, edited 2026-11-16 | Added from the map | Clear | High (mapped) |
| D200 | (66, -318) | Footpath: steps | mapped path missing, 9 m | OpenStreetMap way 112 of the extract, edited 2021-02-27 | Added from the map | Clear | High (mapped) |
| D201 | (-216, -104) | Footpath: footway | mapped path missing, 49 m | OpenStreetMap way 117 of the extract, edited 2026-07-10 | Added from the map | Clear | High (mapped) |
| D202 | (17, -192) | Footpath: footway | mapped path missing, 8 m | OpenStreetMap way 118 of the extract, edited 2012-10-18 | Added from the map | Clear | High (mapped) |
| D203 | (-327, 134) | Footpath: footway | mapped path missing, 43 m | OpenStreetMap way 126 of the extract, edited 2026-04-06 | Added from the map | Clear | High (mapped) |
| D204 | (42, 45) | Footpath: footway | mapped path missing, 82 m | OpenStreetMap way 127 of the extract, edited 2021-06-23 | Added from the map | Clear | High (mapped) |
| D205 | (69, -12) | Footpath: footway | mapped path missing, 28 m | OpenStreetMap way 127 of the extract, edited 2021-06-23 | Added from the map | Clear | High (mapped) |
| D206 | (-159, -44) | Footpath: footway | mapped path missing, 33 m | OpenStreetMap way 136 of the extract, edited 2014-02-06 | Added from the map | Clear | High (mapped) |
| D207 | (-189, -15) | Footpath: footway | mapped path missing, 35 m | OpenStreetMap way 137 of the extract, edited 2014-02-02 | Added from the map | Clear | High (mapped) |
| D208 | (-165, -20) | Footpath: footway | mapped path missing, 19 m | OpenStreetMap way 138 of the extract, edited 2014-02-02 | Added from the map | Clear | High (mapped) |
| D209 | (-138, 0) | Footpath: steps | mapped path missing, 8 m | OpenStreetMap way 141 of the extract, edited 2014-02-02 | Added from the map | Clear | High (mapped) |
| D210 | (-145, 7) | Footpath: steps | mapped path missing, 8 m | OpenStreetMap way 142 of the extract, edited 2014-02-02 | Added from the map | Clear | High (mapped) |
| D211 | (-138, 10) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 143 of the extract, edited 2014-02-02 | Added from the map | Clear | High (mapped) |
| D212 | (-131, 14) | Footpath: footway | mapped path missing, 8 m | OpenStreetMap way 144 of the extract, edited 2015-02-17 | Added from the map | Clear | High (mapped) |
| D213 | (-116, 30) | Footpath: pedestrian | mapped path missing, 24 m | OpenStreetMap way 145 of the extract, edited 2026-11-16 | Added from the map | Clear | High (mapped) |
| D214 | (-184, -40) | Footpath: footway | mapped path missing, 23 m | OpenStreetMap way 151 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D215 | (-161, -19) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 152 of the extract, edited 2014-02-02 | Added from the map | Clear | High (mapped) |
| D216 | (45, 19) | Footpath: footway | mapped path missing, 20 m | OpenStreetMap way 155 of the extract, edited 2022-01-16 | Added from the map | Clear | High (mapped) |
| D217 | (-90, 128) | Footpath: footway | mapped path missing, 50 m in 2 places | OpenStreetMap way 157 of the extract, edited 2022-01-16 | Added from the map | Clear | High (mapped) |
| D218 | (-39, -195) | Footpath: footway | mapped path missing, 8 m | OpenStreetMap way 175 of the extract, edited 2014-05-23 | Added from the map | Clear | High (mapped) |
| D219 | (-59, -176) | Footpath: footway | mapped path missing, 18 m | OpenStreetMap way 178 of the extract, edited 2014-05-23 | Added from the map | Clear | High (mapped) |
| D220 | (-343, -192) | Footpath: footway | mapped path missing, 105 m in 2 places | OpenStreetMap way 182 of the extract, edited 2014-10-09 | Added from the map | Clear | High (mapped) |
| D221 | (-428, -13) | Footpath: cycleway | mapped path missing, 26 m | OpenStreetMap way 189 of the extract, edited 2025-01-04 | Added from the map | Clear | High (mapped) |
| D222 | (-257, -131) | Footpath: footway | mapped path missing, 12 m | OpenStreetMap way 194 of the extract, edited 2016-03-29 | Added from the map | Clear | High (mapped) |
| D223 | (-262, -106) | Footpath: cycleway | mapped path missing, 14 m | OpenStreetMap way 195 of the extract, edited 2021-03-02 | Added from the map | Clear | High (mapped) |
| D224 | (-381, -39) | Footpath: cycleway | mapped path missing, 83 m | OpenStreetMap way 196 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D225 | (-177, -185) | Footpath: cycleway | mapped path missing, 15 m | OpenStreetMap way 198 of the extract, edited 2025-12-04 | Added from the map | Clear | High (mapped) |
| D226 | (-153, -202) | Footpath: cycleway | mapped path missing, 46 m | OpenStreetMap way 200 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D227 | (-180, -191) | Footpath: cycleway | mapped path missing, 19 m | OpenStreetMap way 202 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D228 | (-72, -276) | Footpath: cycleway | mapped path missing, 129 m | OpenStreetMap way 203 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D229 | (-5, -333) | Footpath: cycleway | mapped path missing, 9 m | OpenStreetMap way 204 of the extract, edited 2025-12-04 | Added from the map | Clear | High (mapped) |
| D230 | (11, -339) | Footpath: cycleway | mapped path missing, 26 m | OpenStreetMap way 205 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D231 | (125, -466) | Footpath: footway | mapped path missing, 19 m in 2 places | OpenStreetMap way 219 of the extract, edited 2024-06-28 | Added from the map | Clear | High (mapped) |
| D232 | (-111, -100) | Footpath: pedestrian | mapped path missing, 13 m | OpenStreetMap way 226 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D233 | (-104, -92) | Footpath: pedestrian | mapped path missing, 8 m | OpenStreetMap way 237 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D234 | (-74, -32) | Footpath: pedestrian | mapped path missing, 26 m in 2 places | OpenStreetMap way 244 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D235 | (-133, -233) | Footpath: footway | mapped path missing, 48 m in 2 places | OpenStreetMap way 251 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D236 | (-145, -238) | Footpath: footway | mapped path missing, 25 m | OpenStreetMap way 252 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D237 | (-150, -252) | Footpath: footway | mapped path missing, 16 m | OpenStreetMap way 253 of the extract, edited 2017-12-18 | Added from the map | Clear | High (mapped) |
| D238 | (-152, -214) | Footpath: footway | mapped path missing, 37 m in 2 places | OpenStreetMap way 256 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D239 | (-163, -291) | Footpath: footway | mapped path missing, 10 m | OpenStreetMap way 258 of the extract, edited 2018-02-03 | Added from the map | Clear | High (mapped) |
| D240 | (-174, -290) | Footpath: footway | mapped path missing, 13 m | OpenStreetMap way 259 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D241 | (-174, -315) | Footpath: footway | mapped path missing, 65 m in 2 places | OpenStreetMap way 260 of the extract, edited 2025-10-22 | Added from the map | Clear | High (mapped) |
| D242 | (-69, -298) | Footpath: footway | mapped path missing, 19 m | OpenStreetMap way 261 of the extract, edited 2023-10-08 | Added from the map | Clear | High (mapped) |
| D243 | (-81, -279) | Footpath: footway | mapped path missing, 64 m | OpenStreetMap way 262 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D244 | (-70, -318) | Footpath: footway | mapped path missing, 93 m | OpenStreetMap way 263 of the extract, edited 2023-12-17 | Added from the map | Clear | High (mapped) |
| D245 | (-17, -57) | Footpath: footway | mapped path missing, 44 m | OpenStreetMap way 265 of the extract, edited 2020-11-27 | Added from the map | Clear | High (mapped) |
| D246 | (5, -80) | Footpath: footway | mapped path missing, 23 m | OpenStreetMap way 266 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D247 | (17, -132) | Footpath: footway | mapped path missing, 28 m | OpenStreetMap way 267 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D248 | (-444, -11) | Footpath: footway | mapped path missing, 14 m | OpenStreetMap way 271 of the extract, edited 2025-12-04 | Added from the map | Clear | High (mapped) |
| D249 | (-269, -116) | Footpath: cycleway | mapped path missing, 191 m | OpenStreetMap way 280 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D250 | (-363, -32) | Footpath: cycleway | mapped path missing, 61 m | OpenStreetMap way 281 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D251 | (-303, -76) | Footpath: cycleway | mapped path missing, 89 m | OpenStreetMap way 282 of the extract, edited 2021-03-02 | Added from the map | Clear | High (mapped) |
| D252 | (-405, -1) | Footpath: cycleway | mapped path missing, 45 m | OpenStreetMap way 283 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D253 | (-147, -190) | Footpath: cycleway | mapped path missing, 37 m in 2 places | OpenStreetMap way 285 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D254 | (-194, -154) | Footpath: cycleway | mapped path missing, 76 m | OpenStreetMap way 286 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D255 | (-50, -278) | Footpath: cycleway | mapped path missing, 64 m in 3 places | OpenStreetMap way 288 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D256 | (-19, -320) | Footpath: cycleway | mapped path missing, 8 m | OpenStreetMap way 289 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D257 | (120, -390) | Footpath: cycleway | mapped path missing, 100 m | OpenStreetMap way 291 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D258 | (-126, -227) | Footpath: cycleway | mapped path missing, 19 m | OpenStreetMap way 295 of the extract, edited 2021-03-02 | Added from the map | Clear | High (mapped) |
| D259 | (11, -327) | Footpath: cycleway | mapped path missing, 8 m | OpenStreetMap way 296 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D260 | (-123, -275) | Footpath: footway | mapped path missing, 42 m | OpenStreetMap way 297 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D261 | (-127, -188) | Footpath: footway | mapped path missing, 31 m | OpenStreetMap way 298 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D262 | (-289, -145) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 299 of the extract, edited 2026-07-10 | Added from the map | Clear | High (mapped) |
| D263 | (-6, -29) | Footpath: path | mapped path missing, 85 m in 2 places | OpenStreetMap way 300 of the extract, edited 2022-01-16 | Added from the map | Clear | High (mapped) |
| D264 | (-141, -244) | Footpath: footway | mapped path missing, 30 m | OpenStreetMap way 303 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D265 | (-28, -176) | Footpath: footway | mapped path missing, 72 m | OpenStreetMap way 304 of the extract, edited 2026-03-31 | Added from the map | Clear | High (mapped) |
| D266 | (38, -258) | Footpath: footway | mapped path missing, 133 m | OpenStreetMap way 304 of the extract, edited 2026-03-31 | Added from the map | Clear | High (mapped) |
| D267 | (-1, 102) | Footpath: footway | mapped path missing, 62 m | OpenStreetMap way 306 of the extract, edited 2026-07-06 | Added from the map | Clear | High (mapped) |
| D268 | (-90, 142) | Footpath: footway | mapped path missing, 117 m in 2 places | OpenStreetMap way 306 of the extract, edited 2026-07-06 | Added from the map | Clear | High (mapped) |
| D269 | (-160, 145) | Footpath: footway | mapped path missing, 50 m | OpenStreetMap way 308 of the extract, edited 2026-04-06 | Added from the map | Clear | High (mapped) |
| D270 | (-1, 161) | Footpath: footway | mapped path missing, 72 m | OpenStreetMap way 309 of the extract, edited 2020-12-11 | Added from the map | Clear | High (mapped) |
| D271 | (-166, 160) | Footpath: footway | mapped path missing, 330 m | OpenStreetMap way 313 of the extract, edited 2026-04-06 | Added from the map | Clear | High (mapped) |
| D272 | (-122, -81) | Footpath: pedestrian | mapped path missing, 21 m | OpenStreetMap way 314 of the extract, edited 2026-02-25 | Added from the map | Clear | High (mapped) |
| D273 | (90, 131) | Footpath: footway | mapped path missing, 162 m | OpenStreetMap way 329 of the extract, edited 2021-01-17 | Added from the map | Clear | High (mapped) |
| D274 | (-17, 12) | Footpath: footway | mapped path missing, 8 m | OpenStreetMap way 330 of the extract, edited 2020-11-27 | Added from the map | Clear | High (mapped) |
| D275 | (-10, 46) | Footpath: footway | mapped path missing, 58 m in 2 places | OpenStreetMap way 331 of the extract, edited 2026-07-06 | Added from the map | Clear | High (mapped) |
| D276 | (-28, 74) | Footpath: footway | mapped path missing, 32 m | OpenStreetMap way 332 of the extract, edited 2020-11-27 | Added from the map | Clear | High (mapped) |
| D277 | (-251, -49) | Footpath: footway | mapped path missing, 109 m in 5 places | OpenStreetMap way 335 of the extract, edited 2026-07-29 | Added from the map | Clear | High (mapped) |
| D278 | (-260, -22) | Footpath: footway | mapped path missing, 50 m | OpenStreetMap way 336 of the extract, edited 2026-11-08 | Added from the map | Clear | High (mapped) |
| D279 | (-96, 58) | Footpath: pedestrian | mapped path missing, 104 m | OpenStreetMap way 341 of the extract, edited 2026-11-13 | Added from the map | Clear | High (mapped) |
| D280 | (-139, 90) | Footpath: pedestrian | mapped path missing, 10 m | OpenStreetMap way 348 of the extract, edited 2026-11-13 | Added from the map | Clear | High (mapped) |
| D281 | (-128, -130) | Footpath: footway | mapped path missing, 17 m | OpenStreetMap way 349 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D282 | (28, -283) | Footpath: footway | mapped path missing, 29 m | OpenStreetMap way 351 of the extract, edited 2022-07-18 | Added from the map | Clear | High (mapped) |
| D283 | (67, -104) | Footpath: footway | mapped path missing, 36 m | OpenStreetMap way 352 of the extract, edited 2026-03-03 | Added from the map | Clear | High (mapped) |
| D284 | (33, -115) | Footpath: pedestrian | mapped path missing, 31 m in 2 places | OpenStreetMap way 353 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D285 | (-12, -124) | Footpath: footway | mapped path missing, 83 m | OpenStreetMap way 356 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D286 | (72, -248) | Footpath: footway | mapped path missing, 10 m | OpenStreetMap way 359 of the extract, edited 2021-02-27 | Added from the map | Clear | High (mapped) |
| D287 | (0, 198) | Footpath: footway | mapped path missing, 11 m | OpenStreetMap way 361 of the extract, edited 2021-06-09 | Added from the map | Clear | High (mapped) |
| D288 | (95, 39) | Footpath: footway | mapped path missing, 87 m in 2 places | OpenStreetMap way 365 of the extract, edited 2022-01-16 | Added from the map | Clear | High (mapped) |
| D289 | (-169, -264) | Footpath: footway | mapped path missing, 10 m | OpenStreetMap way 374 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D290 | (-161, -251) | Footpath: footway | mapped path missing, 17 m | OpenStreetMap way 375 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D291 | (-125, -262) | Footpath: footway | mapped path missing, 15 m | OpenStreetMap way 376 of the extract, edited 2021-11-14 | Added from the map | Clear | High (mapped) |
| D292 | (44, -161) | Footpath: steps | mapped path missing, 23 m | OpenStreetMap way 390 of the extract, edited 2022-07-18 | Added from the map | Clear | High (mapped) |
| D293 | (-106, -159) | Footpath: footway | mapped path missing, 29 m | OpenStreetMap way 391 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D294 | (-74, -350) | Footpath: footway | mapped path missing, 20 m | OpenStreetMap way 414 of the extract, edited 2023-12-17 | Added from the map | Clear | High (mapped) |
| D295 | (-66, -111) | Footpath: pedestrian | mapped path missing, 51 m | OpenStreetMap way 505 of the extract, edited 2026-03-31 | Added from the map | Clear | High (mapped) |
| D296 | (-110, -114) | Footpath: footway | mapped path missing, 24 m | OpenStreetMap way 514 of the extract, edited 2026-03-31 | Added from the map | Clear | High (mapped) |
| D297 | (-139, 151) | Footpath: footway | mapped path missing, 36 m | OpenStreetMap way 517 of the extract, edited 2026-04-06 | Added from the map | Clear | High (mapped) |
| D298 | (-189, 142) | Footpath: footway | mapped path missing, 82 m | OpenStreetMap way 518 of the extract, edited 2026-04-06 | Added from the map | Clear | High (mapped) |
| D299 | (-93, 114) | Footpath: footway | mapped path missing, 17 m | OpenStreetMap way 523 of the extract, edited 2026-07-06 | Added from the map | Clear | High (mapped) |
| D300 | (216, -20) | Footpath: footway | mapped path missing, 10 m | OpenStreetMap way 559 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D301 | (212, -156) | Footpath: footway | mapped path missing, 51 m in 2 places | OpenStreetMap way 574 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D302 | (294, 8) | Footpath: footway | mapped path missing, 60 m in 2 places | OpenStreetMap way 575 of the extract, edited 2021-06-30 | Added from the map | Clear | High (mapped) |
| D303 | (208, -66) | Footpath: footway | mapped path missing, 35 m | OpenStreetMap way 577 of the extract, edited 2022-08-20 | Added from the map | Clear | High (mapped) |
| D304 | (318, -118) | Footpath: footway | mapped path missing, 23 m in 2 places | OpenStreetMap way 582 of the extract, edited 2014-06-11 | Added from the map | Clear | High (mapped) |
| D305 | (301, -157) | Footpath: footway | mapped path missing, 53 m in 2 places | OpenStreetMap way 583 of the extract, edited 2022-09-24 | Added from the map | Clear | High (mapped) |
| D306 | (145, -438) | Footpath: footway | mapped path missing, 10 m | OpenStreetMap way 586 of the extract, edited 2024-06-28 | Added from the map | Clear | High (mapped) |
| D307 | (135, -432) | Footpath: footway | mapped path missing, 30 m in 2 places | OpenStreetMap way 587 of the extract, edited 2024-06-28 | Added from the map | Clear | High (mapped) |
| D308 | (324, -117) | Footpath: footway | mapped path missing, 12 m | OpenStreetMap way 595 of the extract, edited 2014-02-06 | Added from the map | Clear | High (mapped) |
| D309 | (110, -252) | Footpath: footway | mapped path missing, 47 m in 3 places | OpenStreetMap way 596 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D310 | (155, -208) | Footpath: steps | mapped path missing, 8 m | OpenStreetMap way 597 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D311 | (119, -245) | Footpath: footway | mapped path missing, 16 m | OpenStreetMap way 598 of the extract, edited 2026-03-02 | Added from the map | Clear | High (mapped) |
| D312 | (86, -191) | Footpath: footway | mapped path missing, 35 m | OpenStreetMap way 599 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D313 | (119, -275) | Footpath: steps | mapped path missing, 11 m | OpenStreetMap way 600 of the extract, edited 2011-11-18 | Added from the map | Clear | High (mapped) |
| D314 | (284, -158) | Footpath: footway | mapped path missing, 122 m | OpenStreetMap way 603 of the extract, edited 2022-10-14 | Added from the map | Clear | High (mapped) |
| D315 | (221, 176) | Footpath: footway | mapped path missing, 16 m | OpenStreetMap way 606 of the extract, edited 2026-02-07 | Added from the map | Clear | High (mapped) |
| D316 | (193, 175) | Footpath: footway | mapped path missing, 22 m | OpenStreetMap way 608 of the extract, edited 2026-02-07 | Added from the map | Clear | High (mapped) |
| D317 | (148, 108) | Footpath: footway | mapped path missing, 10 m | OpenStreetMap way 610 of the extract, edited 2026-02-07 | Added from the map | Clear | High (mapped) |
| D318 | (187, 186) | Footpath: footway | mapped path missing, 45 m in 3 places | OpenStreetMap way 610 of the extract, edited 2026-02-07 | Added from the map | Clear | High (mapped) |
| D319 | (138, 40) | Footpath: footway | mapped path missing, 53 m | OpenStreetMap way 611 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D320 | (148, -33) | Footpath: footway | mapped path missing, 128 m in 3 places | OpenStreetMap way 611 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D321 | (192, -215) | Footpath: footway | mapped path missing, 21 m in 2 places | OpenStreetMap way 611 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D322 | (138, -274) | Footpath: footway | mapped path missing, 74 m in 2 places | OpenStreetMap way 611 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D323 | (248, -45) | Footpath: footway | mapped path missing, 104 m in 2 places | OpenStreetMap way 616 of the extract, edited 2026-05-06 | Added from the map | Clear | High (mapped) |
| D324 | (303, -78) | Footpath: footway | mapped path missing, 21 m | OpenStreetMap way 616 of the extract, edited 2026-05-06 | Added from the map | Clear | High (mapped) |
| D325 | (240, -71) | Footpath: footway | mapped path missing, 69 m | OpenStreetMap way 618 of the extract, edited 2021-03-12 | Added from the map | Clear | High (mapped) |
| D326 | (189, -71) | Footpath: footway | mapped path missing, 17 m | OpenStreetMap way 633 of the extract, edited 2021-03-12 | Added from the map | Clear | High (mapped) |
| D327 | (88, -222) | Footpath: footway | mapped path missing, 29 m | OpenStreetMap way 635 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D328 | (152, 12) | Footpath: footway | mapped path missing, 25 m | OpenStreetMap way 637 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D329 | (126, -326) | Footpath: footway | mapped path missing, 19 m | OpenStreetMap way 639 of the extract, edited 2026-09-11 | Added from the map | Clear | High (mapped) |
| D330 | (115, -267) | Footpath: footway | mapped path missing, 26 m | OpenStreetMap way 647 of the extract, edited 2021-02-27 | Added from the map | Clear | High (mapped) |
| D331 | (235, 41) | Footpath: footway | mapped path missing, 110 m | OpenStreetMap way 658 of the extract, edited 2023-07-07 | Added from the map | Clear | High (mapped) |
| D332 | (232, 31) | Footpath: footway | mapped path missing, 41 m | OpenStreetMap way 659 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D333 | (180, 16) | Footpath: footway | mapped path missing, 17 m | OpenStreetMap way 660 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D334 | (205, 22) | Footpath: footway | mapped path missing, 13 m | OpenStreetMap way 661 of the extract, edited 2013-03-06 | Added from the map | Clear | High (mapped) |
| D335 | (121, -208) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 664 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D336 | (97, -208) | Footpath: steps | mapped path missing, 17 m | OpenStreetMap way 668 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D337 | (165, -155) | Footpath: footway | mapped path missing, 13 m | OpenStreetMap way 670 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D338 | (278, -70) | Footpath: footway | mapped path missing, 54 m | OpenStreetMap way 685 of the extract, edited 2021-02-28 | Added from the map | Clear | High (mapped) |
| D339 | (229, -451) | Footpath: cycleway | mapped path missing, 24 m | OpenStreetMap way 691 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D340 | (138, -387) | Footpath: cycleway | mapped path missing, 106 m | OpenStreetMap way 692 of the extract, edited 2019-05-18 | Added from the map | Clear | High (mapped) |
| D341 | (411, 5) | Footpath: footway | mapped path missing, 33 m | OpenStreetMap way 696 of the extract, edited 2021-06-30 | Added from the map | Clear | High (mapped) |
| D342 | (209, -132) | Footpath: footway | mapped path missing, 58 m in 2 places | OpenStreetMap way 700 of the extract, edited 2022-09-24 | Added from the map | Clear | High (mapped) |
| D343 | (259, -115) | Footpath: footway | mapped path missing, 28 m | OpenStreetMap way 702 of the extract, edited 2018-07-03 | Added from the map | Clear | High (mapped) |
| D344 | (222, -133) | Footpath: footway | mapped path missing, 8 m | OpenStreetMap way 703 of the extract, edited 2018-07-03 | Added from the map | Clear | High (mapped) |
| D345 | (219, -152) | Footpath: footway | mapped path missing, 12 m | OpenStreetMap way 705 of the extract, edited 2022-09-24 | Added from the map | Clear | High (mapped) |
| D346 | (217, -455) | Footpath: footway | mapped path missing, 33 m | OpenStreetMap way 710 of the extract, edited 2023-06-19 | Added from the map | Clear | High (mapped) |
| D347 | (116, 57) | Footpath: footway | mapped path missing, 143 m in 3 places | OpenStreetMap way 713 of the extract, edited 2026-02-07 | Added from the map | Clear | High (mapped) |
| D348 | (140, 171) | Footpath: steps | mapped path missing, 15 m | OpenStreetMap way 719 of the extract, edited 2020-12-11 | Added from the map | Clear | High (mapped) |
| D349 | (150, 175) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 720 of the extract, edited 2020-12-11 | Added from the map | Clear | High (mapped) |
| D350 | (221, -22) | Footpath: footway | mapped path missing, 30 m | OpenStreetMap way 721 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D351 | (272, -177) | Footpath: footway | mapped path missing, 37 m | OpenStreetMap way 726 of the extract, edited 2020-07-23 | Added from the map | Clear | High (mapped) |
| D352 | (288, 8) | Footpath: footway | mapped path missing, 25 m | OpenStreetMap way 737 of the extract, edited 2020-12-11 | Added from the map | Clear | High (mapped) |
| D353 | (171, -146) | Footpath: footway | mapped path missing, 27 m | OpenStreetMap way 738 of the extract, edited 2020-11-27 | Added from the map | Clear | High (mapped) |
| D354 | (153, -148) | Footpath: steps | mapped path missing, 12 m | OpenStreetMap way 739 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D355 | (292, 31) | Footpath: footway | mapped path missing, 21 m | OpenStreetMap way 740 of the extract, edited 2026-03-06 | Added from the map | Clear | High (mapped) |
| D356 | (267, -214) | Footpath: footway | mapped path missing, 43 m | OpenStreetMap way 747 of the extract, edited 2020-12-11 | Added from the map | Clear | High (mapped) |
| D357 | (97, -134) | Footpath: footway | mapped path missing, 25 m | OpenStreetMap way 756 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D358 | (610, 199) | Footpath: footway | mapped path missing, 50 m | OpenStreetMap way 758 of the extract, edited 2022-08-20 | Added from the map | Clear | High (mapped) |
| D359 | (280, -29) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 773 of the extract, edited 2021-06-23 | Added from the map | Clear | High (mapped) |
| D360 | (282, -233) | Footpath: footway | mapped path missing, 203 m | OpenStreetMap way 776 of the extract, edited 2025-12-04 | Added from the map | Clear | High (mapped) |
| D361 | (403, 66) | Footpath: footway | mapped path missing, 26 m | OpenStreetMap way 781 of the extract, edited 2021-06-30 | Added from the map | Clear | High (mapped) |
| D362 | (316, -20) | Footpath: steps | mapped path missing, 15 m | OpenStreetMap way 792 of the extract, edited 2022-05-14 | Added from the map | Clear | High (mapped) |
| D363 | (231, 62) | Footpath: path | mapped path missing, 95 m | OpenStreetMap way 795 of the extract, edited 2022-06-23 | Added from the map | Clear | High (mapped) |
| D364 | (312, 28) | Footpath: footway | mapped path missing, 42 m in 2 places | OpenStreetMap way 805 of the extract, edited 2026-08-13 | Added from the map | Clear | High (mapped) |
| D365 | (321, -30) | Footpath: footway | mapped path missing, 33 m | OpenStreetMap way 825 of the extract, edited 2022-09-24 | Added from the map | Clear | High (mapped) |
| D366 | (196, -169) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 828 of the extract, edited 2026-09-20 | Added from the map | Clear | High (mapped) |
| D367 | (196, -130) | Footpath: footway | mapped path missing, 8 m | OpenStreetMap way 833 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D368 | (165, -172) | Footpath: footway | mapped path missing, 18 m | OpenStreetMap way 837 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D369 | (175, -151) | Footpath: footway | mapped path missing, 16 m | OpenStreetMap way 843 of the extract, edited 2026-08-25 | Added from the map | Clear | High (mapped) |
| D370 | (94, -222) | Footpath: footway | mapped path missing, 15 m | OpenStreetMap way 844 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D371 | (182, -176) | Footpath: footway | mapped path missing, 8 m | OpenStreetMap way 850 of the extract, edited 2023-04-15 | Added from the map | Clear | High (mapped) |
| D372 | (217, 27) | Footpath: footway | mapped path missing, 18 m | OpenStreetMap way 853 of the extract, edited 2026-05-06 | Added from the map | Clear | High (mapped) |
| D373 | (279, -372) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 856 of the extract, edited 2023-10-13 | Added from the map | Clear | High (mapped) |
| D374 | (194, -28) | Footpath: footway | mapped path missing, 9 m | OpenStreetMap way 884 of the extract, edited 2026-03-27 | Added from the map | Clear | High (mapped) |
| D375 | (-334, 3) | Wall, fence or hedge: hedge 50 | mapped barrier missing or out of place, 66 m | OpenStreetMap way 50 of the extract, edited 2026-03-27 | Built on its mapped line | Clear | High (mapped) |
| D376 | (-345, -4) | Wall, fence or hedge: hedge 86 | mapped barrier missing or out of place, 10 m | OpenStreetMap way 86 of the extract, edited 2013-10-23 | Built on its mapped line | Clear | High (mapped) |
| D377 | (-120, -116) | Wall, fence or hedge: retaining_wall 132 | mapped barrier missing or out of place, 7 m in 2 places | OpenStreetMap way 132 of the extract, edited 2013-10-23 | Built on its mapped line | Clear | High (mapped) |
| D378 | (186, -418) | Wall, fence or hedge: wall 133 | mapped barrier missing or out of place, 9 m | OpenStreetMap way 133 of the extract, edited 2026-08-13 | Built on its mapped line | Clear | High (mapped) |
| D379 | (109, -360) | Wall, fence or hedge: wall 133 | mapped barrier missing or out of place, 28 m | OpenStreetMap way 133 of the extract, edited 2026-08-13 | Built on its mapped line | Clear | High (mapped) |
| D380 | (38, -338) | Wall, fence or hedge: wall 133 | mapped barrier missing or out of place, 67 m in 3 places | OpenStreetMap way 133 of the extract, edited 2026-08-13 | Built on its mapped line | Clear | High (mapped) |
| D381 | (-354, 123) | Wall, fence or hedge: wall 171 | mapped barrier missing or out of place, 81 m | OpenStreetMap way 171 of the extract, edited 2026-04-06 | Built on its mapped line | Clear | High (mapped) |
| D382 | (-307, 201) | Wall, fence or hedge: wall 171 | mapped barrier missing or out of place, 97 m | OpenStreetMap way 171 of the extract, edited 2026-04-06 | Built on its mapped line | Clear | High (mapped) |
| D383 | (-143, 228) | Wall, fence or hedge: wall 171 | mapped barrier missing or out of place, 81 m in 4 places | OpenStreetMap way 171 of the extract, edited 2026-04-06 | Built on its mapped line | Clear | High (mapped) |
| D384 | (41, 229) | Wall, fence or hedge: wall 171 | mapped barrier missing or out of place, 211 m in 4 places | OpenStreetMap way 171 of the extract, edited 2026-04-06 | Built on its mapped line | Clear | High (mapped) |
| D385 | (207, 256) | Wall, fence or hedge: wall 171 | mapped barrier missing or out of place, 34 m | OpenStreetMap way 171 of the extract, edited 2026-04-06 | Built on its mapped line | Clear | High (mapped) |
| D386 | (276, 261) | Wall, fence or hedge: wall 171 | mapped barrier missing or out of place, 68 m in 2 places | OpenStreetMap way 171 of the extract, edited 2026-04-06 | Built on its mapped line | Clear | High (mapped) |
| D387 | (-34, -192) | Wall, fence or hedge: wall 177 | mapped barrier missing or out of place, 4 m | OpenStreetMap way 177 of the extract, edited 2014-05-23 | Built on its mapped line | Clear | High (mapped) |
| D388 | (-20, -210) | Wall, fence or hedge: fence 180 | mapped barrier missing or out of place, 9 m | OpenStreetMap way 180 of the extract, edited 2014-05-23 | Built on its mapped line | Clear | High (mapped) |
| D389 | (-201, 42) | Wall, fence or hedge: fence 346 | mapped barrier missing or out of place, 7 m | OpenStreetMap way 346 of the extract, edited 2026-07-29 | Built on its mapped line | Clear | High (mapped) |
| D390 | (-198, 45) | Wall, fence or hedge: fence 347 | mapped barrier missing or out of place, 6 m | OpenStreetMap way 347 of the extract, edited 2026-11-13 | Built on its mapped line | Clear | High (mapped) |
| D391 | (-187, -206) | Wall, fence or hedge: wall 409 | mapped barrier missing or out of place, 24 m | OpenStreetMap way 409 of the extract, edited 2023-12-17 | Built on its mapped line | Clear | High (mapped) |
| D392 | (-195, -279) | Wall, fence or hedge: wall 410 | mapped barrier missing or out of place, 56 m | OpenStreetMap way 410 of the extract, edited 2023-12-17 | Built on its mapped line | Clear | High (mapped) |
| D393 | (-15, -334) | Wall, fence or hedge: fence 416 | mapped barrier missing or out of place, 11 m | OpenStreetMap way 416 of the extract, edited 2023-12-17 | Built on its mapped line | Clear | High (mapped) |
| D394 | (44, -355) | Wall, fence or hedge: wall 432 | mapped barrier missing or out of place, 24 m | OpenStreetMap way 432 of the extract, edited 2025-01-03 | Built on its mapped line | Clear | High (mapped) |
| D395 | (-28, -160) | Wall, fence or hedge: fence 481, wood | mapped barrier missing or out of place, 4 m | OpenStreetMap way 481 of the extract, edited 2026-03-13 | Built on its mapped line | Clear | High (mapped) |
| D396 | (-244, -111) | Wall, fence or hedge: wall 490, brick | mapped barrier missing or out of place, 4 m | OpenStreetMap way 490 of the extract, edited 2026-03-27 | Built on its mapped line | Clear | High (mapped) |
| D397 | (-208, -102) | Wall, fence or hedge: fence 493, wood | mapped barrier missing or out of place, 57 m | OpenStreetMap way 493 of the extract, edited 2026-03-27 | Built on its mapped line | Clear | High (mapped) |
| D398 | (-197, -105) | Wall, fence or hedge: fence 494, wood | mapped barrier missing or out of place, 32 m | OpenStreetMap way 494 of the extract, edited 2026-03-27 | Built on its mapped line | Clear | High (mapped) |
| D399 | (-244, -107) | Wall, fence or hedge: fence 496, wood | mapped barrier missing or out of place, 6 m | OpenStreetMap way 496 of the extract, edited 2026-03-27 | Built on its mapped line | Clear | High (mapped) |
| D400 | (-123, 162) | Wall, fence or hedge: fence 516, metal | mapped barrier missing or out of place, 31 m | OpenStreetMap way 516 of the extract, edited 2026-04-06 | Built on its mapped line | Clear | High (mapped) |
| D401 | (261, -84) | Wall, fence or hedge: wall 594 | mapped barrier missing or out of place, 4 m | OpenStreetMap way 594 of the extract, edited 2013-10-23 | Built on its mapped line | Clear | High (mapped) |
| D402 | (359, 205) | Wall, fence or hedge: hedge 626 | mapped barrier missing or out of place, 3 m | OpenStreetMap way 626 of the extract, edited 2021-06-30 | Built on its mapped line | Clear | High (mapped) |
| D403 | (145, 26) | Wall, fence or hedge: fence 628 | mapped barrier missing or out of place, 26 m | OpenStreetMap way 628 of the extract, edited 2011-12-02 | Built on its mapped line | Clear | High (mapped) |
| D404 | (144, 73) | Wall, fence or hedge: guard_rail 630 | mapped barrier missing or out of place, 4 m | OpenStreetMap way 630 of the extract, edited 2026-02-07 | Built on its mapped line | Clear | High (mapped) |
| D405 | (147, 49) | Wall, fence or hedge: fence 638 | mapped barrier missing or out of place, 18 m | OpenStreetMap way 638 of the extract, edited 2026-02-28 | Built on its mapped line | Clear | High (mapped) |
| D406 | (149, 68) | Wall, fence or hedge: guard_rail 673 | mapped barrier missing or out of place, 10 m | OpenStreetMap way 673 of the extract, edited 2026-02-07 | Built on its mapped line | Clear | High (mapped) |
| D407 | (153, -25) | Wall, fence or hedge: wall 683 | mapped barrier missing or out of place, 3 m | OpenStreetMap way 683 of the extract, edited 2014-02-06 | Built on its mapped line | Clear | High (mapped) |
| D408 | (154, -27) | Wall, fence or hedge: wall 684 | mapped barrier missing or out of place, 3 m | OpenStreetMap way 684 of the extract, edited 2014-02-06 | Built on its mapped line | Clear | High (mapped) |
| D409 | (220, -25) | Wall, fence or hedge: wall 767 | mapped barrier missing or out of place, 16 m in 2 places | OpenStreetMap way 767 of the extract, edited 2026-11-21 | Built on its mapped line | Clear | High (mapped) |
| D410 | (377, 88) | Wall, fence or hedge: fence 783 | mapped barrier missing or out of place, 8 m | OpenStreetMap way 783 of the extract, edited 2021-06-30 | Built on its mapped line | Clear | High (mapped) |
| D411 | (422, -44) | Wall, fence or hedge: fence 789 | mapped barrier missing or out of place, 43 m | OpenStreetMap way 789 of the extract, edited 2021-06-30 | Built on its mapped line | Clear | High (mapped) |
| D412 | (162, -424) | Wall, fence or hedge: wall 860 | mapped barrier missing or out of place, 8 m | OpenStreetMap way 860 of the extract, edited 2025-08-10 | Built on its mapped line | Clear | High (mapped) |
| D413 | (192, -442) | Wall, fence or hedge: wall 861 | mapped barrier missing or out of place, 36 m | OpenStreetMap way 861 of the extract, edited 2025-08-10 | Built on its mapped line | Clear | High (mapped) |
| D414 | (149, 91) | Wall, fence or hedge: guard_rail 867 | mapped barrier missing or out of place, 6 m | OpenStreetMap way 867 of the extract, edited 2026-02-07 | Built on its mapped line | Clear | High (mapped) |
| D415 | (148, 85) | Wall, fence or hedge: fence 868 | mapped barrier missing or out of place, 13 m in 2 places | OpenStreetMap way 868 of the extract, edited 2026-02-07 | Built on its mapped line | Clear | High (mapped) |
| D416 | (153, 83) | Wall, fence or hedge: fence 869 | mapped barrier missing or out of place, 12 m in 2 places | OpenStreetMap way 869 of the extract, edited 2026-02-07 | Built on its mapped line | Clear | High (mapped) |
| D417 | (155, 92) | Wall, fence or hedge: guard_rail 870 | mapped barrier missing or out of place, 11 m | OpenStreetMap way 870 of the extract, edited 2026-02-07 | Built on its mapped line | Clear | High (mapped) |
| D418 | (212, -409) | Wall, fence or hedge: fence 902 | mapped barrier missing or out of place, 6 m in 2 places | OpenStreetMap way 902 of the extract, edited 2026-08-21 | Built on its mapped line | Clear | High (mapped) |
| D419 | (217, -428) | Wall, fence or hedge: fence 903 | mapped barrier missing or out of place, 18 m in 2 places | OpenStreetMap way 903 of the extract, edited 2026-08-13 | Built on its mapped line | Clear | High (mapped) |
| D420 | (218, -440) | Wall, fence or hedge: wall 905 | mapped barrier missing or out of place, 11 m | OpenStreetMap way 905 of the extract, edited 2026-08-21 | Built on its mapped line | Clear | High (mapped) |
| D421 | (105, -363) | Wall, fence or hedge: wall egham-hill-east | barrier not on the map, 26 m | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D422 | (17, -331) | Wall, fence or hedge: wall egham-hill-east | barrier not on the map, 72 m in 5 places | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D423 | (-328, 160) | Wall, fence or hedge: wall bakeham-prune-hill | barrier not on the map, 171 m | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D424 | (-140, 224) | Wall, fence or hedge: wall bakeham-prune-hill | barrier not on the map, 91 m in 7 places | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D425 | (48, 227) | Wall, fence or hedge: wall bakeham-prune-hill | barrier not on the map, 99 m in 2 places | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D426 | (108, 240) | Wall, fence or hedge: wall prune-hill-east | barrier not on the map, 28 m in 2 places | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D427 | (207, 253) | Wall, fence or hedge: wall prune-hill-east | barrier not on the map, 13 m | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D428 | (282, 258) | Wall, fence or hedge: wall prune-hill-east | barrier not on the map, 77 m in 3 places | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D429 | (-185, -209) | Wall, fence or hedge: wall north-side-west | barrier not on the map, 20 m | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D430 | (-191, -280) | Wall, fence or hedge: wall harvest-road | barrier not on the map, 50 m | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D431 | (44, -361) | Wall, fence or hedge: wall chestnut-east | barrier not on the map, 8 m in 2 places | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D432 | (188, -444) | Wall, fence or hedge: wall east-gate-b | barrier not on the map, 30 m | no mapped barrier within 2 m | Removed | Clear | Medium (absence from the map) |
| D433 | (-362, 64) | Road: ends 3.9 m from another road | disconnected road end, 4 m | model road network | Joined at the mapped junction | Clear | High (model geometry) |
| D434 | (153, 130) | Road: road gradient 19% | abrupt change of level | terrain under the model road | None: the survey shows a steep ramp here | Clear | High (laser survey) |
| D435 | (whole model) | Collision | Walls and fences were switched off wherever they met tarmac, so a wall across a road could be seen but not felt, and earlier tests passed | `environment.js`, Phase 4C | Walls, fences and closed gates are always solid | 256 segments and 234 journeys pass with solid walls | High (model geometry) |
| D436 | (268, 187) | Gate: swing gate behind Gowar | Drawn at the wrong angle; a car could pass | Mapped "no motor vehicles" | Turned across its road | Stops cars from both sides | High (mapped) |
| D437 | (97, 226) | Gate: pitches drive, Prune Hill wall | Missing | Mapped, locked | Added, closed | Stops cars from both sides | High (mapped) |
| D438 | (-238, -175) | Pond at Woodlands | 5.7 m out of place, overlapping Highfield Road | 2023 terrain model | Moved on to its surveyed hollow | Road clear | High (laser survey) |
| D439 | (-212, -138) | Bus shelter | Stood on the shared path | Mapped cycleway | Moved beside it | Path clear | High (mapped) |
| D440 | (-140, 90) | Walkers-only zone | Reached over the end of the Founder's road | Mapped removable bollard | Starts at the bollard | No car enters | High (mapped) |
| D441 | (346, 166) | Walkers-only zone | Reached over the Sports Centre driveway | Mapped path and driveway | Shortened by 3 m at each end | Driveway clear | High (mapped) |
| D442 | (-34, -133) | Lift gates, three locked | Arms always raised | Mapped as locked | Arms down; they lift as a car approaches | Permit traffic passes | High (mapped) |
| D443 | (-252, -110) | Passing traffic at the main gate | A bus or car on Egham Hill could drive through the camera at the start | Seen in Chrome on the owner's Mac | Vehicles within 9 m of a low camera are hidden | Tour, Drive There and random drive pass | High (mapped) |
| D444 | (-209, -65) | Roundabout in front of Founder's | Missing; drawn as a plain junction | OpenStreetMap point, sign, directions, aerial and ground photographs | Built: 12 m red disc, stone ring and centre, one-way circle for cars | 6 of 6 movements pass, clockwise, 1.8 m or more clear of the centre | High |
| D445 | (136, -306) | Mini-roundabout behind the Students' Union | Missing | OpenStreetMap point and aerial photograph | Built: painted circle, one-way circle for cars | 6 of 6 movements pass, 0.8 m or more clear of the paint | High |
| D446 | (-241, -99) | Main gate surface | Red surface, stone edges and lane arrows missing | Aerial photograph | Added | Car passes to both roads | Medium |
| D447 | (-236, -90) | Island between the two roads inside the gate | Almost lost: smoothing had filled it with tarmac | OpenStreetMap kerb and aerial photograph | Rebuilt on its mapped kerb | Both lanes clear | High |
| D448 | (-240, -106) | The two footpaths left of the main gate | Missing in Phase 4C. In the first Phase 4D build, the wrong colour and hidden by tall planting | OpenStreetMap; photographs of 2019 and later | Block paving and grey tarmac, measured widths, low planting | Both clear end to end; 1 m touches the edge of the gateway on the grey one | High |
| D449 | (-144, -138) | Junction beside the Windsor Building | An island that is not there, and two short crossings | Aerial photograph | Open tarmac with one long zebra crossing | Routes pass | Medium |
| D450 | (-212, -70) | Crossing beside the Founder's roundabout | Zebra stripes that no photograph shows | Ground photograph of May 2022 and aerial photograph | Stripes removed, tactile paving kept | Seen in the model | Medium |
| D451 | (-190, -80) and (-225, -45) | Front of Founder's and the path beside the road | Paving drawn where there is lawn and verge | Ground and aerial photographs | Grass restored | Seen in the model | High |
| D452 | (-209, -65) | Drive There | Could park on a roundabout | Found while testing | Stopping points keep off roundabouts | 117 of 117 destinations pass | High |
| D453 | Screen | Help button | 35 by 35 px | Owner's desktop test | 48 by 48 px | Measured in Chrome on the owner's Mac; no overlap on five emulated screens | High |
| D454 | (184, 126) to (280, 190) | Car Park 9 (Gowar) | Missing. Gowar's ground floor was a solid wall there | OpenStreetMap relation 20173407, 7 February 2026; university car park map; AccessAble photographs | Built as a surface car park at the back of Gowar, open to the road, with four Blue Badge bays | 33 of 33 bays entered and left by car; 0 collisions on the 1,034 m from the main gate | High for position. Medium for bay depth and headroom |
| D455 | (212, 140) | Back wall of Gowar, and the road behind it | Shingles down to a white ground floor; no road markings | AccessAble photographs; aerial photograph | Pale render, broken centre line, double yellow lines on both sides | Seen in the model | Medium |
| D456 | 41 buildings | Building names | Outdated, generic or shared labels, such as "Victorian swimming pool (1893)" | Three university maps, accommodation pages, OpenStreetMap | Official names used; see `BUILDING_NAME_REGISTER.md` | Search finds every name that was tried | As the register says, name by name |
| D457 | (156, -83), (-170, -216), (157, -462) | Three objects that hold two buildings each | One joint label for two buildings | The same maps | Each building has its own label and search entry | Search finds all six | High |
| D458 | (209, 157) and (219, 201) | Gowar Hall and Wedderburn Hall | One shared label | The same maps | Separate labels | Search finds both | High |
| D459 | Campus map | Car parks 9 and 17 | Could not be found by name | – | Both on the map and in the search, as separate entries | 191 m apart in a straight line, 2,097 m by road | High |
| D460 | (436, 108) | Nobles Field, western football pitch | Empty grass | Aerial photograph with faint markings; university maps | Markings, goals and nets at the traced position, and a match | Seen from the air, the ground and the Sports Centre | High for position, about ± 2 m. The match is invented |
| D461 | Main gate | Frame rate | The first build of the match and car park cost 5 to 8%, even out of sight | Chrome on the owner's Mac | Drawn only when near and in view | See section 9 of the report | High (measured) |
| U01 | (358, 240) | Fence beside car park 17 | 1 m of the fence touches the car park surface | Mapped fence and car park outline overlap | None | Open, no effect on driving | Unresolved |
| U02 | (138, -463) | Service road north of Egham Hill | Last 7 m not drawn; it ends inside a building outline | Mapped 2024 | None | Open | Unresolved |
| U03 | (231, -428) | Estates yard | 26 m drawn as hard standing, not road | Mapped, behind a locked gate | None | Open, not reachable by the public | Unresolved |
| U04 | (162, -10) | Ramp by The Hub | 18% gradient | 2023 terrain model | None | Open, may be real | Unresolved |
| U05 | (-93, -293) | Path by a George Eliot block | 10 m not drawn; it touches the building outline | Mapped 2021 | None | Open | Unresolved |
| U06 | (-334, -119) and (-374, -72) | Two Highfield and Penrose stubs | Mapped to run 8 to 11 m further, but the building outlines are in the way | Map and survey disagree by about a metre | Ended short of the building | Open | Unresolved |
| U07 | (270, -408) to (414, -37) | Eastern boundary, about 640 m | No wall, fence or hedge recorded | Map, laser survey, photographs, university plans | None made | **Unresolved** | Unresolved |
| U08 | (457, 27) to (576, 222) | Eastern boundary, about 300 m | No wall, fence or hedge recorded on the line; a fence runs 19 m outside the last 110 m | The same | None made | **Unresolved** | Unresolved |
| U09 | 8 buildings | Footpaths | No mapped path reaches B39, B39-2, B43, B57, B59, the Moore annexe, the greenhouses or service-1 | OpenStreetMap | None made | **Unresolved** | Unresolved |
| U10 | campus-wide | Road widths | No published widths | OpenStreetMap has none | Taken from the campus map drawing, within normal limits | Estimated | Estimated |
| U11 | (-326, -100), (-244, 228), (-225, -81) | Three hairpin turns, 117 to 135 degrees | The car completes them without touching anything, but its centre leaves the tarmac for up to half of the turn | Drive test | None: the mapped corners are this tight | Open | Unresolved |
| U12 | (-227, -125) | Footbridge steps and the Egham Hill wall | The mapped steps meet the wall for 1 m, and no opening is mapped | OpenStreetMap | None: how the steps pass the wall is not recorded | Open | Unresolved |
| U13 | (-240, -100) | A second road for vehicles on the left of the main gate | Reported by the owner. No source shows one; two footpaths are there | Section 2 of the evidence register | None: not invented | **Open**, needs a photograph or a marked map | Unresolved |
| U14 | (288, 58) and (347, 142) | Turning circles at Gowar and the Sports Centre | Mapped as points; size hidden by tree shade | OpenStreetMap, aerial photograph | None | Open | Unresolved |
| U15 | (212, 145) | Ordinary bays of Car Park 9 | No source gives the number | University pages, AccessAble, OpenStreetMap | Bay lines at 2.5 m, two between piers, **illustrative** | Open, needs a count on site | Unresolved |
| U16 | (159, 122) | Strip north of Gowar, 16 by 5 m | OpenStreetMap maps parking; the university's map draws a small grey structure; the 2023 laser survey shows open ground | The three sources disagree | Laid as hard standing without bays | Open | Unresolved |
| U17 | 18 places | Buildings without a reliable name | No source names 16 buildings, the small house at Bakeham Lane and one kiosk | All sources of the name register | IDs kept, shown as "Name unverified" | Open | Unresolved |
| U18 | Williams Building | Williams Annexe | Printed on the maps, but not clear which part of the range it is | University maps | No label | Open | Unresolved |
| U19 | (544, 146) | Eastern pitch on Nobles Field | One touchline cannot be seen, and it may be laid out for rugby | Aerial photograph; university masterplan | Football markings, width assumed equal to the western pitch | Open | Low |
| U20 | (-347, 22) to (-357, 31) | Exit drive to Bakeham Lane | At speed, automatic driving brushes the edge on the bend. It still arrives. Already there before this change | Drive test, 60 touches before and 56 after | None in this change | Open | Unresolved |
| U21 | Whole scene | Effects setting | When Chrome limits pages to 30 frames a second, as it did on the owner's Mac during testing, the scene takes that for a slow computer and turns the effects off | Seen in both the old and the new build | None in this change. The Effects button turns them on again | Open | High (measured) |
