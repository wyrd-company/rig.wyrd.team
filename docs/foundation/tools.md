# Workspace tool catalog

These are the tools declared for the shared `vscode` account in the workspace dotfiles. The package and extension sources show what the baseline provisions. Workspace overlays and individual repositories can add tools for their own work. The [Dev Container catalog](devcontainers.md#features-in-the-workspace-template) covers image and Feature installations such as SSHD, Caddy, the coding-agent CLIs and language runtimes. [Dotfiles package policy](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/AGENTS.md#L1-L11) · [Workspace Feature selection](https://github.com/wyrd-company/workspace-template/blob/26e30674b3a8651e10dd9d8438b10db932da1c00/template/.devcontainer/devcontainer.json#L5-L69)

## How tools are installed

| Installer | Workspace source and behavior |
| --- | --- |
| Homebrew | The Homebrew Feature provides `brew`. Chezmoi runs `brew bundle` from the workspace Brewfile when that input or its installer changes. [Homebrew Feature](https://github.com/wyrd-company/devcontainers/blob/091251c328a20f47332d5c537cefc574e1ecfca2/src/features/homebrew/README.md#L1-L9) · [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile) · [Chezmoi hook](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/run_onchange_dot_Brewfile.sh.tmpl) |
| npm | Chezmoi installs the declared global packages under `~/.npm-global`, then links their commands into `~/.local/bin`. [Package list](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_npm-packages) · [Install and link behavior](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/npm-packages.md) |
| uv | Chezmoi reads the Python tool list and installs each entry with `uv tool install`, which gives the application its own Python environment. [Python tool list](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_config/python/global-requirements.txt) · [Chezmoi hook](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/run_onchange_dot_pip-packages.sh.tmpl) |
| Vendor script | Chezmoi uses the declared vendor installer for Boat. The installer puts the binary in `~/.ascii/bin`, and the dotfiles put a workspace wrapper on `PATH`. [Vendor installer list](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/.chezmoidata/install-scripts.yml) · [Boat setup](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/boat.md#L1-L28) |

## Planning, build, and release

| Tool or package | What it does | Install source |
| --- | --- | --- |
| `beholder` | Indexes code structure, including symbols, complexity and risk within a proposed change. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L11) |
| `gh` | GitHub CLI for issues, pull requests and other GitHub operations. The workspace routes agent calls through its GitHub App shim. [GitHub CLI setup](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/github-cli.md) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L16) |
| `gitpr` | Records a review of a branch inside the Git repository. The review skill describes when to use that review surface. [Repository-local review](https://github.com/wyrd-company/skills/blob/262b508e67953bd0e94443c13ffffa85daa6f8ad/review/references/surface-gitpr.md) · [Review surfaces](https://github.com/wyrd-company/skills/blob/262b508e67953bd0e94443c13ffffa85daa6f8ad/review/references/surfaces.md) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L20) |
| `intentional` | Tracks release intent and projects versions, changelogs and tags. [Dev Container release example](devcontainers.md#tests-and-publication) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L22) |
| `kanban-md` | Manages Markdown task boards, claims, activity logs and handoffs. [Task ownership](https://github.com/wyrd-company/skills/blob/262b508e67953bd0e94443c13ffffa85daa6f8ad/task-ownership/SKILL.md) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L24) |
| `lefthook` | Runs Git hooks that call the repository's standard tasks. [Repository automation standard](https://github.com/wyrd-company/skills/blob/262b508e67953bd0e94443c13ffffa85daa6f8ad/standards/references/repository.md#L81-L108) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L25) |
| `pipx` | Installs and runs Python command-line applications in isolated environments. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L30) |
| `prettier` | Formats code and documents, including JavaScript, TypeScript, JSON and Markdown. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L31) |
| `rumdl` | Lints and formats Markdown. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L33) |
| `go-task` | Provides the `task` command for standard repo entry points such as `task check`. [Repository automation standard](https://github.com/wyrd-company/skills/blob/262b508e67953bd0e94443c13ffffa85daa6f8ad/standards/references/repository.md#L81-L108) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L36) |
| `toha` | Scaffolds and updates projects, repositories and workspaces from templates. [Workspace provisioning](workspaces.md#how-a-workspace-starts) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L37) |
| `uv` | Manages Python tooling, packages and project environments. It also installs the Python tools in this catalog. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L39) |
| `boat` | Runs checks on disposable machines and serves test previews. The workspace wrapper tracks persistent sandboxes in ledger. [Boat skill](https://github.com/wyrd-company/skills/blob/262b508e67953bd0e94443c13ffffa85daa6f8ad/boat/SKILL.md) · [Workspace wrapper](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/boat.md#L22-L54) | [Vendor installer list](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/.chezmoidata/install-scripts.yml#L5-L12) |

## Agent tools, search, and communication

| Tool or package | What it does | Install source |
| --- | --- | --- |
| `deck` | Lets agents carry on Discord conversations through the Deck service. [Workspace integration](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/deck.md) · [Contact skill](https://github.com/wyrd-company/skills/blob/262b508e67953bd0e94443c13ffffa85daa6f8ad/contact/SKILL.md) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L12) |
| `ntfy` | Publishes or subscribes to notifications through an ntfy server. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L26) |
| `opencode` | Provides the OpenCode coding-agent CLI. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L27) |
| `seek-cli` | Provides the `seek` client for web search, deep research and scraping through the Seek server. [Seek client setup](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/seek.md) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L34) |
| `skate` | Stores local key-value data, including the resource ledger for each thread or task. [Workspace ledger store](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/ledger.md#L9-L17) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L35) |
| `agent-browser` | Automates a browser from the command line for agents. | [npm list](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_npm-packages#L1) |
| `@danielmarbach/mnemonic-mcp` | Provides the `mnemonic` MCP server for Markdown-based, Git-backed agent memory. [Workspace memory](https://github.com/wyrd-company/workspace-template/blob/26e30674b3a8651e10dd9d8438b10db932da1c00/docs/workspaces.md#L131-L141) | [npm list](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_npm-packages#L2) |
| `@wyrd-company/t3code-cli` | Provides `t3c`, a command-line client for T3 Code. The workspace's T3 Code Server Feature is listed in the [Dev Container catalog](devcontainers.md#features-in-the-workspace-template). | [npm list](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_npm-packages#L4) |
| `discord-cli-agent` | Provides the `discli` Discord client. The workspace Python tool list pins it to `0.13.0`. | [Python tool list](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_config/python/global-requirements.txt#L1) |

## Evidence and publishing

| Tool or package | What it does | Install source |
| --- | --- | --- |
| `agent-svgtools` | Scores generated SVGs against raster references. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L9) |
| `awscli` | Provides `aws`. The workspace configures it for Cloudflare R2 asset and archive buckets. [R2 profiles and credentials](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/aws-cli.md) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L10) |
| `freeze` | Renders code and terminal output into images for evidence or documentation. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L15) |
| `gifsicle` | Edits and optimizes GIFs. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L17) |
| `glow` | Renders Markdown in the terminal. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L18) |
| `imagemagick` | Inspects, converts and transforms images. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L21) |
| `vhs` | Records a scripted terminal session as a shareable capture. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L40) |
| `postplan` | Publishes static HTML drafts for review. [Postplan workspace setup](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/postplan.md) | [npm list](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_npm-packages#L3) |

## Shell, data, and infrastructure

| Tool or package | What it does | Install source |
| --- | --- | --- |
| `dotenvx` | Loads environment variables from dotenv files and supports encrypted dotenv values. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L13) |
| `envconsul` | Reads configuration and secrets for a process and supplies them through its environment. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L14) |
| `gum` | Adds prompts, menus and formatted output to shell scripts. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L19) |
| `jq` | Reads and transforms JSON. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L23) |
| `openbao` | Provides `bao`, which workspace tools use to read credentials through the Wyrwood socket. [Workspace credentials](homelab.md#how-a-workspace-gets-credentials) | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L28) |
| `otel-cli` | Creates OpenTelemetry spans from shell commands and scripts. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L29) |
| `ripgrep` | Provides `rg` for searching files and source code. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L32) |
| `usql` | Provides a SQL shell for several database engines. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L38) |
| `yq` | Reads and transforms YAML and related structured formats. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L41) |
| `zellij` | Multiplexes terminal sessions with tabs and panes. | [Brewfile](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/dot_Brewfile#L42) |

## GitHub CLI extensions

The dotfiles install missing extensions on apply and attempt to upgrade existing ones. Workspace Ansible installs the token extension before applying dotfiles so the `gh` shim can authenticate. [Extension hook](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/run_after_gh-extensions.sh.tmpl#L7-L39) · [Ansible apply order](https://github.com/wyrd-company/workspace-ansible/blob/f0893d05dec533282943d3a9b5344ee01019c22a/container.yml#L429-L449) · [GitHub App setup](https://github.com/wyrd-company/workspace-ansible/blob/f0893d05dec533282943d3a9b5344ee01019c22a/docs/github-apps.md)

| Extension | What it does |
| --- | --- |
| `gh download` | Downloads files or directories from GitHub repositories. |
| `gh poi` | Prunes local branches after their pull requests are merged or closed. |
| `gh pr-review` | Works with pull request reviews and line comments. [GitHub review procedure](https://github.com/wyrd-company/skills/blob/262b508e67953bd0e94443c13ffffa85daa6f8ad/review/references/surface-github.md) |
| `gh stack` | Manages stacks of dependent changes and pull requests. |
| `gh vault-agent-app-token` | Mints installation tokens for workspace GitHub Apps, using OpenBao Transit to sign the App's JWT. [GitHub App setup](https://github.com/wyrd-company/workspace-ansible/blob/f0893d05dec533282943d3a9b5344ee01019c22a/docs/github-apps.md#L1-L6) |

## Workspace commands

Dotfiles also install commands directly under `~/.local/bin`. The `git` shim uses the thread's registered operator for commits and pushes. The `gh` shim selects a GitHub App for agent calls. The `ledger` command records resources and cleanup actions in Skate, and `skills sync` builds the agent-facing skills view from the shared repository and overlays. [Git operator shim](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/AGENTS.md#L35-L69) · [GitHub CLI shim](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/github-cli.md) · [Ledger](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/docs/ledger.md) · [Skills publication](skills.md#how-skills-reach-agents)

[Development practice](development.md) connects these tools to the work they support. [Workspace configuration](workspaces.md#where-configuration-belongs) explains which repository owns each layer.
