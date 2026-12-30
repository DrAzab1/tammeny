# Architecture

This describes the prototype as it is. It is a demo with invented people and values, not an operating system. The last section lists what a real deployment must add.

## Modules

One reducer (`engine.ts`) handles every action in this order:

1. `before`: time passes (letters fall due, transfers happen, doses move forward, emergency access ends).
2. `gate` (`access.ts`): the permission check. Hiding a button is never what protects the data.
3. `refused` (`family.ts`): what one person may do in another person's file.
4. The first module that answers the action (`modules.ts`), otherwise the base reducer.
5. `after`: claims, lab numbers, dose times, beds and the role's progress.

| Area | Files |
|---|---|
| Places, structure, people, posts | `ref.ts`, `places.ts`, `people.ts`, `posts.ts`, `seats.ts` |
| Accounts and permissions | `accounts.ts`, `access.ts`, `powers.ts` |
| Mail and circulars | `letters.ts`, `mail.ts`, `files.ts` |
| Patient record | `hospital.ts` (chart, orders), `emr.ts` (bedside), `clinical.ts` (every limit and dose), `dx.ts` (ICD-10 list) |
| Prescriptions, referrals, samples, claims | `rx.ts`, `care2.ts`, `cover.ts`, `claims.ts` |
| Requests, plan, relations, workforce | `flow.ts`, `catalog.ts`, `plan.ts`, `relations.ts`, `hr.ts`, `workforce.ts` |
| Controls and legal basis | `controls.ts`, `legal.ts` |
| Facilities: licence, accreditation, inspection, contract | `facility.ts` |
| Practitioners: registration, shifts, privileges | `practice.ts` |
| Products, packs, shipments, recalls, devices | `track.ts` |
| Payer, entitlement, contracts, prices, study trips | `payer.ts` |
| Medical liability and ambulance | `liability.ts` |
| Checks that stop a request before it starts or moves | `guards.ts` |
| Top board: six figures and three lists | `now.ts` |
| How a service is given (phone, remote, place, home), and what comes next | `modes.ts`, `next.ts` |
| The citizen's five doors, joined services and word search | `layout.ts`, `talk.ts`, `profile/main/doors.ts` |
| One important thing at the top of each desk | `first.ts` |
| Service work and its rules | `work.ts`, `workRules.ts`, `profile/main/work/` |
| Reports and figures for each role | `report.ts`, `figures.ts`, `profile/main/measures.ts` |
| Internal audit checks and cases | `checks.ts`, `checksLeft.ts` |
| Research on data without identity | `study.ts` |
| Camera: states, errors and stopping | `camera.ts` |
| Stories and the two films | `profile/sample/stories.ts`, `profile/sample/films.ts`, `Film.tsx` |
| Local settings and sample records | `profile/` (see below) |
| Storage | `storage.ts` (the `Store` interface), `files.ts` (attachments) |

`profile/main/data/reference.json` holds names only and loads after the first screen. Lists show one district at a time and cannot be exported.

## Films

`?story=tour` and `?story=tourstaff` play over the real pages. A step carries `film: { scene, who, where, target, move, hold }`, and `target` is a `data-film` mark on the page, never a text or a position. The player waits for the mark, moves the finger, presses, and only then sends the step's actions to the engine. If a mark is missing for two seconds, the scene goes on without a finger.

The film runs on a copy of the data. Closing it restores the visitor's state. On a wide screen it runs in a frame of its own and saves nothing. `films.test.ts` checks the actions, the length, the words and the scenes between people.

`counts.test.ts` fails if any service, role, page, story or control is lost.

## Profiles

Everything local lives in `src/profile/`. The other files are the engine and hold no local name, law, amount or limit; `profile.test.ts` checks that on every build.

| Folder or file | What it holds |
|---|---|
| `id.ts` | Which profile runs: `?profile=second`, or `VITE_PROFILE` at build time |
| `words.ts` | Words for the office, the areas, the currency, the outside bodies, plus calendar and rest days |
| `structure.ts`, `limits.ts`, `legal.ts`, `rights.ts`, `posts.ts`, `places.ts`, `cover.ts` | The value of the current profile for each topic |
| `main/` | The main profile, and the settings that the second one shares |
| `second/` | An invented country: 67 units on two levels, one health act, lower limits, another currency and rest day |
| `sample/` | Invented records, accounts, stories and probes used by the demo |

A text writes `{leader}` or `{governorate}` and `l()` fills in the word of the profile. The engine names a unit by its part (`UN.budget`), never by its number. Each profile keeps its own data in the browser.

The tests run twice, once on each profile. Ten checks run on the main profile only, because they verify its own content: the 112 units, the reference list, the legal counts and the text length.

## Data model

