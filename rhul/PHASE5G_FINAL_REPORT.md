# Phase 5G: final report

31 December 2026. Branch `rhul-phase5g-final-qa`, from `3081c94`. `main` is untouched.

**Preview:** https://raw.githack.com/AlexPhilip01/AlexPhilip01.github.io/a8cb30326c73d990eb669f72fb2f9bcd5c69a8a8/rhul.html (commit `a8cb303`; the only later commit adds the reports)

**Status: a release candidate for desktop Chrome, not a final release.** What is missing is in [Release readiness](PHASE5G_RELEASE_READINESS.md).

![Phone layouts](docs/phase5g-phone-before-after.jpg)

## Results

| | |
|---|---|
| Critical and high defects | 0 found, 0 open |
| Medium and low defects | 30: 14 corrected, 16 open |
| Guided tour | 17 of 17 |
| Drive There | 117 of 117 |
| Walking | 182 of 183 destinations |
| Signs | 36 of 36 clear and readable |
| Buildings sharing ground | 0 |
| Interface, 15 states in 7 windows | 0 small controls, 0 weak contrasts, 0 covered controls |
| Frame rate on an M4 Pro Mac, by day | Full 46 to 79, light 52 to 81, off 60 to 102 fps |
| Sound | 10 to 18 dB quieter than before Phase 5E, no hiss. Not heard by anyone |

## Corrected

One block of Highfield Court, the name board of Queen's Building, walkers cutting through Windsor, blank plates on the saloon, six faults of layout on phones and tablets, weak contrast, and housekeeping in the code. Founder's Building costs the graphics card less. [Defect register](PHASE5G_DEFECT_REGISTER.md)

## How accurate the campus is

Ground: half within 3 cm of the survey. Buildings: half within 0.5 m, 90% within 1.1 m. Roof heights: 90% within 0.23 m. Estimated: road widths, 21 façades, many doors. [Accuracy](PHASE5G_ACCURACY_AUDIT.md)

## Reports

[Visual audit](PHASE5G_VISUAL_AUDIT.md) · [Accuracy](PHASE5G_ACCURACY_AUDIT.md) · [Gameplay tests](PHASE5G_GAMEPLAY_TESTS.md) · [Performance](PHASE5G_PERFORMANCE.md) · [Accessibility](PHASE5G_ACCESSIBILITY.md) · [Sound](PHASE5G_AUDIO.md) · [Defects](PHASE5G_DEFECT_REGISTER.md) · [Evidence](PHASE5G_EVIDENCE.md) · [Release readiness](PHASE5G_RELEASE_READINESS.md)
