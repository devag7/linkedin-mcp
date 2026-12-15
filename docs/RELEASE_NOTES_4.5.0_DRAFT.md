# 4.5.0 release notes

Released 15 Dec 2026 (see CHANGELOG 4.5.0). The draft text below is kept as it was written.

## Draft (14 Dec 2026)

Status: draft prepared 14 Dec 2026 for the owner. **No version was bumped.** The
Release workflow publishes on a version-bumped push to `main`, so the bump
(checklist below) is a deliberate owner step. Nothing in this file is published
or live until the owner bumps, merges and the Release run verifies all four
destinations. Latest published version at the time of writing: 4.4.1.

## What is new since 4.4.1 (merged to main, unreleased)

- **Inbox summary search** (PR #60, merged 30 Oct). `get_inbox` takes an optional
  `keywords` string (1 to 100 characters). It filters one already-fetched inbox
  window by provider title, participant name and participant headline, using a
  literal, case-insensitive match. `count` (1 to 25 with keywords) is how many
  conversations are inspected, not how many matches are collected, and no
  read-ahead happens on a miss. The result is always marked partial: it never
  searches message bodies and cannot say the whole inbox has no match. Without
  `keywords`, `get_inbox` returns what it returned before. Tool count stays 24.
  Details: [INBOX_SUMMARY_SEARCH_2026-10-30.md](INBOX_SUMMARY_SEARCH_2026-10-30.md).
  Live behaviour against a real inbox has not been checked.
- **One-time star note after `--login`** (PR #70, merged 12 Dec). After a
  successful interactive login the CLI mentions the repo once and, only if you
  type `y`, stars it through your own `gh` login. It never runs in MCP server
  mode, in CI or in a non-interactive shell, and never repeats. Turn it off with
  `LINKEDIN_MCP_NO_STAR_PROMPT=1`. The README also gained star and follow links.
- Not user-facing: PRs #69 and #71 only widen the reviewed list of tar advisories
  the release publisher accepts (npm still bundles tar 7.5.22). They were needed
  to keep the Release run's audit gate green and change no runtime code.

Note on PR #59: it is not part of this release's runtime. It added the
GitHub-installable Claude Code source plugin, which is pinned to the public 4.4.0
package and is already on `main`. The owner decides whether that pin moves to
4.5.0 (see checklist).

## Only if these open PRs are merged first

Add a line for each that actually merges; delete the rest.

- #72 README rewrite: pitch and one-line installs first, comparison table, release
  paperwork moved to `docs/`.
- #73 DOM read barriers: a Cloudflare interstitial on a page-driven tool
  (`search_people`, `search_companies`, `get_company`, `get_company_posts`,
  `get_company_employees`) now stops with `CHECKPOINT_REQUIRED`, and an error
  status on those pages returns `RATE_LIMITED`, `AUTH_REQUIRED`, `NOT_FOUND` or
  `HTTP_ERROR` instead of an empty list reported as success.
- #74 Docker recipe runs under tini so Chrome children are reaped. Experimental;
  the image was not built when the PR was written.

## Not claimed

- No live send proof. The public remark that new-thread sending has "no current
  live success evidence" stays true until a redacted write is recorded with a
  warmed account. Do not write "verified" for sends in the release text.
- No new LinkedIn route, write policy or safety limit.
- No native-client, directory or live-provider acceptance for the new behaviour.

## Ready-to-paste CHANGELOG entry (edit to match what merged)

```markdown
## [4.5.0] — Inbox summary search and star note

- `get_inbox` accepts an optional `keywords` filter over provider titles and
  participant names and headlines in one bounded window. Results stay marked
  partial; message bodies are not searched. Without `keywords` the output is
  unchanged.
- After a successful `--login` the CLI offers, once and only on a terminal, to
  star the repository with your own `gh` login. Opt out with
  `LINKEDIN_MCP_NO_STAR_PROMPT=1`.
- Tool count stays 24; no write policy or safety limit changed.
```

## Owner checklist before publishing

The 4.4.1 release commit (590e521) shows which files a bump touches:

1. Bump `package.json`, `mcp-manifest.json`, `server.json` (two version fields)
   and `claude-desktop-config.json` to 4.5.0.
2. Run `pnpm run metadata:sync` (regenerates `docs/CAPABILITIES.md` and the README
   tool block) and update the version expectation in
   `tests/finalization-recovery.test.ts` as 4.4.1 did.
3. Add the CHANGELOG entry above. The workflows and tests do not read it, so it
   is documentation only.
4. Decide whether `packaging/claude-source-plugin`, `packaging/claude-desktop`
   and `packaging/claude-plugin` pins and `SETUP_GUIDE.md` move from 4.4.0.
   The plugin builders and `scripts/verify-claude-source-plugin.mjs` pin an exact
   version, so a partial move will fail their checks.
5. Run the Release workflow as a dry run first (`workflow_dispatch`, `dry_run:
   true`), then merge. After publishing, verify npm, the GitHub Release, GitHub
   Packages and the MCP Registry separately; a tag alone is not proof.
6. Optional but answers the public remark: record a redacted live send with a
   warmed account and link it from the release text.
