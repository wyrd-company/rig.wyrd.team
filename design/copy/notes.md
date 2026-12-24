# Copy notes: second pass (a plate for every part)

## Parts found and count by level

`design/copy/copy.yml` now holds **166 plates** across the 4 levels and the horizon, checked by script against every length limit and against **419** `source` references (every file and heading exists on disk). Every plate carries `level`, `kind`, `source_repo` (matching `docs/foundation/README.md#source-revisions`) and `source`, and every level and landing now carries `sentence_short` (16 words max) for phones.

| Level | Count | Breakdown by `kind` |
| --- | ---: | --- |
| `01` (Legs and keel) | 29 | 5 `leg`, 18 `pod`, 5 `structure`, 1 `landmark` |
| `02` (Cabins) | 43 | 12 `structure`, 3 `landmark`, 21 `module`, 4 `crate`, 3 `key` |
| `03` (Workbench) | 59 | 1 `structure`, 4 `hoist`, 5 `rack`, 4 `landmark`, 40 `tool`, 5 `extension` |
| `04` (Rigging) | 31 | 9 `structure`, 5 `landing`, 13 `lantern`, 4 `pennant` |
| `horizon` (Horizon lights) | 4 | 4 `light` |
| **Total** | **166** | 8 `landmark`, 5 `leg`, 18 `pod`, 27 `structure`, 21 `module`, 4 `crate`, 3 `key`, 4 `hoist`, 5 `rack`, 40 `tool`, 5 `extension`, 5 `landing`, 13 `lantern`, 4 `pennant`, 4 `light` |

### Inventory by level

- **Level 01 (29):**
  - `leg` (5): `leg-01-infra`, `leg-02-worker`, `leg-03-postgres`, `leg-04-menagerie`, `leg-05-workstation`
  - `pod` (18): `swarm-manager`, `caddy-gate`, `pocket-id`, `wyrwood-controller`, `actions-runner`, `nats`, `trowel-pod`, `deck-pod`, `seek-pod`, `clickhouse`, `otel-gateway`, `grafana`, `postgresql`, `arcane-agent`, `docker-socket-proxy`, `wyrwood-agent`, `menagerie-pod`, `docker-agent-project`
  - `structure` (5): `feet`, `keel`, `owner-marks`, `openbao-vault`, `nats-trunk`
  - `landmark` (1): `xolotl`
- **Level 02 (43):**
  - `structure` (12): `overlay-deck`, `cabin-rack`, `cabin`, `new-cabin`, `cabin-shell`, `configuration-owners`, `registry-line`, `crates`, `menagerie-backup`, `identity-keys`, `wyrwood-roots`, `telemetry-loose-end`
  - `landmark` (3): `menagerie-crane`, `toha-template`, `wyrwood`
  - `module` (21): `ansible-feature`, `chezmoi`, `sshd`, `caddy-door`, `caddy-header-auth`, `t3-code`, `codex-cli`, `claude-code-cli`, `grok-cli`, `antigravity-cli`, `pi`, `dagu`, `vector`, `otel-collector`, `trowel-dish`, `homebrew-feature`, `node-feature`, `optional-toolchains`, `docker-in-docker`, `docker-outside-of-docker`, `local-build-feature`
  - `crate` (4): `crate-workspace`, `crate-state`, `crate-shared-mounts`, `crate-repos`
  - `key` (3): `key-operator`, `key-harness-app`, `key-automation-app`
