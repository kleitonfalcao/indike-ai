import type { PersonRecord } from '@/types/domain';
import { onlyDigits } from '@/lib/masks';

/** Compute depth level of every person in the tree (0 = root, 1 = direct, unlimited depth). */
export function computeLevelsMap(people: PersonRecord[]): Map<string, number> {
  const byId = new Map(people.map((person) => [person.id, person]));
  const cache = new Map<string, number>();

  function resolveLevel(id: string, visiting: Set<string>): number {
    const cached = cache.get(id);
    if (cached !== undefined) return cached;
    const person = byId.get(id);
    if (!person || person.is_root || !person.parent_id || visiting.has(id)) {
      cache.set(id, 0);
      return 0;
    }
    visiting.add(id);
    const parentLevel = resolveLevel(person.parent_id, visiting);
    const level = parentLevel + 1;
    cache.set(id, level);
    return level;
  }

  for (const person of people) {
    resolveLevel(person.id, new Set<string>());
  }
  return cache;
}

/** Build a map of parentId -> direct child PersonRecords sorted by creation date desc. */
export function buildChildrenMap(people: PersonRecord[]): Map<string, PersonRecord[]> {
  const childrenMap = new Map<string, PersonRecord[]>();
  for (const person of people) {
    if (!person.parent_id) continue;
    const list = childrenMap.get(person.parent_id) ?? [];
    list.push(person);
    childrenMap.set(person.parent_id, list);
  }
  return childrenMap;
}

/** Compute total descendant count (+N in network) below every person. */
export function computeDescendantsCount(people: PersonRecord[]): Map<string, number> {
  const childrenMap = buildChildrenMap(people);
  const countMap = new Map<string, number>();

  function countBelow(id: string, visiting: Set<string>): number {
    const cached = countMap.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const children = childrenMap.get(id) ?? [];
    let total = children.length;
    for (const child of children) {
      total += countBelow(child.id, visiting);
    }
    countMap.set(id, total);
    return total;
  }

  for (const person of people) {
    countBelow(person.id, new Set<string>());
  }
  return countMap;
}

/** Count non-root people grouped by tree depth level. */
export function countByLevel(
  people: PersonRecord[],
  levelsMap: Map<string, number>,
): Array<{ level: number; count: number }> {
  const counts = new Map<number, number>();
  for (const person of people) {
    const level = levelsMap.get(person.id) ?? 0;
    if (level === 0) continue;
    counts.set(level, (counts.get(level) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([level, count]) => ({ level, count }));
}

/** Collect a person and all descendants with relative depth levels (focus = 0, direct = 1...). */
export function collectSubtree(
  people: PersonRecord[],
  focusRootId: string,
): { subtreePeople: PersonRecord[]; relativeLevelsMap: Map<string, number> } {
  const byId = new Map(people.map((p) => [p.id, p]));
  const childrenMap = buildChildrenMap(people);
  const root = byId.get(focusRootId);
  const relativeLevelsMap = new Map<string, number>();
  const subtreePeople: PersonRecord[] = [];
  if (!root) return { subtreePeople, relativeLevelsMap };

  const visited = new Set<string>();
  function visit(node: PersonRecord, depth: number) {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    subtreePeople.push(node);
    relativeLevelsMap.set(node.id, depth);
    for (const child of childrenMap.get(node.id) ?? []) {
      visit(child, depth + 1);
    }
  }

  visit(root, 0);
  return { subtreePeople, relativeLevelsMap };
}

/** Build breadcrumb path from main root down to the focused person. */
export function getAncestorTrail(
  personById: Map<string, PersonRecord>,
  focusRootId: string,
): PersonRecord[] {
  const trail: PersonRecord[] = [];
  const seen = new Set<string>();
  let current = personById.get(focusRootId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    trail.unshift(current);
    if (current.is_root || !current.parent_id) break;
    current = personById.get(current.parent_id);
  }
  return trail;
}

/** Extract safe first name for public displays. */
export function extractFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  return trimmed.split(/\s+/)[0] || 'Indicador';
}

/** Build the public referral URL for a given referral code. */
export function buildReferralUrl(baseUrl: string, referralCode: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  return `${cleanBase}/?ref=${encodeURIComponent(referralCode)}`;
}

/** Render a WhatsApp copy template replacing {NOME}, {LINK}, {OPERACAO}, and {EMPRESA}. */
export function renderWhatsappTemplate(
  templateBody: string,
  params: { name: string; link: string; tenantName: string; companyName?: string },
): string {
  const company = params.companyName?.trim() || params.tenantName;
  return templateBody
    .replaceAll('{NOME}', params.name)
    .replaceAll('{LINK}', params.link)
    .replaceAll('{OPERACAO}', params.tenantName)
    .replaceAll('{EMPRESA}', company);
}

/** Build a WhatsApp share URL (optionally pre-addressed to a specific Brazilian phone). */
export function buildWhatsappShareUrl(message: string, targetPhone?: string): string {
  const encoded = encodeURIComponent(message);
  if (!targetPhone) return `https://wa.me/?text=${encoded}`;
  const digits = onlyDigits(targetPhone);
  const fullNumber = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${fullNumber}?text=${encoded}`;
}
