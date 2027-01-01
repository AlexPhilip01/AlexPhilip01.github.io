# Phase 6C: how to release

## 1. What is published, and from where

| Output | Where | Made by |
|---|---|---|
| Web page and web app | <https://alexphilip01.github.io/rhul.html> | GitHub Pages, from the branch `main` of this repository, root folder. There is no build step |
| Desktop installers, source archive, files for another web server | the release `rhul-v<version>` | `.github/workflows/rhul-release.yml` |

## 2. A new version, step by step

1. Work on a branch. Never on `main`.
2. Change the number in `rhul/version.json` and in `rhul/desktop/package.json`.
3. `python3 rhul/tools/make_precache.py`. **Without this, installed copies do not notice the change, and the build stops.**
4. `python3 rhul/tools/write_6c_dependencies.py` and `python3 rhul/tools/write_6c_registers.py` when files, sources or packages changed.
5. Commit and push. The workflow builds on Windows, macOS and Linux, installs each package, starts it with the connection cut, tries the page in Chrome, Edge, Firefox, Safari and the simulated phones, and puts everything in a **draft** release. `[browsers]` in the message leaves out the desktop builds.
6. Read the results. A red job is a failure, not a formality.
7. Pull request to `main`, with the results. Write down the commit `main` is on: that is the way back.
8. Merge with a merge commit. Wait for *pages build and deployment* under *Actions*.
9. Check the public page, see section 4. Publish the draft release.

## 3. How an update reaches people

- Somebody who opens the page with a connection gets the version on the server. GitHub lets browsers keep files for ten minutes, so within ten minutes after publishing a first-time visitor can get a mixture. The offline copy cannot: it is only accepted when every file matches its checksum in `precache.json`.
- An installed or saved copy goes on with its complete old version, fetches what changed in the background, and uses the new one from the next start.
- The desktop application does not look for updates, because it makes no connection.

## 4. Check after publishing

```bash
python3 rhul/tools/check_deployed.py https://alexphilip01.github.io/
```

fetches every file of `precache.json` from the public address and compares it with the checksum. Then open the page once by hand: introduction, drive, walk, search, *Ready to use without the internet*.

## 5. Way back

```bash
git checkout main && git pull
git revert -m 1 <merge commit>
git push
```

`main` was on `c9fc2de8f60ec3c7b2d9d4c833e6474bfac8882e` (Phase 6B) before Phase 6C. Going back to it also takes back the correction for Safari.
People with a saved copy: the old version has no service worker file, so the browser finds `rhul-sw.js` missing and keeps the saved 6C copy until the site data are cleared. To make them go back too, leave `rhul-sw.js` and `rhul/precache.json` in place and revert only the other files, then run step 3.

## 6. Signing

**Nothing is signed or notarised.** The Mac application carries an “ad hoc” signature: it proves that the file is intact, not who made it. What is needed for real signatures:

| System | Needed | Then |
|---|---|---|
| macOS | Membership of the Apple Developer Program (paid yearly), a *Developer ID Application* certificate, an app-specific password | Secrets `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` in the repository; in `package.json` remove `"identity": "-"`, set `"hardenedRuntime": true` and `"notarize": true`; in the workflow remove `CSC_IDENTITY_AUTO_DISCOVERY` |
| Windows | A code-signing certificate from a recognised authority, or Azure Artifact Signing | `win.signtoolOptions` or `win.azureSignOptions` in `package.json`, with the secrets. SmartScreen can still warn until the file is known |
| Linux | nothing | `SHA256SUMS.txt` in the release |

Keep certificates out of the repository.

## 7. By hand, without GitHub

See the README in `RHUL_Digital_Campus_Source.zip`, or:

```bash
cd rhul/desktop && npm ci && node node_modules/electron/install.js && npm run mac   # or win, linux, each on its own system
python3 rhul/tools/make_packages.py <folder>                                        # the two archives
```
