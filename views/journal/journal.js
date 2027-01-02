/* Journal route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("journal", {
  mount(root) {
    root.dataset.lpViewMounted = "journal";
    const search = root.querySelector(".lp-journal-search input");
    if (search && !search.hasAttribute("aria-label"))
      search.setAttribute("aria-label", "Search journal entries");
  },
});
