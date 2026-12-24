// Les mini-jeux du carnet, un par <canvas data-mini="...">
{
const ENCRE = "#120b06", PAPIER = "#fbe9bf", W = 640, H = 400;
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), hasard = (a, b) => a + Math.random() * (b - a);

/* ---- Dessin à l'encre ---- */
function forme(c, remplir, trait = 5) { if (remplir) { c.fillStyle = remplir; c.fill(); } if (trait) { c.lineWidth = trait; c.strokeStyle = ENCRE; c.stroke(); } }
function boite(c, x, y, w, h, r, f, t) { c.beginPath(); c.roundRect(x, y, w, h, r); forme(c, f, t); }
function rond(c, x, y, r, f, t) { c.beginPath(); c.arc(x, y, r, 0, 7); forme(c, f, t); }
function trace(c, pts, f, t) { c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.closePath(); forme(c, f, t); }
function mot(c, txt, x, y, taille = 26, align = "center", f = ENCRE) { c.font = `700 ${taille}px Fredoka, sans-serif`; c.textAlign = align; c.fillStyle = f; c.fillText(txt, x, y); }
function yeux(c, x, y, e = 8, r = 4) { rond(c, x - e, y, r, ENCRE, 0); rond(c, x + e, y, r, ENCRE, 0); }

