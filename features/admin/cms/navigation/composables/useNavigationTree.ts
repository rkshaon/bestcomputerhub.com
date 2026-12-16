// File: /features/admin/cms/navigation/composables/useNavigationTree.ts
import { computed } from 'vue';
import type { Ref } from 'vue';
import type { CmsNavigationItem, CmsNavigationMenu } from '@/types/cms';
import type { NavigationTreeItem } from '@/components/admin/NavigationTreeNode.vue';
import type { PageSummary, ParentSelectOption } from '@/features/admin/cms/navigation/types';

const compareItems = (a: CmsNavigationItem, b: CmsNavigationItem): number => {
  const orderDiff = (a.sort_order ?? 0) - (b.sort_order ?? 0);
  return orderDiff !== 0 ? orderDiff : a.id - b.id;
};

const buildNavigationTree = (flatItems: CmsNavigationItem[]): NavigationTreeItem[] => {
  const byParent = new Map<number | null, CmsNavigationItem[]>();
  const itemById = new Map<number, CmsNavigationItem>();

  for (const item of flatItems) {
    itemById.set(item.id, item);
  }

  for (const item of flatItems) {
    const parentId = item.parent !== null && item.parent !== undefined && itemById.has(item.parent)
      ? item.parent
      : null;
    const bucket = byParent.get(parentId) || [];
    bucket.push(item);
    byParent.set(parentId, bucket);
  }

  const visited = new Set<number>();

  const buildBranch = (parentId: number | null): NavigationTreeItem[] => {
    const children = byParent.get(parentId) || [];
    const sorted = [...children].sort(compareItems);

    const nodes: NavigationTreeItem[] = [];
    for (const child of sorted) {
      if (visited.has(child.id)) continue;
      visited.add(child.id);
      nodes.push({
        ...child,
        children: buildBranch(child.id)
      });
    }
    return nodes;
  };

  return buildBranch(null);
};

const getDescendantIds = (items: CmsNavigationItem[], rootId: number): Set<number> => {
  const descendants = new Set<number>();
  const queue = [rootId];
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    for (const candidate of items) {
      if (candidate.parent === currentId && !descendants.has(candidate.id)) {
        descendants.add(candidate.id);
        queue.push(candidate.id);
      }
    }
  }
  return descendants;
};

/**
 * Derived state for the selected menu's items: sorted flat list, nested tree,
 * search-filtered tree, parent ids, sibling lookup and cycle-safe parent options.
 */
export function useNavigationTree(options: {
  selectedMenuDetail: Ref<CmsNavigationMenu | null>;
  itemSearchQuery: Ref<string>;
  pageLookup: Ref<Record<number, PageSummary>>;
  editingItem: Ref<CmsNavigationItem | null>;
}) {
  const { selectedMenuDetail, itemSearchQuery, pageLookup, editingItem } = options;

  const flatMenuItems = computed<CmsNavigationItem[]>(() => {
    const raw = selectedMenuDetail.value?.items;
    if (!Array.isArray(raw)) return [];
    return [...raw].sort(compareItems);
  });

  const fullNavigationTree = computed<NavigationTreeItem[]>(() => {
    return buildNavigationTree(flatMenuItems.value);
  });

  const hasActiveItemSearch = computed(() => itemSearchQuery.value.trim().length > 0);

  const filterNavigationTree = (nodes: NavigationTreeItem[], q: string): NavigationTreeItem[] => {
    if (!q) return nodes;
    const term = q.toLowerCase();
    const result: NavigationTreeItem[] = [];

    for (const node of nodes) {
      const filteredChildren = filterNavigationTree(node.children, q);
      const pageInfo = node.page ? pageLookup.value[node.page] : undefined;
      const matchesSelf =
        node.label.toLowerCase().includes(term) ||
        (node.external_url && node.external_url.toLowerCase().includes(term)) ||
        (pageInfo && (pageInfo.title.toLowerCase().includes(term) || pageInfo.slug.toLowerCase().includes(term)));

      if (matchesSelf || filteredChildren.length > 0) {
        result.push({
          ...node,
          children: filteredChildren
        });
      }
    }
    return result;
  };

  const visibleNavigationTree = computed<NavigationTreeItem[]>(() => {
    const q = itemSearchQuery.value.trim();
    return filterNavigationTree(fullNavigationTree.value, q);
  });

  const allParentItemIds = computed<number[]>(() => {
    const ids: number[] = [];
    const walk = (nodes: NavigationTreeItem[]) => {
      for (const node of nodes) {
        if (node.children.length > 0) {
          ids.push(node.id);
          walk(node.children);
        }
      }
    };
    walk(fullNavigationTree.value);
    return ids;
  });

  const getSortedSiblings = (parentId: number | null): CmsNavigationItem[] => {
    return flatMenuItems.value
      .filter(i => (i.parent ?? null) === parentId)
      .sort(compareItems);
  };

  const availableParentOptions = computed<ParentSelectOption[]>(() => {
    const excluded = new Set<number>();
    if (editingItem.value) {
      excluded.add(editingItem.value.id);
      for (const descId of getDescendantIds(flatMenuItems.value, editingItem.value.id)) {
        excluded.add(descId);
      }
    }

    const result: ParentSelectOption[] = [];
    const walk = (nodes: NavigationTreeItem[], depth: number) => {
      for (const node of nodes) {
        if (excluded.has(node.id)) continue;
        result.push({
          id: node.id,
          label: node.label,
          depth
        });
        walk(node.children, depth + 1);
      }
    };
    walk(fullNavigationTree.value, 0);
    return result;
  });

  return {
    flatMenuItems,
    fullNavigationTree,
    hasActiveItemSearch,
    visibleNavigationTree,
    allParentItemIds,
    getSortedSiblings,
    availableParentOptions
  };
}
