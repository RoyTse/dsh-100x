# 100x Engineer adapter

The 100x Engineer skill suite installs two parts: thirteen `SKILL.md` skills and the `100x` command line tool. DSH already reads the skills from `~/.agents/skills` through its built-in filesystem skill provider, and the `100x` CLI runs in any shell.

This bundle adds what DSH still needs:

- **A DSH adapter skill, `100x-dsh`.** The 100x skills were written for Claude Code, Cursor and friends. The adapter translates their app-specific passages to DSH: skills load with the `skill` tool or `/name`, judges are fresh `subagent` calls pinned to a different model, the backup judge maps its DSH provider from `fallbackTarget.options.dshProvider`, dev servers run as background jobs, questions go through `ask_user_question`, and Windows specifics (junctions, `sh.exe`, `100x.cmd`) are named once.
- **Its own skill provider instance.** The adapter skill ships inside this bundle and is discovered through a dedicated `dsh-skill-filesystem` provider, so upgrading or removing the bundle removes only the adapter, never the upstream suite.
- **Live review-role configuration.** This bundle's page in **Plugins** renders a form with three parts:
  - **Builder (this main thread)**, read-only: shows the builder provider and model recorded in 100x. The builder is the first agent, running in the main DSH thread; the page does not switch the thread model. Change the defaults in `index.js` before installing if another DSH setup should be shown.
  - **Review model**, the primary judge: provider and model for every fresh judge `subagent`. Saving writes `reviewProvider` and `reviewModel` into the DSH profile and mirrors them with `100x config role review --provider <provider> --model <model> --global`.
  - **Backup judge**, optional: when the primary judge cannot start, 100x tries `review.fallbackModel`. The backup has its own provider and model selectors here and may use a provider different from the primary judge. **Follow primary** tracks the primary provider; choosing another provider changes the backup route. Saving stores `reviewFallbackProvider` and `reviewFallbackModel` in the DSH profile and runs `100x config role fallback --model <model> --option dshProvider=<provider> --global`. Upstream 100x accepts only `review.fallbackModel` and assumes the primary provider, so DSH carries the chosen backup provider in the reserved `fallbackOptions.dshProvider` option; the adapter skill maps that option onto `subagent.provider`. Choosing None clears the backup (`100x config role fallback --clear --global`).
  - Every route offered (primary and backup) comes from the providers and models DSH's Subagent settings currently allow; a saved or external route outside that list stays visible with a "not allowed" warning and cannot be saved. Saving writes the `100x-config` row's volatile settings into the DSH profile, and the next `100x review-call --json` uses the new primary or backup route without restarting DSH.

## Setup

1. Install the pinned 100x release once (see the repository's `docs/install.md`) and run `100x install`. The thirteen skills and `unslop-text` appear in every DSH session.
2. Install this bundle. The `100x-dsh` adapter skill joins the catalog.
3. Open **Plugins → 100x Engineer 适配器**. Review the read-only builder, pick the primary judge under **Review model**, optionally pick another provider and model under **Backup judge** (or None), then **Save**. The status line names the primary and backup routes in effect. **Enter IDs manually** switches to text fields with catalog suggestions when the catalog cannot be read.
4. Load `100x-dsh` once at the start of a run, then run the 100x mode you want. `100x config` shows the recorded builder and review roles.

## Limits

- The bundle does not modify the upstream skill files; fixes belong upstream. Skill content larger than the session's tool-result pruning threshold is trimmed only under compaction pressure.
- Primary and backup cannot be the exact same provider/model route. The backup is only tried when the primary judge cannot start; it is not a second simultaneous reviewer. If the backup model equals the builder model, 100x flags the backup review as a self-review.
- The judge needs a second model route; with a single route available, runs end UNREVIEWED unless `100x-solo` is used.
- To use a provider or model that the Subagent settings do not allow yet, add that route under the official **Subagent** settings page first; this form mirrors that allowlist instead of offering every DSH model.
- The form shows the builder values recorded for display; changing the main DSH thread model in the client does not update the 100x `builder` role automatically. Keep the recorded role aligned if the builder model changes.
