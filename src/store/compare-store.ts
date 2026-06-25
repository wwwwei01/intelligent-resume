import { create } from "zustand";
import type { CompareStoreState } from "@/types";

const MAX_COMPARE_ITEMS = 3;

/**
 * Store for managing candidate comparison selection.
 * Allows selecting up to 3 candidates for side-by-side comparison.
 */
export const useCompareStore = create<CompareStoreState>((set, get) => ({
  selectedIds: [],

  toggleSelect: (id: string) => {
    const { selectedIds } = get();
    if (selectedIds.includes(id)) {
      set({ selectedIds: selectedIds.filter((i) => i !== id) });
    } else if (selectedIds.length < MAX_COMPARE_ITEMS) {
      set({ selectedIds: [...selectedIds, id] });
    }
  },

  clearSelection: () => {
    set({ selectedIds: [] });
  },

  isSelected: (id: string) => {
    return get().selectedIds.includes(id);
  },

  canAdd: () => {
    return get().selectedIds.length < MAX_COMPARE_ITEMS;
  },

  getSelectedCount: () => {
    return get().selectedIds.length;
  },
}));

// Selector hooks for optimized re-renders
export const useSelectedIds = () =>
  useCompareStore((state) => state.selectedIds);

export const useIsSelected = (id: string) =>
  useCompareStore((state) => state.selectedIds.includes(id));

export const useCanAddMore = () =>
  useCompareStore((state) => state.selectedIds.length < MAX_COMPARE_ITEMS);
