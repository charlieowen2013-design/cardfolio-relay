# Price relay

Downloads Cardmarket's public daily price guide and singles catalogue, slims them, and publishes them from a
GitHub branch so the app can read them for free. Runs on GitHub Actions; no server and no dependencies (Node 20+).

## Set up (about 10 minutes)
1. Create a new **public** GitHub repo and copy the *contents* of this `relay/` folder into its root
   (`scripts/`, `tests/`, `.github/`, `games.json`, `package.json`).
2. Repo Settings > Actions > General: allow workflows, and set Workflow permissions to **Read and write**.
3. Actions tab > "Price guide relay" > Run workflow with **discover** ticked. The log lists each Cardmarket
   `idGame` with a sample card, so you can spot One Piece, Gundam and Yu-Gi-Oh!.
4. Add the ids you want to `games.json`, for example `"onepiece": { "idGame": 99, "label": "One Piece" }`
   (use the real id from step 3). Keys must be one of: mtg, pokemon, yugioh, onepiece, gundam.
5. Run the workflow again (discover unticked). It publishes to the `data` branch.
6. In the app, set `RELAY_BASE_URL` in `src/config.ts` to
   `https://raw.githubusercontent.com/<user>/<repo>/data/data` and list the same games in `CATALOG_GAMES`.

## Schedule
Cardmarket rebuilds each game's price guide once a day overnight (around 02:45 CET). The workflow runs daily at
04:30 UTC, after that. The catalogue only changes when new releases are added.

## Checks
- `npm test` runs the parsing tests against fixtures.
- If Cardmarket changes a file's shape the run fails with the keys it saw, and GitHub emails the repo owner,
  rather than publishing bad data. The previous published files stay in place.
- GitHub may delay scheduled runs, and can pause them on a public repo after about 60 days without repository
  activity. Check the Actions tab now and then.

## Notes
- Prices are euros, all sellers, all languages. The guide has no per-country breakdown.
- Cardmarket's terms still apply to this data. Check them before publishing the app widely.
