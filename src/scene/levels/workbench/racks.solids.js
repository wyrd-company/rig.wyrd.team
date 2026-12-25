/** @type {import("../../contracts.ts").SolidInstaller} */
export default function racks({ step }) {
  if (step) return [];
  const cases = [];
  for (const name of ["plan-build-release", "agents-search-comms", "evidence-publishing", "shell-data-infra", "workspace-commands"]) {
    const a = { body: "rack-" + name };
    cases.push({ id: "B1 " + name, kind: "apart", gap: 0.3, a, b: { body: "wyrwood" } });
    cases.push({ id: "B2 " + name, kind: "apart", gap: 0.3, a, b: { body: "mast" } });
  }
  return cases;
}
