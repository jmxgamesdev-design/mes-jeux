// BAILOUT web : prépare les effets graphiques à l'avance, en parallèle, pour éviter les gels et les saccades.
// La liste (index.shaders.json) est fabriquée par outils/web/capturer_shaders.mjs. Si elle est absente ou
// périmée, le jeu prépare ses effets lui-même, comme avant : rien ne casse.
(() => {
  if (location.hash.startsWith('#--') || !window.WebGL2RenderingContext) return;
  const P = WebGL2RenderingContext.prototype, o = {};
  for (const n of ['createShader', 'shaderSource', 'compileShader', 'createProgram', 'attachShader', 'transformFeedbackVaryings', 'linkProgram', 'getProgramParameter', 'deleteProgram']) o[n] = P[n];
  const sources = new WeakMap(), infos = new WeakMap(), remplace = new WeakMap(), prets = new Map();
  const info = (p) => infos.get(p) || infos.set(p, { sh: [], tf: [] }).get(p);
  // Une empreinte courte plutôt que le texte entier (150 000 caractères par effet).
  const cle = (v, f, tf) => {
    let a = 2166136261, b = 5381;
    for (const s of [v, f, tf.join()]) for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; }
    return a + ':' + b + ':' + v.length + ':' + f.length;
  };
  const reserve = (k) => prets.get(k) || prets.set(k, []).get(k), empreintes = new WeakMap();

  P.shaderSource = function (s, c) { sources.set(s, c); return o.shaderSource.call(this, s, c); };
  P.attachShader = function (p, s) { info(p).sh.push(sources.get(s) || ''); return o.attachShader.call(this, p, s); };
  P.transformFeedbackVaryings = function (p, noms, mode) { info(p).tf = [...noms]; return o.transformFeedbackVaryings.call(this, p, noms, mode); };
  // Le jeu demande un programme déjà préparé (ou qu'il a jeté plus tôt) : on le lui rend au lieu de le refaire.
  P.linkProgram = function (p) {
    const i = info(p);
    if (i.sh.length !== 2) return o.linkProgram.call(this, p);
    const k = cle(i.sh[0], i.sh[1], i.tf), q = !this.isContextLost() && reserve(k).pop();
    empreintes.set(p, k);
    if (q) {
      // Jamais un programme raté : le jeu le referait alors lui-même.
      if (o.getProgramParameter.call(this, q, this.LINK_STATUS)) { remplace.set(p, q); return; }
      o.deleteProgram.call(this, q);
    }
    return o.linkProgram.call(this, p);
  };
  // Le jeu jette ses effets dès que plus rien ne les montre, puis les refait : on les garde.
  P.deleteProgram = function (p) {
    const k = p && empreintes.get(p), q = p && remplace.get(p);
    if (!k || this.isContextLost()) return o.deleteProgram.call(this, p);
    reserve(k).push(q || p); empreintes.delete(p); remplace.delete(p);
    if (q) o.deleteProgram.call(this, p);
  };
  for (const n of ['getProgramParameter', 'getProgramInfoLog', 'useProgram', 'getUniformLocation', 'getAttribLocation', 'getUniformBlockIndex',
    'uniformBlockBinding', 'getActiveUniform', 'getActiveAttrib', 'getUniformIndices', 'getActiveUniforms', 'getActiveUniformBlockParameter',
    'getActiveUniformBlockName', 'getTransformFeedbackVarying', 'getFragDataLocation', 'getAttachedShaders', 'validateProgram']) {
    const f = P[n];
    P[n] = function (p, ...a) { return f.call(this, (p && remplace.get(p)) || p, ...a); };
  }

  const telephone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const liste = fetch('index.shaders.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const lancer = async () => {
    const d = await liste, toile = document.getElementById('canvas');
    if (!d || !toile) return;
    const gl = toile.getContext('webgl2', d.attributs);  // le jeu recevra ce même contexte
    if (!gl || !gl.getExtension('KHR_parallel_shader_compile')) return;  // sans préparation en parallèle, on gênerait le jeu
    const texte = (plages) => { const l = []; for (let i = 0; i < plages.length; i += 2) for (let k = 0; k < plages[i + 1]; k++) l.push(d.lignes[plages[i] + k]); return l.join('\n'); };
    const preparer = (e) => {
      const v = texte(e.v), f = texte(e.f), p = o.createProgram.call(gl);
      // Le jeu attache souvent la partie « couleur » avant la partie « sommets » : on les reconnaît à leur contenu.
      const sommet = (c) => /\bgl_Position\b\s*=/.test(c) || (e.tf.length > 0 && c.includes(e.tf[0]));
      const ordre = sommet(v) ? [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER] : [gl.FRAGMENT_SHADER, gl.VERTEX_SHADER];
      for (const [type, c] of [[ordre[0], v], [ordre[1], f]]) {
        const s = o.createShader.call(gl, type); o.shaderSource.call(gl, s, c); o.compileShader.call(gl, s); o.attachShader.call(gl, p, s);
      }
      if (e.tf.length) o.transformFeedbackVaryings.call(gl, p, e.tf, gl.INTERLEAVED_ATTRIBS);
      o.linkProgram.call(gl, p);
      const k = cle(v, f, e.tf);
      reserve(k).push(p);
      return p;
    };
    // D'abord ce que montre le premier écran (pendant le téléchargement du jeu)…
    const debut = d.programmes.filter((e) => e.debut), suite = d.programmes.filter((e) => !e.debut);
    for (const e of debut) preparer(e);
    // … puis le reste, petit à petit, pendant la partie. Pas sur téléphone : mémoire et batterie.
    if (telephone) return;
    // Un seul à la fois : un effet demandé par le jeu attendrait sinon toute la file (13 secondes de gel sur un PC lent).
    let i = 0, dernier = null;
    const FINI = gl.getExtension('KHR_parallel_shader_compile').COMPLETION_STATUS_KHR;
    const tic = () => {
      if (gl.isContextLost()) return;
      if (dernier && gl.isProgram(dernier) && !o.getProgramParameter.call(gl, dernier, FINI)) return void setTimeout(tic, 60);
      if (i < suite.length) { dernier = preparer(suite[i++]); setTimeout(tic, 60); }
    };
    setTimeout(tic, 3000);
  };
  document.addEventListener('DOMContentLoaded', lancer);
})();
