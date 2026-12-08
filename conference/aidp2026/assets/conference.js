/* AIDP 2026: mobile navigation only. No external dependencies. */
(function () {
  document.documentElement.classList.add("js");

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  if (!toggle || !nav) {
    return;
  }

  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  }

  toggle.addEventListener("click", function () {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      setOpen(false);
    }
  });

  document.addEventListener("click", function (event) {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) {
      setOpen(false);
    }
  });

  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) {
      setOpen(false);
    }
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 1024) {
      setOpen(false);
    }
  });
})();

/* Fetch the other navigation pages in the background so switching feels faster. */
(function () {
  var connection = navigator.connection;
  if (connection && connection.saveData) {
    return;
  }
  window.addEventListener("load", function () {
    Array.prototype.forEach.call(document.querySelectorAll("#site-nav a[href]"), function (anchor) {
      if (anchor.origin !== location.origin || anchor.pathname === location.pathname) {
        return;
      }
      var hint = document.createElement("link");
      hint.rel = "prefetch";
      hint.href = anchor.href;
      document.head.appendChild(hint);
    });
  });
})();
