/* Goals route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("goals", {
  mount(root) {
    root.dataset.lpViewMounted = "goals";
    root
      .querySelectorAll(".lp-item-card")
      .forEach((card) => card.setAttribute("role", "article"));
  },
});
