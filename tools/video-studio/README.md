# Homepage video studio

Makes the three silent clips in `public/videos/` from the same chat and dashboard look as the site. There's no stock footage and no screen recording. Each frame is drawn on a canvas and encoded to H.264 MP4 with WebCodecs, frame by frame, so the clips come out the same every time.

- `scenes.js`: the scripts. Each clip has its messages, timings and dashboard cards. All shops, numbers and phone numbers in it are example data.
- `render.js`: draws a frame at time `t`. It also has `encode(i)`, which saves `out/<id>-960.mp4` and a `.webp` poster.
- `mp4.js`: the WebCodecs encoder and a small MP4 writer. The MP4 is moov-first, so it starts playing before the whole file arrives.
- `studio.js`: a local server on port 5310. It serves the studio and saves the clips it posts.

To make the clips again:

1. Run `node tools/video-studio/studio.js`.
2. Open http://localhost:5310 in Chrome.
3. In the console, run `for (const i of [0,1,2]) await encode(i)`.
4. Copy `tools/video-studio/out/<id>-960.mp4` and `.webp` to `public/videos/<id>.mp4` and `.webp`.

Each clip is 15 s, 960×960, 30 fps, about 1.6 MB.