/* ---- Les mini-jeux : etat, maj(dt), dessin(c). s = souris ou doigt, dire(texte, humeur) = le corbeau ---- */
const JOUETS = {
atelier(s, dire) {
  let n = 0, tasse = 0, bouts = [];
  return {
    aide: "Tape sur le cadeau !",
    clic() { if (Math.hypot(s.x - 320, s.y - 235) > 130) return; n++; tasse = 1;
      for (let i = 0; i < 4; i++) bouts.push({x: 320, y: 170, vx: hasard(-220, 220), vy: hasard(-430, -260), t: 0, k: i % 3, a: hasard(0, 6)});
      if (n === 10) dire("Dix jouets ! Dans le vrai jeu, des lutins le font pour toi.", "fier"); else if (n === 30) dire("Trente ! Calme-toi, c'est Noël.", "choc"); },
    maj(dt) { tasse = Math.max(0, tasse - dt * 5); bouts.forEach(b => { b.t += dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 5; }); bouts = bouts.filter(b => b.y < 450); },
    dessin(c) {
      c.fillStyle = "#22466b"; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 22; i++) rond(c, i * 97 % W, (i * 61 + performance.now() / 40) % 330, 3 + i % 3, "#fff", 0);
      trace(c, [[-10, 330], [110, 215], [210, 318], [300, 330], [300, 420], [-10, 420]], "#3d6a94"); trace(c, [[370, 330], [500, 190], [660, 325], [660, 420], [370, 420]], "#3d6a94");
      c.beginPath(); c.moveTo(-10, 330); c.quadraticCurveTo(320, 285, 650, 330); c.lineTo(650, 410); c.lineTo(-10, 410); forme(c, "#fff");
      [[90, 0], [560, 10]].forEach(([x, y]) => { trace(c, [[x, 215 + y], [x + 55, 335 + y], [x - 55, 335 + y]], "#2f8f57"); trace(c, [[x, 180 + y], [x + 40, 270 + y], [x - 40, 270 + y]], "#38a866"); });
      c.save(); c.translate(320, 325); c.scale(1 + tasse * .13, 1 - tasse * .16);
      boite(c, -85, -135, 170, 135, 10, "#d9431e"); c.fillStyle = "rgba(18,11,6,.18)"; c.fillRect(38, -132, 44, 129); boite(c, -16, -135, 32, 135, 0, "#ffd34d"); boite(c, -97, -165, 194, 42, 8, "#ec6340"); boite(c, -16, -165, 32, 42, 0, "#ffd34d");
      c.beginPath(); c.ellipse(-34, -185, 34, 19, .4, 0, 7); forme(c, "#ffd34d"); c.beginPath(); c.ellipse(34, -185, 34, 19, -.4, 0, 7); forme(c, "#ffd34d"); rond(c, 0, -172, 12, "#ffe58a");
      c.restore();
      bouts.forEach(b => { c.save(); c.translate(b.x, b.y); c.rotate(b.a); if (b.k === 0) rond(c, 0, 0, 14, "#4fc3e8", 4); else if (b.k === 1) boite(c, -13, -13, 26, 26, 5, "#ffd34d", 4); else trace(c, [[0, -18], [16, 12], [-16, 12]], "#7bd389", 4); c.restore(); });
      boite(c, 18, 16, 190, 46, 14, PAPIER, 4); mot(c, "Jouets : " + n, 113, 48, 25);
    }
  };
},
bailout(s, dire) {
  let eau = 1, plein = 0, seau = 0, fini = false, gouttes = [], ex = 320, ey = 90;
  const niveau = () => 335 - eau * 145;
  return {
    glisse: true, aide: "Trempe l'éponge, puis vide-la dans le seau.",
    clic() { if (fini) { eau = 1; plein = seau = 0; fini = false; dire("Encore ? D'accord, j'ai rempli.", "joie"); } },
    maj(dt) {
      ex += (borne(s.x, 40, 600) - ex) * Math.min(1, dt * 12); ey += (borne(s.y, 40, 330) - ey) * Math.min(1, dt * 12);
      const dedans = ex > 60 && ex < 430 && ey + 24 > niveau();
      if (dedans && plein < 1 && eau > 0) { const d = Math.min(dt * 1.5, 1 - plein, eau * 5.5); plein += d; eau = Math.max(0, eau - d * .19); }
      if (ex > 490 && plein > 0) { plein = Math.max(0, plein - dt * 1.9); seau += dt * .3; if (Math.random() < .6) gouttes.push({x: ex + hasard(-28, 28), y: ey + 26, v: 60}); }
      gouttes.forEach(g => { g.v += 900 * dt; g.y += g.v * dt; }); gouttes = gouttes.filter(g => g.y < 300);
      if (eau < .004 && !fini) { eau = 0; fini = true; dire("Vidé ! Le vrai jeu a 9 objets, dont un trou noir. Clique pour recommencer.", "fier"); }
    },
    dessin(c) {
      c.fillStyle = "#bfeaf0"; c.fillRect(0, 0, W, H); rond(c, 90, 74, 34, "#ffd34d");
      c.beginPath(); c.ellipse(300, 70, 60, 20, 0, 0, 7); forme(c, "#fff", 4);
      c.save(); c.beginPath(); c.moveTo(60, 180); c.quadraticCurveTo(80, 340, 180, 345); c.lineTo(310, 345); c.quadraticCurveTo(410, 340, 430, 180); c.closePath(); c.fillStyle = "#a96a35"; c.fill(); c.clip();
      boite(c, 122, 306, 60, 44, 6, "#c98b3c"); boite(c, 122, 306, 60, 16, 6, "#ffd34d");
      c.globalAlpha = .82; c.beginPath(); c.moveTo(0, 400); for (let x = 0; x <= 460; x += 20) c.lineTo(x, niveau() + Math.sin(x / 30 + performance.now() / 300) * 4 * (eau ? 1 : 0)); c.lineTo(460, 400); if (eau) forme(c, "#1c9fc4"); c.restore();
      const cy = Math.min(322, niveau() - 6); c.beginPath(); c.ellipse(270, cy, 30, 18, 0, 0, 7); forme(c, "#ffd34d", 4); rond(c, 292, cy - 22, 15, "#ffd34d", 4); rond(c, 296, cy - 25, 3, ENCRE, 0); trace(c, [[305, cy - 24], [320, cy - 19], [305, cy - 15]], "#f0742c", 4);
      c.beginPath(); c.moveTo(-10, 180); c.lineTo(60, 180); c.quadraticCurveTo(80, 340, 180, 345); c.lineTo(310, 345); c.quadraticCurveTo(410, 340, 430, 180); c.lineTo(650, 180); c.lineTo(650, 420); c.lineTo(-10, 420); c.closePath(); forme(c, "#f0c37a");
      gouttes.forEach(g => rond(c, g.x, g.y, 5, "#1c9fc4", 0));
      trace(c, [[500, 285], [610, 285], [596, 380], [514, 380]], "#d9431e"); const h = Math.min(1, seau); if (h > .02) trace(c, [[513 - 10 * h, 374 - 80 * h], [597 + 10 * h, 374 - 80 * h], [592, 374], [518, 374]], "#1c9fc4", 0);
      const g = 1 + plein * .22; c.save(); c.translate(ex, ey); c.scale(g, g); boite(c, -40, -25, 80, 50, 12, plein > .5 ? "#8fc34a" : "#c8dc5a"); [[-22, -8, 5], [6, -12, 4], [22, 6, 6], [-8, 10, 4]].forEach(p => rond(c, p[0], p[1], p[2], "rgba(18,11,6,.35)", 0)); c.restore();
    }
  };
},
siliconhouse(s, dire) {
  let prix = 300, clients = [], vu = "", t = 0;
  const cout = 265, demande = () => Math.max(0, Math.round((1300 - prix) / 1035 * 26));
  return {
    glisse: true, aide: "Fais glisser l'étiquette pour fixer ton prix.",
    clic() {},
    maj(dt) {
      if (s.bas) prix = Math.round(borne((s.x - 60) / 520, 0, 1) * 1150 / 10) * 10 + 150;
      const n = Math.min(13, Math.ceil(demande() / 2)); t += dt;
      while (clients.length < n) clients.push({x: 680 + clients.length * 12, h: hasard(0, 14), c: ["#f6c945", "#d9431e", "#8f83f2", "#4fc3e8"][clients.length % 4]});
      clients.forEach((k, i) => { const but = i < n ? 262 + i * 29 : 760; k.x += borne(but - k.x, -260 * dt, 260 * dt); }); clients = clients.filter((k, i) => i < n || k.x < 720);
      const gain = demande() * (prix - cout), avis = prix < cout ? "perte" : prix > 1180 ? "cher" : gain > 6300 ? "top" : "moyen";
      if (avis !== vu && t > .5 && s.touche) { vu = avis; dire(...{perte: ["Chaque console te coûte 265 $. Tu perds de l'argent !", "choc"], cher: ["Personne n'achète à ce prix-là.", "doute"], top: ["Voilà, la bonne marge ! Dans le vrai jeu, tu crées aussi la console.", "fier"], moyen: ["Pas mal, mais tu peux gagner plus.", "concentre"]}[avis]); }
    },
    dessin(c) {
      c.fillStyle = "#f3b178"; c.fillRect(0, 0, W, H); c.fillStyle = "#b9502f"; c.fillRect(0, 0, W, 190);
      for (let y = 0; y < 190; y += 38) for (let x = (y / 38 % 2) * 40 - 40; x < W; x += 80) { c.lineWidth = 2; c.strokeStyle = "rgba(18,11,6,.35)"; c.strokeRect(x, y, 80, 38); }
      c.beginPath(); c.moveTo(-10, 190); c.lineTo(650, 190); forme(c, null); boite(c, 28, 26, 200, 56, 10, ENCRE); mot(c, "OUVERT", 128, 65, 30, "center", "#ffd34d");
      clients.forEach((k, i) => { const y = 255 - k.h + Math.abs(Math.sin(t * 6 + i)) * -4; boite(c, k.x - 14, y - 6, 28, 62, 12, k.c, 4); rond(c, k.x, y - 20, 16, "#ffe0b8", 4); yeux(c, k.x - 3, y - 21, 5, 2.4); });
      boite(c, 30, 222, 190, 92, 8, "#2f9c83"); boite(c, 20, 208, 210, 22, 8, "#7fd4bd"); boite(c, 64, 166, 116, 42, 12, "#fff"); boite(c, 78, 178, 50, 10, 5, ENCRE, 0); rond(c, 158, 187, 8, "#d9431e", 4);
      boite(c, 60, 346, 520, 14, 7, "#fff", 4); const x = 60 + (prix - 150) / 1150 * 520; boite(c, x - 48, 328, 96, 50, 12, "#ffd34d"); mot(c, prix + " $", x, 362, 25);
      const gain = demande() * (prix - cout); boite(c, 392, 20, 228, 84, 14, PAPIER, 4); mot(c, demande() + " clients", 506, 52, 24); mot(c, (gain < 0 ? "− " : "+ ") + Math.abs(gain).toLocaleString("fr-FR") + " $", 506, 87, 28, "center", gain < 0 ? "#c22d12" : "#17704f");
    }
  };
},
tryharder(s, dire) {
  const N = 12, L = W / N; let sol = Array(N).fill(0), x = -30, y = 0, vy = 0, mort = 0, note = null, change = false; sol[4] = 1; sol[8] = 2;
  const SOL = 300, col = v => sol[borne(Math.floor(v / L), 0, N - 1)];
  function noter(ok) {
    const n = sol.filter(Boolean).length, avant = note; note = ok ? Math.min(10, 2 + n * 2) : 0;
    if (!change && avant !== null) return; change = false;
    dire(...(ok ? n > 3 ? [`${note}/10. Enfin un niveau qui réveille !`, "fier"] : n ? [`${note}/10. Il passe, mais il s'ennuie un peu.`, "doute"] : ["2/10. C'est un couloir, ton niveau.", "doute"] : ["0/10. Impossible à finir, corrige !", "choc"]));
  }
  return {
    aide: "Clique sur le sol : trou, piques, sol. Le testeur fait le reste.",
    clic() { const i = Math.floor(s.x / L); if (i > 0 && i < N - 1) { sol[i] = (sol[i] + 1) % 3; change = true; } },
    maj(dt) {
      if (mort) { mort += dt; vy += 1500 * dt; y += vy * dt; if (mort > 1) { mort = 0; x = -30; y = vy = 0; } return; }
      x += 170 * dt; const auSol = y >= 0 && vy >= 0;
      if (auSol) { y = vy = 0; if (x > 0 && col(x + 24) && !col(x)) vy = -430; else if (x > 0 && x < W && col(x)) { mort = .01; vy = -260; noter(false); } }
      if (vy || y < 0) { vy += 1500 * dt; y += vy * dt; if (y > 0 && !(x > 0 && x < W && col(x))) { y = vy = 0; } }
      if (x > W + 30) { x = -30; noter(true); }
    },
    dessin(c) {
      c.fillStyle = "#9bd8ee"; c.fillRect(0, 0, W, H); [[110, 80], [420, 60]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 24, 0, 7); c.arc(a + 30, b - 10, 30, 0, 7); c.arc(a + 64, b, 24, 0, 7); c.fillStyle = "#fff"; c.fill(); });
      c.beginPath(); c.moveTo(-10, 300); c.quadraticCurveTo(130, 150, 280, 300); c.quadraticCurveTo(450, 130, 650, 300); forme(c, "#6fbf6a");
      sol.forEach((k, i) => { if (k !== 1) { boite(c, i * L, SOL, L, 120, 0, "#c96a35", 4); boite(c, i * L, SOL, L, 20, 0, "#57b04f", 4); } if (k === 2) for (let q = 0; q < 3; q++) trace(c, [[i * L + 3 + q * 16, SOL], [i * L + 11 + q * 16, SOL - 26], [i * L + 19 + q * 16, SOL]], "#e8e8ee", 4); });
      if (s.dedans && s.y > 200) { c.setLineDash([8, 6]); boite(c, Math.floor(s.x / L) * L + 3, SOL - 30, L - 6, 126, 6, null, 4); c.setLineDash([]); }
      c.save(); c.translate(x, SOL + y - 20); if (mort) c.rotate(mort * 7); boite(c, -17, -20, 34, 40, 10, "#ffd34d"); yeux(c, 5, -6, 6, 3.5); c.restore();
      boite(c, 496, 18, 126, 54, 14, PAPIER, 4); mot(c, note === null ? "?/10" : note + "/10", 559, 56, 30);
    }
  };
},
barely(s, dire) {
  let x = 45, y = 200, t = 0, morts = 0, gagne = 0, secousse = 0;
  const billes = () => [0, 1, 2, 3, 4, 5].flatMap(i => [0, 1, 2].map(k => ({x: 135 + i * 74, y: 200 + Math.sin(t * 1.4 + i * .75 + k * Math.PI * 2 / 3) * 160})));
  return {
    glisse: true, aide: "Guide le carré jusqu'à la zone verte, sans toucher les billes.",
    clic() {},
    maj(dt) {
      t += dt; secousse = Math.max(0, secousse - dt * 3); if (gagne) { gagne -= dt; if (gagne <= 0) { gagne = 0; x = 45; y = 200; s.bouge = false; } return; }
      if (s.bouge) { const dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy), v = Math.min(d, 235 * dt); if (d > 1) { x += dx / d * v; y += dy / d * v; } }
      x = borne(x, 18, W - 18); y = borne(y, 34, H - 34);
      if (x > 95 && x < 560 && billes().some(b => Math.hypot(b.x - x, b.y - y) < 25)) { morts++; secousse = 1; x = 45; y = 200; s.bouge = false; dire(["Aïe. De justesse… à côté.", "Encore ! Regarde le rythme avant de partir.", "Le vrai jeu en a 70, des comme ça.", "Respire. Et repars."][(morts - 1) % 4], morts % 2 ? "choc" : "concentre"); }
      if (x > 585) { gagne = 2; dire(morts ? `Passé en ${morts + 1} essais ! Le vrai jeu en a 70.` : "Du premier coup ?! Essaie le mode Impossible.", "fier"); }
    },
    dessin(c) {
      c.save(); c.translate(hasard(-7, 7) * secousse, hasard(-7, 7) * secousse); c.fillStyle = "#3a2f7d"; c.fillRect(-10, -10, W + 20, H + 20);
      for (let i = 0; i < 16; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) { c.fillStyle = "#45398f"; c.fillRect(i * 40, j * 40, 40, 40); }
      boite(c, -5, -5, 95, H + 10, 0, "#5fcf9a"); boite(c, 565, -5, 95, H + 10, 0, "#5fcf9a"); trace(c, [[606, 160], [642, 178], [606, 196]], "#ffd34d"); c.beginPath(); c.moveTo(606, 158); c.lineTo(606, 245); forme(c, null);
      billes().forEach(b => { rond(c, b.x, b.y, 13, "#4fd0f0", 4); rond(c, b.x - 4, b.y - 5, 3.5, "#fff", 0); });
      c.translate(x, y); if (gagne) c.rotate(gagne * 6); boite(c, -17, -17, 34, 34, 8, "#ff8a4a"); yeux(c, 0, -3, 7, 4); c.beginPath(); c.arc(0, 4, 5, gagne ? 0 : .3, gagne ? Math.PI : 2.8); forme(c, null, 3); c.restore();
      boite(c, 230, 12, 180, 40, 12, PAPIER, 4); mot(c, "Ratés : " + morts, 320, 40, 23);
    }
  };
},
arcade(s, dire) {
  let p = {x: 320, y: 200, vx: -200, vy: 90}, j = {x: 90, y: 200, vx: 0, vy: 0}, r = {x: 550, y: 200, vx: 0, vy: 0}, a = 0, b = 0, pause = .6;
  function engager(sens) { p = {x: 320, y: 200, vx: sens * 200, vy: hasard(-120, 120)}; pause = .7; }
  function choc(m) {
    const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1; if (d > 54) return;
    const nx = dx / d, ny = dy / d, v = (p.vx - m.vx) * nx + (p.vy - m.vy) * ny; p.x = m.x + nx * 54.5; p.y = m.y + ny * 54.5;
    if (v < 0) { p.vx -= 1.9 * v * nx; p.vy -= 1.9 * v * ny; } const q = Math.hypot(p.vx, p.vy); if (q > 780) { p.vx *= 780 / q; p.vy *= 780 / q; }
  }
  return {
    glisse: true, aide: "Bouge ton palet dans la moitié gauche et marque !",
    clic() {},
    maj(dt) {
      const suivre = (m, x, y, vmax) => { const ox = m.x, oy = m.y, d = Math.hypot(x - ox, y - oy), v = Math.min(d, vmax * dt); if (d > .5) { m.x += (x - ox) / d * v; m.y += (y - oy) / d * v; } m.vx = (m.x - ox) / dt; m.vy = (m.y - oy) / dt; };
      if (s.bouge) suivre(j, borne(s.x, 42, 285), borne(s.y, 42, H - 42), 1100);
      suivre(r, p.x > 340 && p.vx < 160 ? borne(p.x + 30, 370, 590) : 560, borne(p.y, 60, H - 60), 235);
      if (pause > 0) { pause -= dt; return; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - .12 * dt; p.vy *= 1 - .12 * dt; choc(j); choc(r);
      if (p.y < 28) { p.y = 28; p.vy = Math.abs(p.vy); } if (p.y > H - 28) { p.y = H - 28; p.vy = -Math.abs(p.vy); }
      const but = p.y > 125 && p.y < 275;
      if (p.x < 28 && !but) { p.x = 28; p.vx = Math.abs(p.vx); } if (p.x > W - 28 && !but) { p.x = W - 28; p.vx = -Math.abs(p.vx); }
      if (p.x < -25) { b++; engager(-1); if (s.touche) dire(b >= 5 ? "Perdu 5 à " + a + ". Revanche ?" : "Il t'a eu. Défends mieux !", "choc"); }
      if (p.x > W + 25) { a++; engager(1); dire(a >= 5 ? `Gagné ${a} à ${b} ! Tente le tournoi dans le vrai jeu.` : "BUT !", "fier"); }
      if (a >= 5 || b >= 5) a = b = 0;
    },
    dessin(c) {
      c.fillStyle = "#eefaff"; c.fillRect(0, 0, W, H); c.beginPath(); c.moveTo(320, 0); c.lineTo(320, H); c.lineWidth = 7; c.strokeStyle = "#e4573d"; c.stroke(); c.beginPath(); c.arc(320, 200, 70, 0, 7); c.lineWidth = 6; c.strokeStyle = "#3f9fd0"; c.stroke();
      boite(c, -12, 125, 24, 150, 6, "#4fc3e8"); boite(c, W - 12, 125, 24, 150, 6, "#e4573d");
      mot(c, a, 270, 60, 48); mot(c, b, 370, 60, 48);
      rond(c, p.x, p.y, 20, ENCRE, 0); rond(c, p.x, p.y, 10, "#ffd34d", 0);
      [[j, "#4fc3e8"], [r, "#e4573d"]].forEach(([m, k]) => { rond(c, m.x + 3, m.y + 5, 34, "rgba(18,11,6,.2)", 0); rond(c, m.x, m.y, 34, k); rond(c, m.x, m.y, 15, "#fff"); });
    }
  };
}
};