- **Level 03 (59):**
  - `structure` (1): `bench-deck`
  - `hoist` (4): `hoist-homebrew`, `hoist-npm`, `hoist-uv`, `hoist-vendor-script`
  - `rack` (5): `rack-plan-build-release`, `rack-agents-search-comms`, `rack-evidence-publishing`, `rack-shell-data-infra`, `rack-workspace-commands`
  - `landmark` (4): `beholder`, `boat`, `deck-horn`, `seek-light`
  - `tool` (40): `gh`, `gitpr`, `intentional`, `kanban-md`, `lefthook`, `pipx`, `prettier`, `rumdl`, `go-task`, `toha`, `uv`, `ntfy`, `opencode`, `skate`, `agent-browser`, `mnemonic-mcp`, `t3c`, `discli`, `agent-svgtools`, `awscli`, `freeze`, `gifsicle`, `glow`, `imagemagick`, `vhs`, `postplan`, `dotenvx`, `envconsul`, `gum`, `jq`, `bao`, `otel-cli`, `ripgrep`, `usql`, `yq`, `zellij`, `git-shim`, `gh-shim`, `ledger`, `skills-sync`
  - `extension` (5): `gh-download`, `gh-poi`, `gh-pr-review`, `gh-stack`, `gh-vault-agent-app-token`
- **Level 04 (31):**
  - `structure` (9): `mast`, `lantern-lines`, `workspace-overlay`, `project-overlays`, `skills-repository`, `plumb-line`, `kaizen-locker`, `operators-and-agents`, `instruction-pennants`
  - `landing` (5): `landing-frame`, `landing-own`, `landing-prove`, `landing-review`, `landing-merge`
  - `lantern` (13 — every skill named in `docs/foundation/`): `lantern-designing`, `lantern-task-authoring`, `lantern-task-ownership`, `lantern-epic-planning`, `lantern-epic-orchestration`, `lantern-executing`, `lantern-boat`, `lantern-public-assets`, `lantern-review`, `lantern-standards`, `lantern-upstream`, `lantern-reporting`, `lantern-contact`
  - `pennant` (4): `pennant-core`, `pennant-harness`, `pennant-workspace`, `pennant-repository`
- **Horizon (4):**
  - `light` (4): `horizon-github`, `horizon-models`, `horizon-discord`, `horizon-registry`

### Grouping and slug decisions

- **Optional toolchains grouped into one plate (`optional-toolchains`).** `docs/foundation/devcontainers.md#features-in-the-workspace-template` names Go, Rust, Python, .NET, Bun, Dart and Flutter only as examples ("optional Features such as...") with zero individual facts for any of the 7. Giving them 7 separate plates would create 7 identical boilerplate entries with omitted `wired_to` rows. Keeping `homebrew-feature` (which has dedicated Brewfile facts in `tools.md`) and `node-feature` (the other baseline toolchain) separate while grouping the 7 optional SDKs into `optional-toolchains` keeps every plate informative.
- **Individual plates everywhere else.** Every pod on a leg, every other cabin Feature (including all 5 named harnesses), every crate, every identity key, every hoist, every tool rack, all 44 tools/commands, all 5 `gh` extensions, all 5 landings, all 13 skills named in `docs/foundation/`, and all 4 instruction pennants received its own plate.
- **Container/group plates retained where callouts or wires target them.** `crates`, `identity-keys`, `instruction-pennants`, `wyrwood-roots`, `telemetry-loose-end`, `workspace-overlay`, `project-overlays` and `menagerie-backup` are kept as `structure` plates so every callout and physical fitting in the concepts opens a plate without broken links.
- **`agents` (`cabins.yml`) and `records` (`rigging.yml`) not split into separate plates.** `rigging.yml` explicitly places agents in cabins under `operators-and-agents`, and explicitly distributes `records` onto existing parts (`landing-own`, `crate-shared-mounts` and `ledger`).
- **`source_repo` field added alongside `source`.** To match the design lead's answer on the Source row (`Homelab · 819ab74` + foundation note, with `states.survey_date` on one line beneath), each plate carries `source_repo` using the 7 exact `<Repository> · <short-sha>` labels from `docs/foundation/README.md#source-revisions`, keeping `source` purely machine-parseable `docs/foundation/<note>#<heading>` paths.

## Parts with a row left out

Where `docs/foundation/` says too little to write a truthful row without guessing, that row is omitted from the plate:

### `what_it_is` and `wired_to` both omitted (5 parts)

