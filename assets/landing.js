function initializeLanding() {
  "use strict";
  const controller = new AbortController();
  const observers = [];
  const timers = [];
  function listen(target, event, handler, options = {}) {
    target.addEventListener(event, handler, { ...options, signal: controller.signal });
  }
  function observe(callback, options) {
    const observer = new IntersectionObserver(callback, options);
    observers.push(observer);
    return observer;
  }
  function later(callback, delay) {
    const timer = window.setTimeout(callback, delay);
    timers.push(timer);
    return timer;
  }


  var doc = document;
  var body = doc.body;

  doc.documentElement.classList.add("js");

  var header = doc.getElementById("site-header");
  var menu = doc.getElementById("mobile-menu");
  var toggle = doc.querySelector(".menu-toggle");
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll(".desktop-nav a"));
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------
     Header ao rolar
     ------------------------------------------------------------ */
  var lastScroll = -1;

  function updateHeader() {
    var y = window.scrollY || window.pageYOffset;
    if (y === lastScroll) return;
    lastScroll = y;
    if (header) {
      header.classList.toggle("is-scrolled", y > 18);
    }
  }

  updateHeader();
  listen(window, "scroll", updateHeader, { passive: true });

  /* ------------------------------------------------------------
     Menu mobile
     ------------------------------------------------------------ */
  var lastFocused = null;

  function getMenuFocusables() {
    if (!menu) return [];
    return Array.prototype.slice.call(
      menu.querySelectorAll('a[href], button:not([disabled])')
    );
  }

  function openMenu() {
    if (!menu || !toggle) return;
    lastFocused = doc.activeElement;
    body.classList.add("menu-open");
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Fechar menu");
    later(function () {
      var first = menu.querySelector("nav a");
      if (first) first.focus({ preventScroll: true });
    }, 60);
  }

  function closeMenu(returnFocus) {
    if (!menu || !toggle) return;
    body.classList.remove("menu-open");
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir menu");
    if (returnFocus !== false && lastFocused) {
      lastFocused.focus({ preventScroll: true });
    }
  }

  if (toggle && menu) {
    listen(toggle, "click", function () {
      var isOpen = toggle.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    menu.querySelectorAll("a").forEach(function (link) {
      listen(link, "click", function () {
        closeMenu(false);
      });
    });

    listen(doc, "keydown", function (event) {
      if (!menu.classList.contains("is-open")) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }

      if (event.key !== "Tab") return;

      var focusables = getMenuFocusables();
      if (toggle) focusables.push(toggle);
      if (!focusables.length) return;

      var first = focusables[0];
      var last = focusables[focusables.length - 1];

      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    listen(window, "resize", function () {
      if (window.innerWidth > 980 && menu.classList.contains("is-open")) {
        closeMenu(false);
      }
    });
  }

  /* ------------------------------------------------------------
     Scrollspy
     ------------------------------------------------------------ */
  if ("IntersectionObserver" in window && navLinks.length) {
    var linkById = {};
    navLinks.forEach(function (link) {
      var id = link.getAttribute("href").replace("#", "");
      linkById[id] = link;
    });

    var spy = observe(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var active = linkById[entry.target.id];
          if (!active) return;
          navLinks.forEach(function (link) {
            link.classList.remove("is-active");
            link.removeAttribute("aria-current");
          });
          active.classList.add("is-active");
          active.setAttribute("aria-current", "page");
        });
      },
      { rootMargin: "-38% 0px -54% 0px", threshold: 0 }
    );

    Object.keys(linkById).forEach(function (id) {
      var section = doc.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  /* ------------------------------------------------------------
     1. Scroll reveal suave (.rv e .reveal)
     ------------------------------------------------------------ */
  var revealItems = Array.prototype.slice.call(doc.querySelectorAll(".reveal, .rv"));

  if (reduz || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) {
      el.classList.add("is-visible", "in");
    });
  } else {
    var ioRv = observe(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible", "in");
          ioRv.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    revealItems.forEach(function (el) {
      ioRv.observe(el);
    });
  }

  /* ------------------------------------------------------------
     2. Cards 3D (hover desktop + clique + teclado + auto-flip 1x)
     ------------------------------------------------------------ */
  var cards = Array.prototype.slice.call(doc.querySelectorAll(".card"));
  var temHover = window.matchMedia("(hover: hover)").matches;

  cards.forEach(function (c) {
    var travar = function () {
      c.dataset.lock = "1";
    };

    if (temHover) {
      listen(c, "mouseenter", function () {
        travar();
        c.classList.add("flip");
      });
      listen(c, "mouseleave", function () {
        c.classList.remove("flip");
      });
    }

    listen(c, "click", function () {
      travar();
      c.classList.toggle("flip");
    });

    listen(c, "keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        travar();
        c.classList.toggle("flip");
      }
    });
  });

  if (!reduz && cards.length && "IntersectionObserver" in window) {
    var ioCard = observe(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var c = entry.target;
          ioCard.unobserve(c);
          later(function () {
            if (c.dataset.lock) return;
            c.classList.add("flip");
            later(function () {
              if (!c.dataset.lock) c.classList.remove("flip");
            }, 3000);
          }, 220 * cards.indexOf(c) + 260);
        });
      },
      { threshold: 0.55 }
    );

    cards.forEach(function (c) {
      ioCard.observe(c);
    });
  }

  /* ------------------------------------------------------------
     3. Vídeos verticais / destaque (autoplay mudo + clique p/ som)
     ------------------------------------------------------------ */
  var vids = Array.prototype.slice.call(doc.querySelectorAll(".vauto video"));
  var tocar = function (v) {
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  };

  if (!reduz && vids.length && "IntersectionObserver" in window) {
    var ioVid = observe(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.preload = "auto";
            tocar(entry.target);
          } else {
            entry.target.pause();
          }
        });
      },
      { threshold: 0.35 }
    );

    vids.forEach(function (v) {
      ioVid.observe(v);
    });
  }

  doc.querySelectorAll(".vauto").forEach(function (fig) {
    var v = fig.querySelector("video");
    var b = fig.querySelector(".vsom");
    if (!v || !b) return;

    var alternar = function () {
      var ligar = v.muted;
      vids.forEach(function (o) {
        if (o !== v) {
          o.muted = true;
          var btn = o.parentElement && o.parentElement.querySelector(".vsom");
          if (btn) btn.setAttribute("aria-pressed", "false");
        }
      });
      v.muted = !ligar;
      if (ligar) v.currentTime = 0;
      tocar(v);
      b.setAttribute("aria-pressed", ligar ? "true" : "false");
    };

    listen(b, "click", function (e) {
      e.stopPropagation();
      alternar();
    });
    listen(v, "click", alternar);
  });

  /* ------------------------------------------------------------
     4. Faíscas de 4 pontas no Hero
     ------------------------------------------------------------ */
  var heroTxt = doc.querySelector(".hero-txt");

  if (heroTxt && !reduz) {
    [
      ["4%", "-3%", 11, "6.5s", "0s"],
      ["84%", "6%", 8, "7.5s", "1.8s"],
      ["72%", "38%", 13, "8s", "3.6s"],
      ["10%", "70%", 9, "7s", "5s"]
    ].forEach(function (spec) {
      var f = doc.createElement("i");
      f.className = "faisca";
      f.setAttribute("aria-hidden", "true");
      f.style.cssText =
        "left:" + spec[0] +
        ";top:" + spec[1] +
        ";--s:" + spec[2] +
        "px;--d:" + spec[3] +
        ";--t:" + spec[4];
      heroTxt.appendChild(f);
    });
  }

  /* ------------------------------------------------------------
     FAQ: fecha os outros itens ao abrir um
     ------------------------------------------------------------ */
  var faqItems = Array.prototype.slice.call(doc.querySelectorAll(".faq-item"));

  faqItems.forEach(function (item) {
    listen(item, "toggle", function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  /* Results gallery: native swipe, arrows, and keyboard navigation. */
  doc.querySelectorAll("[data-media-carousel]").forEach(function (carousel) {
    var resultTrack = carousel.querySelector(".results-track");
    if (!resultTrack) return;
    var resultSlides = Array.from(resultTrack.children);
    var resultArrows = Array.from(carousel.querySelectorAll("[data-results-direction]"));
    var resultPosition = carousel.querySelector(".results-position");
    function updateResults() {
      var first = resultSlides[0];
      if (!first) return;
      var current = resultSlides.reduce(function (best, slide, index) {
        var distance = Math.abs(slide.offsetLeft - first.offsetLeft - resultTrack.scrollLeft);
        return distance < best.distance ? { index: index, distance: distance } : best;
      }, { index: 0, distance: Infinity });
      if (resultPosition) resultPosition.textContent = (current.index + 1) + " / " + resultSlides.length;
      resultArrows.forEach(function (arrow) {
        arrow.disabled = Number(arrow.dataset.resultsDirection) < 0
          ? resultTrack.scrollLeft <= 2
          : resultTrack.scrollLeft >= resultTrack.scrollWidth - resultTrack.clientWidth - 2;
      });
    }
    function moveResults(direction) {
      var first = resultSlides[0];
      var second = resultSlides[1];
      if (!first || !second) return;
      resultTrack.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft), behavior: reduz ? "instant" : "smooth" });
    }
    resultArrows.forEach(function (arrow) {
      listen(arrow, "click", function () { moveResults(Number(arrow.dataset.resultsDirection)); });
    });
    listen(resultTrack, "scroll", updateResults, { passive: true });
    listen(window, "resize", updateResults);
    listen(resultTrack, "keydown", function (event) {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        moveResults(event.key === "ArrowRight" ? 1 : -1);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        resultTrack.scrollTo({ left: event.key === "Home" ? 0 : resultTrack.scrollWidth, behavior: reduz ? "instant" : "smooth" });
      }
    });
    updateResults();
  });

  var testimonialVideos = Array.from(doc.querySelectorAll(".testimonial-video-slide video"));
  testimonialVideos.forEach(function (video) {
    var slide = video.parentElement;
    var playButton = slide && slide.querySelector(".testimonial-play");
    if (!playButton) return;
    listen(playButton, "click", function () {
      video.muted = false;
      var playback = video.play();
      if (playback && playback.catch) playback.catch(function () { playButton.hidden = false; });
    });
    listen(video, "play", function () {
      playButton.hidden = true;
      testimonialVideos.forEach(function (other) { if (other !== video) other.pause(); });
    });
    listen(video, "pause", function () { playButton.hidden = false; });
    listen(video, "ended", function () { playButton.hidden = false; });
    if ("IntersectionObserver" in window) {
      var testimonialObserver = observe(function (entries) {
        entries.forEach(function (entry) { if (!entry.isIntersecting) video.pause(); });
      }, { threshold: 0.5 });
      testimonialObserver.observe(video);
    }
  });

  /* ------------------------------------------------------------
     Ano do rodapé
     ------------------------------------------------------------ */
  var year = doc.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  return () => {
    testimonialVideos.forEach(function (video) { video.pause(); });
    controller.abort();
    observers.forEach(observer => observer.disconnect());
    timers.forEach(timer => window.clearTimeout(timer));
    doc.documentElement.classList.remove("js");
    body.classList.remove("menu-open");
    doc.querySelectorAll(".faisca").forEach(element => element.remove());
  };
}

initializeLanding();
