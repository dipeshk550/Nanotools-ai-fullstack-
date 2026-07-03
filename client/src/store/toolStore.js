import { create } from "zustand";

export const useToolStore = create((set, get) => ({
  tools: [],
  categories: ["AI","PDF","Image","Video","Audio","SEO","Developer","Writing","Finance","Security","Business","Education"],
  activeCategory: null,
  searchQuery: "",
  chainSteps: [],

  setTools: (tools) => set({ tools }),
  setCategory: (cat) => set({ activeCategory: cat, searchQuery: "" }),
  setSearch: (q) => set({ searchQuery: q, activeCategory: null }),

  filteredTools: () => {
    const { tools, activeCategory, searchQuery } = get();
    // "all" is a special keyword to show everything
    if (searchQuery === "all") return tools;
    return tools.filter((t) => {
      const matchCat = !activeCategory || t.category === activeCategory;
      const matchSearch =
        !searchQuery ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  },

  addChainStep: (tool) => set((s) => ({ chainSteps: [...s.chainSteps, { ...tool, id: Date.now() }] })),
  removeChainStep: (id) => set((s) => ({ chainSteps: s.chainSteps.filter((t) => t.id !== id) })),
  clearChain: () => set({ chainSteps: [] }),
}));