- `swarm-manager` (Level 01): `homelab.md#hosts-and-workloads` only assigns Swarm manager to leg 01; it never states what runs on Swarm or what connects to it.
- `grafana` (Level 01): `homelab.md#hosts-and-workloads` only assigns Grafana to leg 02; it never states what Grafana reads or connects to.
- `postgresql` (Level 01): `homelab.md#hosts-and-workloads` only assigns PostgreSQL to leg 03; it never states which services use it.
- `docker-agent-project` (Level 01): `homelab.md#hosts-and-workloads` only names "the Docker agent project" in leg 05's workstation play without listing its contents or connections separately from the worker `docker_agent` role.
- `caddy-header-auth` (Level 02): `devcontainers.md#features-in-the-workspace-template` only lists Caddy Header Auth in the Setup and access table row; no other passage explains what it does or wires to.

### Only `wired_to` omitted (15 parts)

- `leg-03-postgres` (Level 01): notes do not state what connects to leg 03 or PostgreSQL.
- `arcane-agent` (Level 01): notes state Arcane manages sandbox Compose projects on workers, but name no upstream or downstream connections.
- `owner-marks` (Level 01): visual ownership stencils on levels 01 and 02, not a live connection.
- `sshd` (Level 02): notes confirm SSH uses the shared `vscode` account, but document no shared ingress or wire to SSHD.
- `grok-cli` (Level 02): named in `devcontainers.md` as an Agent sessions coding-agent CLI; `skills.md` and `workspaces.md` are silent on where it reads skills or Xolotl keys.
- `antigravity-cli` (Level 02): same as `grok-cli`; silent in `skills.md` and `workspaces.md`. Superseded on 2026-12-23: `workspaces.md`, "Added after the survey", documents its route through Xolotl, and the waiting plate has the row.
- `node-feature` (Level 02): named only as a baseline Toolchain Feature in `devcontainers.md`; notes do not tie it explicitly to the npm hoist or any service.
- `optional-toolchains` (Level 02): optional SDK selections named only in `devcontainers.md` and `workspaces.md#how-a-workspace-starts`.
- `ntfy` (Level 03): `tools.md` says it talks to an ntfy server, but `homelab.md` names no homelab ntfy service.
- `opencode` (Level 03): `tools.md` only states it provides the OpenCode coding-agent CLI; no wiring to T3 Code, Xolotl or skills is documented.
- `discli` (Level 03): `tools.md` states `discord-cli-agent` (`0.13.0`) provides the `discli` Discord client, but does not state whether it connects through Deck pod or directly to Discord.
- `postplan` (Level 03): `tools.md` and `homelab.md` note static HTML drafts and a credentials file, but name no Postplan server or horizon destination.
- `envconsul` (Level 03): `tools.md` states it reads configuration and secrets for a process, without stating whether it connects to the Wyrwood Vault socket.
- `otel-cli` (Level 03): `tools.md` states it emits OpenTelemetry spans from shell scripts, without naming a receiver or endpoint.
- `usql` (Level 03): `tools.md` states it is a SQL shell for several database engines, without naming which databases it connects to.

## Concept facts not supported by `docs/foundation/` (and residual drift)

