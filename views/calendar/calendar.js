/* Calendar route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("calendar", {
  mount(root) {
    root.dataset.lpViewMounted = "calendar";
    root.querySelector(".lp-calendar-grid")?.setAttribute("role", "grid");
  },
});
