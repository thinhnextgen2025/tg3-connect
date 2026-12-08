/* Đơn hàng theo vai trò: NPP = bảng 4 cột · SS/QL = tổng quan + bảng tra cứu · SR = đơn của tôi + số chia còn. */
import { S, T, esc, fmt, when, today, dshort, $, isSR, isNPP, pn, outOf, phOf, qty, keyN, mineOrders, stage, STAGE, stTag, agg, isFree, on, csv, rerender } from './core.js?v=202612081612';
import { card, finLine } from './card.js?v=202612081612';

const F = () => S.UI.f;                     // bộ lọc: d (today|all), q (tìm), st
const inDay = o => F().d !== 'today' || o.at.startsWith(today()) || o.st === 'pend' || stage(o) === 'tokey';
const hit = o => { const q = (F().q || '').toLowerCase(); return !q || [o.id, pn(o.who), outOf(o), o.out || '', phOf(o), ...o.lines.map(l => l.sku)].join(' ').toLowerCase().includes(q); };
const bar = (extra = '') => `<div class="tools"><div class="seg">${[['today', 'Hôm nay'], ['all', 'Cả tuần']].map(([k, n]) => `<button class="${(F().d || 'today') === k ? 'on' : ''}" data-a="fd" data-v="${k}">${n}</button>`).join('')}</div>
  <input type="search" id="fq" placeholder="Tìm outlet, SR, mã đơn, SKU" value="${esc(F().q || '')}">${extra}</div>`;
on('fd', el => { F().d = el.dataset.v; rerender(); });
on('fst', el => { F().st = F().st === el.dataset.v ? '' : el.dataset.v; rerender(); });
document.addEventListener('input', e => { if (e.target.id === 'fq') { F().q = e.target.value; const p = e.target.selectionStart; rerender(); const i = $('#fq'); if (i) { i.focus(); i.setSelectionRange(p, p); } } });

/* ---------- NPP: bảng đơn ---------- */
const COLS = [['pend', 'Chờ duyệt', 'amber'], ['tokey', 'Chờ key', 'blue'], ['keyed', 'Đã key', 'green'], ['bad', 'Bị chặn · từ chối', 'red']];
function mini(o) {
  const st = stage(o); const f = T.fin(o); const extra = Object.keys(f.ret).length || Object.keys(f.short).length;
  const btn = st === 'pend' ? `<button class="btn p s" data-a="approve" data-id="${o.id}">Duyệt</button>` : st === 'tokey' ? `<button class="btn p s" data-a="key" data-id="${o.id}" data-sku="*" data-v="1">Key cả đơn</button>` : '';
  return `<article class="mc" data-a="open" data-id="${o.id}"><div class="mh"><b>${esc(outOf(o) || '—')}</b><span class="mu sm">${when(o.at)}</span></div>
   <div class="mu sm">${esc(pn(o.who))} · ${o.id}${phOf(o) ? ' · ☎ ' + esc(phOf(o)) : ''}</div>
   <div class="ml">${o.lines.map(l => `<span>${esc(l.sku)} <b>${fmt(l.q)}</b>${l.k ? ' ✓' : ''}</span>`).join('')}</div>
   ${st === 'tokey' && keyN(o) ? `<div class="sm amber-t">Đã key ${keyN(o)}/${o.lines.length}</div>` : ''}${extra ? `<div class="sm amber-t">${Object.entries(f.ret).map(([k, q]) => 'Trả ' + (k === '?' ? '' : k + ' ') + q).concat(Object.entries(f.short).map(([k, q]) => 'Thiếu ' + k + ' ' + q)).join(' · ')}</div>` : ''}
   ${st === 'bad' ? `<div class="sm red-t">${o.st === 'rej' ? 'Từ chối: ' + esc(o.why || '') : 'Vượt số chia hoặc kho thiếu'}</div>` : ''}${btn ? `<div class="mb">${btn}</div>` : ''}</article>`;
}
export function viewBoard(main) {
  const L = mineOrders().filter(o => o.st !== 'cancel' && inDay(o) && hit(o));
  main.innerHTML = bar(`<span class="mu sm">Bấm vào đơn để xem, sửa số, từ chối, ghi trả</span>`) + `<div class="board">${COLS.map(([k, n, c]) => { const C = L.filter(o => stage(o) === k).sort((a, b) => k === 'pend' || k === 'tokey' ? a.at.localeCompare(b.at) : b.at.localeCompare(a.at));
    return `<section class="col"><h3><i class="dot ${c}"></i>${n}<span class="cnt">${C.length}</span></h3><div class="cards">${C.map(mini).join('') || '<p class="mu pad">Trống</p>'}</div></section>`; }).join('')}</div>`;
}

