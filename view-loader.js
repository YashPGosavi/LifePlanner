/* Lazy loader for vanilla-script view fragments. All URLs are relative so the app
   works from a regular HTTP host, a GitHub Pages subpath, and under the service worker. */
(() => {
  "use strict";

  const states = new Map();
  const loadedScripts = new Set();
  let renderVersion = 0;
  const rootLabels = {
    overview: "Overview",
    habits: "Habits",
    schedule: "Schedule",
    calendar: "Calendar",
    goals: "Goals",
    fitness: "Fitness",
    learning: "Learning",
    analytics: "Analytics",
    journal: "Journal",
    finance: "Finance",
    insights: "Insights",
    profile: "Profile",
  };

  window.LPViewModules = window.LPViewModules || {
    modules: Object.create(null),
    register(name, module) {
      this.modules[name] = module;
    },
    mount(name, root) {
      const module = this.modules[name];
      if (module && typeof module.mount === "function") module.mount(root);
    },
    render(name, root) {
      const module = this.modules[name];
      if (!module || typeof module.render !== "function") {
        throw new Error(`No renderer registered for ${name}`);
      }
      const markup = module.render(root, window.LPViewRuntime);
      if (typeof markup !== "string")
        throw new Error(`Invalid ${name} renderer output`);
      return markup;
    },
  };

  function loadView(name) {
    if (!states.has(name)) {
      const directory = `./views/${encodeURIComponent(name)}/${encodeURIComponent(name)}`;
      const state = fetch(`${directory}.html`)
        .then((response) => {
          if (!response.ok)
            throw new Error(`Could not load ${name} view (${response.status})`);
          return response.text();
        })
        .then(async (html) => {
          const stylesheet = document.createElement("link");
          stylesheet.rel = "stylesheet";
          stylesheet.href = `${directory}.css`;
          stylesheet.dataset.lpViewStyles = name;
          document.head.appendChild(stylesheet);

          if (!loadedScripts.has(name)) {
            await new Promise((resolve, reject) => {
              const script = document.createElement("script");
              script.src = `${directory}.js`;
              script.dataset.lpViewScript = name;
              script.onload = resolve;
              script.onerror = () =>
                reject(new Error(`Could not load ${name} view script`));
              document.head.appendChild(script);
            });
            loadedScripts.add(name);
          }
          return html;
        });
      states.set(name, state);
    }
    return states.get(name);
  }

  function mount(name, target) {
    const version = ++renderVersion;
    loadView(name)
      .then((html) => {
        if (version !== renderVersion || !target.isConnected) return;
        const template = document.createElement("template");
        template.innerHTML = html;
        const root = template.content.firstElementChild;
        const slot = root?.querySelector("[data-lp-view-content]");
        if (!root || !slot) throw new Error(`Invalid ${name} view fragment`);
        // Route scripts can supply a focused renderer. Until a route owns its
        // complete template, retain the shared runtime's rendered view in the slot.
        const routeModule = window.LPViewModules.modules[name];
        if (routeModule && typeof routeModule.render === "function") {
          slot.innerHTML = window.LPViewModules.render(name, root);
        } else {
          while (target.firstChild) slot.appendChild(target.firstChild);
        }
        target.replaceChildren(root);
        window.LPViewModules.mount(name, root);
      })
      .catch((error) => {
        // file:// and offline first-load fallback: the established renderer's DOM stays in place.
        console.warn("View fragment fallback:", error.message);
      });
  }

  window.LPViewLoader = { mount, labels: rootLabels };
})();
