/* AIDP 2027 conference site: mobile navigation and heritage photo carousel. No external dependencies. */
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

(function () {
  var galleries = document.querySelectorAll("[data-carousel]");

  if (!galleries.length) {
    return;
  }

  Array.prototype.forEach.call(galleries, function (gallery) {
    var track = gallery.querySelector("[data-carousel-track]");
    var stage = gallery.querySelector("[data-carousel-stage]");
    var slides = gallery.querySelectorAll("[data-slide]");
    var dots = gallery.querySelectorAll("[data-carousel-dot]");
    var prev = gallery.querySelector("[data-carousel-prev]");
    var next = gallery.querySelector("[data-carousel-next]");
    var status = gallery.querySelector("[data-carousel-status]");

    if (!track || slides.length < 2) {
      return;
    }

    var index = 0;

    function go(target) {
      index = (target + slides.length) % slides.length;
      track.style.transform = "translateX(-" + index * 100 + "%)";

      Array.prototype.forEach.call(slides, function (slide, i) {
        slide.setAttribute("aria-hidden", String(i !== index));
      });

      Array.prototype.forEach.call(dots, function (dot, i) {
        if (i === index) {
          dot.setAttribute("aria-current", "true");
        } else {
          dot.removeAttribute("aria-current");
        }
      });

      if (status) {
        status.textContent = "Photograph " + (index + 1) + " of " + slides.length;
      }
    }

    gallery.classList.add("is-ready");
    go(0);

    if (prev) {
      prev.addEventListener("click", function () {
        go(index - 1);
      });
    }

    if (next) {
      next.addEventListener("click", function () {
        go(index + 1);
      });
    }

    Array.prototype.forEach.call(dots, function (dot, i) {
      dot.addEventListener("click", function () {
        go(i);
      });
    });

    gallery.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(index - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        go(index + 1);
      }
    });

    if (!stage) {
      return;
    }

    var startX = null;

    stage.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse") {
        return;
      }
      startX = event.clientX;
    });

    stage.addEventListener("pointerup", function (event) {
      if (startX === null) {
        return;
      }
      var delta = event.clientX - startX;
      startX = null;
      if (Math.abs(delta) > 40) {
        go(index + (delta < 0 ? 1 : -1));
      }
    });

    stage.addEventListener("pointercancel", function () {
      startX = null;
    });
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
