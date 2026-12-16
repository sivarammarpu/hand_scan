# Hand Scan AI

Use your hand as the controller, with only a camera and a browser.

**Live app: https://sivaram-hand-scan.streamlit.app**

![Screenshot](docs/screenshot.png)

- **Scan**: hold an open hand in the outline for two seconds and get a card with your hand drawn as lines, ready to save.
- **Air draw**: pinch to draw, open your fingers to lift the pen, make a fist to clear.
- **Rock paper scissors**: play the computer, first to five.
- It counts fingers on both hands and names 14 poses, such as victory, thumbs up, OK and call me.

The camera picture never leaves your device. There is no server doing the work, so it also runs on a phone.

## How it works

1. [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) finds 21 points on each hand in every frame.
2. `web/hand.js` decides which fingers are up from the angles at the joints, measured in 3D, so the distance to the camera does not matter.
3. Poses, the pinch, the scan guide and the game are plain rules on top of that.

Streamlit only serves the page. Everything else is in `web/`.

## Checks

`node --test tests/hand.test.mjs` covers the finger counting, the guide and the game rules. Four sample photos from MediaPipe (victory, pointing, thumbs up, thumbs down) were all named correctly. That is a small check, not an accuracy figure.

## Run it

```bash
git clone https://github.com/sivarammarpu/Hand-Scan-AI
cd Hand-Scan-AI
pip install -r requirements.txt
streamlit run streamlit_app.py
```

## Limits

- It needs decent light and a hand that faces the camera. Fingers hidden behind others are guessed.
- A camera cannot measure true size, so the card shows proportions and angles, not centimetres.
- It does not identify people.

Built by [Sivaram Marpu](https://github.com/sivarammarpu). The hand model is by Google, under the Apache 2.0 licence. Fonts: Unbounded and Onest, under the SIL Open Font License.
