# Handover

For the public team that takes over the platform, or for another country that adopts it. This is a prototype with invented data. Read `architecture.md` first.

## Run it

```
npm ci
npm run dev
npx vitest run
npm run build
npm run build:onefile
```

`build` makes the website. `build:onefile` makes one HTML file that works offline. A push to `main` runs the tests, then publishes the site and the Android test build.

## Move it to another country or authority

1. Copy `src/profile/second/` to a new folder and add its name to `PROFILES` in `id.ts`.
2. Change `words.ts` first: office, areas, currency, outside bodies, calendar and rest days.
3. Write the structure, one unit per line, and give every service an owner in `OWNS`. If a part has another number, change `units.ts`.
4. Set the approval limits, the posts and the rights of each level.
5. List the laws. Leave `checked` false until the legal department confirms the official text.
6. Replace the places. Real place names never carry an invented result.
7. Replace the services, forms and indicators in `main/` where they differ.
8. Run the tests with `VITE_PROFILE` set to the new name. They fail if a service has no owner or a word is missing.

No engine file changes in these steps. If one has to, move the value into the profile instead.

## Change a service

- Its way of delivery is in `profile/main/modes.ts`. A test fails if a service has none.
- Its place in the five doors is in `profile/main/doors.ts`. Joining or folding a service must not remove it: `counts.test.ts` compares the totals.
- The words people use for it are in `profile/main/talk.ts`, and `talk.test.ts` holds one hundred sentences.
- If a page that appears in a film changes, keep its `data-film` marks, then play both films.

## Before real use

- Replace the browser store with a server that repeats every permission check.
- Remove `src/profile/sample/`, the demo accounts and the simulated sign-in.
- Obtain the legal, clinical and security approvals listed at the end of `architecture.md`.
- Test the camera check on real Android and iPhone devices.
- Measure the baseline indicators before the first site starts.

## Ownership

- The state owns the data, the source code and the documents.
- The public team trains beside the builders, then runs one stage alone before it takes over.
- Any supplier contract includes a full data export in an open format, the source code, and a written exit plan.

## Handover checklist

| Item | Done when |
|---|---|
| Source code | The team builds and publishes a change without help |
| Data | A full export is restored on a clean server |
| Documents | A new member runs the tests from these pages alone |
| Backup | A restore test passes, with its date recorded |
| Access | Supplier accounts are closed and the log confirms it |
| Support | The team answers faults for 30 days alone |