/* ---------- SS / QL: tổng quan ---------- */
export function viewOverview(main) {
  const M = mineOrders(); const td = M.filter(o => o.at.startsWith(today()));
  const n = k => M.filter(o => stage(o) === k).length;
  const tile = (k, lab, v, c) => `<button class="kpi ${c} ${F().st === k ? 'on' : ''}" data-a="fst" data-v="${k}"><small>${lab}</small><b>${v}</b></button>`;
  const L = M.filter(o => inDay(o) && hit(o) && (!F().st || (F().st === 'ret' ? (o.st === 'ok' && (Object.keys(T.fin(o).ret).length || Object.keys(T.fin(o).short).length)) : stage(o) === F().st))).sort((a, b) => b.at.localeCompare(a.at));
  main.innerHTML = `<div class="kpis">${tile('pend', 'Chờ NPP duyệt', n('pend'), 'amber')}${tile('tokey', 'Đã duyệt, chờ key', n('tokey'), 'blue')}${tile('keyed', 'Đã key', n('keyed'), 'green')}${tile('bad', 'Bị chặn · từ chối', n('bad'), 'red')}${tile('ret', 'Có trả · giao thiếu', M.filter(o => o.st === 'ok' && (Object.keys(T.fin(o).ret).length || Object.keys(T.fin(o).short).length)).length, 'amber')}
    <div class="kpi"><small>Thùng đã duyệt hôm nay</small><b>${fmt(td.filter(o => o.st === 'ok').reduce((a, o) => a + qty(o), 0))}</b></div></div>
   ${bar(`<button class="btn s" data-a="csvOrders">Tải Excel</button>`)}${F().st ? `<p class="mu sm">Đang lọc: <b>${F().st === 'ret' ? 'Có trả · giao thiếu' : STAGE[F().st]}</b> · <button class="lnk" data-a="fst" data-v="${F().st}">bỏ lọc</button></p>` : ''}
   <div class="tbw"><table class="tb list"><thead><tr><th>Lúc</th><th>SR</th><th>Outlet</th><th>SĐT</th><th>SKU</th><th class="n">Thùng</th><th>Trạng thái</th><th>Key</th><th>Ghi chú</th></tr></thead><tbody>
   ${L.slice(0, 400).map(o => { const f = T.fin(o); const ex = [...Object.entries(f.ret).map(([k, q]) => 'Trả ' + (k === '?' ? '' : k + ' ') + q), ...Object.entries(f.short).map(([k, q]) => 'Thiếu ' + k + ' ' + q)].join(', ');
     return `<tr data-a="open" data-id="${o.id}"><td class="nw">${when(o.at)}<div class="mu sm">${o.id}</div></td><td>${esc(pn(o.who))}</td><td>${esc(outOf(o) || '—')}</td><td class="nw">${esc(phOf(o))}</td><td>${o.lines.map(l => esc(l.sku) + ' ' + fmt(l.q)).join(', ')}</td><td class="n">${fmt(qty(o))}</td><td>${stTag(o)}</td><td>${o.st !== 'ok' ? '' : o.keyed ? '<span class="green-t">✓</span>' : `<span class="amber-t">${keyN(o)}/${o.lines.length}</span>`}</td><td class="sm">${o.st === 'rej' ? esc(o.why || '') : esc(ex)}</td></tr>`; }).join('') || `<tr><td colspan="9" class="empty">Không có đơn${F().d === 'today' ? ' hôm nay · bấm Cả tuần để xem thêm' : ''}</td></tr>`}</tbody></table></div>`;
}
on('csvOrders', () => { const st = { ok: 'Đã duyệt', pend: 'Chờ duyệt', blk: 'Bị chặn', rej: 'Từ chối', cancel: 'Đã huỷ' };
  csv('don-hang-TG3-' + today() + '.csv', [['Mã đơn', 'Ngày giờ', 'SR', 'Nhóm', 'Mã outlet', 'Outlet', 'SĐT', 'SKU', 'Thùng', 'Key lúc', 'Trả', 'Giao thiếu', 'Trạng thái', 'Tình trạng', 'Lý do / ghi chú'],
    ...mineOrders().flatMap(o => { const f = T.fin(o); const P = S.ST.people.find(p => p.k === o.who) || {}; return o.lines.map(l => [o.id, o.at, pn(o.who), P.g || '', o.out || '', outOf(o), phOf(o), l.sku, l.q, l.k || '', (l.r || 0) - (f.short[l.sku] || 0), f.short[l.sku] || 0, st[o.st], f.t, o.why || '']); })]); });

/* ---------- SR: đơn của tôi ---------- */
export function viewMine(main) {
  const A = agg(), w = S.ME.who;
  const M = mineOrders().filter(o => hit(o) && (!F().st || stage(o) === F().st)).sort((a, b) => b.at.localeCompare(a.at));
  const all = mineOrders(); const cnt = k => all.filter(o => stage(o) === k).length;
  main.innerHTML = `<h3 class="sec">Số chia còn của tôi <span class="mu sm">(đã trừ đơn đang chờ duyệt)</span></h3>
   <div class="chia">${S.ST.skus.map(s => { const c = A.con(w, s.k), ch = A.chia[w][s.k]; const free = isFree(s.k); const cls = free ? '' : c < 0 ? 'red' : ch > 0 && c < ch * 0.1 ? 'amber' : '';
     return `<button class="ck ${cls}" data-a="cell" data-w="${esc(w)}" data-s="${esc(s.k)}"><b>${esc(s.k)}</b><span class="v">${free ? 'tự do' : fmt(c)}</span><span class="mu sm">${free ? '' : 'chia ' + fmt(ch)} · kho ${fmt(A.kho[s.k].con)}</span></button>`; }).join('')}</div>
   <div class="tools"><div class="seg">${[['', 'Tất cả'], ['pend', 'Chờ duyệt'], ['tokey', 'Chờ key'], ['keyed', 'Đã key'], ['bad', 'Bị chặn']].map(([k, n]) => `<button class="${(F().st || '') === k ? 'on' : ''}" data-a="fst" data-v="${k || F().st || ''}">${n}${k ? ' ' + cnt(k) : ''}</button>`).join('')}</div><input type="search" id="fq" placeholder="Tìm outlet, mã đơn" value="${esc(F().q || '')}"></div>
   <div class="grid">${M.slice(0, 120).map(o => card(o, { thread: true })).join('') || '<p class="empty">Chưa có đơn. Vào Chat, gõ /lên đơn để lên đơn.</p>'}</div>`;
}
export { finLine };
