/* Dominique Juliette — small site script: menu, header brand, lightbox. No dependencies. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var body = document.body;

  /* ---- Mobile menu ---- */
  var toggle = document.querySelector(".menu-toggle");
  var mobileNav = document.getElementById("mobile-nav");
  function setMenu(open) {
    body.classList.toggle("menu-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  }
  if (toggle && mobileNav) {
    toggle.addEventListener("click", function () { setMenu(!body.classList.contains("menu-open")); });
    mobileNav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    window.addEventListener("resize", function () { if (window.innerWidth >= 900) setMenu(false); });
  }

  /* ---- Desktop "Work" dropdown: click/tap support (hover + focus handled in CSS) ---- */
  document.querySelectorAll(".has-menu > button").forEach(function (btn) {
    var li = btn.parentElement;
    btn.addEventListener("click", function () {
      var open = !li.classList.contains("open");
      li.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", function (e) {
      if (!li.contains(e.target)) { li.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      setMenu(false);
      document.querySelectorAll(".has-menu.open").forEach(function (li) { li.classList.remove("open"); });
    }
  });

  /* ---- Home: hide the header name while the big hero name is on screen ---- */
  var heroName = document.querySelector(".hero h1");
  if (heroName && "IntersectionObserver" in window) {
    var header = document.querySelector(".site-header");
    var io = new IntersectionObserver(function (entries) {
      header.classList.toggle("home-top", entries[0].isIntersecting);
    }, { rootMargin: "-60px 0px 0px 0px" });
    io.observe(heroName);
  }

  /* ---- Lightbox ---- */
  var links = Array.prototype.slice.call(document.querySelectorAll("a[data-lightbox]"));
  if (links.length) {
    var lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Image viewer");
    lb.innerHTML =
      '<span class="lb-count" aria-live="polite"></span>' +
      '<img alt="">' +
      '<p class="lb-cap"></p>' +
      '<button class="lb-close" type="button" aria-label="Close">&times;</button>' +
      '<button class="lb-prev" type="button" aria-label="Previous image">Prev</button>' +
      '<button class="lb-next" type="button" aria-label="Next image">Next</button>';
    body.appendChild(lb);
    var lbImg = lb.querySelector("img");
    var lbCap = lb.querySelector(".lb-cap");
    var lbCount = lb.querySelector(".lb-count");
    var group = [], idx = 0, lastFocus = null;

    function show(i) {
      idx = (i + group.length) % group.length;
      var a = group[idx];
      var img = a.querySelector("img");
      lbImg.src = a.getAttribute("href");
      lbImg.alt = img ? img.alt : "";
      lbCap.textContent = a.getAttribute("data-caption") || "";
      lbCount.textContent = group.length > 1 ? (idx + 1) + " / " + group.length : "";
      var multi = group.length > 1;
      lb.querySelector(".lb-prev").hidden = !multi;
      lb.querySelector(".lb-next").hidden = !multi;
      // warm the next image
      if (multi) { var n = new Image(); n.src = group[(idx + 1) % group.length].getAttribute("href"); }
    }
    function open(a) {
      var name = a.getAttribute("data-lightbox");
      group = links.filter(function (l) { return l.getAttribute("data-lightbox") === name; });
      lastFocus = a;
      show(group.indexOf(a));
      lb.classList.add("open");
      body.style.overflow = "hidden";
      lb.querySelector(".lb-close").focus();
    }
    function close() {
      lb.classList.remove("open");
      body.style.overflow = "";
      lbImg.removeAttribute("src");
      if (lastFocus) lastFocus.focus();
    }
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        open(a);
      });
    });
    lb.querySelector(".lb-close").addEventListener("click", close);
    lb.querySelector(".lb-prev").addEventListener("click", function () { show(idx - 1); });
    lb.querySelector(".lb-next").addEventListener("click", function () { show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(idx - 1);
      else if (e.key === "ArrowRight") show(idx + 1);
      else if (e.key === "Tab") {
        var f = Array.prototype.filter.call(lb.querySelectorAll("button"), function (b) { return !b.hidden; });
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    // swipe
    var sx = null, sy = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1));
      else if (dy > 90) close();
      sx = sy = null;
    });
  }

  /* ---- Contact form ----
     Sends to the address in the form's action="" (e.g. a Formspree endpoint).
     With no action set, it explains that the form isn't connected yet. */
  var form = document.querySelector(".contact-form");
  if (form) {
    var status = form.querySelector(".form-status");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var endpoint = form.getAttribute("action");
      status.className = "form-status";
      if (!endpoint) {
        status.textContent = "Sorry — the contact form isn’t connected yet. Please try again soon.";
        status.classList.add("error");
        return;
      }
      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      status.textContent = "Sending…";
      fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset();
          status.textContent = "Thank you! Your message is on its way.";
        })
        .catch(function () {
          status.textContent = "Something went wrong sending your message. Please try again.";
          status.classList.add("error");
        })
        .then(function () { btn.disabled = false; });
    });
  }

  /* ---- Home opening animation ----
     Background first. The name fades up large in the centre of the screen, grows a
     little, eases back and glides into place. Then Artist / Maker / Designer each do
     the same before the rest of the page fades in.
     Any click, key, scroll or tap skips straight to the end. */
  function runIntro() {
    if (!doc.classList.contains("intro")) return;
    if (window.scrollY > 10) { finishIntro(); return; }
    var h1 = document.querySelector(".hero h1");
    var words = Array.prototype.slice.call(document.querySelectorAll(".hero .tagline span"));
    if (!h1 || !h1.animate) { finishIntro(); return; }
    var anims = [], timers = [], done = false;

    function fly(el, scale, delay, dur) {
      var r = el.getBoundingClientRect();
      var dx = window.innerWidth / 2 - (r.left + r.width / 2);
      var dy = window.innerHeight / 2 - (r.top + r.height / 2);
      function T(s, y) { return "translate(" + dx + "px," + (dy + (y || 0)) + "px) scale(" + s + ")"; }
      var a = el.animate([
        { opacity: 0, transform: T(scale * 0.9, 26), offset: 0, easing: "cubic-bezier(.2,.7,.3,1)" },
        { opacity: 1, transform: T(scale), offset: 0.3, easing: "ease-in-out" },
        { opacity: 1, transform: T(scale * 1.07), offset: 0.55, easing: "ease-in-out" },
        { opacity: 1, transform: T(scale * 0.98), offset: 0.68, easing: "cubic-bezier(.55,0,.25,1)" },
        { opacity: 1, transform: "none", offset: 1 }
      ], { duration: dur, delay: delay, fill: "both" });
      anims.push(a);
      return a;
    }
    var vw = window.innerWidth;
    var r = h1.getBoundingClientRect();
    var nameScale = Math.max(1, Math.min(1.35, (vw * 0.88) / r.width));
    var NAME_DELAY = 100, NAME_DUR = 1350, W_START = 1350, W_DUR = 1100, W_GAP = 810;
    fly(h1, nameScale, NAME_DELAY, NAME_DUR);
    words.forEach(function (w, i) {
      var wr = w.getBoundingClientRect();
      var s = Math.min(4, (vw * 0.7) / wr.width);
      var d = W_START + i * W_GAP;
      fly(w, s, d, W_DUR);
    });
    var total = W_START + (words.length - 1) * W_GAP + W_DUR;
    timers.push(setTimeout(finish, total));

    function finish() {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      anims.forEach(function (a) { try { a.finish(); } catch (e) {} });
      finishIntro();
      setTimeout(function () { anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); }, 50);
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { window.removeEventListener(ev, finish); });
    }
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { window.addEventListener(ev, finish, { passive: true }); });
  }
  function finishIntro() {
    doc.classList.remove("intro");
    document.dispatchEvent(new CustomEvent("intro:done"));
  }
  if (doc.classList.contains("intro")) {
    var go = function () { requestAnimationFrame(runIntro); };
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([ready, new Promise(function (res) { setTimeout(res, 1500); })]).then(go);
  }

  /* ---- Footer year ---- */
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear();

  doc.classList.add("js");
})();

