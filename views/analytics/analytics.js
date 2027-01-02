/* Analytics route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("analytics", {
  mount(root) {
    root.dataset.lpViewMounted = "analytics";
    root.querySelectorAll('button[onclick*="exportData"]').forEach((button) => {
      if (!button.hasAttribute("aria-label"))
        button.setAttribute("aria-label", "Export planner data backup");
    });
  },
});
