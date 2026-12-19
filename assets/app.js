/* Mise en page en rangées justifiées : chaque rangée remplit toute la largeur,
   toutes les photos d'une rangée ont la même hauteur, et aucune n'est recadrée. */
(function () {
  document.documentElement.classList.add("js");

  function largeur(el) {
    var cs = getComputedStyle(el);
    return Math.floor(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) - 1;
  }
  function gap(el) { return parseFloat(getComputedStyle(el).columnGap) || 0; }

  function poser(rangee, W, g, hMax) {
    var somme = 0;
    rangee.forEach(function (it) { somme += it.ar; });
    var h = (W - g * (rangee.length - 1)) / somme;
    if (hMax && h > hMax) h = hMax;
    var reste = W - g * (rangee.length - 1), x = 0;
    rangee.forEach(function (it, i) {
      var w = Math.floor(it.ar * h);
      if (!hMax || h < hMax) { if (i === rangee.length - 1) w = Math.round(reste - x); }
      x += w;
      it.el.style.width = w + "px";
      (it.el.querySelector(".carte-img") || it.el).style.height = Math.round(h) + "px";
    });
    return h;
  }

  /* Pages pays : on remplit chaque rangée jusqu'à une somme de proportions cible. */
  function galerie(c) {
    var W = largeur(c), g = gap(c);
    if (W <= 0) return;
    var cible = W >= 1000 ? 4.8 : W >= 640 ? 3.3 : 2.1;
    var items = Array.prototype.map.call(c.children, function (el) { return { el: el, ar: parseFloat(el.dataset.ar) || 1.5 }; });
    /* Découpage optimal : chaque rangée vise la même somme de proportions, la dernière comprise. */
    var n = items.length, best = [0], prev = [0];
    for (var j = 1; j <= n; j++) {
      best[j] = Infinity; var sAR = 0;
      for (var i = j; i >= 1; i--) {
        sAR += items[i - 1].ar;
        if (sAR > cible * 2.2 && i < j) break;
        var c = best[i - 1] + Math.pow(sAR - cible, 2);
        if (c < best[j]) { best[j] = c; prev[j] = i - 1; }
      }
    }
    var rangees = [];
    for (var k = n; k > 0; k = prev[k]) rangees.unshift(items.slice(prev[k], k));
    rangees.forEach(function (rg) { poser(rg, W, g); });
  }

  /* Accueil : un nombre fixe de couvertures par rangée. */
  function accueil(c) {
    var W = largeur(c), g = gap(c);
    if (W <= 0) return;
    var n = W >= 1000 ? 4 : W >= 600 ? 3 : 2;
    var items = Array.prototype.map.call(c.children, function (el) { return { el: el, ar: parseFloat(el.dataset.ar) || 1 }; });
    var rangees = [], i = 0;
    /* Sur grand écran, on suit le découpage choisi dans contenu.json (rangees_accueil). */
    if (n === 4 && c.dataset.rangees) {
      c.dataset.rangees.split(",").forEach(function (k) {
        k = parseInt(k, 10);
        if (k > 0 && i < items.length) { rangees.push(items.slice(i, i + k)); i += k; }
      });
    }
    for (; i < items.length; i += n) rangees.push(items.slice(i, i + n));
    var der = rangees[rangees.length - 1];
    var hPrec = null;
    rangees.forEach(function (rg, k) {
      /* Une dernière photo seule et horizontale prend toute la largeur. */
      var seuleHorizontale = rg.length === 1 && rg[0].ar >= 1.3 && k === rangees.length - 1;
      var voulu = n === 4 && c.dataset.rangees;
      if (!voulu && rg.length < n && hPrec && !seuleHorizontale) poser(rg, W, g, hPrec);
      else hPrec = poser(rg, W, g);
    });
  }

  function tout() {
    Array.prototype.forEach.call(document.querySelectorAll(".galerie"), galerie);
    Array.prototype.forEach.call(document.querySelectorAll(".grille-pays"), accueil);
  }
  /* On recalcule dès que la largeur disponible change (fenêtre redimensionnée,
     barre de défilement qui apparaît...), pour chaque bloc séparément. */
  function suivre() {
    var blocs = document.querySelectorAll(".galerie, .grille-pays");
    if (!("ResizeObserver" in window)) {
      var t;
      tout();
      window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(tout, 80); });
      return;
    }
    var largeurs = new WeakMap();
    var ro = new ResizeObserver(function (entrees) {
      entrees.forEach(function (e) {
        var w = Math.round(e.contentRect.width);
        if (largeurs.get(e.target) === w) return;
        largeurs.set(e.target, w);
        if (e.target.classList.contains("galerie")) galerie(e.target); else accueil(e.target);
      });
    });
    Array.prototype.forEach.call(blocs, function (b) { ro.observe(b); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", suivre); else suivre();
})();

(function () {
  var lb = document.querySelector(".lb");
  if (!lb) return;
  var liens = Array.prototype.slice.call(document.querySelectorAll(".galerie .ph"));
  var img = lb.querySelector("img");
  var legende = lb.querySelector("figcaption");
  var courant = -1;
  var precharges = {};

  function precharger(i) {
    if (i < 0 || i >= liens.length || precharges[i]) return;
    var im = new Image();
    im.src = liens[i].href;
    precharges[i] = im;
  }

  function afficher(i) {
    if (!liens.length) return;
    courant = (i + liens.length) % liens.length;
    var a = liens[courant];
    var vignette = a.querySelector("img");
    img.src = vignette.currentSrc || vignette.src;
    img.alt = a.dataset.lieu;
    var grande = new Image();
    grande.onload = function () { if (liens[courant] === a) img.src = a.href; };
    grande.src = a.href;
    legende.innerHTML = "";
    var l1 = document.createElement("span"); l1.textContent = a.dataset.lieu;
    var l2 = document.createElement("span"); l2.textContent = (courant + 1) + " / " + liens.length;
    legende.appendChild(l1); legende.appendChild(l2);
    precharger(courant + 1);
    precharger(courant - 1);
    history.replaceState(null, "", "#" + (courant + 1));
  }

  function ouvrir(i) {
    lb.hidden = false;
    document.body.classList.add("lb-ouverte");
    afficher(i);
    lb.querySelector(".lb-fermer").focus({ preventScroll: true });
  }

  function fermer() {
    lb.hidden = true;
    document.body.classList.remove("lb-ouverte");
    history.replaceState(null, "", location.pathname + location.search);
    if (liens[courant]) liens[courant].focus({ preventScroll: true });
    courant = -1;
  }

  liens.forEach(function (a, i) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      ouvrir(i);
    });
  });

  lb.querySelector(".lb-fermer").addEventListener("click", fermer);
  lb.querySelector(".lb-prec").addEventListener("click", function () { afficher(courant - 1); });
  lb.querySelector(".lb-suiv").addEventListener("click", function () { afficher(courant + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "FIGURE") fermer(); });

  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") fermer();
    else if (e.key === "ArrowRight") afficher(courant + 1);
    else if (e.key === "ArrowLeft") afficher(courant - 1);
  });

  var x0 = null, y0 = null;
  lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) afficher(courant + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) fermer();
    x0 = y0 = null;
  });

  var n = parseInt(location.hash.slice(1), 10);
  if (n >= 1 && n <= liens.length) ouvrir(n - 1);
})();
