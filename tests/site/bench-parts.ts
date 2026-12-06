import { readFileSync } from "node:fs";
import yaml from "js-yaml";

export const racks = ["rack-plan-build-release", "rack-agents-search-comms", "rack-evidence-publishing", "rack-shell-data-infra", "rack-workspace-commands"];

// The accepted five tags account for five parts. Every other address on the
// authored Workbench level belongs in More, including tools without a callout.
const parts = yaml.load(readFileSync("src/content/rig/parts.yml", "utf8")) as Record<string, { level: string }>;
export const overflow = Object.entries(parts).filter(([slug, part]) => part.level === "03" && !racks.includes(slug))
  .map(([slug]) => `/parts/${slug}/`).sort();
