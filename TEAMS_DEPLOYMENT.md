# Search & Rescue Teams test

This repository tests the `teams-integrated-authorization` workflow and the
ArcGIS component migration on Search & Rescue before any change to production
(`jonpedder/search-and-rescue`, which is unchanged). It is a copy of production
commit `a8315e3`, published from `app/` at
`https://jonpedder.github.io/search-and-rescue-teams-test/`.

## What differs from production

| Area | Test copy |
| --- | --- |
| ArcGIS OAuth client | Test client `G0v7gtANMj18q3sy` (`app/settings.js`, `app/src/teams-oauth.js`) |
| Teams app | New app ID `c2b84e17-93a6-4f0d-8b5e-2a7d16e4f359`, named **Search & Rescue Test**, with a personal app and a channel tab |
| Browser storage | Own OAuth client keys and SDK namespace (`search-and-rescue-teams-test`), so it does not share sign-in with production on `jonpedder.github.io` |
| Deprecated APIs | SDK 5.0 components replace the Search, Home, Zoom, ScaleBar, LayerList, Legend, BasemapGallery, Bookmarks, Locate, Compass, CoordinateConversion, Print, Sketch and Expand widgets; the Measurement widget becomes the 2D distance and area measurement components; `geometryEngine` becomes geometry operators; `watch()` becomes `reactiveUtils.watch` (shared helper `app/arcgis-sdk.js`) |
| Sign-in in Teams | The Teams host signs in once and renews the session (below). Each page shows **Checking your ArcGIS session…** until the credential arrives |
| Deployment | The Pages workflow deploys after the unit tests only |
| Data | Uses the same live layers as production. The test copy is **not** read-only |

Standalone (outside Teams) the pages behave as production and the gate in
`app/src/teams-gate.js` stays inactive.

## Sign-in and session renewal

The Teams tab opens `teams-host.html`. It shows **Restoring your ArcGIS
session…**, signs in once with the ArcGIS authorization-code flow (PKCE) and
passes the credential in memory to the Planning, Operations, Analysis and
Settings pages, which load in its iframe.

- The refresh token is limited to 12 hours, so users sign in about once a day.
- The host renews the access token before it expires and when the tab becomes
  visible, Teams resumes the app or a page asks for the credential.
- Signing out removes the saved state and revokes the refresh token.

Storage risk: pages on `jonpedder.github.io` share one browser origin, so any
page there could read the saved refresh token. The 12-hour limit and
revocation on sign-out reduce, but do not remove, that risk.

## Before installing (owner)

These redirect URIs must be registered on the **test** OAuth client
(`G0v7gtANMj18q3sy`):

- `https://jonpedder.github.io/search-and-rescue-teams-test/teams-oauth-callback.html`
- `https://jonpedder.github.io/search-and-rescue-teams-test/` and each page
  (`index.html`, `operations.html`, `analysis.html`, `settings.html`)
- `https://jonpedder.github.io/search-and-rescue-teams-test/oauth-callback.html`

## Install in Teams

1. Zip `app/teams-app/manifest.json`, `color.png` and `outline.png` with the
   files at the ZIP root (`Search-And-Rescue-Teams-Test-v1.0.0.zip`).
2. In Teams, select **Apps** > **Manage your apps** > **Upload an app** >
   **Upload a custom app**, choose the ZIP and select **Add**.
3. In a channel select **+**, choose **Search & Rescue Test** and **Save**.
4. Select **Sign in with ArcGIS** and confirm Planning opens.

## Test plan

1. **Navigation**: move between Planning, Operations, Analysis and Settings
   without another sign-in.
2. **Tab switching**: switch to other Teams tabs and back; the app restores
   without asking for sign-in.
3. **Map tools**: search, layers, basemaps, bookmarks, measurement and sketch
   work on Planning and Operations.
4. **Console**: no ArcGIS deprecation warnings.
5. **Sign-out**: the header sign-out returns the tab to the sign-in card.

## Test results

| Date | Client | Result |
| --- | --- | --- |
| 2026-12-29 | Local Chromium (signed out) | `npm test` passes; Playwright 59 passed, 4 skipped (7 load-related failures passed on rerun); no deprecation warnings |
