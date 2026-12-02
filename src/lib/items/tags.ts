/** Normalize Item.tags Json to string[] */
export function asTagList(tags: unknown): string[] {
  if (Array.isArray(tags)) {
    return tags.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof tags === "string") {
    try {
      return asTagList(JSON.parse(tags));
    } catch {
      return tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export function tagsToJson(tags: unknown): string[] {
  return asTagList(tags);
}
