# How Wyrd develops

Wyrd organizes development around long-running workspaces, each dedicated to a product or theme. A workspace pairs a Docker container with host-backed files. Operators usually direct agents through T3 Code. Agents, SSH users and VS Code users share the container's `vscode` account, while Git commits and pushes use a selected human operator's identity. [Workspace model](https://github.com/wyrd-company/workspace-template/blob/26e30674b3a8651e10dd9d8438b10db932da1c00/docs/workspaces.md#L3-L11) · [Git shims](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/AGENTS.md#L41-L66)

This is a source survey for rig.wyrd.team, dated 2026-12-01. It describes the configuration in the source revisions below. Live deployment, rollout across existing workspaces, and credentials were outside the survey.

## How the pieces fit

1. The infrastructure supplies Docker hosts, ingress, credentials and shared services. Menagerie manages workspace containers on those hosts. [Infrastructure and services](homelab.md)
2. Menagerie uses the Toha workspace template to describe the container, network and files that persist on the host. The definition selects an Ubuntu image and Dev Container Features from the registry. [Workspace provisioning](workspaces.md#how-a-workspace-starts) · [Dev Container artifacts](devcontainers.md)
3. On each start, the Ansible Feature applies the workspace playbook. The playbook prepares root-owned configuration and runs chezmoi for the shared `vscode` account. Services such as T3 Code and Dagu start after that setup. [Startup and ownership](workspaces.md#how-a-workspace-starts)
4. Operators work through agents and worktrees. Shared skills and standards guide design, execution and review. GitHub Apps act on GitHub, and Dagu handles updates and routine events. [Development practice](development.md) · [Skills and standards](skills.md)

## Where to follow a change

| Change | Source |
| --- | --- |
| Host packages, fleet services, shared network or edge ingress | The infrastructure playbook and host inventory, described in [Infrastructure and services](homelab.md) |
| A reusable image, tool installer or service Feature | [Dev Container artifacts](devcontainers.md) |
| A shared command-line tool or GitHub CLI extension | [Workspace tool catalog](tools.md) |
| A workspace option, mount, build script or declared Feature | [Workspace template](https://github.com/wyrd-company/workspace-template/blob/26e30674b3a8651e10dd9d8438b10db932da1c00/template.yml) and [container definition](https://github.com/wyrd-company/workspace-template/blob/26e30674b3a8651e10dd9d8438b10db932da1c00/template/.devcontainer/devcontainer.json) |
| A system setting, shared service configuration or startup helper | [Workspace playbook](https://github.com/wyrd-company/workspace-ansible/blob/f0893d05dec533282943d3a9b5344ee01019c22a/container.yml) |
| A home-directory setting, package list or agent instruction | [Workspace dotfiles](https://github.com/wyrd-company/workspace-dotfiles/blob/e8098e51a5919c023d475aad25dc1b9b6d62f930/README.md) |
| An event-driven job or shared workflow | [Workflows](https://github.com/wyrd-company/workflows/blob/682adaa32d041317da5851e3c3bcebc2bb9b41a4/README.md) |
| A reusable way of working or a standard applied in review | [Shared skills and standards](skills.md) |

## Source revisions

| Repository | Checkout reviewed | Revision |
| --- | --- | --- |
| [Workspace template](https://github.com/wyrd-company/workspace-template/tree/26e30674b3a8651e10dd9d8438b10db932da1c00) | `workspace-template/main` | `26e3067` |
| [Workspace Ansible](https://github.com/wyrd-company/workspace-ansible/tree/f0893d05dec533282943d3a9b5344ee01019c22a) | `workspace-ansible/main` | `f0893d0` |
| [Workspace dotfiles](https://github.com/wyrd-company/workspace-dotfiles/tree/e8098e51a5919c023d475aad25dc1b9b6d62f930) | `workspace-dotfiles/main` | `e8098e5` |
| [Dev Containers](https://github.com/wyrd-company/devcontainers/tree/091251c328a20f47332d5c537cefc574e1ecfca2) | `devcontainers/main` | `091251c` |
| [Workflows](https://github.com/wyrd-company/workflows/tree/682adaa32d041317da5851e3c3bcebc2bb9b41a4) | `workflows/main` | `682adaa` |
| [Skills](https://github.com/wyrd-company/skills/tree/262b508e67953bd0e94443c13ffffa85daa6f8ad) | `skills/main` | `262b508` |

The first four repositories define the workspace. Workflows defines what runs in the workspace, and Skills describes how operators and agents carry out development work.

## Where to extend the survey

- Follow Menagerie, Dev Container Builder and Toha from the provisioning declaration into each application's own code.
- Trace the request path through Xolotl's model and tool gateways, and the event path through Trowel, NATS and the workspace relays.
- Follow a real development change from a task to a reviewed pull request, then through a release and its verification.
- Compare the repo definitions with representative running workspaces and record the observation date, applied revisions and any differences.