1. **Container registry → Menagerie crane line (`the-rig.yml#horizon-lights`, `cabins.yml#registry-line`).** `docs/foundation/devcontainers.md` says `devcontainers` publishes images, Features and templates to GHCR and `README.md` says the workspace definition selects them from the registry, while `README.md#where-to-extend-the-survey` notes that following Menagerie, Dev Container Builder and Toha from provisioning declarations into application code is outside the survey. The notes do not explicitly prove Menagerie itself pulls those artifacts from GHCR. `horizon-registry` and `registry-line` stay strictly within what `devcontainers.md` and `README.md` say.
2. **External model providers (`the-rig.yml#horizon-lights`, `wires.yml#model-exchanges`).** `docs/foundation/` never names external model providers and explicitly leaves tracing Xolotl's request path to future survey work (`README.md#where-to-extend-the-survey`). `horizon-models` states only what `development.md` intro holds.
3. **Optional toolchains list (`cabins.yml#feature-modules`).** `cabins.yml` lists "Go, Rust, Python, .NET, Bun, Dart and Flutter as options" as if exhaustive; `devcontainers.md` phrases them as examples ("optional Features such as..."). `optional-toolchains` preserves "including" / "such as".
4. **Leg 05 Wyrwood role (`legs-and-keel.yml#leg-05-workstation`).** `legs-and-keel.yml` calls leg 05's pod "a Wyrwood agent", whereas `homelab.md#hosts-and-workloads` says only "its own play for Wyrwood, Menagerie and the Docker agent project" (though `homelab.md#how-a-workspace-gets-credentials` places the central controller on leg 01 and agents on Docker hosts).
5. **Review and Merge actors still narrow in `rigging.yml`.** `rigging.yml#landing-review` still says "The figure here is a second agent" and `rigging.yml#operators-and-agents` lists agents at Review and Merge, whereas `development.md` and the design lead's round-one answer set `Independent reviewer` and `Whoever holds merge authority`. `copy.yml` follows the notes and the design lead's answer.
6. **Skills named in `docs/foundation/` without a landing assignment in `rigging.yml`.** `docs/foundation/development.md#sharing-evidence-and-reaching-operators` names the `reporting` and `contact` skills; `rigging.yml` does not place either behind a specific landing. Both receive lantern plates hung from `Skills repository` on level 04.
7. **Other external services in `docs/foundation/` without horizon lights.** `tools.md` configures `awscli` for Cloudflare R2 asset and archive buckets and lists `postplan` and `ntfy`; none of those has a horizon light in `the-rig.yml`.
8. **Minor stale names in existing design files.** `rigging.yml#mast` still reads "workbench deck" (decided name: `Bench deck`), and `design/copy/voice.md` line 51 still uses `Edge gate` in its step-title example (left untouched since the brief holds `voice.md` fixed).

## Questions for the design lead

1. **Four non-plate wire step targets and one group callout slug.** Every other callout and wire step now resolves directly to a plate slug in `copy.yml`, leaving 5 exceptions:
   - Level 04 callout `landing` ("5 landings") — should clicking it open the first landing (`landing-frame`) or focus the spiral ladder without a plate?
   - Wire steps `visitor` (`ingress` step 1), `cabin-harness` (`model-exchanges` step 1), `skills-builder` (`skills` step 4) and `harness-views` (`skills` step 5) — should those steps link to existing plates (`cabin`, `skills-sync`, `codex-cli`) or stay non-plate route stops?
2. **`optional-toolchains` grouping.** Are you happy with one grouped plate for the 7 optional SDK Features (Go, Rust, Python, .NET, Bun, Dart and Flutter), or does the manifest need 7 individual entries even though all 7 share the exact same single sentence from `devcontainers.md`?
3. **`source_repo` format on multi-repository parts.** Several parts (such as `trowel-dish`, `dagu`, `gh-shim` and `skills-repository`) are defined across two surveyed repositories. `copy.yml` currently gives each plate a single primary `source_repo` string (`<Repo> · <short-sha>`) so the plate renders one repository link cleanly. Should any plate carry multiple `source_repo` entries instead?
4. **Updating `voice.md` line 51.** Should `Edge gate` in `design/copy/voice.md` line 51 be updated to `Caddy gate` so the voice guide matches the decided names?

---

## Follow-up pass (seven plates and five corrections)

`design/copy/copy.yml` now holds **173 plates** (**447** `source` references, **0** errors in `design/copy/check.mjs`):

| Level | Count | Change from second pass |
| --- | ---: | --- |
| `01` (Legs and keel) | 29 | Unchanged count; aligned `leg-05-workstation`, `wyrwood-agent` and `wyrwood` with `homelab.md` and `legs-and-keel.yml` |
| `02` (Cabins) | 49 | +6 `group` plates (`group-setup-access`, `group-agent-sessions`, `group-workflows-events`, `group-toolchains`, `group-docker`, `group-local-build`) |
| `03` (Workbench) | 59 | Unchanged count; updated `awscli` and `rack-evidence-publishing` to name `Cloudflare R2 light` |
| `04` (Rigging) | 31 | Unchanged count; updated `landing-prove`, `lantern-reporting`, `lantern-contact`, `lantern-upstream` and callout `landing` → `landing-frame` |
| `horizon` (Horizon lights) | 5 | +1 `light` plate (`horizon-r2`, Cloudflare R2 light); updated `horizon-registry` |
| **Total** | **173** | **+7 plates**; all 173 plates now use list-valued `source_repo` (46 multi-repository plates) |

