# Project status and verification notes

This page holds the release-process and verification text that used to open
the README. Nothing here changed in meaning; links were adjusted for this
folder. The README now leads with what the tool does and how to install it.

## Release status and guided first run

4.4.0 adds an optional local follow-up queue to the application tracker. Supply
an explicit reference time to see overdue, due-now, upcoming, unscheduled and
closed records. Nothing is scheduled or sent; your records and CSV stay unchanged.
It retains 4.3.0 interview practice, 4.2.0 evidence reuse and resume/cover-letter
drafts, 24 tools, reviewed dependency repairs and the SDK input guard. See the
[release notes](https://github.com/devag7/linkedin-mcp/blob/main/docs/RELEASE_NOTES_4.4.0.md)
and [readiness record](https://github.com/devag7/linkedin-mcp/blob/main/docs/RELEASE_READINESS_4.4.0.md).
The commands below target 4.4.0; check its [release availability](https://github.com/devag7/linkedin-mcp/releases/tag/v4.4.0)
and destination verification before installing. These instructions do not
establish publication, native use or broader live compatibility.

The immutable 4.1.1 archive/tag have newly reported October 26 dependency
advisories. Their verified bytes and historical receipts do not establish
current security clearance. Source contributors can use a reviewed checkout
for offline setup and verification. 4.1.0 introduced local application
worksheets and CSV export; neither fills or submits applications.

**4.0.0 added offline retirement preview and native Windows privacy checks.**
Read its breaking Windows upgrade notes before changing an existing installation.
This is a local stdio tool; Glama's generic “Deploy Server” or browser-hosting
controls are not supported installation instructions. No hosted service is required.
[4.0.0 release notes](RELEASE_NOTES_4.0.0.md) describe those changes and limits.
[Verified 3.1.0 publication receipts](RELEASE_EVIDENCE_3.1.0.md)
remain available for the preceding release.

Start with the [quick start](../README.md#install) and [setup guide](../SETUP_GUIDE.md).
Setup reports local issues, client configuration and exact next steps without
contacting LinkedIn. Merge the generated entry into your existing client file.
See the [synthetic setup demonstration](RELEASE_DEMO_3.0.0.md): real published
package, disposable fixtures, no login or LinkedIn request.

`research_jobs` is **not included**; its job-research brief remains in
[draft PR #5](https://github.com/devag7/linkedin-mcp/pull/5). The
[execution plan](PRODUCT_EXECUTION_PLAN_2026.md) tracks first use, privacy,
future features and measured distribution outcomes.
The [current completion status](CURRENT_COMPLETION_STATUS_2026-10-18.md)
separates released features from remaining native, live and distribution gates.
The [October 21 full-scope audit](COMPLETION_AUDIT_2026-10-21.md)
maps all original requirements and later job-seeker additions to their remaining work.
The owner-run [private GitHub traffic ledger](ADOPTION_TRAFFIC_LEDGER_2026-10-19.md)
tracks stars and rolling traffic without user telemetry.

For local preparation, `prepare_job_application` can reuse a user-supplied
evidence library and optionally return draft resume bullets and a cover letter.
Only explicitly selected claims are included, with their user-provided lineage;
missing evidence stays missing. The server stores no library or draft. See the
[materials workflow](https://github.com/devag7/linkedin-mcp/blob/main/docs/APPLICATION_MATERIALS_2026-10-27.md).

This version does not fill or submit job applications, including Easy Apply.
Use the [job seeker and Claude distribution plan](JOB_SEEKER_AND_CLAUDE_DISTRIBUTION_2026-10-16.md)
for the application handoff workflow, proposed next features and the separate
requirements for listing a connector in Claude.
Desktop bundle availability and hashes are tracked separately in the
[bundle guide](CLAUDE_DESKTOP_BUNDLE_2026-10-17.md) and release assets.
Historical 4.1.1 bundle identity does not clear its newly reported dependency
findings; the builder retains its zero-audit gate. For offline source checks,
`npm run build:claude-mcpb -- --from-source` builds an explicitly **unreleased**
checkout bundle. Those checks do not establish native installation or directory
acceptance.

## What it does

The server uses Patchright to open a persistent Google Chrome profile and makes
Voyager requests from its authenticated page. Results are shaped into JSON for
MCP clients. Some discovery tools fall back to page data. Undocumented endpoints,
query IDs, browser behavior and response shapes can change.

Useful starting workflows are profile research, job/company research and inbox
triage. Alpha writes are disabled by default. When enabled they require a reviewed server-issued preview token and `confirm:true`, consume conservative attempt budgets, and
return a status including `unknown` when completion cannot be established.

## Verification status

3.0.0 introduced breaking safety and client requirements; read the
[migration guide](../SETUP_GUIDE.md#migrating-from-203-to-300).
[Hosted source/package/browser checks](https://github.com/devag7/linkedin-mcp/actions/workflows/ci.yml)
cover Node20/22 across Linux, macOS and Windows. Exact core-only candidate/head
results are recorded in [release readiness](RELEASE_READINESS_3.0.0.md). One explicitly consented macOS
maintainer health/own-profile read also passed with partial metadata;
[scope and evidence](ZERO_COST_EXECUTION_EVIDENCE_2026-10-01.md#7-consented-maintainer-live-read--passed-limited-scope)
do not establish fresh-user or broader live compatibility.
The exact public 4.1.1 bytes and destinations were
[independently verified](RELEASE_EVIDENCE_4.1.1.md); that historical identity
proof does not clear current advisories. Consult the
[4.1.2 release evidence](https://github.com/devag7/linkedin-mcp/blob/main/docs/RELEASE_EVIDENCE_4.1.2.md)
for its destination status. Native-client first-use cohorts
and broad live-provider compatibility remain unverified.
See [execution progress](ROADMAP_PROGRESS.md) and the linked evidence.

| Area | Current evidence |
| --- | --- |
| HTTP boundary, checkpoints, write accounting | Offline regression and MCP protocol fixtures |
| Account identity, profile ownership, shared budgets | Production tool fixtures plus independent Node-process contention/crash tests |
| Setup diagnostics and cold saved sessions | Offline platform/path fixtures and production runtime fixtures |
| Packed artifact | Isolated install, version/doctor checks and compiled MCP smoke; no LinkedIn request |
| Profiles, feed, jobs, companies and inbox | Registered tools; repository notes contain historical live claims. Current live availability is unknown. |
| Five write tools | Conservative classifiers and transaction fixtures. No live writes were sent in this implementation. New-thread messaging remains experimental. |
| Official OAuth provider | Not connected to the active MCP runtime |

Local checks and CI configuration are evidence of the cases they exercise,
not a guarantee of current provider compatibility or account safety.

---

### Version 3.1.0 local data inventory

The 3.1.0 command `node dist/index.js --data-inventory` reports
which fixed local storage categories are present: the selected profile, its
circuit and owner lock, shared budgets/write journal and transaction lock, and
legacy credentials. It reads filesystem metadata only, prints no private paths
or contents, and changes nothing. It does not read or validate JSON, traverse
profile contents, prove owners have stopped, verify Windows ACLs or authorize
deletion. Any observed alias, unexpected type, inaccessible or changed identity,
or present lock returns `needs_attention` with exit code 1. Otherwise `observed`
means only that the bounded presence snapshot succeeded.

This command is **available in released 3.1.0**, not 3.0.0. See the
[inventory contract](PRIVACY.md#inventory-json-contract); coordinated erasure remains open.

---

## Offline walkthrough

Build this checkout, then run `pnpm run demo:offline`. It makes real local MCP
calls with synthetic inputs and a persisted stop: cold status, capabilities, a
reviewable draft preview, blocked read and clean close. It opens no browser and
sends no LinkedIn request. [Dated sample output](OFFLINE_DEMO.txt) is labeled
synthetic; a real first-read recording remains a consented validation step.

## Bounded workflows and setup

[Job/company research, profile comparison and inbox triage](WORKFLOWS.md)
contain explicit call limits and source-link rules. [Client setup](../SETUP_GUIDE.md)
separates locally exercised MCP transport from untested client applications.
[Privacy and deletion](PRIVACY.md) explains retained safety history.
[Selected-profile retirement design](RETIREMENT_TRANSACTION_DESIGN.md)
documents the selected-profile retirement command, its confirmation and
interruption behavior, the read-only recovery preview for an interrupted
attempt, and the shared state it deliberately preserves. Both commands are in
published 4.1.0.
[Roadmap coverage](ROADMAP_COVERAGE.md) tracks every acceptance requirement.
The 3.1.0 release adds a [read-only config merge preview](../SETUP_GUIDE.md#preview-an-existing-client-configuration)
that checks an explicitly selected JSON/JSONC file for missing, matching or conflicting
entries without changing files or exposing other servers' credentials. It is
available in published 3.1.0; native-client and live compatibility remain unverified.
[Official-provider pilot](OFFICIAL_PROVIDER_PILOT.md) describes the app/scopes
and integration evidence still needed. The experimental Docker builder stage
passed locally on Node 22; container display/login and runtime remain unverified.

Licence note: MIT, see [LICENSE](../LICENSE). Missing files caused by cloud
synchronization were recovered from the committed revision with maintainer
authorization. The 3.0.0 core scope and destination receipts are tracked in
release readiness. Not affiliated with LinkedIn.

---

## Previous quick start (pinned to 4.4.0) and source diagnosis

Using Claude Code? See [Claude Code plugin](../SETUP_GUIDE.md#claude-code-plugin). Comparing
Claude routes (plugin, MCPB, ZIP, JSON)? See
[choose one Claude installation route](../SETUP_GUIDE.md#choose-one-claude-installation-route).

Use Node.js 20 or later and Google Chrome. The commands below target 4.4.0;
check its [release availability](https://github.com/devag7/linkedin-mcp/releases/tag/v4.4.0)
and [verification status](https://github.com/devag7/linkedin-mcp/blob/main/docs/RELEASE_READINESS_4.4.0.md) before installing.
Setup is offline; login and subsequent reads
are deliberate account actions. For a stable installation path and Windows
commands, see the [setup guide](../SETUP_GUIDE.md). On Windows, 4.1.1 retains the
requirement that state paths stay beneath the actual `%USERPROFILE%` tree. A custom path outside it
will be refused even when an older version accepted it. See the
[migration notes](RELEASE_NOTES_4.0.0.md#upgrade-notes-and-limits).

**1. Diagnose offline:**

```bash
npm install --prefix "$HOME/.local/share/linkedin-mcp" linkedin-mcp-tools@4.4.0
node "$HOME/.local/share/linkedin-mcp/node_modules/linkedin-mcp-tools/dist/index.js" --setup cursor
```

Also accepts `claude-desktop` or `vscode`. Resolve the reported local issues, then
merge the generated entry into your existing client file. Setup performs no login
or account request. Use a stable local installation and regenerate its entry
after upgrades; the report pins its installed build rather than a temporary path.

**2. Log in once** (opens a real Chrome window — sign in, solve any captcha/2FA):

```bash
node "$HOME/.local/share/linkedin-mcp/node_modules/linkedin-mcp-tools/dist/index.js" --login
```

Needs Google Chrome installed (or run `npx patchright install chrome` once). Your
session — Cloudflare clearance and all — persists to `~/.linkedin-mcp/profile/`.

**3. Configure your client.** Prefer the generated entry above. For clients
accepting `mcpServers`, this version-pinned example is an alternative:

```json
{
  "mcpServers": {
    "linkedin": {
      "command": "npx",
      "args": ["-y", "linkedin-mcp-tools@4.4.0"]
    }
  }
}
```

Start with `whoami` for local status. When you deliberately authorize an account
read, try *"Read my own profile once and report its returned status and any partial
metadata, then close the session. Do not retry or write."* Stop at a checkpoint.
Current provider availability is uncertain; preserve empty, partial and error
statuses. First-use results across Claude Desktop, Cursor and VS Code have not yet
been measured.

### Claude Code plugin

Claude Code users can skip step 3 and install the version-pinned plugin from this
repository. From any terminal:

```bash
claude plugin marketplace add devag7/linkedin-mcp
claude plugin install linkedin-mcp-source@devag7-linkedin-tools
```

Inside an interactive `claude` session the equivalents are
`/plugin marketplace add devag7/linkedin-mcp` and
`/plugin install linkedin-mcp-source@devag7-linkedin-tools`. Start a new Claude
Code session afterwards. The plugin launches `linkedin-mcp-tools@4.4.0` through
`npx` with writes disabled; account reads still need the one-time login
(`npx -y linkedin-mcp-tools@4.4.0 --login`). Pick one installation: do not also
add the JSON entry above or the MCPB. This is a community catalog, not an
Anthropic directory listing. Review, removal and limits:
[packaging/claude-source-plugin](../packaging/claude-source-plugin/README.md).

<details>
<summary><b>From source / contributing</b></summary>

```bash
git clone https://github.com/devag7/linkedin-mcp.git
cd linkedin-mcp
pnpm install
pnpm run setup:browser     # installs the Chrome patchright drives
pnpm run login             # manual account login; only with your deliberate consent
pnpm run spike             # live own-profile request; requires separate authorization
pnpm run build             # produces dist/
node dist/index.js --doctor # local setup checks; no browser or network
npm run verify:package     # install/test the packed artifact offline against LinkedIn
```

MCP config: `"command": "node", "args": ["/absolute/path/to/dist/index.js"]`.
</details>

### Diagnose this source checkout

```bash
pnpm run build
node dist/index.js --doctor
```

The report shows package/Chrome availability, profile accessibility and ownership,
safety-state validity, selected transport and next steps. It omits cookies, tokens,
profile content and private paths. It does not open Chrome or contact LinkedIn.

After you have logged in and stopped other processes using the profile, explicitly
select a live identity read with `node dist/index.js --doctor --live`. The probe
has a 30-second deadline followed by browser cleanup; a deadline does not prove
that an already-started read was cancelled. No write is part of diagnosis.

`whoami` reports `sessionState: "not_checked"` and `loggedIn: null` on a cold
runtime. `health_check` deliberately opens the saved session and performs a live
API check. A saved profile or cookie alone is not reported as a healthy API.

Headful login needs a local display. The normal server defaults to headless Chrome.
Remote browser/profile deployment and profile copying are not verified here.
