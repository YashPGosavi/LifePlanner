/* Schedule route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("schedule", {
  mount(root) {
    root.dataset.lpViewMounted = "schedule";
    root.querySelectorAll(".lp-schedule-row").forEach((row, index) => {
      if (!row.hasAttribute("aria-label"))
        row.setAttribute("aria-label", `Schedule item ${index + 1}`);
    });
  },
});
