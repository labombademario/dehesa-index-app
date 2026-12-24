// Arranca en el teléfono el mismo motor de respuestas que usa la web (src/engine/web/, copiado con `npm run sync-search`).
'use strict';
const names = require('./web/country-names.json');

// Hermes no tiene Intl.DisplayNames; sin esto el motor no reconocería los nombres de país
if (typeof Intl !== 'undefined' && !Intl.DisplayNames) {
  Intl.DisplayNames = class {
    constructor(langs) { const l = String([].concat(langs)[0] || 'en').slice(0, 2); this.t = names[l] || names.en; }
    of(code) { return this.t[String(code).toUpperCase()] || code; }
  };
}

const root = typeof window !== 'undefined' ? window : globalThis;
root.DIUsdaCal = require('./web/usda-calendar.js');
root.DILabelTl = require('./web/label-tl.js');
// label-tl pide sus glosarios con rutas relativas: en el teléfono hay que darle la dirección completa
root.DehesaShared = root.DehesaShared || { sitePath: (u) => 'https://dehesaindex.com/' + u };
const tokScore = require('./web/tokScore.js');
const answers = require('./web/answers.js');

module.exports = { answers, tokScore, loadLabels: (lang) => root.DILabelTl.load(lang).catch(() => false) };
