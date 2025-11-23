# Hand Scanner
**Owned by: [Sivaram Marpu](https://github.com/sivarammarpu)**


This project is a hand scanning application using OpenCV and MediaPipe. It detects a hand using the webcam and triggers a video playback when the hand is positioned within a specific area (aligned with a template).

## Prerequisites

- Python 3.x
- Webcam

## Installation

1.  Clone or download this repository.
2.  Navigate to the project directory:
    ```bash
    cd hand_scan-main
    ```
3.  Install the required dependencies:
    ```bash
    pip install opencv-python mediapipe numpy
    ```

## Usage

Run the main script:

```bash
python main.py
```

## How it works

1.  The application opens your webcam.
2.  A hand template is displayed on the screen.
3.  Align your hand with the template.
4.  When your hand is detected and aligned within the bounding box of the template, a video (`vid.mp4`) will play.
5.  Press `Esc` to exit the application.

## Files

-   `main.py`: The main Python script.
-   `hand_template.png`: The template image for hand alignment.
-   `vid.mp4`: The video to play when the hand is scanned.
