/*
 * Pam drop-in talk button. Add one line to any web page:
 *
 *   <script src="https://YOUR-PAM-HOST/embed.js" data-persona="kitchen" async></script>
 *
 * Options (all optional):
 *   data-persona   a persona id from /v1/personas, e.g. "kitchen"
 *   data-position  "right" (default) or "left"
 *   data-label     button tooltip, default "Talk to Pam"
 *
 * The button opens Pam in a small panel (an iframe served by your Pam host), so keys
 * and access codes never touch the host page. Visitors set Pam up once per site.
 */
(() => {
  const script = document.currentScript;
  if (!script || window.__pamEmbed) return;
  window.__pamEmbed = true;

  const base = new URL(script.src).origin;
  const persona = script.dataset.persona || "";
  const left = script.dataset.position === "left";
  const label = script.dataset.label || "Talk to Pam";
  const src = `${base}/?embed=1${persona ? "&persona=" + encodeURIComponent(persona) : ""}`;

  const host = document.createElement("div");
  host.style.cssText = "position:fixed;bottom:20px;z-index:2147483000;" + (left ? "left:20px;" : "right:20px;");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      .btn { width: 58px; height: 58px; border-radius: 50%; border: 2px solid #f2a93b; background: #14130f;
             cursor: pointer; box-shadow: 0 6px 24px rgba(0,0,0,.35); display: grid; place-items: center; padding: 0; }
      .btn:hover { transform: scale(1.05); } .btn svg { width: 30px; height: 30px; }
      .panel { position: absolute; bottom: 72px; ${left ? "left" : "right"}: 0; width: min(360px, calc(100vw - 40px));
               height: min(600px, calc(100vh - 120px)); border-radius: 16px; overflow: hidden; display: none;
               box-shadow: 0 12px 48px rgba(0,0,0,.45); border: 1px solid #2e2b23; background: #14130f; }
      .panel.open { display: block; } iframe { width: 100%; height: 100%; border: 0; }
    </style>
    <div class="panel" part="panel"></div>
    <button class="btn" part="button" aria-label="${label.replace(/"/g, "&quot;")}" title="${label.replace(/"/g, "&quot;")}">
      <svg viewBox="0 0 512 512" aria-hidden="true">
        <rect x="300" y="40" width="26" height="140" rx="13" fill="#8f8875"/>
        <rect x="140" y="150" width="232" height="320" rx="48" fill="#1d1b16" stroke="#8f8875" stroke-width="14"/>
        <circle cx="256" cy="340" r="80" fill="none" stroke="#f2a93b" stroke-width="22"/>
        <rect x="196" y="200" width="120" height="16" rx="8" fill="#8f8875"/>
      </svg>
    </button>`;

  const panel = root.querySelector(".panel");
  root.querySelector(".btn").addEventListener("click", () => {
    if (!panel.firstChild) {
      const frame = document.createElement("iframe");
      frame.src = src;
      frame.title = "Pam";
      frame.allow = "microphone; autoplay; clipboard-write";
      panel.appendChild(frame);
    }
    panel.classList.toggle("open");
  });

  (document.body ? Promise.resolve() : new Promise((r) => addEventListener("DOMContentLoaded", r)))
    .then(() => document.body.appendChild(host));
})();
