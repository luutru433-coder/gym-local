const prefix = "variant_v1_";

export function nutritionPackVariantId(ids: string[]): string {
  return prefix + [...ids].sort().join("+");
}

export function nutritionPackMemberIds(id: string): string[] {
  const catalogId = id.startsWith("pack_") ? id.slice(5) : id;
  if (catalogId.startsWith(prefix) && /^[a-z0-9_]+(?:\+[a-z0-9_]+)+$/i.test(catalogId.slice(prefix.length))) {
    return catalogId.slice(prefix.length).split("+");
  }
  return [catalogId];
}
