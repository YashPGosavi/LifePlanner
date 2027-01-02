/* Legacy onboarding, viewport setup, first render and service-worker registration. */
function renderOnboard() {
  document.getElementById("header").style.display = "none";
  document.getElementById("content").style.display = "none";
  let el = document.getElementById("onboard");
  if (!el) {
    el = document.createElement("div");
    el.id = "onboard";
    document.getElementById("app").appendChild(el);
  }
  el.innerHTML = `<div class="ob-wrap"><div class="ob-icon">📅</div><h1 class="ob-title">Welcome to<br>Life Planner</h1><p class="ob-sub">Your personal offline planner.<br>Set up your profile to get started.</p><input class="ob-input" id="obName" type="text" placeholder="Your Name" autocomplete="name" oninput="document.getElementById('obBtn').disabled=!this.value.trim()" onkeydown="if(event.key==='Enter'&&this.value.trim())obStart()"/><button class="ob-btn" id="obBtn" onclick="obStart()" disabled>Start Planning →</button><p class="ob-note">All data stored locally · No account · Works offline</p></div>`;
  setTimeout(() => document.getElementById("obName")?.focus(), 200);
}
function obStart() {
  const name = (document.getElementById("obName")?.value || "").trim();
  if (!name) return;
  S.profile = {
    userID: uid(),
    fullName: name,
    joinDate: new Date().toISOString(),
  };
  saveProfile();
  document.getElementById("onboard")?.remove();
  document.getElementById("header").style.display = "";
  document.getElementById("content").style.display = "";
  render();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && S.modal) closeModal();
});

function setVH() {
  document.documentElement.style.setProperty(
    "--vh",
    `${window.innerHeight * 0.01}px`,
  );
}
setVH();
applyTheme(); // Apply saved theme immediately to avoid flash
updateFavicon(); // Set correct favicon before first paint

let resizeTimeout;
function isKeyboardOpen() {
  // Focused input/textarea means software keyboard is open
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return true;
  // visualViewport API: keyboard open shrinks viewport significantly
  if (window.visualViewport) {
    return window.visualViewport.height < window.innerHeight * 0.75;
  }
  return false;
}

window.addEventListener("resize", () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    setVH();
    // Never re-render while the software keyboard is open —
    // doing so destroys the focused input which closes the keyboard,
    // which triggers another resize, creating an infinite flicker loop.
    if (!isKeyboardOpen()) render();
  }, 200);
});

// Use visualViewport resize instead of window resize when available —
// it fires only for layout changes, NOT for keyboard show/hide on Android.
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      setVH();
    }, 100);
  });
}

// This is the first actual render; all legacy renderers and helpers are loaded.
render();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const reg = await navigator.serviceWorker.register(
        "./service-worker.js",
        { scope: "./" },
      );
      console.log("Service Worker registered");
      reg.onupdatefound = () => {
        const newWorker = reg.installing;
        newWorker.onstatechange = () => {
          if (
            newWorker.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            alert("New version available. Refresh to update.");
          }
        };
      };
    } catch (err) {
      console.error("Service Worker failed:", err);
    }
  });
}
