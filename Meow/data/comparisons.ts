import { PROJECTS, type ProjectEntry } from './projects';

export interface ComparePairDef {
  pair: string;
  leftSlug: string;
  rightSlug: string;
}

const RAW_PAIRS: [string, string][] = [
  ['prismlauncher', 'xmcl'],
  ['prismlauncher', 'hmcl'],
  ['xmcl', 'hmcl'],
  ['tlauncher', 'prismlauncher'],
  ['tlauncher', 'sklauncher'],
  ['tlauncher', 'xmcl'],
  ['tlauncher', 'legacy-launcher'],
  ['legacy-launcher', 'prismlauncher'],
  ['legacy-launcher', 'xmcl'],
  ['sklauncher', 'prismlauncher'],
  ['sklauncher', 'xmcl'],
  ['prismlauncher', 'multimc'],
  ['prismlauncher', 'gdlauncher'],
  ['lunarclient', 'labymod'],
  ['sodium', 'iris'],
  ['modrinth', 'curseforge'],
];

const bySlug = new Map<string, ProjectEntry>(PROJECTS.map((p) => [p.slug, p]));

export interface ResolvedComparePair extends ComparePairDef {
  left: ProjectEntry;
  right: ProjectEntry;
}

export const COMPARE_PAIRS: ResolvedComparePair[] = RAW_PAIRS.map(([a, b]) => {
  const left = bySlug.get(a);
  const right = bySlug.get(b);
  if (!left || !right) return null;
  return {
    pair: `${a}-vs-${b}`,
    leftSlug: a,
    rightSlug: b,
    left,
    right,
  };
}).filter((x): x is ResolvedComparePair => x !== null);
