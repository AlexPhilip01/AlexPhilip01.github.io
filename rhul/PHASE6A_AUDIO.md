# Phase 6A: the voice

## What it is

**The voice is synthetic. It is not a recording of a person.** It is `bf_emma`, a British English voice of Kokoro, version 0.19, an open speech model by hexgrad under the Apache License 2.0. It was run on the development computer; no online voice service was used and nothing is paid for per play. The visitor is told so: on the welcome screen (“read by a synthetic voice”), in *Controls and about*, and in the file's own tag.

* Model archive: `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-en-v0_19.tar.bz2` (it contains the licence)
* Made by: `rhul/tools/make_narration.py`, which can be run again
* Words: the script in the brief, unchanged

Four British voices were compared by measurement and with a speech recogniser: two women (emma, isabella) and two men (george, lewis). The recogniser misheard “RHUL” in both men's voices and understood both women's. Emma was chosen for the more even level.

## What was done to it

* British pronunciation from a British dictionary; “Holloway”, “RHUL” (letter by letter), “Alex” and “Philip” are written out by hand.
* Speed 0.9.
* Sentences are spoken whole. Only the silences between phrases were lengthened, where the model itself is silent, so that the pictures can change.
* Rumble below 65 Hz removed, one gain for the whole file. No compression, no reverb, no music, no wind, no effects.

## Measured

| | |
|---|---|
| Length | 40.03 s |
| File | MP3, 80 kbit/s, mono, 401 KB |
| Loudness | −21.2 LUFS |
| True peak | −3.5 dBFS, no clipped samples |
| Between the words | below −60 dB for 31 % of the time; the pauses are digital silence, so there is no hiss to hear |
| Above 8 kHz | 3.2 % of the energy (the s sounds) |
| Heard by a speech recogniser (Whisper base.en) from the finished file | every word of the script |

At the starting volume of 60 % the voice is about 4 dB quieter still. **I cannot listen.** That the voice sounds natural, calm and pleasant is for a person to judge. The tests show that it is intelligible, clean and not loud.

## Playing it

* One `<audio>` element, made once and used for every replay. The file is fetched once.
* The campus's own sound (off until the visitor switches it on) rests while the introduction is on, so nothing competes with the voice.
* Volume, mute and captions are remembered in this browser (`localStorage`, key `rhul-introduction`).
* If the window is hidden, or the browser stops drawing it because another window covers it or the screen sleeps, the voice waits and goes on when the pictures do. This was found on the owner's Mac, see `PHASE6A_TESTS.md`.

## Browser rules

Browsers decide whether a page may speak before the visitor has pressed anything. Chrome allows it on sites the visitor often plays sound on, Safari and Firefox usually do not. So:

1. When the campus is ready the page asks, by trying to play.
2. Allowed: the introduction starts by itself, on a first visit only.
3. Not allowed: the welcome screen waits, with *Play introduction* and *Enter RHUL Digital Campus*.
4. Someone who has seen it is greeted with *Welcome back* and is never spoken to unasked.

If the narration cannot be loaded, *Play introduction* still works: the words are written on the screen at the same times.

## A human voice

A recording by a person, for example Alex, would be better than any synthetic voice. Replace `rhul/assets/intro/narration.mp3`, write the new times into `narration.json` and the scene times at the top of `rhul/js/intro.js`; the test `intro.py` says at once if a phrase and its picture do not match.
