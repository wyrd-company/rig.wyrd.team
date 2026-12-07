// Acceptance inventory from the parts list's crane, crate, registry and
// lantern assemblies. Installers supply their own spans and painted meshes.
export const expectedSpans = new Map([
  ["menagerie-crane", ["sling0", "sling1", "sling2", "sling3"]],
  ["crates", ["workspace", "state", "shared", "repos"].flatMap(name => [name + "0", name + "1"])],
  ["registry-line", ["supply", "drop"]],
  ["lantern-lines", [
    ...Array.from({ length: 13 }, (_, i) => ["roof-" + (i + 1), "roof-" + (i + 1) + "-drop"]).flat(),
    "slung",
  ]],
]);
