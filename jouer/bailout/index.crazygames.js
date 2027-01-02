// BAILOUT sur CrazyGames : le lien avec le site, et l'arrivée du jeu par morceaux.
// Le jeu (scripts/paquets.gd et portail.gd) lit window.bailoutCG et window.bailoutPaquets.
(() => {
  // ---- le site : langue, son coupé, « on joue », « bravo »
  const cg = (window.bailoutCG = { langue: '', muet: false, pret: false });
  let sdk = null, voulu = false, dit = false;
  const essayer = (f) => { try { const r = f(); if (r && r.catch) r.catch(() => {}); } catch (e) { console.warn('CG', e && e.message); } };
  const accorder = () => { if (!sdk || voulu === dit) return; dit = voulu; essayer(() => (dit ? sdk.game.gameplayStart() : sdk.game.gameplayStop())); };
  cg.jeu = (oui) => { if (oui && !cg.commence) { cg.commence = true; if (sdk) essayer(() => sdk.game.loadingStop()); } voulu = oui; accorder(); };
  cg.joie = () => { if (sdk) essayer(() => sdk.game.happytime()); };
  cg.avance = (n) => { if (sdk && sdk.game.reportGameCompletedPercentage) essayer(() => sdk.game.reportGameCompletedPercentage(n)); };
  (async () => {
    try {
      const s = window.CrazyGames && window.CrazyGames.SDK;
      if (!s) return;
      if (!document.body) await new Promise((f) => document.addEventListener('DOMContentLoaded', f, { once: true }));
      await s.init();
      if (s.environment === 'disabled') return;
      sdk = s; cg.pret = true;
      const infos = s.user && s.user.systemInfo;
      cg.langue = String((infos && infos.locale) || '').toLowerCase();
      const son = (r) => { cg.muet = !!(r && r.muteAudio); };
      son(s.game.settings);
      if (s.game.addSettingsChangeListener) s.game.addSettingsChangeListener(son);
      if (!cg.commence) essayer(() => s.game.loadingStart());
      accorder();
    } catch (e) { console.warn('CG', e && e.message); }
  })();

  // ---- les morceaux : l'un après l'autre, avec de nouveaux essais si le réseau coupe
  const TAILLES = [9419776, 15339503, 13031667];  // octets compressés de chaque morceau, écrits à l'emballage
  const recus = TAILLES.map(() => 0);
  const p = (window.bailoutPaquets = { arrives: 0, perdu: false });
  p.part = (n) => { const s = (l) => l.slice(0, n).reduce((a, x) => a + x, 0); return s(TAILLES) ? Math.min(1, s(recus) / s(TAILLES)) : 0; };
  const prendre = async (i) => {
    const r = await fetch(`paquet_${i + 1}.pck.gz`);
    if (!r.ok) throw new Error('paquet ' + (i + 1) + ' : ' + r.status);
    const morceaux = [], lecteur = r.body.getReader();
    recus[i] = 0;
    for (;;) { const { value, done } = await lecteur.read(); if (done) break; morceaux.push(value); recus[i] += value.length; }
    const brut = new Blob(morceaux), tete = new Uint8Array(await brut.slice(0, 2).arrayBuffer());
    // Si le serveur a déjà décompressé, les octets passent tels quels.
    const flux = tete[0] === 0x1f && tete[1] === 0x8b ? new Response(brut.stream().pipeThrough(new DecompressionStream('gzip'))) : new Response(brut);
    return flux.arrayBuffer();
  };
  // Avant de jouer, seulement ce que la partie attend ; le reste quand on joue (jeu : lancer() sans nombre).
  let lance = false, but = 0;
  p.lancer = async (n = TAILLES.length) => {
    but = Math.max(but, Math.min(n, TAILLES.length));
    if (lance) return;
    lance = true;
    for (let i = p.arrives; i < but; i++) {
      for (let essai = 0; ; essai++) {
        try { engine.copyToFS(`/tmp/bailout_${i + 1}.pck`, await prendre(i)); p.arrives = i + 1; p.perdu = false; break; }
        catch (e) { console.warn('PAQUET', e && e.message); p.perdu = true; await new Promise((f) => setTimeout(f, Math.min(15000, 1500 * (essai + 1)))); }
      }
    }
    lance = false;
  };
})();
