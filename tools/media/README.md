# Media tools

Scripts used to make Ruko's demo video, reels and test images. They are kept for reference; paths inside point to the machine they were run on.

- `video/`: demo video. `stage.html` holds the slides, `record_voiced.mjs` records them and the live app with headless Chrome (CDP screencast), `assemble_voiced.py` adds the narration (`narration/spec.json`) and writes `docs/demo.mp4`.
- `reel/`, `reel2/`: vertical reels recorded from HTML stages.
- `reel3/` + `remotion/RukoReel.tsx`: the Remotion reel. `capture.mjs` takes the phone screenshots, `audio.py` adds beat-synced music.
- `make_*.py`: test images, payment screenshots, demo cards, architecture and flowcharts.

All UPI IDs and phone numbers in these files are made up (`@testbank`).