```mermaid
erDiagram
  UNIT ||--o{ UNIT : contains
  UNIT ||--o{ SEAT : has
  POST ||--o{ SEAT : defines
  PERSON ||--o{ SEAT : "holds, from and to"
  SEAT ||--o{ GRANT : delegates
  UNIT ||--o{ LETTER : "sends and receives"
  UNIT ||--o{ REGISTER : numbers
  CIRCULAR }o--|| UNIT : "issued by"
  PATIENT ||--|| CHART : has
  PATIENT ||--|| CLIN : has
  CHART ||--o{ ORDER : contains
  CLIN ||--o{ OBSERVATION : contains
  CLIN ||--o{ NOTE : contains
  CLIN ||--o{ CONDITION : contains
  CLIN ||--o{ ADMINISTRATION : contains
  PATIENT ||--o{ OPENING : "opened in an emergency"
  ORDER ||--o| CLAIM : bills
```

`CHART` and `CLIN` are two parts of one record under one patient id. There is no second patient file.

New bedside records carry `id`, `by`, `at`, `upd`, `v` and `unit`: who made it, when, last change, version and place. Doses, tasks and older parts of the demo carry a shorter set, so a real build must extend it to all of them. Nothing is deleted. A record is ended with a reason, or corrected by an addition.

| HL7 FHIR resource | Here |
|---|---|
| Patient | `Patient` |
| Encounter | the present stay in `Clin` (`since`, `why`, `bed`, `dr`) and visit entries in `Chart` |
| Observation | `Observation` (vital signs), values inside `LabReport` |
| DiagnosticReport | `LabReport`, `ImagingReport` |
| Condition | `Condition`, with an ICD-10 code |
| MedicationRequest | a medicine `Order` and the resulting `Med` |
| MedicationAdministration | `MedicationAdministration` |
| ServiceRequest | `Order` for tests, imaging, consultations and procedures |
| Consent | `consent` on the order |
| AuditEvent | `log`, `views`, `Opening` |

The names follow FHIR. The shapes do not yet, so an interface layer is needed before exchanging data.

### One source for each fact

| Fact | Kept in | Read by |
|---|---|---|
| Enrolment, screening, control, visits per area | `areas` (`areas.ts`) | health map, priorities, overview, indicators, primary care report |
| Directives | `orders` (`relations.ts`) | directives tab, follow-up, mail |
| Periodic reports | `rolls` (`relations.ts`) | reports tab, requests page |
| Referrals, including the unit's own follow-ups | `refs` (`care2.ts`) | referrals, unit, patient file, results |
| Insurance claims, home visit or facility | `claims` (`claims.ts`) | insurer, facility cover screen, overview, results |
| Service times | `stamps` (`stamps.ts`) | indicators |

A screen never keeps its own copy of a figure. `areas.test.ts` checks that the screens agree and that changing one record changes all of them.

## Access

Permission = post + unit + capacity. `SCREENS` lists who opens each screen and `ACTS` who may carry out each action. The type requires every action to be listed.

| Who | Named patients | Main rights |
|---|---|---|
| Minister, deputies, sector heads | No | Rights and money limits by level (`powers.ts`) |
| Advisers and aides | No | Follow up; act only with a written delegation |
| Directorate, district and facility heads | No | Their own unit and those below it |
| Doctor | Patients in the department now | Diagnosis, orders, notes, discharge |
| Nurse | Patients in the department now | Vital signs, doses, risks, handover |
| Pharmacy, laboratory, radiology | Patients with an order for them | Their own step of the order |
| Reception, records, accounts | Administrative data | Arrival, beds, claims |
| Privacy officer | File numbers and reasons only | Reviews emergency openings |
| Internal audit | Only with an open case | Reviews and never operates |
| Patient | Their own record | Sees who opened it and why |

**Emergency opening.** A written reason opens the record for 4 hours and creates a review due in 48 hours (`config.ts`). The reviewer is never the person who opened it nor their direct manager. A late review goes up one level. The patient is told of the opening and of the outcome.

**Confidential entries.** Mental and reproductive health entries are hidden from teams not treating them, with a note that something is hidden.

### Read-only seats

`watch@st:pres` and `watch@st:cab` are offices, not people. They open the top board, which holds totals and no name. `access.ts` lets them move around (`READS`) and refuses every other action, whatever the screen shows.

## Registers

Each unit has its own incoming and outgoing series for each year. Circulars have a separate series. A number is given once, on approval or on receipt, and is never reused, even if the letter is cancelled.

## Letter and circular states

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> approval
  approval --> returned
  returned --> approval
  approval --> sent : outgoing number
  sent --> received : incoming number
  received --> assigned
  assigned --> answer
  answer --> replied
  received --> replied
  replied --> closed
  draft --> cancelled
  returned --> cancelled
  sent --> cancelled : number kept
  received --> cancelled : number kept
  closed --> received : reopened
