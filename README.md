# odak-dashboard

The web dashboard of ODAK (Observe, Detect, Analyze, Know). It shows store overviews, aisle heatmaps, branch comparison and shift reports, using the aggregated numbers kept by the central server.

The dashboard currently has a sign-in screen, a list of the stores linked to the account, and a store overview for one date: total entries, entries per hour and, per aisle, the visits and average dwell time. It shows only the values that the central server returns. It never receives person, track or image data.

It is a React app built with [Vite](https://vite.dev/). The chart uses [Apache ECharts](https://echarts.apache.org/).

## Development setup

You need **Node.js 24 LTS** (22.12 or later also works; Node.js 25 is not supported) and npm. `.nvmrc` names the version for `nvm use`. Check with `node -v`.

All package versions are pinned in `package.json`, and `package-lock.json` is committed. Install exactly those versions with:

```sh
npm ci
```

### Run against the local server

The dashboard needs the central server ([`odak-server`](https://github.com/odak-analysis/odak-server)) running on `http://localhost:8000`. Follow its README, and add the dashboard origin to its `.env`:

```
DJANGO_CSRF_TRUSTED_ORIGINS=http://localhost:5173
```

Then start the dashboard:

```sh
npm run dev
```

Open http://localhost:5173 and sign in with an account that is linked to a store in the server admin.

The development server forwards every `/api` request to the central server, so the browser sees one origin and sends the session and CSRF cookies. To use another server address, set `ODAK_SERVER_URL`, for example `ODAK_SERVER_URL=http://localhost:8001 npm run dev`.

### Test data

`npm run test-data` sends test aggregates to the local server, as the edge would, for two days: today in the store's time zone and 2026-12-05.

Test data is only for development. For the end-to-end demo with the real edge run, do not run it; follow the [demo runbook](https://github.com/odak-analysis/odak-edge/blob/main/docs/demo-runbook.md) instead.

1. In the server admin (http://localhost:8000/admin/):
   - create a store with code `store-01` and time zone `Europe/Istanbul`, with the aisles `aisle-01` (Dairy) and `aisle-02` (Bakery);
   - link your account to it under *Store memberships*;
   - select the store in the store list and run *Generate a new edge token*. Copy the token.
2. Send the test data:

   ```sh
   ODAK_EDGE_TOKEN=<edge token> npm run test-data
   ```

   On Windows PowerShell: `$env:ODAK_EDGE_TOKEN="<edge token>"; npm run test-data`.

   Sending it again changes nothing. For another store, set `ODAK_STORE` and `ODAK_TIME_ZONE`; for another server, `ODAK_SERVER_URL`.

3. The script prints the numbers the overview must show:

   | Address | Total entries | Dairy | Bakery |
   |---|---|---|---|
   | `/stores/store-01` (today) | 74 | 9 visits, 28.8 s | 5 visits, 42.0 s |
   | `/stores/store-01?date=2026-12-05` | 22 | 6 visits, 32.6 s | 0 visits, – |

   Today has a measured hour without entries (14:00), shown as 0, and hours that were not measured, shaded grey. To compare with the server endpoint itself, open http://localhost:5173/api/stores/store-01/overview (or add `?date=2026-12-05`) in the same browser while signed in.

## Screens

| Address | Screen |
|---|---|
| `/login` | Sign-in with username and password. |
| `/` | The stores linked to the account. With only one store, the dashboard opens it directly. |
| `/stores/<store code>` | The overview for today in the store's time zone. |
| `/stores/<store code>?date=YYYY-MM-DD` | The overview for the given date, for example `?date=2026-12-05`. |

- Without a session, every screen except sign-in sends the user to sign-in, and no store data is requested. After signing in, the user returns to the address they asked for.
- When the account has more than one store, the overview has a *See all stores* link back to the list; it keeps `?date=`.
- Whenever the server answers `401`, the dashboard returns to the sign-in screen.
- In the chart, a measured hour without entries is labelled 0, and an hour that the edge did not measure is shaded grey, without a bar. A day without any data shows an empty state.
- A store that does not exist or is not linked to the account shows the same message in both cases.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on http://localhost:5173 |
| `npm test` | Runs the tests once ([Vitest](https://vitest.dev/) and Testing Library, no server needed) |
| `npm run lint` | Checks the code with oxlint |
| `npm run test-data` | Sends test aggregates to the local server (see *Test data*) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the production build locally |

## Add or update a dependency

`.npmrc` makes npm save exact versions. Install the package with `npm install <package>@<version>` (`-D` for development tools), run the tests, and commit `package.json` and `package-lock.json` together.

## Related repositories

| Repository | Content |
|---|---|
| [`odak-server`](https://github.com/odak-analysis/odak-server) | Central server |
| [`odak-edge`](https://github.com/odak-analysis/odak-edge) | In-store edge analysis module and setup tool |
| [`odak-docs`](https://github.com/odak-analysis/odak-docs) | Submitted project documents |

## Contributing

Branch, commit, pull request and review rules: https://github.com/odak-analysis/.github/blob/main/CONTRIBUTING.md
