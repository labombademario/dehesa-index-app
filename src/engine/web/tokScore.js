// COPIA de la web (js/search.js, solo lev() y tokScore()). No editar aquí: cambia la web y ejecuta `npm run sync-search`.
  function lev(a, b, max) { // distancia de edición con transposición (Damerau, variante OSA)
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      var c = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  // 0..1: cuánto encaja el término q con la palabra w
  function tokScore(q, w) {
    if (q === w) return 1;
    if (w.indexOf(q) === 0 && q.length >= 2) return 0.85;
    if (w.length >= 4 && q.length > w.length && q.length - w.length <= 3 && q.indexOf(w) === 0) return 0.95;   // plural: «huevos» → «huevo», «prices» → «price»
    if (q.length >= 6 && q.length === w.length && q.slice(0, -1) === w.slice(0, -1) && 'aeiosx'.indexOf(q.charAt(q.length - 1)) > -1 && 'aeiosx'.indexOf(w.charAt(w.length - 1)) > -1) return 0.8;   // «fertilizzanti» / «fertilizzante»
    if (q.length >= 5 && w.indexOf(q) > 0) return 0.45;
    if (q.length >= 4 && q.charAt(0) === w.charAt(0)) { // las erratas casi nunca están en la primera letra
      var d = q.length <= 4 ? 0 : q.length <= 6 ? 1 : q.length <= 8 ? 2 : 3;   // palabras largas: hasta 3 erratas («melargana» → «melograno»)
      if (q.length === 4 && q !== w && w.length === 4 && lev(q, w, 1) <= 1 && q.split('').sort().join('') === w.split('').sort().join('')) return 0.6; // solo transposiciones en palabras cortas
      if (d) { var dl = lev(q, w, d); if (dl <= d) return dl <= 1 ? 0.6 : dl === 2 ? 0.55 : 0.5; }   // cuanto menos distancia, mejor («lamopne» es «lampone», no «limone»)
      if (q.length >= 5 && w.length > q.length && lev(q, w.slice(0, q.length), 1) <= 1) return 0.5;
    }
    return 0;
  }
module.exports = tokScore;
