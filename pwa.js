(() => {
  "use strict";

  // App layer, loaded by every page: starts the offline worker (sw.js), shows a
  // small install hint on the home page, and offers a refresh when new
  // questions or fixes arrive. The pages work the same without it.
  if (!("serviceWorker" in navigator)) return;

  const SYNC_EVERY = 60 * 60 * 1000;
  const HIDE_HINT_FOR = 30 * 24 * 60 * 60 * 1000;

  // Storage can be blocked by the browser; the app still works then.
  const read = (key) => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } };
  const write = (key) => { try { localStorage.setItem(key, String(Date.now())); } catch { /* not remembered */ } };
  const olderThan = (key, ms) => Math.abs(Date.now() - read(key)) > ms;

  // ---- Bar at the bottom of the screen ----
  const CSS = `
    .pwa-bar { position: fixed; z-index: 50; left: 50%; bottom: .75rem; transform: translateX(-50%);
      width: max-content; max-width: calc(100% - 1.5rem); display: flex; align-items: center; gap: .75rem;
      padding: .5rem .5rem .5rem 1rem; border-radius: 16px; background: #fff; color: #12201c;
      border: 1px solid #e4e8e3; box-shadow: 0 10px 30px -10px rgba(0,0,0,.4); font-size: .9rem; line-height: 1.4; }
    .pwa-bar p { margin: 0; }
    .pwa-bar button { flex: none; font: inherit; font-weight: 600; cursor: pointer; border: 0; border-radius: 999px; min-height: 40px; }
    .pwa-go { background: #0f2a24; color: #fff; padding: 0 1rem; }
    .pwa-close { background: transparent; color: #5b6b66; min-width: 40px; }
    body.pwa-has-bar { padding-bottom: 5.5rem; }
    /* Never disturb a test that is being taken. */
    body:has(#test:not([hidden])) .pwa-bar { display: none; }
    @media print { .pwa-bar { display: none; } }`;

  let bar = null;
  function hideBar() {
    if (bar) bar.remove();
    bar = null;
    document.body.classList.remove("pwa-has-bar");
  }

  function showBar(text, action, onAction, onClose) {
    hideBar();
    if (!document.getElementById("pwa-css")) {
      const style = document.createElement("style");
      style.id = "pwa-css";
      style.textContent = CSS;
      document.head.append(style);
    }
    bar = document.createElement("div");
    bar.className = "pwa-bar";
    bar.setAttribute("role", "status");
    const p = document.createElement("p");
    p.textContent = text;
    bar.append(p);
    if (action) bar.append(button("pwa-go", action, onAction));
    const close = button("pwa-close", "✕", () => { hideBar(); if (onClose) onClose(); });
    close.setAttribute("aria-label", "Close");
    bar.append(close);
    document.body.append(bar);
    document.body.classList.add("pwa-has-bar");
  }

  function button(className, text, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.textContent = text;
    b.addEventListener("click", onClick);
    return b;
  }

  // ---- Install hint (home page only) ----
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const mayHint = () => !installed && document.body.classList.contains("home-page") && olderThan("pwa-hint-closed", HIDE_HINT_FOR);
  const closeHint = () => write("pwa-hint-closed");
  let updateReady = false;

  window.addEventListener("beforeinstallprompt", (event) => {
    if (!mayHint() || updateReady) return;
    event.preventDefault();
    showBar("Use it like an app, even offline.", "Install app", async () => {
      hideBar();
      event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === "dismissed") closeHint();
    }, closeHint);
  });
  window.addEventListener("appinstalled", () => { if (!updateReady) hideBar(); });

  // iPhone and iPad have no install button, so say where it is. iPads call themselves Macs.
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS && mayHint()) {
    showBar("Use it like an app: tap Share, then “Add to Home Screen”.", "", null, closeHint);
  }

  // ---- Offline copy and updates ----
  const sw = navigator.serviceWorker;
  const resources = () => performance.getEntriesByType("resource").map((entry) => entry.name);

  function sync() {
    if (!navigator.onLine || !olderThan("pwa-synced", SYNC_EVERY)) return;
    sw.ready.then((registration) => registration.active.postMessage({
      type: "sync",
      saveData: Boolean(navigator.connection && navigator.connection.saveData),
      fonts: resources().filter((url) => url.startsWith("https://fonts.")),
    }));
  }

  sw.addEventListener("message", ({ data }) => {
    if (data.type === "synced") write("pwa-synced");
    if (data.type !== "changed") return;
    // Only offer a refresh if this page uses one of the changed files.
    const plain = (url) => url.replace(/[?#].*$/, "").replace(/\/index\.html$/, "/");
    const used = new Set([location.href, ...resources()].map(plain));
    if (!data.files.some((file) => used.has(file))) return;
    updateReady = true;
    showBar("New questions or fixes are ready.", "Refresh", () => location.reload());
  });

  function start() {
    sw.register("sw.js", { updateViaCache: "none" }).then(sync).catch((e) => console.warn("Offline mode is off:", e));
  }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync(); });
})();
