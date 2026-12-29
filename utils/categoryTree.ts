// File: /utils/categoryTree.ts
// Orders a flat category list (each entry carries its `parent` id) as a tree, depth first.
// Pure function: no Vue state, no API calls.
import type { Category } from '../types/category';

export interface IndentedCategory {
  category: Category;
  depth: number;
}

export const flattenCategoryTree = (categories: readonly Category[]): IndentedCategory[] => {
  const ids = new Set(categories.map((c) => String(c.id)));
  const childrenOf = new Map<string, Category[]>();
  const roots: Category[] = [];

  for (const category of categories) {
    const parentKey = category.parent === null || category.parent === undefined ? '' : String(category.parent);
    // A parent missing from the list (or a self reference) makes the entry a root.
    if (!parentKey || !ids.has(parentKey) || parentKey === String(category.id)) {
      roots.push(category);
    } else {
      const siblings = childrenOf.get(parentKey) ?? [];
      siblings.push(category);
      childrenOf.set(parentKey, siblings);
    }
  }

  const result: IndentedCategory[] = [];
  const seen = new Set<string>();
  const walk = (category: Category, depth: number) => {
    const key = String(category.id);
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ category, depth });
    for (const child of childrenOf.get(key) ?? []) walk(child, depth + 1);
  };
  roots.forEach((root) => walk(root, 0));
  return result;
};

const INDENT_CLASSES = ['', 'ml-3', 'ml-6', 'ml-9'] as const;

/** Tailwind left margin for a tree depth (capped), so lists stay inline-style free. */
export const categoryIndentClass = (depth: number): string => {
  return INDENT_CLASSES[Math.min(Math.max(depth, 0), INDENT_CLASSES.length - 1)] ?? '';
};
