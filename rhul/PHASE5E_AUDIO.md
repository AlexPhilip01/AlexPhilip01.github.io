# Phase 5E, visual and audio upgrade: sound

## What was wrong

The owner said the sound was too loud and airy. Measuring the page's own sound code confirmed both. Seven loops of filtered noise ran all the time in `audio.js`: wind, leaves (centred on 2.6 kHz), two for voices, road, tyres and water. The birds in `wildlife.js` ran an eighth in a sound system of their own, outside the volume limiter. Filtered noise that never stops is hiss. On the woodland walk the band from 1 to 9 kHz was almost pure noise.

## What was changed

`audio.js` was rewritten; nothing is a recording, as before.

| Sound | Before | Now |
|---|---|---|
| Wind, woodland | Endless noise up to several kHz | Faint air below about 190 Hz, twice filtered, and separate soft rustles with quiet between them |
| Voices | Two noise bands | Short syllables with a pitch, only where people are |
| Water | Endless noise at 1.5 kHz | Single drops |
| Engines | Sawtooth waves | A low note with soft harmonics |
| Roads and tyres | Noise at 700 to 900 Hz | A rumble below about 300 Hz |
| Footsteps | Noise clicks up to 2.3 kHz | Dull thuds by surface: road, paving, gravel, grass, woodland |
| Birds | Calls up to 8.3 kHz, own wind loop | Calls below about 5 kHz, softened, half as frequent, no wind loop, in the ambience volume |
| Indicator | 2.6 kHz clicks | Two quiet wooden ticks |

**The chain:** ambience, vehicles and effects each have a volume, then the master, then tone control (nothing below 62 Hz, the top softened from 2.8 kHz and closed at 7 kHz), then a safety limiter. At ordinary levels nothing reaches the limiter, so nothing is squeezed. Every level glides over a quarter of a second to two seconds.

## Controls

Settings, Sound: **Master 40%, Ambience 20%, Vehicles 25%, Effects 20%** on a first visit, and a switch for birdsong. The loudspeaker button in the bar, or **U**, is the mute. The choices are remembered in the browser. Older saved volumes are not carried over, because they belonged to the old sounds. As before, a page may make no sound until the visitor switches it on.

## Measured

The page's own code, played for 12 seconds into a recorder in six situations, at the volumes of a first visit (`tools/tests/audio.js`). dBA is loudness as the ear weighs it, against full scale. Ten less sounds about half as loud.

| Situation | Loudness, dBA | Above 2 kHz, dBA | Noise-likeness, 1 to 9 kHz (1 is hiss) |
|---|---|---|---|
| Standing on the square | −41.7 → −59.2 | −64.6 → −115.6 | 0.13 → 0.00 |
| Woodland walk | −39.8 → −52.0 | −48.0 → −74.7 | 0.39 → 0.00 |
| Beside the pond | −39.9 → −53.3 | −49.7 → −84.2 | 0.21 → 0.00 |
| Driving at 20 mph | −35.8 → −46.6 | −49.3 → −119.3 | 0.10 → 0.00 |
| By a passing bus | −35.9 → −46.5 | −48.4 → −116.4 | 0.11 → 0.00 |
| Running by the road | −36.1 → −46.5 | −47.9 → −86.6 | 0.12 → 0.00 |

Birds are not in these figures, before or after. Peaks fell from between −10.6 and −20.2 dB to between −16.2 and −30.3 dB. In all six, 10 to 18 dB quieter.

![The sound before and after, as pictures of frequency over time](docs/phase5e2-audio.jpg)

## Not done

**Nobody has listened to it.** The program that made this has no ears, headphones or loudspeakers; it measured, and it did not play sound on the owner's computer. The brief asks for the result to be heard and adjusted: that is for the owner. If the balance is wrong, the four sliders say by how much, and the first-visit values are one line, `LEVELS`, in `audio.js`.
