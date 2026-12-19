# Tammeny demo

Prototype with illustrative data. Not an official system.

- `npm run dev`: run locally
- `npx vitest run`: tests
- `npm run build`: web version in `dist`
- `npm run build:onefile`: one HTML file in `dist-onefile` that opens without internet
- `.github/workflows/build.yml`: publishes the link and builds the Android APK

Names, alert limits and the demo login are in `src/config.ts`. Alert limits are provisional and need a clinician's approval.
The camera models (`face_landmarker.task`, `pose_landmarker_lite.task`) are in `public/mp/`; without them, or without a camera, the app falls back to simulation.
The published link also works offline after the first visit (`public/sw.js`).