```

`asked` is a request for clarification while a letter is with the receiver. A circular is drafted, approved by the person whose level allows it, issued, then read and acknowledged by each recipient. It can be ended or replaced by a newer one.

## What is simulated

- Sign-in, face check, location, device and text messages
- Every person, value, letter, request, claim and amount
- Laboratory and imaging results; the images are drawings
- The sealed log, which is kept in the same browser as the data
- Links with identity, insurance and facility systems

## What a real deployment must add

1. A server that repeats every permission check. A browser cannot protect data from its own user.
2. An identity provider with strong sign-in, linked to employment records.
3. A database behind the `Store` interface, with concurrent editing and version conflicts handled.
4. Encryption in transit and at rest, with managed keys.
5. Backups, tested recovery and a plan for working offline.
6. An independent log that system administrators cannot change.
7. Independent security testing.
8. Clinical approval of everything in `clinical.ts`, `config.ts` and the order checks. All of it is provisional.
9. Legal approval of access rules, retention, confidentiality and e-signature.
10. Approval of posts, limits and rights by the responsible departments.
11. Integration with laboratory, imaging, pharmacy and insurance systems.

## The money thread

`goal → activity → budget line → commitment → purchase or claim → receipt → stock or asset → service given → indicator`

- Each link is an id on the record itself (`src/money.ts`), so `chain()` walks it from a line, a purchase, an item or a device. A link with no record names the post that owes it.
- A line shows approved, committed, paid and left. All four are computed. The last approval commits the money, and the line is read again at that moment.
- A purchase names an item in the yearly purchase plan. An item outside it needs a written reason and one more level of approval.
- Receiving adds a batch (item, batch number, expiry, place, quantity) or a device (place, custodian, state). Dispensing takes from the batch that expires first.
- Cost per service appears only when both the money used and the services exist.
- Money moves between two lines of one chapter by the Finance step, with a reason, and both sides are recorded.

Assumed values to replace: the purchase plan, prices, opening stock, and the amounts and owners of activities `ac11` to `ac13`.

## Service cards and complaints

- `src/cards.ts` holds one card per service: result, who may ask, what is needed and from where, fee, one accountable post, help, complaint route, what happens when systems stop, two indicators and the paying activity. The time is the sum of the published steps, never typed.
- Twelve cards are complete. Any other service shows its owner and "Card being completed" to staff, and nothing to citizens.
- A complaint names a sample facility and a service. It closes only with a written action, and the person then says whether it was solved. "No" opens it again with someone who had no part in it.
- Three complaints about one service in one place within 90 days open a review by themselves.

Assumed values to replace: accountable posts, fees shown as free, the 90-day window and the count of three.

## Relation agreements

- `src/agree.ts` gives each relation a purpose, what moves, a responsible post on each side, a time to answer, an arbiter, what happens when the link stops and a yearly review date. The legal basis stays empty until its owner fills it, and the screen says so.
- A request between two bodies that passes its time goes to the arbiter with the days each side held it. Only the arbiter can then close it, with a written reason.
- Data moves only in the fields the agreement names. Each exchange is logged on both sides.
- Three shared services show one lead, one named part for every other body and one timeline.

Assumed values to replace: purposes, arbiters, the five days to settle, the data fields and the worked timelines.

## Independent oversight

- Every control has three parties: the owner who runs it, the body that follows risk, and internal audit, which only tests it. Internal audit owns none.
- `access.ts` holds the short list of what audit accounts may do. Approving, paying, publishing and editing are refused for every rank, and `assure.test.ts` checks each action.
- A workflow is proposed by its department, checked by Legal Affairs and approved by the department head. Audit may advise, and the advice is stored as advice. Whoever advised does not audit that workflow for 12 months.
- `src/assure.ts` keeps the risk register, the yearly audit plan ordered by risk, and read-only files for outside bodies. A failed control test raises the linked risk by one.
- A rejected finding stays visible with the department's reason.
- Emergency openings go to the data protection officer. Only an unjustified one becomes an audit case.

Assumed values to replace: the body that follows risk (Monitoring and evaluation), risk scores, the plan, the 30-day limit for a read-only file, and who else may verify a qualification.

## Decisions, executive brief and public page

- `decide.ts` holds the decision card on an order: problem, indicator, value when issued, options with cost, choice and reason, accountable post, budget line, target, review date and every later verdict. An order without an indicator goes out as information only.
- On the review date only the issuer decides: continue, amend (with a new target) or stop, each with a reason.
- Indicators are read from the records each time (`measures`). None is typed in.
- `brief.ts` builds the executive brief: four blocks, three figures each at most, and the records behind each figure. With no records it says there is no data. The Minister, the Minister's aides and oversight can open it.
- The same file builds the public page: eight tables, no names, groups under 10 hidden, each dated and downloadable as CSV.
- A paused service (`pauses`) leaves the nearest-place search until it returns.

Assumed values, to be replaced by the Ministry:

| Value | Where | Now |
| --- | --- | --- |
| Days before an unmoved indicator is flagged | `STILL` | 14 |
| Days given for a needed action in the brief | `WITHIN` | 7 |
| Review periods offered | `REVIEW_IN` | 30, 60, 90 days |
| Smallest group shown | `FEW` | 10 |
| Seeded decisions D-18 to D-21, their costs and targets | `seedCards` | invented |

## Implementation plan

`profile/main/rollout.ts` holds the plan shown on the page: existing systems, stages, baseline, cost, ownership, continuity, and what an adopter changes. Costs stay empty until the site survey.

| Assumed value | Now |
| --- | --- |
| First stage | 90 days in one directorate |
| Longest stop of a critical service | 1 hour |
| Most data that may be lost | 5 minutes |
| Backup, and restore test | every day, and every 3 months |
| Cost period | 5 years |