/* ---- Un mini-jeu dans la page : il ne tourne que lorsqu'il est visible ---- */
const calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
function installer(nom, planche) {
  const toile = planche.querySelector("canvas"), c = toile.getContext("2d"), tete = planche.querySelector(".oiseau img"), bulle = planche.querySelector(".bulle");
  const s = {x: 200, y: 90, bas: false, bouge: false, touche: false, dedans: false};
  const dire = (texte, humeur) => { bulle.textContent = texte; tete.src = `carnet/corbeau-${humeur}.webp`; tete.classList.add("saute"); setTimeout(() => tete.classList.remove("saute"), 180); };
  const jeu = JOUETS[nom](s, dire); bulle.textContent = jeu.aide;
  let visible = false, avant = 0, boucle = 0;
  const placer = ev => { const r = toile.getBoundingClientRect(); s.x = (ev.clientX - r.left) / r.width * W; s.y = (ev.clientY - r.top) / r.height * H; s.bouge = s.dedans = true; };
  toile.onpointermove = placer;
  toile.onpointerdown = ev => { placer(ev); s.bas = s.touche = true; if (jeu.glisse) { toile.setPointerCapture(ev.pointerId); jeu.clic(); } lancer(); };
  if (!jeu.glisse) toile.onclick = ev => { placer(ev); jeu.clic(); };
  toile.onpointerup = toile.onpointercancel = () => s.bas = false;
  toile.onpointerleave = () => s.dedans = false;
  // Sur téléphone, le doigt posé dans un jeu où l'on glisse joue ; ailleurs, il fait défiler la page
  if (jeu.glisse) toile.addEventListener("touchmove", ev => { if (ev.cancelable) ev.preventDefault(); }, {passive: false});
  function peindre() { const l = Math.round(toile.clientWidth * Math.min(2, devicePixelRatio)); if (toile.width !== l) { toile.width = l; toile.height = l * H / W; } c.setTransform(toile.width / W, 0, 0, toile.width / W, 0, 0); c.lineJoin = c.lineCap = "round"; jeu.dessin(c); }
  function image(t) { if (!visible) { boucle = 0; return; } const dt = Math.min(.033, (t - avant) / 1000 || .016); avant = t; jeu.maj(dt); peindre(); boucle = requestAnimationFrame(image); }
  function lancer() { if (!boucle && visible) boucle = requestAnimationFrame(image); }
  new IntersectionObserver(es => { visible = es.at(-1).isIntersecting; peindre(); if (!calme || s.touche) lancer(); }, {threshold: .05}).observe(toile);
  document.fonts.ready.then(peindre);
}

document.querySelectorAll("canvas[data-mini]").forEach(t => installer(t.dataset.mini, t.closest(".planche")));
}
