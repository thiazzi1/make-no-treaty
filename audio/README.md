# Terror on Every Side: audio

All original, synthesised from code. No samples or third-party recordings.

- `music.json` lists each track. Loops have 0.25 s of overlap at both ends: play with Web Audio, `loop = true`, and the given `loopStart` / `loopEnd`.
- Tracks with an `intense` file are two matching layers. Start both together and fade the intense layer up as a battle heats up.
- `sfx.json` lists each effect, its group and its use. Vary playback rate by about 5% so repeats sound less identical.
