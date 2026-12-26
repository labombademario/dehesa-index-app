// Calendario de siembra y cosecha de España (MAPA, data/es-crop-calendar.json), como js/product-extra.js de la web.
// Mismos identificadores que la web: si allí cambian, copiarlos aquí.
export const CAL: Record<string, string[]> = { tomate: ['tomate-recoleccion-1-i-al-31-v', 'tomate-recoleccion-1-vi-al-30-ix', 'tomate-recoleccion-1-x-al-31-xii', 'tomate-para-conserva'], pimiento: ['pimiento-consumo-fresco', 'pimiento-para-conserva'], pepino: ['pepino'], calabacin: ['calabacin'], berenjena: ['berenjena'], lechuga: ['lechuga-romana', 'lechuga-acogollada'], escarola: ['escarola'], espinaca: ['espinaca'], acelga: ['acelga'], col: ['col-repollo-de-hojas-lisas', 'col-repollo-de-hojas-rizadas-o-de-milan', 'col-roja-o-lombarda'], coliflor: ['coliflor'], brocoli: ['brocoli'], alcachofa: ['alcachofa'], esparrago: ['esparrago'], cebolla: ['cebolla-babosa', 'cebolla-grano-o-valenciana', 'cebolla-medio-grano-o-liria'], ajo: ['ajo'], puerro: ['puerro'], zanahoria: ['zanahoria'], 'judia-verde': ['judias-verdes-consumo-fresco'], 'guisante-verde': ['guisantes-verdes'], 'haba-verde': ['habas-verdes'], champinon: ['champinon'], patata: ['patata-extratemprana-15-ene-15-abr', 'patata-temprana-15-abr-15-jun', 'patata-media-estacion-15-jun-30-sep', 'patata-tardia-30-sep-15-ene'], melon: ['melon-piel-lisa', 'melon-cantalupo', 'melon-tendral', 'otros-melones'], sandia: ['sandia'], fresa: ['fresa-y-freson'], manzana: ['manzano-golden-delicius', 'manzano-gala', 'manzano-fuji', 'manzano-starking', 'otras-manzanas'], pera: ['peral-conferencia', 'peral-blanquilla', 'peral-ercolini', 'peral-limonera', 'otras-peras'], melocoton: ['melocotonero'], nectarina: ['nectarina'], albaricoque: ['albaricoquero'], cereza: ['cerezo-y-guindo'], ciruela: ['ciruelo'], 'uva-mesa': ['vinedo-de-uva-de-mesa'], kiwi: ['kiwi'], aguacate: ['aguacate'], platano: ['platanera'], naranja: ['naranjo-dulce-navel-navelina', 'naranjo-dulce-navel-navel', 'naranjo-dulce-navel-navelate', 'naranjo-dulce-blancas-valencia-late', 'naranjo-dulce-blancas-salustiana'], mandarina: ['mandarino-clementinas', 'mandarino-satsuma', 'mandarino-otras-mandarinas'], clementina: ['mandarino-clementinas'], satsuma: ['mandarino-satsuma'], limon: ['limonero-mesero', 'limonero-berna'], nispero: ['nispero'], higo: ['higuera'], chirimoya: ['chirimoyo'], mango: ['mango'], caqui: ['caqui'], granada: ['granado'], almendra: ['almendro'], avellana: ['avellano'], nuez: ['nogal'], arandano: ['arandano'], frambuesa: ['frambueso'], apio: ['apio'], nabo: ['nabo'], remolacha: ['remolacha-de-mesa'], 'col-de-bruselas': ['col-de-bruselas'],
    trigo: ['trigo-semiduro-y-blando', 'trigo-duro'], cebada: ['cebada-cervecera-dos-carreras', 'cebada-caballar-seis-carreras'], maiz: ['maiz-hibrido'], arroz: ['arroz-japonica', 'arroz-indica'], soja: ['soja'], colza: ['colza'], avena: ['avena'], oliva: ['olivar-de-aceituna-de-almazara'] };
export type Months = Record<string, number>;
export interface CalCrop { id: string; name: string; places: Record<string, { s?: Months; f?: Months; h?: Months }> }
export interface CalDoc { campaign: string; url: string; crops: CalCrop[] }

/** Meses principales (1-12): al menos el 10 % del total, o la mitad del mes punta si va muy repartido. */
export function mainMonths(o?: Months): boolean[] {
  const out: boolean[] = Array(13).fill(false);
  if (!o) return out;
  let mx = 0;
  for (let i = 1; i <= 12; i++) mx = Math.max(mx, o[i] || 0);
  for (let i = 1; i <= 12; i++) out[i] = mx > 0 && (o[i] || 0) >= Math.min(10, mx / 2);
  return out;
}

/** Tramos seguidos de meses activos: [primero, último]. */
export function runs(m: boolean[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 1, a = 0; i <= 13; i++) {
    if (i < 13 && m[i]) { if (!a) a = i; } else if (a) { out.push([a, i - 1]); a = 0; }
  }
  return out;
}

export function cropsFor(doc: CalDoc | null, product: string): CalCrop[] {
  const ids = CAL[product];
  return doc && ids ? doc.crops.filter(c => ids.includes(c.id) && c.places.ES) : [];
}
