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

  /* Découpage optimal d'une suite de photos en rangées : chaque rangée vise la même somme de proportions. */
  function decouper(items, cible) {
    var n = items.length, best = [0], prev = [0];
    for (var j = 1; j <= n; j++) {
      best[j] = Infinity; var sAR = 0;
      for (var i = j; i >= 1; i--) {
        sAR += items[i - 1].ar;
        if (sAR > cible * 2.2 && i < j) break;
        var cout = best[i - 1] + Math.pow(sAR - cible, 2);
        if (cout < best[j]) { best[j] = cout; prev[j] = i - 1; }
      }
    }
    var rangees = [];
    for (var k = n; k > 0; k = prev[k]) rangees.unshift(items.slice(prev[k], k));
    return rangees;
  }

  /* Pages pays : rangées justifiées, photos « vedettes » seules et en grand,
     espacement identique entre les photos et espace plus grand tous les 5 photos environ. */
  function galerie(c) {
    var W = largeur(c), g = gap(c);
    if (W <= 0) return;
    var cible = W >= 1000 ? 4.8 : W >= 640 ? 3.3 : 2.1;
    var hNormal = W / cible;
    var bloc = parseFloat(getComputedStyle(c).getPropertyValue("--gap-bloc")) || 40;
    var items = Array.prototype.map.call(c.children, function (el) {
      return { el: el, ar: parseFloat(el.dataset.ar) || 1.5, vedette: el.dataset.vedette === "1" };
    });

    var rangees = [], seg = [];
    function vider() { if (seg.length) { decouper(seg, cible).forEach(function (r) { rangees.push({ items: r }); }); seg = []; } }
    items.forEach(function (it) {
      if (it.vedette) { vider(); rangees.push({ items: [it], vedette: true }); }
      else seg.push(it);
    });
    vider();

    var compte = 0;
    rangees.forEach(function (r, k) {
      var hMax = r.vedette ? Math.min(window.innerHeight * 0.85, 820, W / r.items[0].ar) : hNormal * 1.7;
      var h = poser(r.items, W, g, hMax);
      var somme = 0;
      r.items.forEach(function (it) { somme += it.ar; it.el.style.marginTop = "0px"; it.el.style.marginLeft = ""; it.el.style.marginRight = ""; });
      /* Une rangée qui n'occupe pas toute la largeur est centrée. */
      if (somme * h + g * (r.items.length - 1) < W - 2) {
        r.items[0].el.style.marginLeft = "auto";
        r.items[r.items.length - 1].el.style.marginRight = "auto";
      }
      var nouveauBloc = k > 0 && (r.vedette || rangees[k - 1].vedette || compte >= 5);
      if (nouveauBloc) {
        r.items.forEach(function (it) { it.el.style.marginTop = (bloc - g) + "px"; });
        compte = 0;
      }
      compte += r.items.length;
    });
  }

  /* Retour depuis une page pays : on revient sur la couverture du pays qu'on vient de quitter,
     et son nom s'affiche quelques secondes avant de s'effacer. */
  function montrer(el) {
    if (!el) return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    el.classList.remove("montre", "revele");
    void el.offsetWidth;
    el.classList.add("revele", "montre");
    setTimeout(function () { el.classList.remove("montre"); }, 1000);
    setTimeout(function () { el.classList.remove("revele"); }, 2600);
  }
  var ancreFaite = false;
  function revenirAuPays() {
    if (ancreFaite) return;
    ancreFaite = true;
    var h = location.hash;
    var el = null;
    if (h.indexOf("#p-") === 0) {
      el = document.getElementById(h.slice(1));
      if (el) el.scrollIntoView({ block: "center" });
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    } else {
      var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
      if (nav && nav.type === "back_forward") {
        el = dernierPays();
        if (el && history.scrollRestoration === "manual") el.scrollIntoView({ block: "center" });
      }
    }
    montrer(el);
  }
  function dernierPays() {
    try { var s = sessionStorage.getItem("dernier-pays"); return s ? document.getElementById(s) : null; } catch (e) { return null; }
  }
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest(".carte");
    if (c && c.id) { try { sessionStorage.setItem("dernier-pays", c.id); } catch (er) {} }
  });
  /* Retour arrière du navigateur avec la page gardée en mémoire. */
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && document.querySelector(".grille-pays")) montrer(dernierPays());
  });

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
    revenirAuPays();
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

/* Visionneuse : un carrousel horizontal, une photo par écran.
   Sur téléphone on fait défiler au doigt (comme sur Instagram), sur ordinateur avec les flèches ou le clavier. */
