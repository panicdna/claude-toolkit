# claude-toolkit

A [Claude Code](https://docs.claude.com/en/docs/claude-code) plugin marketplace of
**subagents**, each individually installable as a plugin. The repository also carries a
single minimal **skill** (`skills/toolkit-hello/`) so that both component kinds are present
— useful when checking that a catalog detects and gates skills and agents independently.

Structured after [`agent-toolkit`](https://github.com/panicdna/agent-toolkit): a
top-level `agents/` folder holds the source agent definitions, `dist/plugins/`
packages each one as a standalone plugin, and `.claude-plugin/marketplace.json`
ties them together so Claude Code can install any of them by name.

## Installation

Inside a Claude Code session:

```
/plugin marketplace add panicdna/claude-toolkit
/plugin install agent-code-reviewer
```

To update or remove later:

```
/plugin update agent-code-reviewer
/plugin uninstall agent-code-reviewer
```

Once installed, invoke the agent the way you would any subagent — for example,
ask Claude to "use the code-reviewer agent on my changes," or let it delegate
automatically when a review is warranted.

## Agents

| Plugin | Agent | What it does |
| ------ | ----- | ------------ |
| `agent-code-reviewer` | `code-reviewer` | Reviews code for correctness, security, performance, and maintainability; prioritizes findings by severity and reports filename, line, reason, and suggested fix. |

## Skills

| Skill | What it does |
| ----- | ------------ |
| `toolkit-hello` | Minimal example skill. Greets and names its origin repository — deliberately trivial so a failure points at the registration pipeline, not at the skill. |

It lives at `skills/toolkit-hello/SKILL.md`, a standard skill location, so catalogs that scan
for `skills/<slug>/SKILL.md` pick it up. It is **not** published as a marketplace plugin — the
`plugins` list in `marketplace.json` stays agent-only.

## Repository structure

```
claude-toolkit/
├── .claude-plugin/
│   └── marketplace.json                       # marketplace manifest (lists every plugin)
├── agents/                                     # source agent definitions
│   └── code-reviewer.md
├── dist/
│   └── plugins/
│       └── agent-code-reviewer/                # one plugin per agent
│           └── agents/
│               └── code-reviewer.md
├── skills/                                     # standard skill location
│   └── toolkit-hello/
│       └── SKILL.md
├── README.md
└── LICENSE
```

Each plugin entry in `marketplace.json` uses the `agents:` key (rather than
`skills:` or `commands:`) and points its `source` at a folder under
`dist/plugins/` that contains only an `agents/` directory — no `plugin.json` is
required for an agent-only plugin.

## Adding another agent

1. Drop the agent definition in `agents/<name>.md` (standard Claude Code
   subagent frontmatter: `name`, `description`, `tools`, `model`).
2. Copy it to `dist/plugins/agent-<name>/agents/<name>.md`.
3. Append a plugin entry to `.claude-plugin/marketplace.json` with an `agents:`
   list pointing at `./agents/<name>.md`.

## License

MIT — see [LICENSE](./LICENSE).
