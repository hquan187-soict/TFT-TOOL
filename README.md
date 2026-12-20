# TFT Tool

A Teamfight Tactics companion for planning a board, finding a use for spare components and checking how a comp performs in ranked games. The interface is available in Vietnamese and English.

![A K/DA board with eight units, their items and active traits in the team builder](docs/images/builder.png)

[Run locally](#run-locally) · [Try a board](#try-a-board) · [How the data fits together](#how-the-data-fits-together) · [Optional setup](#optional-setup) · [Tests](#tests)

## Run locally

Use **Node.js 22** and npm. The repository includes the Set 19 catalog, artwork and example boards. You can explore them without a database or API key.

If you downloaded a ZIP, open a terminal in the extracted project and start with `npm ci`.

```sh
git clone https://github.com/hquan187-soict/TFT-TOOL.git tft-tool
cd tft-tool
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use the language control at the top right to switch between **VI** and **EN**. With nvm installed, `nvm use` selects the version in [.nvmrc](.nvmrc) before you install dependencies.

The local demo uses reference boards. A dash in the ranked table means the statistic is unavailable. Item suggestions can still show values from the bundled examples. Player search and leaderboards require a Riot API key. Seeing a missing Supabase configuration warning in development is expected when running the demo.

## Try a board

1. On **Đội hình** (`/`), find **Neeko & Akali**. Expand the row to inspect positioning, then choose **Mở trong Xếp đội**.
2. In **Xếp đội** (`/builder`), move a champion to a different hex. Try adding another unit and watch the trait counts change.
3. Choose **Sao chép link** to share the board, including positions and items. **Xuất mã in-game** copies the champion lineup for the in-game Team Planner. A link copied from localhost works on your machine. To share it with a friend running their own copy, replace the host with theirs.

### Start with the items you have

Open **Xoay theo mảnh đồ** (`/items`) and pick a Rod, Tear, Bow, Sword and Glove. Compare the items you can make now with the components each suggested comp still needs. Select a bench slot to remove it. The bench accepts duplicates and holds up to eight components.

![Five components on the bench, suggested teams on the left and craftable items on the right](docs/images/items.png)

### Look up a champion

Open **Dữ liệu** (`/database`), search for Neeko and select her portrait. The panel shows how her ability scales with star level and which items to build first. The other tabs cover traits, augments, recipes and shop odds.

![Neeko's ability, stats by star level and item progression in the champion panel](docs/images/neeko.png)

| Other tools | What to try |
| --- | --- |
| `/rewards` and `/collab` | Check a reward table or compare Collab options for a pool of champions. |
| `/flex-toc-he` | Explore trait combinations for different board sizes. |
| `/tier-list` and `/builds` | Compare tiers and item combinations once ranked aggregates are available. |
| `/player` | Select a region and enter a Riot ID in the form `Name#Tag`. Open a past board in the builder. |

## How the data fits together

```mermaid
flowchart LR
    DD["Data Dragon and patch notes"] --> Static["Catalog sync"]
    Static --> Files["Versioned JSON and artwork"]
    Static --> DB[("Supabase / PostgreSQL")]
    Matches["Riot ranked matches"] --> Batch["Python batch job"]
    Batch --> DB
    Files --> Web["Next.js App Router"]
    DB --> Web
    Web --> UI["React interface"]
    UI --> API["Player and leaderboard routes"]
    API --> Riot["Riot API"]
    API <--> Cache[("Riot response cache")]
```

**Game data.** The [patch parser](src/lib/data/patches/parse-patch-notes.ts) turns Riot's articles into versioned changes. The [static sync](scripts/sync-live-static.ts) combines catalog data, translations and patch adjustments for `static_entities`. The web app can also read the [bundled catalog](src/lib/data/catalog) and [local artwork](public).

**Ranked matches.** The [Python pipeline](scripts/kaggle/train_meta_v2.py) collects ranked matches from VN2, KR, NA1 and EUW1 by default. It groups similar boards using cosine nearest neighbors and Louvain communities. Two LightGBM models estimate top-four probability and placement. Training and validation split by match so players from the same lobby stay together.

**Publishing.** PostgreSQL stores comps, entity statistics, daily tiers and champion builds. The [sync status](src/lib/sync/sync-status.ts) records which patch has enough games to publish. When Riot masks game versions, the crawler matches the set and game timestamp against the [release calendar](src/lib/data/patches/tft19-releases.json). Riot publishes dates without a regional rollout time. The crawler skips the UTC date of each update and excludes older matches, including cached ones. The catalog can move ahead while ranked pages keep the last published sample until at least 200 eligible matches are available.

**Player lookup.** [Route handlers](src/app/api) validate requests and call the [Riot client](src/lib/riot) on the server. The shared cache reduces repeat requests. Pinned comps and saved friends live in the browser.

| Layer | Tools and responsibilities |
| --- | --- |
| Web | Next.js 15 App Router, React 19 and strict TypeScript. Server rendering and cached reads feed interactive filters and the board editor. |
| Interface | Tailwind CSS, Lucide React and locally hosted Google Sans Flex. |
| Storage | Supabase, PostgreSQL, row-level security and [SQL migrations](supabase/migrations). |
| Analysis | Python 3.11, pandas, NumPy, PyArrow, scikit-learn, NetworkX and LightGBM. |
| Delivery | GitHub Actions runs checks. Vercel serves the web app. Scheduled data jobs run on the main branch of this repository. |

## Optional setup

Copy [.env.example](.env.example) to `.env.local` if you want live features. Fill in only the values you need and restart the dev server. Use your own accounts and a separate development database.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_ACTIVE_SET_ID` | Defaults to `TFT19`. The catalog must support the selected set. |
| `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project URL and publishable or anon key for public reads under row-level security. |
| `RIOT_API_KEY` | Server-side player and leaderboard requests. Obtain a key from the [Riot Developer Portal](https://developer.riotgames.com/). |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged server operations and data imports. |
| `ADMIN_SECRET_KEY` | A long, random secret for admin access. Leave blank to keep admin login disabled. |
| `CURRENT_PATCH` | Optional fallback override. Leave unset for automatic patch selection. |

Only public configuration belongs in `NEXT_PUBLIC_*`. Keep secrets out of commits, screenshots and client code.

### Populate a development database

1. Create a separate Supabase project. Run the SQL files under [supabase/migrations](supabase/migrations) in numerical order, from `001` through `010`.
2. Set the Supabase URL and keys in `.env.local`. The standalone sync script reads `.env` automatically. Pass `.env.local` explicitly when using the commands below.
3. Preview the static sync. It can fetch remote game data. Run the second command only when you intend to write to the configured project.

```sh
npx tsx --env-file=.env.local scripts/sync-live-static.ts --dry-run
npx tsx --env-file=.env.local scripts/sync-live-static.ts
```

Static sync supplies game entities. Ranked aggregates come from a separate job. Before each ranked publication, the [static workflow](.github/workflows/sync-live-static.yml) checks Riot’s patch notes, tests generated changes and syncs the catalog to Supabase. The crawler then reads the updated release calendar from `main`. If this check fails, the last published sample stays online. The [ranked workflow](.github/workflows/update-tft-meta.yml) runs at 03:00 and 15:00 Vietnam time (08:00 and 20:00 UTC). Each run targets a rolling sample of 10,000 ranked matches across four regions, with a four-day window and a 90-minute crawl budget. The job has a two-hour timeout. API limits, a new release or a quiet region can reduce the sample size. Both run on the original repository's main branch, regardless of visibility. Forks only run CI by default.

After publishing, the job uses a short-lived admin session to invalidate cached pages on the original deployment. The session uses the same `ADMIN_SECRET_KEY` as the server.

The ranked job encrypts its checkpoint with GnuPG and the GitHub Actions secret `CHECKPOINT_KEY` before caching it. Only the encrypted archive goes into the checkpoint cache. A manual run with `push_to_supabase` disabled leaves the published results and shared checkpoint untouched. If rotating the key, clear the encrypted checkpoint cache first.

The Python job uses `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `RIOT_API_KEY` from its environment. Running the training script directly enables database writes by default.

## Tests

```sh
npm run typecheck
npm run lint
npm test
npx tsx scripts/fetch-patch-notes.ts --offline --check
```

To check the production build, stop the dev server, run `npm run build`, then `npm start`.

The Python tests work with local fixtures. In a Python 3.11 virtual environment, run the following from the project root.

```sh
python -m pip install -r scripts/kaggle/requirements.txt
python scripts/kaggle/test_crawl_rollover.py
python scripts/kaggle/test_meta_pipeline.py
python scripts/kaggle/sync_notebook.py --check
```

## Credits

Game data and artwork come from Riot Games, Data Dragon and [CommunityDragon](https://communitydragon.org/). The Team Planner mappings include calibration data from [tactics.tools](https://tactics.tools/). Google Sans Flex ships with its [font license](public/fonts/google-sans-flex/OFL.txt).

TFT Tool isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
