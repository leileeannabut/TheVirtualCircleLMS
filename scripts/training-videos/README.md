# The narrated training videos

The words, pictures and voice of the bootcamp's own videos (VAult: `apps/vault/public/videos/`, lessons: `decks/video/<lesson>/`).
Every name, case and figure in them is made up.

- `liens.txt`, `demands.txt`, `lessons.txt`: the scripts. `@` starts a video, `#` a scene, `say:` is a spoken line (one picture appears per line).
- `python3 parse.py`: turns them into `v.json` and shows how long each will be.
- `python voice.py 0 1`: records the lines with Kokoro-82M (Apache 2.0). Needs `kokoro-onnx`, `soundfile`, and `kokoro-v1.0.onnx` + `voices-v1.0.bin` in `models/`.
- `node render.cjs 0 1 [name]`: draws each scene with the lesson player and makes `out/<name>.mp4`, `.vtt` and `.jpg`. Needs Playwright and ffmpeg.

Copy the three files to where the video is shown, then run `node .github/scripts/own-videos.mjs`.
