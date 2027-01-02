(() => {
  const noms = ["index.wasm", "index.pck", "index.shaders.json"], origine = window.fetch.bind(window);
  window.fetch = async (url, options) => {
    if (!noms.includes(url)) return origine(url, options);
    const r = await origine(url + '.gz', options);
    if (!r.ok) return r;
    const [essai, flux] = r.body.tee(), lecteur = essai.getReader(), debut = [];
    while (debut.length < 2) { const { value, done } = await lecteur.read(); if (done) break; debut.push(...value.slice(0, 2)); }
    lecteur.cancel();
    const compresse = debut[0] === 0x1f && debut[1] === 0x8b;
    const type = url.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
    return new Response(compresse ? flux.pipeThrough(new DecompressionStream('gzip')) : flux, { headers: { 'Content-Type': type } });
  };
})();
