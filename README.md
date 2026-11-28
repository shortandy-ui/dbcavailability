# Weekly Bowls Availability

A single-page app for a bowls club to manage weekly fixtures and player
availability. Two admins (password-protected) manage teams, players and
fixtures; anyone with the link can mark availability.

This version is built to run on **Azure Static Web Apps**, deployed
automatically from **GitHub**. Data is stored in **Azure Table Storage**
via a small Azure Functions API, so it works outside Claude and is shared
by everyone who opens the site.

## What's in this repo

```
index.html              the whole app (frontend)
api/                     Azure Functions (the backend)
  kv-get/                GET  /api/kv/{key}   – read a value
  kv-set/                POST /api/kv/{key}   – write a value
  shared/tableClient.js  Table Storage connection helper
  package.json           API dependencies (@azure/data-tables)
staticwebapp.config.json routing config for the Static Web App
.github/workflows/       GitHub Actions deployment workflow
```

## One-time setup

You need two Azure resources: a **Static Web App** (hosts the site + API)
and a **Storage Account** (holds the actual data in a table).

### 1. Push this repo to GitHub

Create a new repository on GitHub and push everything in this folder to
it (the `main` branch).

### 2. Create an Azure Storage Account

This is where fixtures, availability, teams, etc. actually live.

1. In the [Azure Portal](https://portal.azure.com), create a new
   **Storage Account** (any name, e.g. `bowlsclubstorage`). The cheapest
   tier (Standard, Locally-redundant storage) is more than enough.
2. Once created, go to **Access keys** and copy a **Connection string**.
   You'll need this in step 4.

### 3. Create the Static Web App

1. In the Azure Portal, create a new **Static Web App**.
2. Choose **Free** plan (fine for a club site).
3. Under **Deployment details**, sign in with GitHub and select this
   repository and the `main` branch.
4. Build details:
   - **Build presets**: Custom
   - **App location**: `/`
   - **Api location**: `api`
   - **Output location**: *(leave blank)*
5. Click **Review + create**, then **Create**.

Azure will automatically add a `AZURE_STATIC_WEB_APPS_API_TOKEN` secret to
your GitHub repo and commit/update the workflow file — the one already in
this repo (`.github/workflows/azure-static-web-apps.yml`) matches what it
expects, so the first deployment should just work.

### 4. Connect the Storage Account to the site

The API needs to know where to save data.

1. Go to your new Static Web App resource in the Azure Portal.
2. Open **Settings → Environment variables** (older portal versions call
   this **Configuration**).
3. Add a new application setting:
   - **Name**: `AZURE_STORAGE_CONNECTION_STRING`
   - **Value**: the connection string you copied in step 2.
4. Save. It can take a minute or two to apply.

### 5. Done

Push any change to `main` (or just wait for the first deploy to finish)
and open the URL Azure gives your Static Web App
(`https://<something>.azurestaticapps.net`). You should see the app, and
data you enter will now be shared by anyone who opens that link — no
Claude account or connection needed.

## Local development (optional)

If you want to run this on your own machine before deploying:

```bash
npm install -g @azure/static-web-apps-cli azure-functions-core-tools@4
cd api
npm install
cp local.settings.json.example local.settings.json
# edit local.settings.json and paste in your real connection string
cd ..
swa start . --api-location api
```

Then open the local URL it prints (usually `http://localhost:4280`).

## Admin access

Default admin passwords are `admin1pass` and `admin2pass` — change these
immediately from the Admin tab once the site is live (Change your
password), for both Administrator 1 and Administrator 2.

## Backups

The Admin tab has a **Backups** section. The newest 3 backups are kept
(stored in the same `BowlsKV` table as `backup-0`, `backup-1`, `backup-2`
plus a `backups-index` list). A backup is made automatically once a day
when an admin signs in, and before every restore, spreadsheet upload and
season reset. Restoring replaces teams, players, fixtures, availability and
the club title — admin passwords are never changed by a restore.

## Uploading fixtures from a spreadsheet

Admin → **Upload fixtures from a spreadsheet** accepts `.xlsx`, `.xls` or
`.csv`. Column headings: Team, Date, Time, Opposition, League, Format,
Home/Away, Kit, Comments (only Team, Date and Opposition are required).
A preview shows which rows will be added, which already exist, and which
have problems, before anything is saved. "Download blank template" gives a
ready-made CSV that opens in Excel.

It also reads the club's printed fixture-card layout directly (month
headings, then Day | Date | Opponent | H/A | Time | Format | Kit | League).
Only actual matches are imported (a named opponent and a league/friendly);
club events, notes, byes and knockout rounds without an opponent are
skipped. The team comes from the League column (EHBL Div … B/G → East Herts
B/G, WHBL → WHBL, NHWBA → North Herts Ladies Shield, SDMBL/Friendly/Tour →
Friendly/SDMBL, County League → County League, created if needed).

## Notes

- Large values (a full season's availability, or a backup) are split into
  30,000-character pieces by the API, because Azure Table Storage limits a
  single text field to 64 KB.

- There's no user login for regular members — anyone with the link can
  mark anyone's availability, the same way a paper sign-up sheet works.
  Only the Admin tab is password-protected.
- All data (teams, players, fixtures, availability) lives in one Azure
  Table called `BowlsKV`. Deleting the Storage Account deletes all of it.
- The passwords are stored as SHA-256 hashes, not plain text, but this is
  a lightweight club tool, not a security-audited system — don't reuse a
  sensitive password for it.
