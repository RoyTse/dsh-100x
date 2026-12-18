# dsh-100x — 100x Engineer adapter for DeepSeek Harness

[![CI](https://github.com/RoyTse/dsh-100x/actions/workflows/ci.yml/badge.svg)](https://github.com/RoyTse/dsh-100x/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/RoyTse/dsh-100x)](https://github.com/RoyTse/dsh-100x/releases)
[![npm](https://img.shields.io/npm/v/dsh-100x)](https://www.npmjs.com/package/dsh-100x)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Makes the [100x Engineer skill suite](https://github.com/DeadInternetStudios/100x-engineer-skill) work as a first-class DSH plugin, including live builder, primary-judge and backup-judge configuration on the plugin page.

Published on npm as [`dsh-100x@1.0.0`](https://www.npmjs.com/package/dsh-100x/v/1.0.0) and as a [GitHub Release](https://github.com/RoyTse/dsh-100x/releases/tag/v1.0.0).

中文使用教程见 [`docs/USAGE.zh-CN.md`](docs/USAGE.zh-CN.md)。

**Requires** DeepSeek Harness `^0.3.0-rc.2` (the compatible `0.3.x` line) and Node.js 22 or newer. The upstream `100x` CLI and its skills are installed separately with the pinned upstream release; this plugin adds the DSH adapter and does not repackage the upstream skills.

## What it contains

| Path | Role |
|---|---|
| `index.js` | Host half of the `100x-config` row. Exposes volatile Config fields: read-only builder display (`builderProvider`, `builderModel`), primary judge (`reviewProvider`, `reviewModel`), and backup judge (`reviewFallbackProvider`, `reviewFallbackModel`). Accepted primary routes are mirrored with `100x config role review --provider <provider> --model <model> --global`; the backup runs `100x config role fallback --model <model> --option dshProvider=<provider> --global`, or `--clear` for None. Both routes must pass the DSH Subagent allowlist or the Host logs a warning and leaves 100x unchanged. An empty backup provider follows the primary provider. |
| `client.js` | Browser half. Registers the **Review model / 评审模型** form on this bundle's page through `plugins.bundle.config`, using `ctx.configForms` over the `100x-config` settings namespace. It renders the builder read-only, provider/model selects for the primary judge, and provider/model selects for the backup judge (including a Follow primary option and cross-provider backups). It joins the DSH model catalog with the live `subagent-model-selection-settings` allowlist and offers a manual-ID mode when the catalog is unavailable. |
| `cordis.patch.yml` | Inserts `100x-config` (`dsh-100x`) for the online settings and `skill-filesystem-100x` (`@deepseek-ai/dsh-skill-filesystem`, provider `100x-adapt`) that only scans this package's `skills/` folder. The skill path resolves from `baseUrl` and survives the profile's pnpm link. |
| `skills/100x-dsh/SKILL.md` | The DSH adapter skill. Tells 100x runs how to call skills, map `review-call --json` `delegateTask` and `fallbackTarget` onto `subagent` calls (including the DSH `fallbackOptions.dshProvider` extension), run servers as background jobs, ask the owner, read `AGENTS.md`/`CLAUDE.md`, and handle Windows junctions/shells. |
| `locale/{en,zh}.json`, `icon.svg`, `docs/DETAIL.md` | Plugin Manager title, description, detail document and icon. |

The thirteen upstream skills plus `unslop-text` are not copied into this bundle. The `100x` CLI installs them into `~/.agents/skills`, which DSH's own filesystem skill provider already reads, so they stay updatable with `100x install`.

## Install from npm, GitHub or a release tarball

`dsh-100x@1.0.0` is available from the public npm registry and is directly installable from this repository. No build step or install script runs. Pick one of these public forms:

```sh
# A. npm registry (recommended)
dsh plugin --profile my-profile add dsh-100x@1.0.0

# B. GitHub shorthand (DSH forwards this to pnpm)
dsh plugin --profile my-profile add github:RoyTse/dsh-100x#v1.0.0

# C. A release tarball, which needs no registry access or build permission
gh release download v1.0.0 --repo RoyTse/dsh-100x --pattern 'dsh-100x-1.0.0.tgz'
dsh plugin --profile my-profile add ./dsh-100x-1.0.0.tgz
```

Replace `my-profile` with the profile that should receive the plugin. Omit `@1.0.0` to follow the `latest` npm tag. The package is prebuilt JavaScript, so neither npm nor Git installation needs `allowBuilds`. For reproducible Git installations, pin a release tag or commit as shown.

Inside an existing DSH session the equivalent tool action is `plugin_manager` `install_bundle` with the same spec; the GUI route is **Plugins** → add plugin. The release tarball is verified against the attached `SHA256SUMS.txt`.

## Install on a fresh development machine

```powershell
# 1. Pinned 100x CLI (Node 22+). Checksum from the upstream docs/install.md.
curl.exe -fsSLO https://github.com/DeadInternetStudios/100x-engineer-skill/releases/download/v0.1.8/100x-engineer-skill-0.1.8.tgz
if ((Get-FileHash .\100x-engineer-skill-0.1.8.tgz -Algorithm SHA256).Hash -eq 'de36d8e807046b9cfa96eeb0780e8398fbc2b232a0294284952c487565afa588') { npm install -g .\100x-engineer-skill-0.1.8.tgz; if ($LASTEXITCODE -eq 0) { 100x install } }

# 2. Browser/screenshot support: Playwright 1.65.1 + its Chromium build in ~/.100x
100x browsers
# If the official Playwright CDN is unreachable, the same pinned download works through the npmmirror binary mirror:
#   $env:PLAYWRIGHT_CHROMIUM_DOWNLOAD_HOST='https://cdn.npmmirror.com/binaries/playwright'
#   $env:PLAYWRIGHT_DOWNLOAD_HOST='https://cdn.npmmirror.com/binaries/playwright'
#  100x browsers

# 3. Install this plugin's runtime dependency (@deepseek-ai/schemastery 3.20.0) in its folder
cd dsh-100x
npm install --omit=dev

# 4. Install this bundle from its folder
#    DSH Web UI: Plugins -> Add plugin -> pick this folder (or an absolute path)
#    or from an agent session: plugin_manager tool, action install_bundle, target = this folder
```

`index.js` defaults the builder display to `commandcode / deepseek/deepseek-v4.1-flash`, the primary judge to `opendesign / deepseek-v4.1-flash-eco`, and the backup provider to empty (follow the primary provider) with no backup model. Change those constants before installing if another DSH route should be the initial setup. On the installed instance the saved profile values chosen on the plugin page take precedence over defaults.

## Using the online form

1. Open **Plugins → 100x Engineer 适配器** in DSH. The **评审模型 / Review model** form appears between the bundle description and the component rows.
2. **构建者（当前主线程） / Builder (this main thread)** shows the first agent's recorded provider and model as read-only. The first agent is the builder; the second agent is the fresh judge `subagent`. The page does not switch the main thread model; `100x config` shows the recorded builder role.
3. Under **服务商 / Provider** and **模型 / Model**, choose the primary judge. Under **备用服务商 / Backup provider** and **备用模型 / Backup model**, optionally choose a backup:
   - **跟随主评审 / Follow primary** means the backup uses the same provider as the primary judge.
   - Pick any other provider allowed for subagents to use a cross-provider backup; its backup model list follows that provider.
   - **不使用备用评审 / None** clears the backup. The backup cannot be the exact same provider/model route as the primary.
   - All offered providers and models are intersected with the routes the official **Subagent** settings allow, so every offered route can actually start a child. A saved route outside that allowlist is shown with a "not allowed" warning and blocks saving. **手动填写 ID / Enter IDs manually** switches to text inputs with catalog suggestions.
4. Click **保存 / Save**. One atomic settings write stores the primary and backup fields and shows the route(s) in effect in the status line. Save returns to disabled until the next edit.

The Host half then updates the 100x CLI's global config. Verify outside the page:

```powershell
100x config target review
100x config target fallback
100x config
```

## How the cross-provider backup works

Upstream 100x 0.1.8 has only `review.provider`, `review.model`, `review.fallbackModel` and `review.fallbackOptions`; `targetFor` gives the backup `providerInstanceId: review.provider`. It cannot natively express a backup on another provider. This DSH adapter adds that capability without editing upstream files:

- The DSH profile stores `reviewFallbackProvider` separately on the `100x-config` row.
- The Host writes `review.fallbackModel` into 100x and carries the chosen backup provider in the reserved `review.fallbackOptions.dshProvider` option.
- `100x review-call --json` returns `fallbackTarget`, e.g. `{"model":"...","providerInstanceId":"<primary provider>","options":{"dshProvider":"<backup provider>"}}`.
- The `100x-dsh` skill maps `fallbackTarget.model` to `subagent.model` and uses `fallbackTarget.options.dshProvider` as `subagent.provider` when present (otherwise `providerInstanceId`). Only the primary judge runs normally; the backup is attempted only when the primary judge cannot start. Upstream may set `fallbackSameAsBuilder: true`, which the adapter reports as a self-review.
- `100x config target fallback` still prints the upstream view with `providerInstanceId` equal to the primary provider plus the `dshProvider` option. On DSH, use the plugin page or `review-call --json` to read the effective backup route. Other apps reading the same 100x config would ignore the DSH provider extension.

## Running 100x in DSH

1. In DSH, type `/100x-dsh` once (or let the model load it) at the start of a run.
2. Then invoke a 100x mode: `/100x Let me compare any stock with the S&P 500 in my app` or `/100x-mockup ...`.
3. `100x review-call --json` returns `delegateTask`; `100x-dsh` maps its `target.model` and `target.providerInstanceId` onto the `subagent` tool's `model` and `provider`, and maps a `fallbackTarget` as described above. No DSH restart is needed after changing a route on the page; the next `review-call` reads the mirrored 100x configuration.

## Releasing

This repository follows DSH's bundle distribution rules: a public npm-shaped package with `dsh.bundle.patch`, a compatible `engines.dsh` range, display metadata and an inspectable packed file list. DSH can install it directly from Git, a release tarball or npm, without running repository build scripts.

1. Start from a clean `main`. For a new version, update `version` in `package.json` and refresh `package-lock.json` with `npm install --package-lock-only --ignore-scripts`. Update the README usage text when behaviour changes.
2. Run `npm ci`, `npm run check`, `npm pack --dry-run` and inspect the file list. Before tagging, install the newly packed tarball into a fresh profile: `dsh plugin --profile release-smoke add ./dsh-100x-<version>.tgz`, then check `dsh --profile release-smoke --dump-config`.
3. Commit the release, create an annotated tag `vX.Y.Z`, and push `main` plus the tag. The `release.yml` workflow on the tag verifies the source, runs `npm pack`, writes `SHA256SUMS.txt`, and publishes both assets to the matching GitHub Release. `ci.yml` checks Node 22 and Node 24 on every push or pull request.
4. The GitHub Release tarball is an installable DSH package and the canonical offline artifact. `v1.0.0` is also published to the public npm registry. For a later version, a maintainer publishes the verified tarball after signing in with their npm account and completing two-factor authentication, for example `npm publish .\dsh-100x-<version>.tgz --access public --registry=https://registry.npmjs.org --otp=<authenticator-code>`. Never commit tokens, OTPs or `.npmrc` credentials. npm versions are immutable, so fix a bad release with a new version rather than reusing one. Tag workflows intentionally publish only to GitHub Releases and do not hold npm publishing credentials.

## Verification performed on the installed instance

- **Online form rendered live** on the real Plugins page through the accessibility tree: heading and description, read-only builder provider `commandcode` / model `deepseek/deepseek-v4.1-flash`, primary provider/model selects, backup provider `跟随主评审（zai-coding-cn）` and backup model `glm-5.3-flash`, status line `当前生效：zai-coding-cn / glm-5.4 · 备用评审：zai-coding-cn / glm-5.3-flash`, and disabled Save until dirty.
- **Primary and backup save verified end to end:** changed the backup provider to `commandcode` (auto-selected `deepseek/deepseek-v4.1-flash`) and then to `opendesign` (auto-selected `deepseek-v4.1-flash-eco`), leaving the primary at `zai-coding-cn / glm-5.4`. Saving wrote `reviewFallbackProvider: opendesign`, `reviewFallbackModel: deepseek-v4.1-flash-eco` into the profile patch and updated `~/.100x/config.json` to `review.fallbackModel: deepseek-v4.1-flash-eco`, `review.fallbackOptions.dshProvider: opendesign` while `review.provider` stayed `zai-coding-cn`. `review-call --json` returned `fallbackTarget.providerInstanceId=zai-coding-cn`, `fallbackTarget.options.dshProvider=opendesign`, `fallbackTarget.model=deepseek-v4.1-flash-eco`. After that compatibility test, the backup was restored through the same live form; the recorded configuration is primary `zai-coding-cn / glm-5.4` with backup `commandcode / deepseek/deepseek-v4.1-flash` (the backup therefore carries 100x's self-review flag because it matches the builder model).
- Earlier verification: saving an invalid external route (`zai-coding-cn / glm-5.3` before it was allowed) showed the not-allowed warning with Save disabled; the Host's allowlist check rejects routes outside the Subagent policy and logs instead of writing them.
- `100x doctor --deep`: 0 fail, 0 warn, 26 ok, including Playwright 1.65.1 via `C:\Users\x\.100x`, Chromium `chromium-1255` / `chromium_headless_shell-1255`, and "browser launch: headless chromium rendered a page".
- `100x shots` on a throwaway HTML page: 6 viewports, 6 states, 18 elements; 0 broken, 0 weak; generated screenshots including `desktop-1440x900-1x__initial.png` and `contact-sheet.png`.
- `100x init` in a throwaway folder creates `.100x/` and initializes git.
- DSH skill catalog lists `100x-dsh` and all thirteen 100x skills, and `skill` loads the updated `100x-dsh` with fallback mapping.
- `cordis_inspect` confirmed the `100x-config` entry active with the volatile schema (builder, primary, fallback provider/model) and the `plugins.bundle.config` occupant active for the bundle; `plugin_manager` reports the bundle applied. The original local package was named `@local/dsh-100x`; the public release uses the unscoped name `dsh-100x`.
- **Public package checks:** `npm pack` produced the 12-file `dsh-100x-1.0.0.tgz`; a fresh `release-smoke` DSH profile installed it with the official `dsh plugin --profile release-smoke add <tarball>` command, recorded `dsh-100x` in `dsh.profile.bundles`, and `dsh --profile release-smoke --dump-config` composed the `100x-config` and `skill-filesystem-100x` rows with the skill path resolved from `dsh-100x/package.json`.
- **GitHub distribution:** the public `main` CI workflow passed on Node 22 and Node 24 (`actions/runs/50338057794`). The official `dsh plugin --profile release-gh-smoke add github:RoyTse/dsh-100x` shorthand installed `dsh-100x@1.0.0` from the public repository into a second fresh profile, and its `--dump-config` composed both inserted rows. This build machine could not reach Git over HTTPS, so that smoke test used a process-local `url.git@github.com:.insteadOf` rewrite with the existing SSH key; no global Git config was changed and users with ordinary HTTPS access need no override.
- **npm registry publication:** `npm view dsh-100x@1.0.0` resolves from `https://registry.npmjs.org/` with `latest` pointing at `1.0.0`, MIT license, DSH engines `^0.3.0-rc.2`, 12 packed files, `dist.shasum` `a81b5e059b69ff25b04c53fb2b548ca37cbc2929` and `dist.integrity` `sha512-GrSFwa7TT8QDPA8VsNCYHN+FqUdKdGnh78CB9uMGu4BKPV3kBTX/1GhT6DDD9o+DEVMMaSAlO0JiB6P2M0a+QQ==`. Both match the local tarball and GitHub Release asset. The official `dsh plugin --profile release-npm-smoke add dsh-100x@1.0.0` command installed the package from npm into a third fresh profile.