(function () {
  var lb = document.querySelector(".lb");
  if (!lb) return;
  var liens = Array.prototype.slice.call(document.querySelectorAll(".galerie .ph"));
  var piste = lb.querySelector(".lb-piste");
  var lieu = lb.querySelector(".lb-lieu");
  var num = lb.querySelector(".lb-num");
  var prec = lb.querySelector(".lb-prec");
  var suiv = lb.querySelector(".lb-suiv");
  var diapos = [];
  var courant = -1;

  function construire() {
    if (diapos.length) return;
    liens.forEach(function (a) {
      var fig = document.createElement("figure");
      fig.className = "lb-diapo";
      var im = document.createElement("img");
      im.alt = a.dataset.lieu || "";
      im.decoding = "async";
      fig.appendChild(im);
      piste.appendChild(fig);
      diapos.push(im);
    });
  }

  /* Charge la miniature tout de suite, puis la grande version. */
  function charger(i) {
    if (i < 0 || i >= diapos.length) return;
    var im = diapos[i];
    if (im.dataset.charge) return;
    im.dataset.charge = "1";
    var a = liens[i];
    var vignette = a.querySelector("img");
    im.src = vignette.currentSrc || vignette.src;
    var grande = new Image();
    grande.onload = function () { im.src = grande.src; };
    grande.src = a.getAttribute("href").charAt(0) === "#" ? im.src : a.href;
  }

  function maj(i) {
    if (i === courant) return;
    courant = i;
    lieu.textContent = liens[i].dataset.lieu || "";
    num.textContent = (i + 1) + " / " + liens.length;
    prec.disabled = i === 0;
    suiv.disabled = i === liens.length - 1;
    [i, i + 1, i - 1, i + 2].forEach(charger);
    history.replaceState(null, "", "#" + (i + 1));
  }

  function largeur() { return piste.clientWidth || 1; }

  function aller(i, doux) {
    i = Math.max(0, Math.min(liens.length - 1, i));
    charger(i);
    piste.scrollTo({ left: i * largeur(), behavior: doux ? "smooth" : "auto" });
    maj(i);
  }

  function ouvrir(i) {
    construire();
    lb.hidden = false;
    document.body.classList.add("lb-ouverte");
    courant = -1;
    aller(i, false);
    lb.querySelector(".lb-fermer").focus({ preventScroll: true });
  }

  function fermer() {
    lb.hidden = true;
    document.body.classList.remove("lb-ouverte");
    history.replaceState(null, "", location.pathname + location.search);
    if (liens[courant]) liens[courant].focus({ preventScroll: true });
    courant = -1;
  }

  /* Le défilement au doigt met à jour la légende et précharge les voisines. */
  var raf = 0;
  piste.addEventListener("scroll", function () {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (lb.hidden) return;
      maj(Math.round(piste.scrollLeft / largeur()));
    });
  }, { passive: true });

  window.addEventListener("resize", function () {
    if (!lb.hidden && courant >= 0) piste.scrollTo({ left: courant * largeur(), behavior: "auto" });
  });

  liens.forEach(function (a, i) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      ouvrir(i);
    });
  });

  lb.querySelector(".lb-fermer").addEventListener("click", fermer);
  prec.addEventListener("click", function () { aller(courant - 1, true); });
  suiv.addEventListener("click", function () { aller(courant + 1, true); });
  piste.addEventListener("click", function (e) { if (e.target.classList.contains("lb-diapo")) fermer(); });

  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") fermer();
    else if (e.key === "ArrowRight") { e.preventDefault(); aller(courant + 1, true); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); aller(courant - 1, true); }
  });

  /* Glisser vers le bas pour fermer, sur téléphone. */
  var x0 = null, y0 = null;
  piste.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  piste.addEventListener("touchend", function (e) {
    if (y0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (dy > 110 && Math.abs(dy) > Math.abs(dx) * 1.5) fermer();
    x0 = y0 = null;
  }, { passive: true });

  var n = parseInt(location.hash.slice(1), 10);
  if (n >= 1 && n <= liens.length) ouvrir(n - 1);
})();

/* Bouton « Haut de page », sous les dernières photos. */
(function () {
  var b = document.querySelector(".haut-page");
  if (!b) return;
  b.addEventListener("click", function () {
    var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduit ? "auto" : "smooth" });
  });
})();

/* Protection légère des photos : pas de clic droit, de glisser-déposer ni d'appui long pour enregistrer. */
(function () {
  function surPhoto(e) { return e.target && e.target.tagName === "IMG"; }
  document.addEventListener("contextmenu", function (e) { if (surPhoto(e)) e.preventDefault(); });
  document.addEventListener("dragstart", function (e) { if (surPhoto(e)) e.preventDefault(); });
})();

/* Mode nuit : on revérifie l'heure chaque minute, au cas où la page reste ouverte à 20 h ou à 8 h. */
(function () {
  function maj() {
    var h = new Date().getHours();
    document.documentElement.classList.toggle("nuit", h >= 20 || h < 8);
  }
  setInterval(maj, 60000);
})();

/* Une page rafraîchie repart toujours du haut. */
(function () {
  var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  if (!nav || nav.type !== "reload") return;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  function enHaut() { window.scrollTo(0, 0); }
  enHaut();
  window.addEventListener("load", function () { enHaut(); requestAnimationFrame(enHaut); });
})();
