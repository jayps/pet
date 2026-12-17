# Releasing

Releases are automated by `.github/workflows/release.yml`. Nobody edits the version number or the changelog by hand.

## How a release happens

1. Commits land on `main` using [Conventional Commits](https://www.conventionalcommits.org/) (see below).
2. On every push to `main`, [release-please](https://github.com/googleapis/release-please) opens or updates a **release PR**. That PR bumps the version in `package.json`, `package-lock.json` and `.release-please-manifest.json`, and updates `CHANGELOG.md`.
3. Merging the release PR makes release-please create the tag (`vX.Y.Z`) and the GitHub release.
4. The same workflow run then builds the installers on `macos-latest` and `windows-latest` and attaches them to that release:
   - `Pet-X.Y.Z-mac-arm64.dmg` and `Pet-X.Y.Z-mac-x64.dmg`
   - `Pet-X.Y.Z-win-x64.exe` (NSIS installer)

If an installer build fails, fix the cause and run the **Release** workflow by hand (Actions → Release → Run workflow) with the existing tag. It rebuilds that tag and replaces the files on the release.

## Commit prefixes

| Prefix | Effect on the version | In the changelog |
| --- | --- | --- |
| `fix:` | patch (0.1.0 → 0.1.1) | yes |
| `feat:` | minor (0.1.0 → 0.2.0) | yes |
| `feat!:` / `fix!:` or a `BREAKING CHANGE:` footer | major — but only a minor bump while the version is below 1.0.0 | yes |
| `perf:`, `revert:` | patch | yes |
| `docs:`, `chore:`, `refactor:`, `test:`, `ci:`, `build:`, `style:` | no release on their own | hidden |

If the repository squash-merges pull requests, it is the PR title that must follow the convention.

To force a specific version, add a `Release-As: 1.0.0` footer to a commit body.

The manifest is seeded with `0.1.0`, which release-please treats as already released. The first release PR will therefore propose `0.2.0`. Add a `Release-As:` footer if a different first version is wanted.

## One-time repository settings

- **Settings → Actions → General → Workflow permissions**: tick **Allow GitHub Actions to create and approve pull requests**. Without it release-please cannot open the release PR. The workflow itself requests `contents: write` and `pull-requests: write`.
- Pull requests opened with the default `GITHUB_TOKEN` do not trigger other workflows. If checks are later required on the release PR, create a personal access token or GitHub App token and pass it to the release-please step as `token`.

## Code signing (optional)

The installers are built unsigned until these repository secrets exist (Settings → Secrets and variables → Actions). Each platform is signed as soon as its own secrets are present; nothing else needs to change.

| Secret | Used for |
| --- | --- |
| `MAC_CSC_LINK` | Base64 of the Developer ID Application certificate exported as `.p12` |
| `MAC_CSC_KEY_PASSWORD` | Password of that `.p12` |
| `APPLE_API_KEY_P8` | Contents of the App Store Connect API key (`AuthKey_XXXX.p8`) used for notarization |
| `APPLE_API_KEY_ID` | Key ID of that API key |
| `APPLE_API_ISSUER` | Issuer ID shown above the team keys list in App Store Connect |
| `WIN_CSC_LINK` | Base64 of the Windows code-signing certificate exported as `.pfx` |
| `WIN_CSC_KEY_PASSWORD` | Password of that `.pfx` |

Notarization runs only when the macOS certificate and all three `APPLE_*` secrets are set. To produce the base64 value: `base64 -i cert.p12 | pbcopy` on macOS, or `[Convert]::ToBase64String([IO.File]::ReadAllBytes('cert.pfx')) | Set-Clipboard` in PowerShell.

Unsigned builds still install: Windows shows a SmartScreen warning (More info → Run anyway), and macOS blocks the app until it is allowed with right-click → Open or in System Settings → Privacy & Security.

## Building an installer locally

```sh
npm run dist
```

This builds for the machine it runs on and writes to `release/`.
