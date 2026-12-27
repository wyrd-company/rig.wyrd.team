This is a Astro website repo.

Skills can be found in `.agents/skills`

Discover additional skills by running `npx skills list -g`. Use relevant skills (front-end design, astro, tailwind, favicon, etc.).

What a page may weigh is held by the build, in `scripts/check-weight.mjs`. What a phone downloads may not grow: compare your build with the one you started from, page by page with `node scripts/check-weight.mjs <dist> --against <other dist>` and over a whole visit, with script and with script off, with `node scripts/phone-visit.mjs <dist> --against <other dist>`.

## What is public

This repository is public. It describes the system: how Wyrd develops software, with its tools, skills, workflow and architecture in general terms. It does not describe our deployment of the system.

Naming the system's components (OpenBao, Wyrwood, Xolotl, ClickHouse, NATS, Caddy and so on) and linking `github.com/wyrd-company/...` repositories is fine. Anything specific to a deployment is not. For example: internal hostnames and URLs, ports, IP addresses and certificate names, which machine runs which service, inventory roles and host counts, absolute paths, thread ids, bucket names, the name of a particular workspace, and the names of people or personal accounts (say "the operator").

Deployment details belong in the workspace, not in this repository. If a script needs a server address, take it from an environment variable and default to `localhost`.
