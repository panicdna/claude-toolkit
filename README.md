# claude-toolkit

A [Claude Code](https://docs.claude.com/en/docs/claude-code) plugin marketplace that carries
**one of each component kind** — a skill, an agent, an event hook and an MCP server — so that
an installation path can be exercised end to end for every kind. Each one is deliberately
trivial: when something fails, the failure is in the install or registration pipeline, not in
the component's own logic.

Structured after [`agent-toolkit`](https://github.com/panicdna/agent-toolkit): top-level
`agents/` and `skills/` folders hold source definitions, `dist/plugins/` packages each
component as a standalone plugin, and `.claude-plugin/marketplace.json` ties them together so
Claude Code can install any of them by name.

## Relationship to `claude-toolkit-all`

[`claude-toolkit-all`](https://github.com/panicdna/claude-toolkit-all) ships the *same four
components* inside a **single plugin**, so one `/plugin install` brings all of them. Same
components, different packaging:

| | `claude-toolkit` (this repo) | `claude-toolkit-all` |
| --- | --- | --- |
| Plugins | 4, one per kind | 1, carrying all four |
| Install | `/plugin install agent-code-reviewer`, … | `/plugin install claude-toolkit-all` |
| Layout | components under `dist/plugins/<plugin>/` | components at the repository root |
| Good for | testing one kind in isolation | testing that a single plugin can carry every kind |

The two shapes cannot live in one repository — see
[Why hooks and MCP live only under `dist/`](#why-hooks-and-mcp-live-only-under-dist) for the
mechanics. In short, a component manifest resolves its own paths through
`${CLAUDE_PLUGIN_ROOT}`, so the same file cannot serve both an isolated plugin root and the
repository root, and duplicating the manifests makes catalogs count every component twice.

> **Note:** the component names are identical in both repositories (`toolkit-hello`,
> `code-reviewer`, `SessionStart`, `toolkit-echo`) — that is what makes them comparable.
> Install one or the other, not both at once, or the names collide.

## What's inside

| Kind          | Component               | Plugin                | Installs with                        |
| ------------- | ----------------------- | --------------------- | ------------------------------------ |
| Skill         | `toolkit-hello`         | `skill-toolkit-hello` | `/plugin install` or `npx skills add` |
| Agent         | `code-reviewer`         | `agent-code-reviewer` | `/plugin install`                    |
| Hook          | `SessionStart`          | `hook-session-banner` | `/plugin install`                    |
| MCP server    | `toolkit-echo`          | `mcp-toolkit-echo`    | `/plugin install`                    |

Every plugin installs **exactly one** component of **one** kind — verified with
`claude plugin details <plugin>`, which reports the component inventory:

```
skill-toolkit-hello  Skills (1) toolkit-hello · Agents (0) · Hooks (0) · MCP servers (0)
agent-code-reviewer  Skills (0) · Agents (1) code-reviewer · Hooks (0) · MCP servers (0)
hook-session-banner  Skills (0) · Agents (0) · Hooks (1) SessionStart · MCP servers (0)
mcp-toolkit-echo     Skills (0) · Agents (0) · Hooks (0) · MCP servers (1) toolkit-echo
```

## Installation

Inside a Claude Code session:

```
/plugin marketplace add panicdna/claude-toolkit
/plugin install skill-toolkit-hello
/plugin install agent-code-reviewer
/plugin install hook-session-banner
/plugin install mcp-toolkit-echo
```

The terminal equivalents are `claude plugin marketplace add panicdna/claude-toolkit` and
`claude plugin install <plugin>@claude-toolkit`. To update or remove later, use
`/plugin update <plugin>` and `/plugin uninstall <plugin>`.

The skill has a second, plugin-free install path — the standalone skills CLI:

```bash
npx skills add panicdna/claude-toolkit
```

That command reads `skills/toolkit-hello/` at the repository root. Both paths install the same
skill; they exist side by side so either can be exercised.

## Skills

| Plugin | Skill | What it does |
| ------ | ----- | ------------ |
| `skill-toolkit-hello` | `toolkit-hello` | Minimal example skill. Greets and names its origin repository — deliberately trivial so a failure points at the registration pipeline, not at the skill. |

The source of truth is `skills/toolkit-hello/SKILL.md`, a standard skill location, so catalogs
that scan for `skills/<slug>/SKILL.md` and `npx skills add` both pick it up. The plugin
installs from its own copy under `dist/plugins/skill-toolkit-hello/` — see below for why that
copy is *not* stored in a `skills/` subfolder.

## Agents

| Plugin | Agent | What it does |
| ------ | ----- | ------------ |
| `agent-code-reviewer` | `code-reviewer` | Reviews code for correctness, security, performance, and maintainability; prioritizes findings by severity and reports filename, line, reason, and suggested fix. |

Once installed, invoke the agent the way you would any subagent — for example, ask Claude to
"use the code-reviewer agent on my changes," or let it delegate automatically when a review is
warranted.

## Hooks

| Plugin | Event | What it does |
| ------ | ----- | ------------ |
| `hook-session-banner` | `SessionStart` | Prints a one-line banner into the session context. |

The manifest is `dist/plugins/hook-session-banner/hooks/hooks.json` and declares exactly one
event. Its command uses `${CLAUDE_PLUGIN_ROOT}` so the script resolves regardless of where the
plugin is installed.

**Verifying it:** start a session after installing and the context contains
`claude-toolkit: the session-banner hook is installed and running.` The script can also be run
directly — it prints the same JSON on stdout and nothing else.

## MCP servers

| Plugin | Server | What it does |
| ------ | ------ | ------------ |
| `mcp-toolkit-echo` | `toolkit-echo` | Exposes one `echo` tool that returns the text it was given, prefixed with the server name. |

`dist/plugins/mcp-toolkit-echo/mcp/toolkit-echo-server.mjs` is a dependency-free stdio server
— plain JSON-RPC 2.0 on stdin/stdout, no MCP SDK, no `npm install`. It needs **Node.js on
`PATH`** and nothing else.

**Verifying it:** after installing, `/mcp` lists `toolkit-echo` as connected and the `echo`
tool is available. Without Claude Code, drive it by hand:

```bash
printf '%s\n' \
 '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"probe","version":"0"}}}' \
 '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
 '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"echo","arguments":{"text":"hi"}}}' \
 | node dist/plugins/mcp-toolkit-echo/mcp/toolkit-echo-server.mjs
```

The third response is `toolkit-echo: hi`.

## Repository structure

```
claude-toolkit/
├── .claude-plugin/
│   └── marketplace.json                        # marketplace manifest (lists every plugin)
├── agents/                                     # source agent definitions
│   └── code-reviewer.md
├── skills/                                     # standard skill location
│   └── toolkit-hello/
│       └── SKILL.md
├── dist/
│   └── plugins/                                # one plugin per component
│       ├── skill-toolkit-hello/
│       │   └── toolkit-hello/                  # NOT skills/ — see below
│       │       └── SKILL.md
│       ├── agent-code-reviewer/
│       │   └── agents/
│       │       └── code-reviewer.md
│       ├── hook-session-banner/
│       │   └── hooks/
│       │       ├── hooks.json                  # the only copy — see below
│       │       └── scripts/
│       │           └── session-banner.sh
│       └── mcp-toolkit-echo/
│           ├── .mcp.json                       # the only copy — see below
│           └── mcp/
│               └── toolkit-echo-server.mjs
├── README.md
└── LICENSE
```

Each plugin entry in `marketplace.json` points its `source` at a folder under `dist/plugins/`
that contains **only** its own component, and names the component with the matching key
(`agents:`, `hooks:`, `mcpServers:`). No `plugin.json` is required. Isolation matters here:
a plugin whose `source` were `./` would drag along every other component in the repository,
which would defeat the point of installing one kind at a time.

### Why hooks and MCP live only under `dist/`

Agents are detected **per file** under known directories (`agents/`, `.claude/agents/`), and
`dist/plugins/…` is not one of them — so the `dist/` copy of an agent is packaging only and is
never counted twice.

Hooks and MCP servers are the opposite: one manifest declares N components, and catalogs match
*any* path ending in `hooks/hooks.json` or `.mcp.json`, with no directory allowlist. A source
copy at the repository root **plus** a `dist/` copy would therefore be detected twice and every
event or server counted twice. Keep exactly one copy of each manifest.

### Why the skill's plugin copy is not under `skills/`

Skills sit between the two. They are detected per file, but the allowlist is not fixed: on top
of the standard prefixes (`skills/`, `.claude/skills/`, …), catalogs also honour
`<source>/skills/<slug>/SKILL.md` for every `source` declared in `marketplace.json`. Storing
the plugin copy at `dist/plugins/skill-toolkit-hello/skills/toolkit-hello/SKILL.md` would
therefore match twice — once at the root, once through the declared source — and a repository
with two `SKILL.md` files registers as a **bundle** rather than a single skill.

Naming the folder `toolkit-hello/` instead of `skills/toolkit-hello/` sidesteps that rule while
staying a valid plugin: the `skills:` key in the plugin entry points at the folder explicitly,
so no directory-name convention has to be relied on. `claude plugin details skill-toolkit-hello`
confirms it loads (`Skills (1) toolkit-hello`).

The obvious alternative — `"source": "./"` with `"skills": ["./skills/toolkit-hello/"]` — avoids
the duplicate too, but the plugin root becomes the repository root, so Claude Code also
auto-discovers `agents/` and the plugin ships the `code-reviewer` agent alongside the skill
(measured: `Skills (1) · Agents (1)`). That defeats installing one kind at a time.

## Adding another component

**Skill**

1. Drop the skill in `skills/<slug>/SKILL.md` (frontmatter needs a non-empty `name` and
   `description`). This copy is what `npx skills add` and catalog scans read.
2. Copy it to `dist/plugins/skill-<slug>/<slug>/SKILL.md` — note the folder is *not* named
   `skills/`, see above.
3. Append a plugin entry with `"skills": ["./<slug>/"]`.

**Agent**

1. Drop the definition in `agents/<name>.md` (standard subagent frontmatter: `name`,
   `description`, `tools`, `model`).
2. Copy it to `dist/plugins/agent-<name>/agents/<name>.md`.
3. Append a plugin entry with an `agents:` list pointing at `./agents/<name>.md`.

**Hook**

1. Create `dist/plugins/hook-<name>/hooks/hooks.json` — one copy only, see above.
2. Put scripts under `hooks/scripts/` and reference them as
   `${CLAUDE_PLUGIN_ROOT}/hooks/scripts/<script>.sh`. Make them executable.
3. Append a plugin entry with `"hooks": "./hooks/hooks.json"`.

**MCP server**

1. Create `dist/plugins/mcp-<name>/.mcp.json` — one copy only, see above.
2. Reference the server executable through `${CLAUDE_PLUGIN_ROOT}`.
3. Append a plugin entry with `"mcpServers": "./.mcp.json"`.

## License

MIT — see [LICENSE](./LICENSE).
