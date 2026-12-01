/* APEVERSE 5.0 - v5_items.js : every item explains itself (owner: "every purchasable item should have a recognizable name, an image or
   icon, a description, a clear price, an explanation of what it does, and appropriate inventory and consumption behaviour").
   AV.itemInfo(id) -> { name, ic, cat, desc, does, price, keep, adult, html }  built from the item's own data (n, ic, cat, use, fx,
   price, say, keep, adult, desc, fx) so it works for every item in every world, including ones added later.
   - Backpack (I): an ⓘ button on every item opens its card (what it is, what it does, how it is used up, what it cost).
   - Shops: every buy button whose item is known (data-i / data-i2 / data-buy / data-u) gets the same text as its hover tooltip and
     an ⓘ that opens the card, whatever module built the shop.
   Effects stay game-fictional and adjustable (backpack → Effects: intensity, duration, reduced motion, clear now = X). */
'use strict';
(function (AV) {
const tr = AV.tr, $ = AV.$, say = l => l == null ? '' : typeof l === 'string' ? l : tr(l[0], l[1]);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const CAT = { food: ['Food', 'Comida'], drink: ['Drink', 'Bebida'], smoke: ['Smokeable (adults, fictional)', 'Para fumar (adultos, ficticio)'], souvenir: ['Souvenir', 'Recuerdo'], misc: ['Thing', 'Objeto'], music: ['Music', 'Música'], festival: ['Festival gear', 'Material de festival'], job: ['Job item', 'Objeto de encargo'], business: ['Business', 'Negocio'], instrument: ['Instrument', 'Instrumento'], alien: ['Alien curiosity', 'Curiosidad alienígena'], clothing: ['Clothing', 'Ropa'] };
const FX = { drink: ['alcohol: you get tipsy for a while (the camera sways a little, walking gets looser)', 'alcohol: te achispas un rato (la cámara se mece un poco y caminas más suelto)'],
  smoke: ['a fictional mellow high: slower, warmer colours, the music feels bigger', 'un colocón ficticio y suave: más lento, colores cálidos, la música suena más grande'],
  psy: ['a fictional dreamlike trip: artistic colour shifts and a softer world (no flashing)', 'un viaje ficticio onírico: cambios de color artísticos y un mundo más suave (sin destellos)'],
  buzz: ['caffeine buzz: you run a bit faster for a while', 'subidón de cafeína: corres un poco más rápido un rato'],
  glow: ['an alien glow: you shine softly in the dark', 'brillo alienígena: brillas suavemente en la oscuridad'] };
const USE = { eat: ['Eat it (U while holding, bite by bite): restores energy.', 'Cómetelo (U con él en la mano, bocado a bocado): recupera energía.'], drink: ['Drink it (U while holding, sip by sip): refreshes you.', 'Bébetelo (U con él en la mano, sorbo a sorbo): te refresca.'],
  smoke: ['Light it and take slow drags (U). A half-smoked one stays in your backpack.', 'Enciéndelo y da caladas lentas (U). Si queda a medias, se queda en la mochila.'], play: ['Play it (U): a few notes, people nearby notice.', 'Tócalo (U): unas notas, la gente cerca lo nota.'],
  wear: ['Wear it (U): changes your look; you can take it off from 🪞 Me.', 'Póntelo (U): cambia tu aspecto; te lo quitas desde 🪞 Yo.'], look: ['Hold it and look at it (U). It is a keepsake: it is not used up.', 'Sostenlo y míralo (U). Es un recuerdo: no se gasta.'],
  photo: ['Take photos with it (U).', 'Haz fotos con él (U).'], splash: ['Splash people with it (U) during the water fight.', 'Moja a la gente (U) en la guerra de agua.'], none: ['Kept in your backpack.', 'Se guarda en la mochila.'] };
AV.itemInfo = function (id, price) { const d = AV.ITEMS && AV.ITEMS[id]; if (!d) return null; const name = say(d.n) || id, cat = CAT[d.cat] ? say(CAT[d.cat]) : (d.cat || '');
  const ex = AV.cons && AV.cons.spec ? (() => { try { return AV.cons.spec(id) } catch (e) { return null } })() : null;
  let does = d.fx && d.fx.type && FX[d.fx.type] ? say(FX[d.fx.type]) + (d.fx.amt ? ' · ' + tr('strength ', 'intensidad ') + Math.round(d.fx.amt * 10) + '/10' : '') : '';
  if (!does && d.use === 'eat') does = tr('food: energy and stamina back', 'comida: recupera energía y aguante'); if (!does && d.use === 'drink') does = tr('a soft drink: refreshing, no side effects', 'un refresco: refresca, sin efectos secundarios');
  if (d.fx && typeof d.fx !== 'object') does = say(d.fx); if (Array.isArray(d.fx)) does = say(d.fx);
  const how = say(USE[d.use] || USE.look) + (ex && ex.n ? ' (' + ex.n + (d.use === 'smoke' ? tr(' drags', ' caladas') : d.use === 'drink' ? tr(' sips', ' sorbos') : tr(' bites', ' bocados')) + ')' : '') + (d.keep ? '' : ' ' + tr('Used up when finished.', 'Se gasta al terminarlo.'));
  const desc = say(d.desc) || say(d.say); const pr = price != null ? price : d.price;
  const adult = d.adult ? tr('Adults only · fictional game item (its availability follows each world’s fictional rules).', 'Solo adultos · objeto ficticio del juego (su venta sigue las reglas ficticias de cada mundo).') : '';
  const text = name + ' — ' + desc + (does ? '\n' + tr('Effect: ', 'Efecto: ') + does : '') + '\n' + how + (pr ? '\n' + tr('Price: ', 'Precio: ') + pr + ' ¢' : '') + (adult ? '\n' + adult : '');
  const html = '<div class="v5ii"><div class="v5ic">' + (d.ic || '❔') + '</div><div><b>' + esc(name) + '</b> <small>' + esc(cat) + '</small><p>' + esc(desc) + '</p>' + (does ? '<p>✨ <b>' + tr('What it does', 'Qué hace') + ':</b> ' + esc(does) + '</p>' : '') + '<p>🖐 ' + esc(how) + '</p>' +
    (pr ? '<p>💰 ' + tr('Price', 'Precio') + ': <b>' + pr + ' ¢</b></p>' : '<p>💰 ' + tr('Not sold in shops', 'No se vende en tiendas') + '</p>') + (adult ? '<p style="opacity:.8">🔞 ' + esc(adult) + '</p>' : '') + (d.fx && (d.fx.type === 'drink' || d.fx.type === 'smoke' || d.fx.type === 'psy') ? '<p style="opacity:.8">' + tr('Visual effects are adjustable in the backpack (Effects) and X clears them at once.', 'Los efectos visuales se ajustan en la mochila (Efectos) y X los quita al momento.') + '</p>' : '') + '</div></div>';
  return { name, ic: d.ic, cat, desc, does, how, price: pr, keep: !!d.keep, adult: !!d.adult, text, html } };
AV.itemCard = function (id, price) { const I = AV.itemInfo(id, price); if (!I) return; let ov = $('v5ItemCard'); if (!ov) { ov = document.createElement('div'); ov.id = 'v5ItemCard'; document.body.appendChild(ov) }
  ov.innerHTML = '<div class="box">' + I.html + '<div style="text-align:right"><button data-x>' + tr('OK', 'Vale') + '</button></div></div>'; ov.style.display = 'flex'; ov.querySelector('[data-x]').onclick = () => ov.style.display = 'none'; ov.onclick = e => { if (e.target === ov) ov.style.display = 'none' } };
const css = document.createElement('style'); css.textContent = '#v5ItemCard{position:fixed;inset:0;z-index:95;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.35)}#v5ItemCard .box{background:#1b1622;color:#fff;border:1px solid #c8a0ff;border-radius:12px;padding:12px 14px;max-width:min(440px,92vw);font:14px/1.4 system-ui,sans-serif}' +
  '.v5ii{display:flex;gap:12px}.v5ic{font-size:44px;line-height:1}.v5ii p{margin:5px 0}.v5ii small{opacity:.7}.v5inf{margin-left:4px;padding:0 6px!important;min-width:0!important;font-size:12px!important;opacity:.85}'; document.head.appendChild(css);
/* decorate shop and backpack buttons wherever they appear */
const ATTR = ['data-u', 'data-i', 'data-i2', 'data-buy'];
function decorate(root) { if (!root || !root.querySelectorAll) return; root.querySelectorAll(ATTR.map(a => '[' + a + ']').join(',')).forEach(b => { if (b.dataset.v5d) return; const id = ATTR.map(a => b.getAttribute(a)).find(v => v && AV.ITEMS && AV.ITEMS[v]); if (!id) return; b.dataset.v5d = 1;
    const m = (b.textContent || '').match(/(\d+)\s*(¢|cr|credits|créditos)/i), I = AV.itemInfo(id, m ? +m[1] : null); if (I) b.title = I.text;
    const btn = document.createElement('button'); btn.className = 'v5inf'; btn.textContent = 'ⓘ'; btn.title = tr('What is this?', '¿Qué es esto?'); btn.onclick = e => { e.stopPropagation(); e.preventDefault(); AV.itemCard(id, m ? +m[1] : null) };
    if ((b.getAttribute('data-u') || b.getAttribute('data-buy')) && b.parentNode) b.parentNode.insertBefore(btn, b.nextSibling) }) }
AV.itemDecorate = decorate;
addEventListener('load', () => { const mo = new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) decorate(n.parentNode || n) }); for (const id of ['inv', 'cmp']) { const el = $(id); if (el) mo.observe(el, { childList: true, subtree: true }) } });
})(window.AV);
