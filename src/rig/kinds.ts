// The table of kinds: which kind of part may stand on which. One copy,
// imported by src/content.config.ts and by scripts/copy-to-collections.mjs.
// Plain TypeScript with no imports, so Node can load it by stripping types.

export const KINDS = [
  "leg", "pod", "landmark", "structure", "group", "module", "key",
  "hoist", "rack", "tool", "extension", "landing", "lantern", "pennant",
  "light",
] as const;
export type Kind = (typeof KINDS)[number];

/** For each kind, the kinds its `on` may name; `null` in the list allows none. */
export const MAY_STAND_ON: Record<Kind, (Kind | null)[]> = {
  leg: [null],
  light: [null],
  structure: [null, "structure", "leg", "landmark", "landing"],
  landmark: [null, "structure", "leg", "landmark", "rack"],
  pod: ["leg"],
  group: ["structure"],
  module: ["group"],
  key: ["structure"],
  hoist: ["structure"],
  rack: ["structure"],
  tool: ["rack"],
  extension: ["tool"],
  landing: ["structure"],
  lantern: ["structure"],
  pennant: ["structure"],
};

/** A part that may also stand on a kind the table does not give its own. The
 * Toha template is a landmark, and its second place is a unit in a rack. */
const ALSO: Record<string, Kind> = { "toha-template": "group" };

type Partish = { kind: Kind; on?: string | null; also_on?: string[] };

/** Every way the `on` relations break the table, as sentences. */
export function onProblems(parts: Record<string, Partish>): string[] {
  const problems: string[] = [];
  for (const [slug, part] of Object.entries(parts)) {
    if (part.on === undefined) continue;
    const allowed = MAY_STAND_ON[part.kind];
    if (part.on === null) {
      if (!allowed.includes(null)) problems.push(`${slug} (${part.kind}) stands on nothing, which its kind does not allow`);
      continue;
    }
    const carrier = parts[part.on];
    if (!carrier) {
      problems.push(`${slug} stands on ${part.on}, which is not a part`);
      continue;
    }
    if (!allowed.includes(carrier.kind))
      problems.push(`${slug} (${part.kind}) stands on ${part.on} (${carrier.kind}), which its kind does not allow`);
    for (const other of part.also_on ?? []) {
      const second = parts[other];
      if (!second) problems.push(`${slug} also stands on ${other}, which is not a part`);
      else if (!allowed.includes(second.kind) && ALSO[slug] !== second.kind)
        problems.push(`${slug} (${part.kind}) also stands on ${other} (${second.kind}), which its kind does not allow`);
      if (other === part.on) problems.push(`${slug} names ${other} as both its carrier and another`);
    }
    const seen = new Set([slug]);
    let at: string | null | undefined = part.on;
    while (at) {
      if (seen.has(at)) {
        problems.push(`${slug}'s chain of on returns to ${at}`);
        break;
      }
      seen.add(at);
      at = parts[at]?.on;
    }
  }
  return problems;
}
