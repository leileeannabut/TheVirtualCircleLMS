# The narrated training videos

The words, pictures and voice of the bootcamp's own videos (VAult: `apps/vault/public/videos/`, lessons: `decks/video/<lesson>/`).
Every name, case and figure in them is made up.

- `liens.txt`, `demands.txt`, `lessons.txt`: the scripts. `@` starts a video, `#` a scene, `say:` is a spoken line (one picture appears per line).
- `python3 parse.py`: turns them into `v.json` and shows how long each will be.
- `python voice.py 0 1`: records the lines with Kokoro-82M (Apache 2.0). Needs `kokoro-onnx`, `soundfile`, and `kokoro-v1.0.onnx` + `voices-v1.0.bin` in `models/`.
- `node render.cjs 0 1 [name]`: draws each scene with the lesson player and makes `out/<name>.mp4`, `.vtt` and `.jpg`. Needs Playwright and ffmpeg.

Copy the three files to where the video is shown, then run `node .github/scripts/own-videos.mjs`.

## The welcome video (`welcome/`)

The first thing a new trainee sees on the Training Hub (`front-desk.js`), made from the site's own screens. Everyone in it is made up.

- `script.txt`: the words. `#` starts a part (it gets a title card), then `shot|what is said`.
- `voice.py 0 1`: records them (as above). `film.cjs`: works through the site as a new trainee and photographs each shot, with the part to light up. It needs a copy of the site running with made-up accounts at the address in its first lines. Prices are taken off the pictures, so the video stays true when they change.
- `cards.cjs`: the title cards and the poster. `build.py`: the captions and the voice track; `build.py 0 4` to `3 4` draw the frames in four shares; `join.sh` puts them together.
- Change what is said or shown when the Hub changes. Then copy `welcome.mp4`, `.vtt` and the poster (`.jpg`) to `videos/` and run `node .github/scripts/own-videos.mjs`.
