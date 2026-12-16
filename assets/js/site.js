/* PLANKARTA shared navigation, country routing and cookie consent */
(function () {
  "use strict";
  const path = window.location.pathname;
  const gateway = path.endsWith("/country.html");
  const experience = path.endsWith("/country-experience.html");

  // Clear the old test selection once so existing visitors see the new gateway.
  const selectionVersion = "plankarta_country_selection_v2";
  if (!localStorage.getItem(selectionVersion)) {
    localStorage.removeItem("plankarta_country");
    localStorage.setItem(selectionVersion, "1");
  }

  const selected = localStorage.getItem("plankarta_country");
  const base = new URL(".", window.location.href);
  const countryUrl = new URL("country.html", base).href;
  const experienceUrl = new URL("country-experience.html", base).href;

  if (!selected && !gateway) { window.location.replace(countryUrl); return; }
  if (selected && !gateway && !experience && selected !== "IN") {
    window.location.replace(experienceUrl); return;
  }

  const toggleBtn = document.getElementById("nav-toggle");
  const nav = document.getElementById("site-nav");
  if (toggleBtn && nav) toggleBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", String(open));
  });

  const header = document.querySelector(".site-header .header-inner");
  if (header && selected) {
    const link = document.createElement("a");
    link.href = countryUrl;
    link.className = "country-switch-link";
    link.textContent = "Change country";
    link.style.cssText = "font-size:.78rem;font-weight:700;margin-left:.5rem;white-space:nowrap";
    header.appendChild(link);
  }

  const key = "plankarta_cookie_consent_v1";
  if (!localStorage.getItem(key)) {
    const sub = path.includes("/guides/");
    const privacy = sub ? "../privacy-policy.html" : "privacy-policy.html";
    const banner = document.createElement("div");
    banner.className = "cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Cookie and privacy notice");
    banner.innerHTML = '<div>PLANKARTA runs financial calculations locally in your browser. We may use cookies for analytics and advertising. <a href="' + privacy + '">Learn more in our Privacy Policy</a>.</div><button type="button" class="btn btn-secondary btn-sm" id="accept-cookies">Got it</button>';
    document.body.appendChild(banner);
    const btn = document.getElementById("accept-cookies");
    if (btn) btn.addEventListener("click", () => {
      localStorage.setItem(key, "accepted");
      banner.remove();
    });
  }
})();