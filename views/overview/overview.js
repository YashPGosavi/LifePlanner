/* Overview route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("overview", {
  mount(root) {
    root.dataset.lpViewMounted = "overview";
    root
      .querySelector(".lp-today-hero")
      ?.setAttribute("aria-label", "Today's overview");
  },
});
