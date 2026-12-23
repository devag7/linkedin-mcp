<div align="center">

# LinkedIn MCP

### Let Claude, Cursor or any MCP client read LinkedIn and, if you allow it, act on it, through your own logged-in browser session.

[![CI](https://github.com/devag7/linkedin-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/devag7/linkedin-mcp/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/linkedin-mcp-tools?color=cb0000&logo=npm)](https://www.npmjs.com/package/linkedin-mcp-tools)
[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MCP](https://img.shields.io/badge/MCP-Compatible-purple?logo=anthropic&logoColor=white)](https://modelcontextprotocol.io/)
[![Glama score](https://glama.ai/mcp/servers/devag7/linkedin-mcp/badges/score.svg)](https://glama.ai/mcp/servers/devag7/linkedin-mcp)
[![GitHub stars](https://img.shields.io/github/stars/devag7/linkedin-mcp?style=social)](https://github.com/devag7/linkedin-mcp)
[![Follow @devag7](https://img.shields.io/github/followers/devag7?label=Follow%20%40devag7&style=social)](https://github.com/devag7)

**26 tools** · profiles, jobs, companies, feed, inbox · local, no hosted service · writes off by default

⭐ If LinkedIn MCP saves you time, [star the repo](https://github.com/devag7/linkedin-mcp) so others can find it, [follow @devag7](https://github.com/devag7) for new tools, and [sponsor its upkeep](https://github.com/sponsors/devag7) if your team relies on it.
After a successful `--login` the CLI mentions this once in your terminal and can star it with your own `gh` login if you type `y`. It never appears in MCP server mode or CI; set `LINKEDIN_MCP_NO_STAR_PROMPT=1` to turn it off.

</div>

> **Read this first.** This is an unofficial integration. Automating LinkedIn
> breaks its User Agreement and **can get your account restricted**; the safety
> features below reduce that risk and cannot remove it. Writes are off until you
> turn them on, and sending a message to a new person is experimental with no
> current live success evidence. See [Account safety](#-account-safety) and
> [SECURITY.md](SECURITY.md).

---

## Install

You need Node.js 20 or later and Google Chrome.

**1. Sign in once.** This opens a real Chrome window; sign in and solve any captcha or 2FA yourself. Your session is kept in `~/.linkedin-mcp/profile/`.

```bash
npx -y linkedin-mcp-tools@latest --login
```

**2. Add the server to your client** (one line each):

| Client | Command |
| --- | --- |
| Claude Code | `claude mcp add linkedin -- npx -y linkedin-mcp-tools@latest` |
| Codex | `codex mcp add linkedin -- npx -y linkedin-mcp-tools@latest` |
| VS Code | `code --add-mcp '{"name":"linkedin","command":"npx","args":["-y","linkedin-mcp-tools@latest"]}'` |
| Claude Desktop, Cursor, any `mcpServers` client | Add the JSON below to the client's config file |

```json
{
  "mcpServers": {
    "linkedin": {
      "command": "npx",
      "args": ["-y", "linkedin-mcp-tools@latest"]
    }
  }
}
```

Other routes: a version-pinned [Claude Code plugin](SETUP_GUIDE.md#claude-code-plugin),
a [Claude Desktop extension](SETUP_GUIDE.md#claude-desktop-extension) (`.mcpb` from the
[Releases](https://github.com/devag7/linkedin-mcp/releases) page) and the
[local plugin ZIP](packaging/claude-plugin/README.md). Pick one route per client; two
routes duplicate the tools and the browser session. A [Docker recipe](Dockerfile) exists
but is experimental. Per-client notes, Windows commands and an offline config check are in the
[setup guide](SETUP_GUIDE.md).

**3. Try it.** Run `whoami` first: it reports local status and makes no LinkedIn request. Then, when you
deliberately want an account read, ask: *"Read my own profile once and report its returned status and any
partial metadata, then close the session. Do not retry or write."* Stop at any checkpoint.

To check your setup without a browser or a LinkedIn request, run `npx -y linkedin-mcp-tools@latest --doctor`.

---

## Why this one

| | This project | Browser MCPs that parse page HTML | Paid hosted services | Official-API tools (OAuth) |
| --- | --- | --- | --- | --- |
| **How it reads LinkedIn** | Calls LinkedIn's own internal (Voyager) JSON from inside your logged-in Chrome page for profiles, feed, notifications, jobs, inbox, conversations and invitations. People search, company search and company pages read page data. | Parse rendered page HTML | Their cloud browsers and proxies, or a data API | LinkedIn's official API |
| **Where it runs** | Your machine. No hosted service, no telemetry | Your machine | Vendor cloud, subscription | Vendor-hosted |
| **Posting** | `create_post`, `comment_on_post`, `react_to_post`: off by default, then a preview with a short-lived token that you approve, then a confirmed call | The best-known one has no posting tool (its issue tracker has an open request) | Varies | Yes, within LinkedIn's rules |
| **Send and connect limits** | Daily caps, human-paced calls, a warmup clock, a pending-invite ceiling, and a persisted circuit breaker that stops after a checkpoint | The best-known one has no send caps and no confirm step on connect | Varies | Not applicable |
| **Search, messaging, invitations** | Yes | Varies | Varies | Mostly not offered |
| **Account restriction risk** | Yes, as with any automation of a logged-in account | Yes | Varies by vendor | Within LinkedIn's rules |

Competitor columns come from a research pass dated 13 December 2026 and were not
re-tested here; check the projects before you rely on them. Where others are ahead today: a published Docker image,
saved-jobs tools and a much larger user base.
`research_jobs` is not included in this version; see [draft PR #5](https://github.com/devag7/linkedin-mcp/pull/5).

---

## What it does

The server opens a persistent Chrome profile with Patchright and makes Voyager requests from the
authenticated page, so LinkedIn sees your normal browser session. Results come back as structured JSON.
Some discovery tools fall back to page data. Undocumented endpoints, query IDs and response shapes
can change, so current availability is checked at run time, not promised.

Useful starting workflows are profile research, job and company research, inbox triage, and local
job-application preparation (`prepare_job_application`, `export_application_tracker`), which uses only facts you
supply and never fills or submits an application.

## Tools

<!-- capabilities:start -->

26 registered tools. Native contract version 1 returns structuredContent and identical JSON text, with fetchedAt, source, partial and status metadata. [Full route and verification inventory](docs/CAPABILITIES.md).

| Group | Tools |
| --- | --- |
| Session | `whoami`, `health_check`, `close_session` |
| Reads | `get_my_profile`, `get_profile`, `get_feed`, `get_notifications`, `search_people`, `search_jobs`, `get_inbox`, `get_job_details`, `prepare_job_application`, `export_application_tracker`, `search_companies`, `get_company`, `get_company_posts`, `get_company_employees`, `get_pending_invitations`, `get_conversation` |
| Opt-in alpha writes | `connect_with_person`, `send_message`, `create_post`, `react_to_post`, `comment_on_post`, `update_profile_headline`, `update_profile_about` |

<!-- capabilities:end -->

## Writes in short

All five write tools need `LINKEDIN_ENABLE_WRITES=true` and `confirm:true`. Without confirmation they return a
local preview and open nothing. After you approve the exact target and content, the call passes the preview's
`operation_id` and `preview_token` (valid five minutes, bound to that action). Results carry a status
(`ok`, `duplicate`, `already_connected`, `restricted`, `quota_exhausted`, `not_allowed`, `failed`, `unknown`);
`unknown` means inspect LinkedIn by hand and never resend. Full contract: [write outcomes](docs/WRITE_OUTCOMES.md).

### Docker (experimental)

The [Dockerfile](Dockerfile) starts the server under [tini](https://github.com/krallin/tini) as PID 1, so Chrome
child processes are reaped rather than left as zombies. It speaks **stdio**, which is how an MCP client uses it:

```bash
docker build -t linkedin-mcp .
docker run -i --rm linkedin-mcp --doctor
```

Limits, stated plainly: the tini change has not been built or run (no CI job builds this image), and signing in inside a
container (a headful Chrome needs a display) and copying a profile into one are unverified. There is no published
image. HTTP mode inside a container is not usable: it binds to `127.0.0.1` inside the container and rejects other
hosts, so a published port cannot reach it, and this project does not loosen that.

---

## 🛡️ Account safety

**Read this.** Automating LinkedIn violates its User Agreement and **can get your account restricted or banned** — no tool can prevent that, including this one. The built-in safety features (daily caps, human pacing, warmup, circuit breaker) **reduce risk; they do not eliminate it.**

Defaults err conservative:

- Connections **20/day**, messages **50/day**, likes+comments **50/day** combined, follows **30/day** — combined write cap **150/local day**.
- Profile views **80/day**, searches **30/day**.
- Conservative **warmup limits**, a **pending-invite ceiling**, and **acceptance-rate** pauses. The first verified use starts a persisted warmup clock. Week 1 blocks messages; weeks 2 and 3 gradually permit them. This measures local tool use, not LinkedIn account age.
- Reads paced 4–12s apart, writes 45–150s, with long breaks and a working-hours gate.
- A **persistent circuit breaker** blocks further automated calls after an observed checkpoint URL, HTTP 999, challenge HTML from a JSON endpoint, or supported challenge-page signal. It never tries to solve a checkpoint. Already in-flight requests cannot be undone.

Review platform rules and decide whether the integration is appropriate for your
account. Caps and pacing cannot prevent restrictions. Resolve challenges manually;
never treat the safety layer as a compliance or evasion guarantee.

---

## Recovering from a checkpoint

`CHECKPOINT_REQUIRED` means a challenge was observed; `CIRCUIT_OPEN` means the
stored stop is still active. `health_check` reports `blocked` without probing
LinkedIn while stopped. `whoami` and `close_session` remain available.

1. Stop every server/probe using the profile.
2. Run `linkedin-mcp --login`, complete the checkpoint manually in Chrome, and
   open your LinkedIn feed.
3. Restart the server only after login reports that both the session and API
   were verified. A cookie alone, restarting, or `--logout` does not clear the stop.

Breaker state is stored beside the profile: `<LINKEDIN_PROFILE_DIR>.circuit.json`
(default `~/.linkedin-mcp/profile.circuit.json`). A successful interactive recovery
clears the hard stop and preserves action cooldowns. Invalid/unreadable state
fails closed; restore the state or repair storage rather than deleting it to
resume automation.

Normal login expiry returns `AUTH_REQUIRED` without a hard trip. Opaque redirects
hide their destination, so they are reported as authentication required rather
than guessed to be checkpoints. Detection uses bounded response/page signals;
it does not establish live compatibility with every LinkedIn challenge variant.

---

## Local HTTP clients

Stdio remains the default. HTTP is an explicit, **loopback-only** option for a
local MCP client that can send an `Authorization` header. Remote hosts, reverse
proxies, browser CORS clients, and serverless deployment are unsupported.

Generate a local secret and start the server from this checkout:

```bash
pnpm run build
export LINKEDIN_HTTP_TOKEN="$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')"
node dist/index.js --transport http --port 3000
```

Configure your client with URL `http://127.0.0.1:3000/mcp` and the header
`Authorization: Bearer <the same LINKEDIN_HTTP_TOKEN value>`. Keep the secret in
your client's protected configuration; do not put it in a URL or commit it.
The token must contain 32–256 letters, digits, underscores, or hyphens. Generate
it randomly; length validation cannot prove a token is unpredictable.

- Every endpoint, including `GET /health`, requires the token. Missing or invalid
  credentials return `401`. Health reports listener status, not LinkedIn login.
- HTTP binds to `127.0.0.1`. Host must be `127.0.0.1:<port>` or
  `localhost:<port>`; an Origin, if present, must exactly match `http://<Host>`.
  Invalid hosts/origins return `403`. No CORS access is granted.
- `POST /mcp` accepts uncompressed JSON up to 1 MiB. Body upload has a 10-second
  deadline; responses have a 180-second deadline. There are at most 16 active
  HTTP requests and 32 TCP connections. Excess requests return `503`.
- Protocol connections share one browser, queue, pacer, budget tracker, and
  circuit breaker in this process. Closing a client does not close the browser;
  shutting down the listener closes the shared runtime.
- A timeout or disconnect **does not prove an action was cancelled**. Long pacing
  waits may outlast the response deadline. Check LinkedIn before retrying a write;
  HTTP does not retry it automatically. Prefer stdio for long-running workflows.

Browser profile ownership and account budget transactions are shared across local
processes. A second owner is refused before Chrome opens. These controls do not
establish account safety. See [SECURITY.md](SECURITY.md).

---

## ⚙️ Configuration

| Variable | Default | Description |
|---|---|---|
| `LINKEDIN_PROVIDER` | `browser` | Official mode is unavailable and refuses before browser creation. |
| `LINKEDIN_HEADLESS` | `true` | Server runs headless. `--login` always opens a real window regardless. Set `false` to watch the browser. |
| `LINKEDIN_CHROME_PATH` | — | Explicit Chrome binary path (else patchright's). |
| `LINKEDIN_PROFILE_DIR` | `~/.linkedin-mcp/profile` | Persistent browser profile. |
| `LINKEDIN_IDLE_TIMEOUT_MS` | `300000` | Close the browser after this idle time (0 disables). |
| `LINKEDIN_CONCURRENCY` | `1` | Only serial execution is supported. |
| `LINKEDIN_ENABLE_WRITES` | `false` | Deliberate opt-in for alpha browser writes; per-call approval still required. |
| `LINKEDIN_ENABLE_EXPERIMENTAL_MESSAGES` | `false` | Separate opt-in for unverified new-thread messaging. |
| `TRANSPORT` | `stdio` | `stdio` (primary) or local-only `http`. |
| `LINKEDIN_HTTP_TOKEN` | — | Required random bearer secret for HTTP; unused by stdio. |

---

## Docs

- [Setup guide](SETUP_GUIDE.md) and [client matrix](SETUP_GUIDE.md#client-matrix)
- [Workflows with call limits](docs/WORKFLOWS.md), [tool inventory](docs/CAPABILITIES.md), [privacy and deletion](docs/PRIVACY.md)
- [Write outcomes and operation IDs](docs/WRITE_OUTCOMES.md)
- [Release status, verification evidence and project history](docs/PROJECT_STATUS_AND_VERIFICATION.md), including the offline demo, release notes and readiness records
- Offline walkthrough: build this checkout and run `pnpm run demo:offline` (synthetic inputs, no browser, no LinkedIn request)

## Development

```bash
git clone https://github.com/devag7/linkedin-mcp.git && cd linkedin-mcp
pnpm install
pnpm run setup:browser     # installs the Chrome patchright drives
pnpm run dev               # run from source (stdio)
pnpm run typecheck && pnpm test && pnpm run build
node dist/index.js --doctor # local setup checks; no browser or network
```

Contributor rules: [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## License

MIT, see [LICENSE](LICENSE). Not affiliated with LinkedIn.

<div align="center">

[![linkedin-mcp MCP server](https://glama.ai/mcp/servers/devag7/linkedin-mcp/badges/card.svg)](https://glama.ai/mcp/servers/devag7/linkedin-mcp)

Made by [Dev Agarwalla](https://github.com/devag7)

</div>
