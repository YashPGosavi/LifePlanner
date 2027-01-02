/* Insights route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("insights", {
  mount(root) {
    root.dataset.lpViewMounted = "insights";
    root
      .querySelectorAll(".lp-compare-row")
      .forEach((row) => row.setAttribute("role", "group"));
  },
});
