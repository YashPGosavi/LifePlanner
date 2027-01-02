/* Habits route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("habits", {
  mount(root) {
    root.dataset.lpViewMounted = "habits";
    root
      .querySelector(".lp-habit-matrix")
      ?.setAttribute("aria-label", "Weekly habit check-ins");
  },
});
