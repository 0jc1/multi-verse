/* APEVERSE 5.0 G5 - quick probe: why do sign builds fall back, and are the sign canvases blank? (one world, no screenshots) */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot }), sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const W0 = window.__W || 'ape_town', WARN = []; const cw = console.warn; console.warn = function () { try { WARN.push([...arguments].map(a => a && a.stack ? a.stack.split('\n').slice(0, 3).join(' / ') : String(a)).join(' ')) } catch (e) { } return cw.apply(console, arguments) };
  step('boot ' + W0, async c => { await until(() => window.AV && AV.boot && AV.fresh, 120000); AV.saveKey = 'apeverse_g5_probe'; const f = AV.fresh(); f.world = W0; f.time = 12 * 60; AV.boot.begin(f);
    c('in', await until(() => AV.W && AV.W.id === W0 && AV.running && $('fade').style.opacity === '0', 240000)); await sleep(3000);
    const g5w = WARN.filter(w => /g5/.test(w)); c('g5 warnings', true, g5w.length + ' :: ' + g5w.slice(0, 4).join(' ||| '));
    const S5 = AV.g5.sign; c('made', true, JSON.stringify(S5.by) + ' log ' + S5.log.filter(l => l.startsWith(W0)).length);
    const faces = []; AV.W.ctx.group.traverse(o => { if (o.name === 'g5sign_face') faces.push(o) }); let blank = 0, info = [];
    for (const f2 of faces.slice(0, 40)) { const im = f2.material.map && f2.material.map.image; if (!im) { blank++; continue } const cv = document.createElement('canvas'); cv.width = 16; cv.height = 8; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, 16, 8); const d = x.getImageData(0, 0, 16, 8).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; const m = s / (d.length / 4) / 3; if (m < 4) blank++; if (info.length < 6) info.push(f2.parent.name + ' mean ' + m.toFixed(0) + ' ' + im.width + 'x' + im.height + ' uv0 ' + f2.geometry.attributes.uv.array.slice(0, 4).join(',') + ' vis ' + f2.visible + ' side ' + f2.material.side) }
    c('faces', faces.length > 0, faces.length + ' faces, blank canvases ' + blank + ' :: ' + info.join(' | ')) });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } try { localStorage.removeItem('apeverse_g5_probe') } catch (e) { } return { checks, shot: s.shot || null } } };
})();
