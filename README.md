# المنصة الطبية الموحدة · طمّني
# Unified Medical Platform · Tammeny

**فكرة وإعداد: د/ أحمد محمود العزب · Concept and design: Dr. Ahmed Mahmoud ElAzab** 

Copyright (c) 2026 Ahmed Mahmoud ElAzab. All rights reserved. See `LICENSE`.

Personal prototype with illustrative data. Not an official system and not affiliated with the Ministry of Health and Population.

Live: https://drazab1.github.io/tammeny/

| Part | Code |
|---|---|
| One medical record, orders and safety rules | `src/hospital.ts` |
| Service list, documents from the record, reminders | `src/care.ts` |
| Requests, routes and limits | `src/flow.ts`, `src/catalog.ts` |
| Approved Ministry structure (2024) | `src/org.ts` |
| Workforce need and placement | `src/workforce.ts`, `src/rights.ts` |
| Internal controls and the tests that try to break them | `src/controls.ts`, `src/profile/sample/probes.ts` |
| Each department edits its workflow; Internal Audit reviews; the head approves | `src/flow.ts` (`flowProblems`), `src/platform.ts`, `src/screensFlows.tsx` |
| Indicators calculated from service time stamps | `src/kpi.ts`, `src/screensKpi.tsx` |
| Health map: four layers | `src/screensMap.tsx` |
| Place of service, affiliation history | `src/places.ts`, `src/screensPlace.tsx` |
| Master data: services, facilities, transfers (one enters, another approves) | `src/master.ts`, `src/screensMaster.tsx` |
| Data security: what the demo does and what a real system needs | `src/screensSecurity.tsx` |
| Shared link options: `?lang=ar`, `?lang=en`, `?story=tour` | `src/link.ts` |
| Overview, links between bodies, medical tourism | `src/screensTour.tsx` |
| Cover, pre-authorization and claims | `src/cover.ts`, `src/dx.ts` |
| Prescriptions, referrals and samples | `src/rx.ts`, `src/care2.ts`, `src/screensCare2.tsx` |
| Human resources | `src/hr.ts`, `src/screensHr.tsx` |
| Roles, and who the patient's service is for | `src/profile/main/roles.ts`, `src/family.ts`, `src/screensMe.tsx` |
| Bodies, relations, directives, reports and reviews | `src/relations.ts`, `src/screensNet.tsx` |
| Plan, budget lines, funding gap and agreements | `src/plan.ts`, `src/screensPlan.tsx` |
| Results counted from the records | `src/results.ts`, `src/ResultsCard.tsx` |
| Suggestions, and how the platform is built | `src/suggest.ts`, `src/screensBuilt.tsx` |
| Document check by code, before and after, 90-day pilot | `src/screensExtra.tsx` |

- `npm run dev`: run locally
- `npx vitest run`: tests
- `npm run build`: web version in `dist`
- `npm run build:onefile`: one HTML file in `dist-onefile` that opens without internet
- `.github/workflows/build.yml`: publishes the link and builds the Android APK

Local names, alert limits and posts are in `src/profile/main/`; the demo login is in `src/config.ts`. Alert limits are provisional and need a clinician's approval.
The camera models (`face_landmarker.task`, `pose_landmarker_lite.task`) are in `public/mp/`; without them, or without a camera, the app falls back to simulation.
The published link also works offline after the first visit (`public/sw.js`).
