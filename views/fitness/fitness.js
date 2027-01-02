/* Fitness route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("fitness", {
  mount(root) {
    root.dataset.lpViewMounted = "fitness";
    root
      .querySelectorAll(".lp-fitness-checklist")
      .forEach((list) =>
        list.setAttribute("aria-label", "Workout exercise checklist"),
      );
  },
});
