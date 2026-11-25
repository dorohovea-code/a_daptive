import { prisma } from "@/lib/db";

/** Group id and all ancestor ids (for inheritance of assignments). */
export async function groupAncestorIds(groupId: string): Promise<string[]> {
  const ids: string[] = [];
  let current: string | null = groupId;
  while (current) {
    ids.push(current);
    const row: { parentId: string | null } | null =
      await prisma.studentGroup.findUnique({
        where: { id: current },
        select: { parentId: true },
      });
    current = row?.parentId ?? null;
  }
  return ids;
}

/** Groups the teacher may manage (assigned roots + all descendants). */
export async function teacherAccessibleGroupIds(
  userId: string,
): Promise<string[]> {
  const links = await prisma.teacherGroup.findMany({
    where: { userId },
    select: { groupId: true },
  });
  const roots = links.map((l) => l.groupId);
  if (roots.length === 0) return [];

  const all = await prisma.studentGroup.findMany({
    select: { id: true, parentId: true },
  });
  const children = new Map<string | null, string[]>();
  for (const g of all) {
    const list = children.get(g.parentId) ?? [];
    list.push(g.id);
    children.set(g.parentId, list);
  }

  const out = new Set<string>();
  const stack = [...roots];
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    out.add(id);
    for (const c of children.get(id) ?? []) stack.push(c);
  }
  return [...out];
}