### Rows left out in this pass

None. All 7 new plates (`group-setup-access`, `group-agent-sessions`, `group-workflows-events`, `group-toolchains`, `group-docker`, `group-local-build`, `horizon-r2`) carry complete `sentence`, `what_it_is`, `carried_by` and `wired_to` rows grounded in `docs/foundation/`. The 20 plates with omitted rows from the second pass remain unchanged.

### What `docs/foundation/` does not support (kept out of the copy)

1. **Cloudflare R2 details (`horizon-r2`).** `docs/foundation/tools.md#evidence-and-publishing` states only that workspace dotfiles configure `awscli` for Cloudflare R2 asset and archive buckets. It does not name bucket identifiers, URLs, credentials paths or whether `public-assets` uploads directly to R2. `horizon-r2` states only what `tools.md` holds.
2. **Xolotl key storage vs. retrieval (`wires.yml#model-exchanges` step 1).** `docs/concepts/wires.yml` says "where a harness holds the Xolotl client key Menagerie issued", whereas `docs/foundation/homelab.md#how-a-workspace-gets-credentials` specifies that the generated workspace receives the key's address and harness helpers retrieve its value through the Vault socket when needed. The wire step follows `homelab.md`.
3. **Unattributed Dev Container Features (`source_repo`).** `docs/foundation/devcontainers.md` links `wyrd-company/devcontainers/src/features/` specifically for Ansible, Caddy, T3 Code Server, Dagu, Vector and Homebrew (plus `AGENTS.md` for OpenTelemetry Collector). For SSHD, Caddy Header Auth, Grok CLI, Antigravity CLI, Node, optional toolchains and the Docker Features, the notes only establish selection in `workspace-template`, not which registry publishes the Feature itself; `sshd` was moved from `Dev Containers · 091251c` to `Workspace template · 26e3067` accordingly.
4. **Unwired harnesses and setup modules inside new `group` plates.** Within `group-agent-sessions`, `docs/foundation/` remains silent on Xolotl and skills wiring for `Grok CLI` and `Antigravity CLI`; the wire steps remain scoped to configured harnesses (`model-exchanges`) and Codex, Pi and `~/.claude/skills` (`skills`). Within `group-setup-access`, `Caddy Header Auth` remains unsourced beyond its name in the `devcontainers.md` table. Superseded for Antigravity on 2026-12-23: the wiring is in `workspaces.md`, "Added after the survey". Grok's plate goes.

### Questions for the design lead

1. **`docs/concepts/wires.yml#model-exchanges` wording.** Should `wires.yml` line 50 ("where a harness holds the Xolotl client key Menagerie issued") be tightened to match `homelab.md` ("retrieves its Xolotl client key through the Vault socket")?
2. **`awscli` link to `Public assets lantern`.** In the second pass, `awscli` (`wired_to`) and `lantern-public-assets` (`wired_to`) cross-referenced each other, even though `docs/foundation/development.md#sharing-evidence-and-reaching-operators` does not name `awscli` or R2 under `public-assets`. Left as accepted for now — should that link be dropped until the survey cites `awscli`/R2 in `development.md`?

---

## Third pass (seven missing texts)

Added all seven items to `design/copy/copy.yml` (`173 plates, 467 source references, 0 errors` in `design/copy/check.mjs`): `states.failed`, `states.from_pictures`, `page_not_found`, `ground`, `wires.events.table_headings`, four onward-link patterns under `controls` (`carried_by`, `climb_up`, `climb_down`, `on_level`) and `plates.new-cabin.steps`. Nothing was left out.

