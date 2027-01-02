/* Finance route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("finance", {
  mount(root) {
    root.dataset.lpViewMounted = "finance";
    root
      .querySelectorAll(
        ".lp-finance-chart, .lp-finance-area, .lp-finance-donut",
      )
      .forEach((chart) => {
        if (!chart.hasAttribute("role")) chart.setAttribute("role", "img");
      });
  },
});
