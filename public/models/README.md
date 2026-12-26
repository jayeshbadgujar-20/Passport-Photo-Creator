# Self-Hosted AI Model Files (v2)

To enable offline AI background removal (MediaPipe Image Segmenter) without sending photos or fetching models from external CDNs at runtime, place the following self-hosted assets in this directory:

- `public/models/selfie_segmenter.tflite`
- `public/models/wasm/` (copy from `node_modules/@mediapipe/tasks-vision/wasm/`)

When these files are not present, the app gracefully stays usable and automatically falls back to **v1 Classic Flood Fill** background replacement.
