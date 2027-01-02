// Page web des jeux (voir exporter_web.py). Le jeu lit window.jmx par JavaScriptBridge.
(() => {
  // Gros fichiers compressés : décompressés ici, quel que soit le site qui héberge.
  const noms = ["index.wasm", "index.pck"], origine = window.fetch.bind(window);
  const deballer = async (r) => {
    const [essai, flux] = r.body.tee(), lecteur = essai.getReader(), debut = [];
    while (debut.length < 2) { const { value, done } = await lecteur.read(); if (done) break; debut.push(...value.slice(0, 2)); }
    lecteur.cancel();
    return debut[0] === 0x1f && debut[1] === 0x8b ? flux.pipeThrough(new DecompressionStream('gzip')) : flux;
  };
  window.fetch = async (url, options) => {
    if (!noms.includes(url)) return origine(url, options);
    const r = await origine(url + '.gz', options);
    if (!r.ok) return r;
    return new Response(await deballer(r), { headers: { 'Content-Type': url.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' } });
  };
  // La suite du jeu arrive pendant qu'on joue.
  const jmx = (window.jmx = { suite: !false, muet: false });
  jmx.chercherSuite = async () => {
    if (jmx.suite || jmx.cherche) return;
    jmx.cherche = true;
    for (let essai = 1; ; essai++) {
      try {
        const r = await origine('suite.pck.gz');
        if (!r.ok) throw new Error(r.status);
        engine.copyToFS('/tmp/suite.pck', await new Response(await deballer(r)).arrayBuffer());
        jmx.suite = true;
        return;
      } catch (e) { console.warn('SUITE', e && e.message); await new Promise((f) => setTimeout(f, Math.min(15000, 1500 * essai))); }
    }
  };
  // CrazyGames : « on joue », son coupé par le site. Sans le SDK, tout ceci ne fait rien.
  let sdk = null, voulu = false, dit = false, commence = false;
  const essayer = (f) => { try { const r = f(); if (r && r.catch) r.catch(() => {}); } catch (e) { console.warn('CG', e && e.message); } };
  const accorder = () => { if (sdk && voulu !== dit) { dit = voulu; essayer(() => (dit ? sdk.game.gameplayStart() : sdk.game.gameplayStop())); } };
  jmx.pret = () => { commence = true; if (sdk) essayer(() => sdk.game.loadingStop()); };
  jmx.jeu = (oui) => { voulu = oui; accorder(); };
  jmx.joie = () => { if (sdk) essayer(() => sdk.game.happytime()); };
  (async () => {
    try {
      const s = window.CrazyGames && window.CrazyGames.SDK;
      if (!s) return;
      if (!document.body) await new Promise((f) => document.addEventListener('DOMContentLoaded', f, { once: true }));
      await s.init();
      if (s.environment === 'disabled') return;
      sdk = s;
      const son = (r) => { jmx.muet = !!(r && r.muteAudio); };
      son(s.game.settings);
      if (s.game.addSettingsChangeListener) s.game.addSettingsChangeListener(son);
      if (!commence) essayer(() => s.game.loadingStart());
      accorder();
    } catch (e) { console.warn('CG', e && e.message); }
  })();
})();
