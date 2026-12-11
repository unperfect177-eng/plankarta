/* ==========================================================================
   PLANKARTA — Shared Navigation & Cookie Consent Utilities
   ========================================================================== */

(function () {
  "use strict";

  // Mobile Menu Toggle
  const toggleBtn = document.getElementById("nav-toggle");
  const nav = document.getElementById("site-nav");
  if (toggleBtn && nav) {
    toggleBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggleBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // Lightweight AdSense-friendly Cookie Notice
  const CONSENT_KEY = "plankarta_cookie_consent_v1";
  if (!localStorage.getItem(CONSENT_KEY)) {
    const isSubdir = window.location.pathname.includes("/guides/");
    const privacyHref = isSubdir ? "../privacy-policy.html" : "privacy-policy.html";

    const banner = document.createElement("div");
    banner.className = "cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Cookie and privacy notice");
    banner.innerHTML = `
      <div>
        PLANKARTA runs all financial calculations locally in your browser. We may use cookies for analytics and Google AdSense personalization.
        <a href="${privacyHref}">Learn more in our Privacy Policy</a>.
      </div>
      <button type="button" class="btn btn-secondary btn-sm" id="accept-cookies">Got it</button>
    `;
    document.body.appendChild(banner);

    const btn = document.getElementById("accept-cookies");
    if (btn) {
      btn.addEventListener("click", () => {
        localStorage.setItem(CONSENT_KEY, "accepted");
        banner.remove();
      });
    }
  }
})();