(function () {
  const dialog = document.querySelector('dialog.viewer');
  if (!dialog) return;
  const [close, prev, pause, next] = dialog.querySelectorAll('button');
  const main = dialog.querySelector('.large');
  const strip = dialog.querySelector('.thumbs');
  const title = dialog.querySelector('strong');
  const credit = dialog.querySelector('.viewer-credit');
  let photos, index, timer, playing, photographer;
  function schedule() {
    clearInterval(timer);
    if (playing && dialog.open && !document.hidden) timer = setInterval(() => show(index + 1), 4000);
    pause.textContent = playing ? 'Pause' : 'Play';
  }
  function show(i) {
    index = (i + photos.length) % photos.length;
    const preview = photos[index];
    const large = preview.replace('/productions/', '/productions/large/').replace(/\.jpg$/, '.webp');
    main.src = /\/productions\/(Oz-\d+-\d+\.webp|(?:anastasia-kelly|charlie-kelly|fiddler-kelly|hadestown-kelly|spamalot)-\d+\.jpg)$/.test(preview)
      ? large : preview.replace('-800.webp', '-1600.webp');
    if (credit) {
      credit.textContent = photos[index].includes('-kelly-') ? 'Mark Kelly Photography' : photographer;
      credit.hidden = !credit.textContent;
    }
    main.alt = title.textContent + ', photo ' + (index + 1);
    dialog.querySelector('footer span').textContent = (index + 1) + ' / ' + photos.length;
    const start = Math.floor(index / 12) * 12;
    if (strip.dataset.start !== String(start)) {
      strip.dataset.start = start;
      strip.replaceChildren();
      photos.slice(start, start + 12).forEach((url, n) => {
        const button = document.createElement('button');
        const img = new Image();
        img.src = url;
        img.alt = 'Show photo ' + (start + n + 1);
        button.append(img);
        button.onclick = () => show(start + n);
        strip.append(button);
      });
    }
    Array.from(strip.children).forEach((b,n) => b.setAttribute('aria-current', String(start+n === index)));
    schedule();
  }
  document.querySelectorAll('.show-more').forEach(button => {
    button.onclick = () => {
      photos = button.dataset.images.split(' ');
      photographer = button.dataset.credit || '';
      title.textContent = button.getAttribute('aria-label').replace(/^More from /,'');
      delete strip.dataset.start;
      playing = photos.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      strip.hidden = dialog.querySelector('footer').hidden = photos.length === 1;
      dialog.showModal();
      show(button.closest('.production') && photos.length > 3 ? 3 : 0);
    };
  });
  close.onclick = () => dialog.close();
  dialog.onclose = () => clearInterval(timer);
  dialog.onclick = e => {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
      if (e.target === dialog) dialog.close();
    }
  };
  prev.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  pause.onclick = () => { playing = !playing; schedule(); };
  dialog.onkeydown = e => {
    if (e.key === 'ArrowLeft') prev.click();
    if (e.key === 'ArrowRight') next.click();
  };
  document.addEventListener('visibilitychange', schedule);
})();
