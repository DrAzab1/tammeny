# Tammeny demo

Prototype with illustrative data. Not an official system.

- `npm run dev`: run locally
- `npx vitest run`: tests
- `npm run build`: web version in `dist`
- `npm run build:onefile`: one HTML file in `dist-onefile` that opens without internet
- `.github/workflows/build.yml`: publishes the link and builds the Android APK

Names, alert limits and the demo login are in `src/config.ts`. Alert limits are provisional and need a clinician's approval.
Real blink detection needs Google's `face_landmarker.task` in `public/mp/`; without it the app falls back to simulation.
