/* Booking drawer: intercepts every "Book now" link (href="book-now.html")
   and drops the booking form down from the top instead of navigating. */
(function () {
  "use strict";
  if (/[?&]embed=1/.test(location.search)) return;           /* never nest inside the embedded form itself */
  if (/book-now\.html$/i.test(location.pathname)) return;     /* the standalone page keeps its own form */

  var FORM_URL = "book-now.html?embed=1";
  var root, frame, closeBtn, lastTrigger = null, loadedUrl = "";

  /* "Enquire Now" links on an excursion page point at
     book-now.html?type=activity&activity=<slug>; they open the same drawer
     with the form in activity mode. Anything else opens the normal stay form. */
  function embedUrl(href) {
    var q = (href || "").split("?")[1] || "";
    q = q.split("#")[0];
    return /(^|&)type=activity(&|$)/.test(q) ? FORM_URL + "&" + q.replace(/(^|&)embed=1(&|$)/, "$2") : FORM_URL;
  }

  function build() {
    if (root) return;
    root = document.createElement("div");
    root.className = "bd-root";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML =
      '<div class="bd-backdrop"></div>' +
      '<section class="bd-sheet" role="dialog" aria-modal="true" aria-label="Book your stay">' +
        '<button type="button" class="bd-close" aria-label="Close booking">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
        '</button>' +
        '<iframe class="bd-frame" title="Booking inquiry" loading="eager"></iframe>' +
        '<div class="bd-waves" aria-hidden="true"><div class="bd-wave bd-wave-1"></div><div class="bd-wave bd-wave-2"></div><div class="bd-wave bd-wave-3"></div></div>' +
      '</section>';
    document.body.appendChild(root);
    frame = root.querySelector(".bd-frame");
    closeBtn = root.querySelector(".bd-close");
    root.querySelector(".bd-backdrop").addEventListener("click", close);
    closeBtn.addEventListener("click", close);
    /* the form inside the iframe reports when its photo viewer opens/closes */
    window.addEventListener("message", function (e) {
      if (!e.data || !frame || e.source !== frame.contentWindow) return;
      if (e.data.type === "bk-room-viewer") {
        root.classList.toggle("viewer-open", !!e.data.open);
        return;
      }
      /* booking summary PDF: save it from the parent page, never inside the iframe */
      if (e.data.type === "bk-download-pdf" && e.data.blob) {
        var url = URL.createObjectURL(e.data.blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = e.data.filename || "Booking-Enquiry.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }
    });
  }

  function load(url) {
    build();
    url = url || FORM_URL;
    if (loadedUrl !== url) { frame.src = url; loadedUrl = url; }
  }

  function open(trigger, url) {
    load(url);
    lastTrigger = trigger || null;
    /* close the mobile menu if it is what the guest tapped from */
    var menu = document.getElementById("mobile-menu"), mt = document.getElementById("menu-trigger");
    if (menu && mt && menu.classList.contains("is-open")) mt.click();
    root.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("bd-lock");
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { root.classList.add("is-open"); });
    });
    window.setTimeout(function () { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }, 500);
  }

  function close() {
    if (!root || !root.classList.contains("is-open")) return;
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("bd-lock");
    if (lastTrigger && lastTrigger.focus) { try { lastTrigger.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* capture phase: runs before the site's own page-fade link handler */
  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    var href = link.getAttribute("href") || "";
    if (!/^(\.\/)?book-now\.html(\?|#|$)/i.test(href)) return;
    event.preventDefault();
    event.stopPropagation();
    open(link, embedUrl(href));
  }, true);

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") close();
  });
  window.addEventListener("message", function (event) {
    if (event.origin !== location.origin) return;
    if (event.data && event.data.type === "dhk-close-booking") close();
  });

  /* warm the form up as soon as someone shows intent, so the drop is instant */
  function pageUrl() {
    var m = /activity\.html$/i.test(location.pathname) && /[?&]a=([^&#]+)/.exec(location.search);
    return m ? FORM_URL + "&type=activity&activity=" + m[1] : FORM_URL;
  }
  function warm(href) { load(typeof href === "string" ? embedUrl(href) : pageUrl()); }
  document.addEventListener("pointerover", function (event) {
    var a = event.target.closest && event.target.closest('a[href^="book-now.html"]');
    if (a) warm(a.getAttribute("href"));
  }, { passive: true, once: true });
  document.addEventListener("touchstart", function (event) {
    var a = event.target.closest && event.target.closest('a[href^="book-now.html"]');
    if (a) warm(a.getAttribute("href"));
  }, { passive: true, once: true });
  if ("requestIdleCallback" in window) window.requestIdleCallback(function () { warm(); }, { timeout: 4000 });
  else window.setTimeout(warm, 2500);
})();
