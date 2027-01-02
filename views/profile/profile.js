/* Profile route enhancement; existing classic-script handlers remain authoritative. */
window.LPViewModules.register("profile", {
  mount(root) {
    root.dataset.lpViewMounted = "profile";
    root.querySelectorAll(".card").forEach((card, index) => {
      if (!card.hasAttribute("aria-label"))
        card.setAttribute("aria-label", `Profile section ${index + 1}`);
    });
  },
});