### What `docs/foundation/` does not support (kept out of the copy)

1. **Image build runner in `plates.new-cabin.steps` (`Build`).** `docs/foundation/README.md#where-to-extend-the-survey` puts following Menagerie, Dev Container Builder and Toha from provisioning declarations into application code outside the survey. The `Build` step therefore attributes the image and Feature layering to the container definition (`docs/foundation/workspaces.md#how-a-workspace-starts`), without claiming which tool executes the build.
2. **Startup dependencies of other cabin services in `plates.new-cabin.steps` (`Serve`).** `docs/foundation/workspaces.md#how-a-workspace-starts` establishes an `ansible-setup` startup dependency only for T3 Code, Dagu, Caddy and Vector (and only when the Ansible Feature is installed). Other cabin services (`sshd`, `trowel-dish`, `otel-collector`) are not given a startup order in the notes and are left out of `Serve`.
3. **Why a page fetch failed (`states.failed`) and whether reload restores live drawing (`states.from_pictures`).** `states.failed` avoids assuming the visitor is offline when a fetch fails, and `states.from_pictures` avoids promising that a reload will restore WebGL if the browser continues to refuse a context.

### Key and pattern decisions

- **`controls` onward-link patterns.** Added `carried_by` (`Carried by {name}`), `climb_up` (`Climb up: {name}`), `climb_down` (`Climb down: {name}`) and `on_level` (`{rig_name} · {stack_name}`), each within the 3-word control limit enforced by `check.mjs` and `src/content.config.ts`. `Climb up: {name}` and `Climb down: {name}` use a colon rather than "to" so verb-named landings (`Frame`, `Own`, `Prove`, `Review`, `Merge`) read cleanly (`Climb up: Own`, `Climb down: Prove`).
- **`plates.new-cabin.steps` word limit.** All five step lines stay within 14 words (11–14 words), fitting both the brief's 16-word limit and the existing `words(14)` constraint on `step.line` in `src/content.config.ts`.
- **`wires.events.table_headings` keys.** Uses `caption`, `repository`, `action` and `source` so the column heading keys match the row keys in `wires.events.table`.

### Questions for the design lead

1. **Placeholder syntax in `controls` patterns.** Are `{name}`, `{rig_name}` and `{stack_name}` the placeholder form you want for `carried_by`, `climb_up`, `climb_down` and `on_level`, and should `climb_up`/`climb_down` take a level's `rig_name` (`Climb up: Cabins`) or its joined name (`Climb up: Cabins · Workspaces`)?
2. **`design/copy/check.mjs` coverage.** `check.mjs` validates every new `source` reference and enforces limits on `states` and `controls`, but does not yet check length limits on `ground`, `page_not_found`, `wires.events.table_headings` or `plates.new-cabin.steps`. Should `check.mjs` be extended, or will `scripts/check-rig.mjs` take over those checks?

## The workspace container, 2026-12-23

`design/copy/workspace-container.yml` holds the words for the container that replaces the earlier cabin. It is apart from `copy.yml` because `copy.yml` is the parts list the site is built from: a part added there before its body exists breaks the strict build. The piece that builds the container merges it and deletes it, and its own header says how. Merged on a scratch copy, it gives 177 plates and 40 steps, 12 of them the container's.

- **Level 02 goes from 49 plates to 53:** 9 `structure`, 3 `landmark`, 7 `group`, 31 `module` and 3 `key`. No plate is a `crate` any more.
- **Four facts come from after the survey** and rest on `docs/foundation/workspaces.md`, "Added after the survey": Antigravity's route through Xolotl, the folders of a project, what Kiroshi is, and why Grok is not shown.
- **Kiroshi's plate says what it is and not that a workspace has it,** because nothing read shows a workspace installing it.
- **Pi's plate does not mention Xolotl,** for the same reason.
- **`references` has no `wired_to`:** the project template says what the folder is for, and names no connection.
- **Step 10 says that Menagerie binds the container before its first start.** The twelve steps are told in the operator's order, which plugs the roots in after the racks, and the words must not make that a claim about the stack.
