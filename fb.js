const V = '20261208c';
/* TG3 Connect · bản github.io: đăng nhập Firebase, đọc dữ liệu đã lọc, gửi thao tác cho VPS kiểm. */
import { initializeApp } from './fbsdk/firebase-app.js';
import { getAuth, onAuthStateChanged, signOut, reauthenticateWithCredential, EmailAuthProvider, updatePassword } from './fbsdk/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, onSnapshot, serverTimestamp } from './fbsdk/firebase-firestore.js';
import { CFG, EMAIL } from './cfg.js';
const app = initializeApp(CFG), auth = getAuth(app), db = getFirestore(app);
const unz = async b64 => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return JSON.parse(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); };
let ME = null, ST = null, ver = 0, first, listeners = [];
const ready = new Promise(r => first = r);
const waitVer = (v0, ms) => new Promise(r => { if (ver !== v0) return r(); const f = v => { if (v !== v0) done(); }; const done = () => { clearTimeout(t); listeners = listeners.filter(x => x !== f); r(); }; const t = setTimeout(done, ms); listeners.push(f); });
function act(b) {
  const vs = ver;
  const id = auth.currentUser.uid + '_' + String(b.rid || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8))).replace(/[^\w-]/g, '').slice(0, 24);
  return new Promise((ok, no) => {
    let off = null; const to = setTimeout(() => { off && off(); no(new Error('Máy chủ chưa phản hồi. Kiểm tra mạng rồi thử lại')); }, 25000);
    setDoc(doc(db, 'acts', id), { uid: auth.currentUser.uid, b, t: serverTimestamp() }).then(() => {
      off = onSnapshot(doc(db, 'res', id), s => { if (!s.exists()) return; clearTimeout(to); off(); const r = s.data().r || {}; if (r.err) return no(new Error(r.err)); if (r.quiet || b.type === 'users' || b.type === 'reset' || b.type === 'passDone') return ok(r); waitVer(vs, 4000).then(() => ok(r)); }, e => { clearTimeout(to); no(e); });
    }, e => { clearTimeout(to); no(new Error('Không gửi được: ' + e.code)); });
  });
}
async function api(p, body) {
  if (p === 'me') return ME;
  if (p === 'state') { await ready; return { ver, st: JSON.parse(JSON.stringify(ST)) }; }
  if (p === 'outlets') { const s = await getDoc(doc(db, 'meta', 'outlets')); return s.exists() ? unz(s.data().z) : []; }
  if (p === 'act') return act(body);
  if (p === 'logout') { await signOut(auth); return { ok: true }; }
  if (p === 'pass') {
    try { await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, body.old || '')); }
    catch (_) { throw new Error('Mật khẩu hiện tại chưa đúng'); }
    try { await updatePassword(auth.currentUser, body.new); } catch (e) { throw new Error(e.code === 'auth/weak-password' ? 'Mật khẩu yếu, đặt ít nhất 8 ký tự' : 'Không đổi được: ' + e.code); }
    await act({ type: 'passDone' }); ME.must = false; return { ok: true };
  }
  if (p === 'admin/users') return (await act({ type: 'users' })).list;
  if (p === 'admin/reset') return act({ type: 'reset', u: body.u });
  throw new Error('Không có ' + p);
}
window.NET = { api, onChange: f => listeners.push(f), ver: () => ver };
onAuthStateChanged(auth, async u => {
  if (!u) { location.replace('login.html'); return; }
  const s = await getDoc(doc(db, 'me', u.uid)); if (!s.exists()) { document.body.textContent = 'Tài khoản chưa được cấp quyền. Nhắn anh Thịnh.'; return; }
  ME = s.data();
  onSnapshot(doc(db, 'views', ME.view), async v => { if (!v.exists()) return; try { ST = await unz(v.data().z); } catch (_) { return; } ver++; first(); listeners.forEach(f => f(ver)); }, e => console.error(e));
  for (const src of ['logic.js', 'smart.js', 'app.js']) await new Promise(r => { const x = document.createElement('script'); x.src = src + '?v=' + V; x.onload = r; document.body.append(x); });
});
