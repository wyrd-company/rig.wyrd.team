/** @type {import("../../contracts.ts").SolidInstaller} */
export default function racks({ step }) {
  if (step) return [];
  const cases = [];
  for (const name of ["plan-build-release", "agents-search-comms", "evidence-publishing", "shell-data-infra", "workspace-commands"]) {
    const a = { body: "rack-" + name };
    cases.push({ id: "B1 " + name, kind: "apart", gap: 0.3, a, b: { body: "wyrwood" } });
    cases.push({ id: "B2 " + name, kind: "apart", gap: 0.3, a, b: { body: "mast" } });
  }
  const roots = { body: "wyrwood-roots" }, rack = "rack-workspace-commands";
  cases.push(
    { id: "B7", kind: "apart", gap: 0.1, a: { body: rack, piece: "left-gusset" }, b: roots },
    { id: "B8 shelf", kind: "apart", gap: 0.05, a: { body: rack, piece: "shelf" }, b: roots },
    { id: "B8 left-post", kind: "apart", gap: 0.05, a: { body: rack, piece: "left-post" }, b: roots },
    { id: "B9 vendor-script", kind: "apart", gap: 0.04, a: { body: "hoist-vendor-script", piece: "load" }, b: { body: "bench-deck", piece: "rail" } },
  );
  return cases;
}
