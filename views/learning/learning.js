/* Learning route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("learning", {
  mount(root) {
    root.dataset.lpViewMounted = "learning";
    root.querySelectorAll(".lp-record").forEach((item, index) => {
      if (!item.hasAttribute("aria-label"))
        item.setAttribute("aria-label", `Learning item ${index + 1}`);
    });
  },
});
