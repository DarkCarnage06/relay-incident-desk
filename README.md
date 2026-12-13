# Relay · Incident desk

[Try the live demo](https://relay-incident-desk.vercel.app) · [Run with MongoDB](#run-with-mongodb) · [Test results](https://github.com/DarkCarnage06/relay-incident-desk/actions/workflows/ci.yml)

Relay helps a small on-call team answer three questions during an outage. What broke? Who owns the next step? What has already been tried?

Each incident keeps its current state, service, owner, severity and timestamped updates together. The queue stays beside the selected record on desktop. On a phone, the record opens in a dedicated view.

![The incident queue and the timeline for a checkout failure](docs/desk.png)

[View the phone layout](docs/mobile.png) · [Product scope](PRODUCT.md) · [API routes](server/app.js) · [Browser tests](tests/workflow.spec.js)

## Try it in a minute

**On Vercel**, the public [browser demo](https://relay-incident-desk.vercel.app) opens immediately with nine sample incidents. Try the two-tab walkthrough below in one browser profile. Select **Browser demo → Reset demo** to start over. This build uses the same React components, schemas and incident logic with [browser-local storage](client/showcase.js). Visitors never share a writable database. To reproduce this build use `npm ci`, `npm run build -- --mode showcase` and `npx vite preview`.

**For the full MERN application**, follow [Run with MongoDB](#run-with-mongodb). To try the Express API without setting up a database, use the local demo below.

Use Node.js 22.13+ and npm. From the repository root, run the following commands.

```sh
npm ci
npm run build
npm run demo
```

Open [http://127.0.0.1:4300](http://127.0.0.1:4300). **Demo workspace** starts Express with nine fictional incidents in memory. Reloading the browser keeps saved updates. Restarting the demo server resets the data. Use the next section to persist records in MongoDB.

### A short demo

1. Open **Elevated checkout failures**. The latest note links timeouts to a gateway adapter. Set the status to **Monitoring**, type “Rollback complete. Watching card success rates.” and post the update.
2. Open the same record in a second tab using **Copy incident link**. Write a draft in that tab. In the first tab, choose **Resolved**, add a recovery note and resolve the incident.
3. Try posting the old draft from the second tab. Relay rejects the stale write. Use **Refresh** in the error message to recover the latest version and keep the draft. Review the new state before choosing whether to reopen.
4. Check **Services** to see the remaining active incidents, then **Activity** to trace updates across services.

## Run with MongoDB

Install Docker with Compose or use an existing MongoDB server. Stop the demo process first. If using Docker, this command starts MongoDB 8 on the loopback interface with a named volume.

```sh
docker compose up -d --wait
```

The default database is `mongodb://127.0.0.1:27017/relay`. To change it, copy `.env.example` to `.env`, then set `MONGODB_URI` to a URI that includes the database name. The default `PORT` is 4300. Never commit credentials.

```sh
npm ci
npm run build
npm run seed
npm start
```

Seeding is optional. It inserts missing sample IDs using `$setOnInsert` and preserves edits to existing incidents. Open [Relay](http://127.0.0.1:4300) and check for **Connected**. Restart the server to verify persistence. If the connection fails, startup stops and reports the problem. To stop the local database while preserving the volume, run `docker compose down`.

For development, run `npm run api` and `npm run dev` in separate terminals. Open the Vite address printed in the second terminal. The dev proxy expects Express on port 4300. If you change that port, update [vite.config.js](vite.config.js) as well.

## How it works

| Layer | Responsibility |
| --- | --- |
| React 19 and Vite | [App](client/App.jsx) owns the queue, selected ID, request state and view. [Queue](client/Queue.jsx) derives filtered results. [Details](client/Details.jsx) renders the timeline and keeps drafts per tab and incident. |
| Shared contracts | [Zod schemas](shared/rules.js) trim strings, restrict field lengths and allowed values, and reject extra fields. Express validates every write independently. |
| Node.js and Express 5 | [Routes](server/app.js) check request shape, load the current version, call the [domain functions](server/domain.js) and return JSON. The same server serves the built frontend. |
| MongoDB | The [native driver adapter](server/store.js) stores one document per incident. Its compound index matches the queue order by latest update and ID. The memory adapter implements the same operations for isolated tests and demos. |

### Why a version number?

Two people can read version 3 before either clicks save. Checking the version in JavaScript catches an already stale form, but a second write could still arrive between the check and the database call. Relay uses `replaceOne({ _id, version: 3 }, updatedDocument)` with the next version set to 4. Only one write matches. The other gets HTTP 409 and the operator can review the latest timeline.

Events are embedded so a status change and its timeline entry succeed together. Open incidents can move between stages or receive a note without a status change. Reopening a resolved incident always returns it to **Investigating**. The progress indicator shows position in the workflow. The timeline records the actual events, including skipped or repeated stages.

### API

Send JSON on writes. The server assigns IDs, initial status, version and timestamps.

| Method and path | Input | Success |
| --- | --- | --- |
| `GET /api/incidents` | None | 200 with `mode` and the sorted `incidents` array |
| `POST /api/incidents` | `title`, `description`, `service`, `priority`, `owner` | 201 with the new incident |
| `PUT /api/incidents/:id` | All five editable fields and the current numeric `version` | 200 with updated details and a new event |
| `POST /api/incidents/:id/updates` | `status`, `note`, `version` | 200 with the appended event and next version |

A sample update for a freshly seeded `INC-1048` follows. Check the current version first if you have already edited it.

```json
{ "version": 3, "status": "Monitoring", "note": "Rollback finished. Watching latency." }
```

Errors use an `error` string. Important responses include 400 for bad input, 404 for a missing record, 409 for a conflict, 413 for a body over 16 KB, 415 for the wrong content type, 422 for a disallowed or empty change and 503 for a storage error.

## Verification

| Command | Coverage |
| --- | --- |
| `npm test` | Seven HTTP tests cover lifecycle, invalid input, malformed requests, stale forms, simultaneous writes, storage failure and example ordering. |
| `npm run test:mongo` | One real MongoDB test checks persisted BSON dates, version matching, ordering and a second client read. It creates and removes a uniquely named collection in `relay_tests`. Override the URI with the environment variable `TEST_MONGODB_URI` for a dedicated test database. |
| `npx playwright install chromium` | Downloads the browser once. |
| `npm run build` followed by `npm run test:e2e` | Seven Chromium tests cover creation through reopening, search and filters, concurrent tabs, network recovery, narrow screens, draft recovery and axe checks against isolated Express servers. An eighth test builds the public demo and verifies that changes persist, conflicting edits are caught, separate browser profiles stay isolated and reset works. |

### Bugs caught during development

- Navigating away from a record discarded an unfinished note. The composer now reads a tab-scoped draft by incident ID and removes it after a successful post. The mobile test switches between records and reloads the page.
- Refreshing on a narrow screen could open the first incident without a selection. The queue now stays visible until an incident is chosen.
- A stale form could lose its note during conflict recovery. Refreshing now retains the note and resets the proposed action to match the updated record.

## AI development experience

OpenAI Codex assisted with planning, implementation, debugging, tests and documentation. [CodeZero AI IDE (Code0)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) was used in VS Code for local code navigation and revision review. The following entries cover the extension features actually used. Its authenticated AI chat and team index were unavailable, so no generated code or recommendations are attributed to those features.

| Code0 activity | What it helped inspect | Independent verification and outcome |
| --- | --- | --- |
| Trace request validation | Used the local Files tree to follow `server/app.js` into `shared/rules.js` and compare accepted inputs with the fields controlled by the server. | Sent invalid choices, blank strings and extra properties through HTTP. Requests returned 400 and no documents were created. |
| Review database writes | Opened `server/store.js` through Files to compare the MongoDB replacement filter with the memory implementation. | Forced concurrent requests to share the same version and tested stale replacement against MongoDB. Only one concurrent write succeeded. |
| Check the draft fix | Used CodeZero’s Toggle Inline Blame in `Details.jsx` to distinguish the earlier stage rendering from the new draft-handling code. | Compared the working changes with Git and tested a stale draft in two browser tabs. The note survived refresh. |
| Review regression coverage | Used the local change markers and Files tree to inspect `App.jsx`, `Details.jsx` and the accompanying changes in `tests/workflow.spec.js`. | Ran the mobile Back, view switching and reload test. The draft stayed attached to the original incident and cleared after posting. |

## Scope and limitations

- This is a local shared workspace without authentication, authorization or tenant separation. Keep it on loopback and use fictional data. Owner names and services are fixed choices.
- The client fetches the full queue. Another operator’s changes appear on refresh or when a conflict is detected. For large teams, add pagination, per-incident detail reads and server-sent updates.
- Each incident is limited to 200 timeline entries, including the opening report. An archive or separate event collection would suit long-running incidents. There is no hard delete.
- Draft notes use browser session storage when available. They are local to a browser tab. Only submitted updates reach MongoDB. The application does not ingest alerts or page responders.
- Browser coverage is Chromium only. Automated accessibility checks cover selected screens and do not replace manual assistive technology testing.
