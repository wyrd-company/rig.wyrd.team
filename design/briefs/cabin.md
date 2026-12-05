# Brief: the opened cabin

You are building one part of a website's central object to its finish: the cabin that opens, on a 3D machine called the Rig. A working proof of the whole Rig exists and runs. Its opened cabin is a blockout, and it is the view the site's owner cares most about. The result comes back to the design lead, who scores it. Do the work yourself; do not hand parts of it to other agents.

## The goal

The opened cabin passes the six finish checks in `DESIGN.md`, Shapes, and holds its own beside the reference frame at the same pixel size. A visitor looking at it can tell its six machines apart by shape, see what a workspace is made of and in what order it starts, and see each of the six wires arrive.

The operator's words about the site: "what is important is that it show how workspaces work". A cabin is a workspace. This is where the site shows it.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/concepts/cabins.yml` | The cabin: every property. `feature-modules`, `start-order`, `crates`, `caddy-door`, `identity-keys`, `wire-ends`, `configuration-owners` and `registry-line` are what you build. |
| `DESIGN.md` | The look. Shapes holds the six finish checks. Elevation & Depth holds the ink line. Colors holds the paint. |
| `docs/foundation/workspaces.md` and `docs/foundation/devcontainers.md` | The stack itself: how a workspace starts, what persists, the Features. |
| `src/proof/` | The proof. `finish.js` holds the present cabin; `engraving.js` draws flat detail; `places.js` holds views and callouts. |
| `design/proof/round-2/comparisons/dpr-2/cabin.webp` | The present cabin beside the reference, and why it fails. |
| `public/storyboards/j/workspace.webp` (not committed; also served by the local development server at `/storyboards/j/workspace.webp`) | The reference: three large, distinct pieces, each drawn with care. Take its finish and its restraint, not its subject or palette. |

## What is fixed

- **The method.** The cabin is built in code, with drawn engraving, and ships no model files.
- **The look.** `DESIGN.md` is normative: flat colour in three tones, the ink line, the Rig's paint. You do not change it; you propose.
- **What the cabin is.** Its parts and their names come from `docs/concepts/cabins.yml`.
- **Six machines, not twenty boxes.** Each of the six Feature groups is one machine with its own silhouette. A group's Features are fittings on its machine.
- **Names are HTML.** Painted lettering is drawn only where it reads at this view. Callouts name the machines, seven at most at a time.
- **The proof keeps working:** the climb, the selected part, the events wire, the manifest, reduced motion, and `design/proof/interactions.mjs` passing.
- **The local dev server** stays running. Do not restart it.
- **Both ink lines stay switchable.** The cabin is judged under each. Which becomes the default is not your decision and does not wait on you.

## The six machines

A starting form for each. Improve on any of them, and keep them as different from each other as these are.

| Group | Its machine | Its fittings |
|---|---|---|
| Setup and access | A tall fitter's cabinet at the door end, with the cabin's own door beside it | Ansible, a cabinet of drawers that opens first; chezmoi, a locker; SSHD, a small locked hatch; the Caddy door, the cabin's door; Caddy Header Auth, the door's lock plate |
| Agent sessions | A long, low desk with one large lit screen rising from it | T3 Code Server, the screen; five seats, each with a hood of a different shape, for Codex, Claude Code, Grok, Antigravity and Pi |
| Workflows and events | A clockwork: a large toothed wheel on a stand, with a dish on a pole through the roof line | Dagu, the wheel; Vector, a pipe manifold; the OpenTelemetry Collector, a funnel; the Trowel dish |
| Toolchains | A tank cradle: two drums lying side by side, and a row of capped stubs | Homebrew and Node, the drums; the optional toolchains, the stubs |
| Docker | An engine on a bedplate, with a flywheel | Docker-in-Docker, the engine enclosed; Docker-outside-of-Docker, a shaft leaving through the wall; none, the bare bedplate |
| Local build | A small bench with a vice and a hook arm | The Feature shipped with the workspace definition |

Around them: the shell, which lifts off; four crates slung beneath, built as crates, each different; three keys on a rack by the door; and a fitting for each wire's end, in that wire's colour and nowhere else: a lamp over the Caddy door for ingress, two root sockets at the side for credentials, a collar on the Trowel dish for events, a conduit leaving the desk toward the prow for model exchanges, a cleat on the roof where a lantern line ties for skills, and the loose cable below the door for telemetry.

The cabin opens in `start-order`: Define, Provision, Build, Configure, Serve. Each piece moves once along one axis.

## What is yours to decide

The exact form of every machine and fitting. How much is geometry and how much is drawn engraving. How the opening is staged. Where the camera stands for the opened view, so long as all six machines are seen whole.

## What to deliver

- **The cabin, in the proof,** at the cabin view's present address. Put new code in `src/proof/cabin.js`; change `finish.js`, `places.js` and `catalog.js` only where the cabin is registered.
- **Findings** in `docs/spikes/rig-in-the-browser.yml`: replace the `cabin-finish` entry with what you found, what the cabin now costs in triangles, draw calls and transferred bytes, and the frame time of the opened view under each ink line, with the renderer named.
- **Evidence** under `design/proof/cabin/`, at 1440 by 900 and device pixel ratios 1 and 2, under each ink line:
  - the opened cabin beside `public/storyboards/j/workspace.webp`;
  - the six machines in black silhouette on white, in a row, unlabelled;
  - each machine alone, at the nearest view the site gives it;
  - a contact sheet of the opening, one frame for each of the five steps;
  - your own score of the six checks, each pass or fail with the picture that shows it.
- **Your reply,** in this shape: each of the six checks, pass or fail, with its picture; the cost; what you did not check; any change you propose to `DESIGN.md` or the concept.

Write only under `src/proof/`, `design/proof/cabin/` and `docs/spikes/rig-in-the-browser.yml`. Commit only if whoever dispatched you says to.

## What it is checked against

- The six finish checks, each passed or failed at the opened view and at each machine's nearest view.
- The silhouette row: someone who has read the table above can name each machine from its outline.
- The side-by-side with the reference, scored apart for form, line, colour and restraint.
- The six wire ends: each present, in its colour, at the place the concept gives it.
- The interaction suite still passing.

## When to stop and come back

- Two machines are built and neither is recognisable in silhouette, and you can say why code cannot do it. Send the two and the reason.
- The concept is silent or contradicts itself on something you need to place a part. Ask.

A frame time measured on a software renderer is a number to report. It is never a reason to stop: there is no graphics card where you work, and the readings that decide the frame budget come from the operator's hardware.
