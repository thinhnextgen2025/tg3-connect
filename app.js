/* TG3 Connect · giao diện (bản chạy thật). Dữ liệu và quyền do máy chủ quyết định; file này chỉ hiển thị và gửi thao tác. */
{
const T=window.TG3;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmt=T.fmt;
const $=s=>document.querySelector(s);
const dshort=d=>{const[,m,dd]=d.slice(0,10).split('-');return `${+dd}/${+m}`};
const todayVN=()=>new Date(Date.now()+7*36e5).toISOString().slice(0,10);
const icon=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC={chat:icon('<path d="M4 5h16v11H9l-5 4z"/>'),len:icon('<path d="M4 5h16M4 12h16M4 19h10"/><path d="M18 16v6M15 19h6"/>'),don:icon('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),chia:icon('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 4v16"/>'),kho:icon('<path d="M3 9l9-5 9 5v11H3z"/><path d="M8 20v-6h8v6"/>'),cb:icon('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>'),acc:icon('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>')};
const GROUPS=['Team Thịnh','Team Điệp','SubD','Khách sỉ'];

/* ---------- trạng thái ---------- */
let ST=null,ME=null,OUTS=[],outById={},ver=0;
const UIKEY=()=>'tg3-ui-'+ME.u;
let UI={view:'trao-doi',cv:null,th:null,sp:'queue',ifl:'open',cart:{who:null,out:null,q:{}},of:{st:'all',d:'all',who:'all',q:''},mv:'con',mg:'all',oq:'',drafts:{}};
function saveUI(){try{localStorage.setItem(UIKEY(),JSON.stringify(UI))}catch(e){}}
function loadUI(){try{const j=JSON.parse(localStorage.getItem(UIKEY())||'null');if(j)UI=Object.assign(UI,j,{th:null,spo:false})}catch(e){}}
const MEID=()=>ME.id;
const isSR=()=>ME.role==='sr',isNPP=()=>ME.role==='npp',isSS=()=>ME.role==='ss',isQL=()=>ME.role==='ql',isMgr=()=>isNPP()||isSS();
const PEOPLE=()=>ST.people,PK=()=>T.PK(ST),SKUS=()=>ST.skus;
const pn=k=>T.pn(ST,k),idName=id=>T.idName(ST,id),convOf=w=>T.convOf(ST,w),isFree=s=>T.isFree(ST,s);
const SRS=()=>PEOPLE().filter(p=>p.g.startsWith('Team'));
const myConvs=()=>isSR()?T.CONVS.filter(c=>c.id==='all'||c.id===convOf(ME.who)):T.CONVS;
const OWNERS=cv=>['npp',...Object.keys(ST.users||{}),...SRS().filter(p=>!cv||cv==='all'||convOf(p.k)===cv).map(p=>'sr:'+p.k)];
const agg=()=>T.agg(ST);
const check=(who,lines)=>T.check(ST,who,lines);
const outName=id=>id?(outById[id]?outById[id][1]:id):'';
const visPeople=()=>isSR()?PEOPLE().filter(p=>p.k===ME.who):PEOPLE();
const orderQty=o=>o.lines.reduce((a,l)=>a+l.q,0);
const orderRet=o=>o.lines.reduce((a,l)=>a+(l.r||0),0);
const canSee=o=>!isSR()||o.who===ME.who;
const outOf=o=>o.out?outName(o.out):(o.on||'');
const phOf=o=>o.ph||(o.out&&(ST.phones||{})[o.out])||'';
const telH=p=>p?`<a href="tel:${esc(p)}" class="tel">☎ ${esc(p)}</a>`:'';
const keyN=o=>o.lines.filter(l=>l.k).length;
const pending=()=>ST.orders.filter(o=>o.st==='pend'&&canSee(o));
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),3000)}

/* ---------- máy chủ ---------- */
const api=(p,b)=>NET.api(p,b);
let busy=false;
async function act(type,x={},okMsg){if(busy)return null;busy=true;const wt=type==='seen'||type==='seenTh'?0:setTimeout(()=>toast('Đang gửi…'),350);try{let r;try{r=await api('act',Object.assign({type,rid:Date.now().toString(36)+Math.random().toString(36).slice(2,7)},x))}catch(e){toast(e.message);return null}
 try{await reload()}catch(_){toast('Đã lưu. Mạng chập chờn, tải lại trang để xem số mới');return r}if(okMsg)toast(typeof okMsg==='function'?okMsg(r):okMsg);return r}finally{busy=false;clearTimeout(wt);const e=$('#toast');if(e.textContent==='Đang gửi…')e.classList.remove('on')}}
async function reload(){const j=await api('state');ST=j.st;ver=j.ver;render()}
const editing=()=>{const a=document.activeElement;return !!(a&&$('#main').contains(a)&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)&&!/^(msgIn|thIn|oq|ofQ)$/.test(a.id)&&!(a.dataset&&a.dataset.q)&&(a.tagName==='SELECT'||a.value!==''))};
let es=null,later=false;function live(){NET.onChange(v=>{if(v===ver||busy)return;if(editing()){later=true;return}reload().catch(()=>{})})}
setInterval(()=>{if(later&&!editing()&&!busy){later=false;reload().catch(()=>{})}},1500);

/* ---------- định dạng ---------- */
const AVC=['#0a7a3a','#2f6fb5','#a35f00','#7b3fa0','#c4122f','#00808a','#5b6d61','#b0457a'];
const idCol=id=>id==='npp'?'#a35f00':id.startsWith('ss:')?'#0a7a3a':AVC[[...id].reduce((a,c)=>a+c.charCodeAt(0),0)%AVC.length];
const ini=n=>String(n).split(/[\s·]+/).filter(Boolean).slice(-2).map(w=>w[0]).join('').toUpperCase();
const av=(id,cls='')=>`<span class="av ${cls}" style="background:${idCol(id)}" aria-hidden="true">${esc(ini(idName(id)))}</span>`;
const seenOf=cv=>((ST.seen||{})[MEID()]||{})[cv]||0;
const unreadCv=cv=>ST.msgs.filter(m=>m.cv===cv&&!m.th&&m.n>seenOf(cv)&&m.by!==MEID()).length;
const unreadAll=()=>myConvs().reduce((a,c)=>a+unreadCv(c.id),0);
function markSeen(cv){const n=Math.max(0,...ST.msgs.filter(m=>m.cv===cv&&!m.th).map(m=>m.n));if(n>seenOf(cv)){ST.seen[MEID()]=ST.seen[MEID()]||{};ST.seen[MEID()][cv]=n;api('act',{type:'seen',cv,n}).catch(()=>{})}}
const repCount=th=>ST.msgs.filter(m=>m.th===th).length;
const thSeen=th=>((ST.seenTh||{})[MEID()]||{})[th]||0;
const thNew=th=>ST.msgs.filter(m=>m.th===th&&m.n>thSeen(th)&&m.by!==MEID()).length;
function markTh(th){const n=Math.max(0,...ST.msgs.filter(m=>m.th===th).map(m=>m.n));if(n>thSeen(th)){ST.seenTh[MEID()]=ST.seenTh[MEID()]||{};ST.seenTh[MEID()][th]=n;api('act',{type:'seenTh',th,n}).catch(()=>{})}}
const rcTxt=th=>{const r=repCount(th),n=thNew(th);return (r?r+' trả lời':'Trả lời')+(n?` · <b style="color:var(--r)">${n} mới</b>`:'')};
const myIssues=()=>ST.issues.filter(v=>myConvs().some(c=>c.id===v.cv));
const dueTxt=d=>!d?'Không hạn':d===todayVN()?'Hôm nay':dshort(d);
const late=v=>v.due&&v.st!=='done'&&v.due<todayVN();
const stTag=o=>{let t={ok:'<span class="tag t-ok">Đã duyệt</span>',pend:'<span class="tag t-pend">Chờ NPP duyệt</span>',blk:'<span class="tag t-blk">Bị chặn</span>',rej:'<span class="tag t-rej">NPP từ chối</span>',cancel:'<span class="tag t-f">Đã huỷ</span>'}[o.st];if(orderRet(o))t+=' <span class="tag t-ret">Trả '+fmt(orderRet(o))+'</span>';return t};
const wkTxt=()=>ST.week?`${dshort(ST.week.from)}–${dshort(ST.week.to)}`:'';

/* ---------- khung ---------- */
const VIEWS=[['trao-doi','Trao đổi','chat'],['len-don','Lên đơn','len'],['don-hang','Đơn hàng','don'],['so-chia','Số chia & tồn','chia'],['kho','Kho NPP','kho'],['tai-khoan','Tài khoản','acc']];
function navOK(v){if(v==='kho')return !isSR();if(v==='len-don')return !isQL();if(v==='tai-khoan')return true;return true}
function renderShell(){
 const u=unreadAll(),pq=pending().length;
 $('#side').innerHTML=`<div class="brand"><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="var(--g)"/><path d="M18 7l2.6 7.2H28l-6 4.5 2.3 7.3L18 21.6 11.7 26l2.3-7.3-6-4.5h7.4z" fill="#fff"/></svg><div><b>TG3 Connect</b><span>NPP TG3 ⇄ Sales</span></div></div>`+
 VIEWS.filter(v=>navOK(v[0])).map(([id,n,ic])=>{const b=id==='trao-doi'?u:id==='don-hang'&&isMgr()?pq:0;return `<button class="nav ${UI.view===id?'on':''}" data-go="${id}">${IC[ic]}<span>${isSR()&&id==='don-hang'?'Đơn của tôi':isSR()&&id==='so-chia'?'Số chia của tôi':n}</span>${b?`<span class="bd">${b}</span>`:''}</button>`}).join('')+
 `<div class="foot">Tuần ${wkTxt()}<br>Đang dùng: <b>${esc(ME.name)}</b></div>`;
 const t={'trao-doi':['Trao đổi','Đơn, vấn đề và tin nhắn giữa NPP và sales ở một chỗ'],'len-don':['Lên đơn','Thấy số chia và tồn kho trước khi gửi · NPP duyệt lại'],'don-hang':[isSR()?'Đơn của tôi':'Đơn hàng','Chờ duyệt, đã duyệt, bị chặn, trả hàng'],'so-chia':[isSR()?'Số chia của tôi':'Số chia & tồn','Tuần '+wkTxt()+' · bấm số nào cũng ra danh sách'],'kho':['Kho NPP','Tồn đầu + hàng về − xuất + trả = tồn · trừ đơn đang chờ = còn đặt được'],'tai-khoan':['Tài khoản',esc(ME.name)+' · '+esc(ME.u)]}[UI.view];
 $('#top').innerHTML=`<h1>${t[0]}<small>${t[1]}</small></h1><button class="bell" data-go="trao-doi" aria-label="Tin chưa đọc">${IC.cb}${u?`<i>${u}</i>`:''}</button>`;
 document.title=(u?`(${u}) `:'')+'TG3 Connect';
}
let lastView=null;
function render(){
 if(!ST)return;
 const foc=document.activeElement,fid=foc&&foc.id,fs=foc&&foc.selectionStart;
 if(!navOK(UI.view))UI.view='trao-doi';
 if(!myConvs().some(c=>c.id===UI.cv))UI.cv=isSR()?convOf(ME.who):myConvs()[0].id;
 if(!UI.cart.who||isSR())UI.cart.who=isSR()?ME.who:(UI.cart.who||SRS()[0].k);
 $('#mainWrap').classList.toggle('chatmode',UI.view==='trao-doi');
 if(lastView!==UI.view){$('#mainWrap').scrollTop=0;lastView=UI.view}
 ({'trao-doi':vChat,'len-don':vOrder,'don-hang':vOrders,'so-chia':vMatrix,'kho':vStock,'tai-khoan':vAcc})[UI.view]();
 renderShell();saveUI();
 if(fid&&fid!=='msgIn'&&fid!=='thIn'){const e=document.getElementById(fid);if(e&&e!==document.activeElement){e.focus();try{e.setSelectionRange(fs,fs)}catch(_){}}}
 else if(fid){const e=document.getElementById(fid);if(e){e.focus();try{e.setSelectionRange(e.value.length,e.value.length)}catch(_){}}}
}

/* ---------- chat ---------- */
function lastMsg(cv){const L=ST.msgs.filter(m=>m.cv===cv&&!m.th);return L[L.length-1]}
function preview(m){if(!m)return'';if(m.t==='ord'){const o=ST.orders.find(x=>x.id===m.oid);return `${idName(m.by)}: đơn ${m.oid}${o?' · '+fmt(orderQty(o))+' thùng':''}`}if(m.t==='iss'){const v=ST.issues.find(x=>x.id===m.iid);return 'Vấn đề: '+(v?v.title:'')}return (m.by==='sys'?'':idName(m.by)+': ')+m.txt}
const cvBadge=id=>`<span class="av grp" style="background:${id==='all'?'#0a7a3a':id==='tt'?'#2f6fb5':'#7b3fa0'}">${id==='all'?'TG3':id==='tt'?'TT':'TĐ'}</span>`;
function vChat(){
 const cv=UI.cv;const C=T.CONVS.find(c=>c.id===cv);const today=todayVN();
 const L=ST.msgs.filter(m=>m.cv===cv&&!m.th);
 let lastD='';const body=L.map(m=>{let h='';const d=m.at.slice(0,10);if(d!==lastD){lastD=d;h+=`<div class="day">${d===today?'Hôm nay':dshort(d)}</div>`}return h+msgHTML(m)}).join('');
 const openIss=myIssues().filter(v=>v.st!=='done').length;
 const qr=isNPP()?['Đã nhận đơn','Chiều nay giao','Hết hàng, mai về','Xe đang trên đường']:isSR()?['Em gửi đơn rồi ạ','Nhờ giao sớm giúp em','Outlet hẹn chiều nhận']:['Anh em cập nhật giúp anh','Anh kiểm rồi, ok','Chiều chốt lại số chia'];
 const old=$('#ms');const atBottom=!old||old.scrollHeight-old.scrollTop-old.clientHeight<80;const keep=old?old.scrollTop:0;
 $('#main').innerHTML=`<div class="chat ${UI.mob?'open':''} ${UI.th||UI.spo?'th':''}" id="chat">
 <nav class="cl" aria-label="Cuộc trò chuyện"><h4>Nhóm</h4>${myConvs().map(c=>{const m=lastMsg(c.id),u=unreadCv(c.id);return `<button class="cv ${c.id===cv?'on':''}" data-cv="${c.id}">${cvBadge(c.id)}<span class="ct"><b>${esc(c.n)}</b><span>${esc(preview(m))}</span></span><span class="rt"><span class="tm">${m?m.at.slice(11):''}</span>${u?`<span class="un">${u}</span>`:''}</span></button>`}).join('')}
 <h4>Vấn đề đang mở</h4>${myIssues().filter(v=>v.st!=='done').map(v=>`<button class="cv" data-th="i:${v.id}"><span class="av s" style="background:${late(v)?'var(--r)':v.st==='doing'?'#2f6fb5':'var(--a)'}">!</span><span class="ct"><b>${esc(v.title)}</b><span>${esc(idName(v.owner))} · ${dueTxt(v.due)}</span></span></button>`).join('')||'<div class="note" style="padding:4px 16px">Không có vấn đề nào đang mở</div>'}</nav>
 <section class="cm"><div class="ch"><button class="btn s back" data-act="mback" aria-label="Quay lại">‹</button>${cvBadge(cv)}<div style="flex:1"><b>${esc(C.n)}</b><span>${esc(C.d)}</span></div>
  <button class="btn s" data-sp="issues">Vấn đề <b>${openIss}</b></button>${isSR()?'':`<button class="btn s" data-sp="queue">Chờ duyệt <b>${pending().length}</b></button>`}</div>
  <div class="ms" id="ms">${body||'<div class="empty">Chưa có tin nhắn</div>'}</div>
  <div class="cp"><div class="smp" id="smp"></div><div class="pm" id="pm"><button class="btn s p" data-go="len-don">Lên đơn</button><button class="btn s" data-act="newIss">Tạo vấn đề</button><button class="btn s" data-act="refOrd">Gắn đơn</button></div>
  <div class="qr">${qr.map(x=>`<button data-qr="${esc(x)}">${esc(x)}</button>`).join('')}</div>
  <div class="cpr"><button class="plus" data-act="plus" aria-label="Thêm">+</button><div class="tw"><div class="gh" id="gh" aria-hidden="true"></div><textarea id="msgIn" rows="1" maxlength="2000" placeholder="Nhắn ${esc(C.n)}…${isQL()?'':' · gõ /lên đơn để lên đơn nhanh'}" aria-label="Tin nhắn">${esc(UI.drafts[cv]||'')}</textarea></div><button class="sendb" data-act="sendMsg" aria-label="Gửi"><svg viewBox="0 0 24 24"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg></button></div></div></section>
 <aside class="sp" id="sp">${spHTML()}</aside></div>`;
 const ms=$('#ms');ms.scrollTop=atBottom?ms.scrollHeight:keep;markSeen(cv);smartUI();
 const tb=$('#thb');if(tb)tb.scrollTop=tb.scrollHeight;
}
function txtHTML(t){return esc(t).replace(/\b(DH-\d{4}-\d{3,})\b/g,'<button class="ref" data-open="$1">$1</button>')}
function msgHTML(m,inThread){
 if(m.t==='sys')return `<div class="sys">${txtHTML(m.txt)}</div>`;
 if(m.t==='ord')return `<div class="m ${m.by===MEID()?'me':''}">${av(m.by,'s')}${ordCard(m.oid,inThread)}</div>`;
 if(m.t==='iss')return `<div class="m ${m.by===MEID()?'me':''}">${av(m.by,'s')}${issCard(m.iid,inThread)}</div>`;
 const mine=m.by===MEID();
 return `<div class="m ${mine?'me':''}">${mine?'':av(m.by,'s')}<div class="bb">${mine?'':`<span class="who">${esc(idName(m.by))}</span>`}<p>${txtHTML(m.txt)}</p><span class="t">${m.at.slice(11)}${m.at.slice(0,10)!==todayVN()?' · '+dshort(m.at):''}</span></div>${inThread?'':`<div class="mact"><button data-mkiss="${m.n}">Tạo vấn đề</button></div>`}</div>`;
}
function finHTML(o){const f=T.fin(o);const part=(m,lab)=>{const e=Object.entries(m);return e.length?` · <span class="rt2">${lab}: ${e.map(([k,q])=>(k==='?'?'':esc(k)+' ')+fmt(q)).join(', ')}</span>`:''};
 return `<div class="ost ${o.st==='ok'?'ok':o.st==='pend'?'pend':'bad'}">Status: <b>${f.t}</b>${o.st==='rej'&&o.why?' · NPP từ chối: '+esc(o.why):''}${part(f.ret,'Trả')}${part(f.short,'Giao thiếu')}${o.st==='ok'?` · <span class="${o.keyed?'kd':''}">Key ${keyN(o)}/${o.lines.length}</span>`:''}</div>`}
function keyCell(o,l){const can=isMgr()&&o.st==='ok'&&!o.other;const t=l.k?esc(l.k.slice(11)):'';
 if(l.k)return can?`<button class="kb on" data-key="${o.id}|${esc(l.sku)}|0" title="Bấm để bỏ key">✓ ${t}</button>`:`<span class="kb on">✓ ${t}</span>`;
 return can?`<button class="kb" data-key="${o.id}|${esc(l.sku)}|1">Key</button>`:`<span class="note">${o.st==='ok'?'chưa key':'—'}</span>`}
function ordCard(id,inThread){const o=ST.orders.find(x=>x.id===id);if(!o)return `<div class="oc"><header><div><b>Đơn ${esc(id)}</b><span>Đơn của người khác</span></div></header></div>`;
 const own=isSR()&&o.who===ME.who;let a='';
 if(!o.other){
 if(o.st==='pend'&&isMgr())a=`<button class="btn s p" data-act="appr" data-id="${o.id}">Duyệt</button><button class="btn s" data-act="apprEdit" data-id="${o.id}">Sửa số</button><button class="btn s" data-act="rej" data-id="${o.id}">Từ chối</button>`;
 else if(o.st==='pend'&&own)a=`<button class="btn s" data-act="cancel" data-id="${o.id}">Huỷ đơn</button>`;
 else if((o.st==='blk'||o.st==='rej')&&(own||isMgr()))a=`<button class="btn s p" data-act="fix" data-id="${o.id}">${o.st==='blk'?'Sửa về mức còn lại':'Sửa và gửi lại'}</button>`;
 else if(o.st==='ok'&&isMgr())a=`${o.keyed?'':`<button class="btn s p" data-key="${o.id}|*|1">Key cả đơn</button>`}<button class="btn s" data-act="ret" data-id="${o.id}">Trả · giao thiếu</button>`;}
 return `<div class="oc ${o.st}"><header><div><b>${esc(pn(o.who))} · ${esc(outOf(o)||'—')} · ${o.id}</b><span>${telH(phOf(o))||'<span class="note">chưa có SĐT</span>'} · ${o.at.slice(11)} · ${fmt(orderQty(o))} thùng</span></div>${stTag(o)}</header>
 <table><thead><tr><th>SKU</th><th class="n">SL</th><th class="n">Key</th></tr></thead><tbody>${o.lines.map(l=>`<tr><td><b>${esc(l.sku)}</b>${l.why&&l.why.length?` <span class="why">${l.why.map(w=>w==='chia'?'vượt chia':'kho thiếu').join(', ')}</span>`:''}</td><td class="n">${l.q0&&l.q0!==l.q?`<s class="note">${fmt(l.q0)}</s> `:''}${fmt(l.q)}</td><td class="n">${keyCell(o,l)}</td></tr>`).join('')}</tbody></table>
 ${finHTML(o)}
 ${a||!inThread&&!o.other?`<footer>${a}${inThread||o.other?'':`<button class="btn s rc" data-th="o:${o.id}">${rcTxt('o:'+o.id)}</button>`}</footer>`:''}</div>`}
function issCard(id,inThread){const v=ST.issues.find(x=>x.id===id);if(!v)return'';const can=isMgr()||v.owner===MEID()||v.by===MEID();
 return `<div class="ic2 ${v.st}"><header><div><b>${esc(v.title)}</b><span>Vấn đề ${v.id} · ${esc(v.kind)}${v.rep==='week'?' · lặp hằng tuần':''}</span></div><span class="tag ${v.st==='done'?'t-ok':v.st==='doing'?'t-doing':'t-pend'}">${T.IST[v.st]}</span></header>
 <div class="meta"><span>Phụ trách <b>${esc(idName(v.owner))}</b></span><span>Hạn <b style="color:${late(v)?'var(--r)':'inherit'}">${dueTxt(v.due)}</b></span>${v.oid?`<span>Đơn <button class="ref" data-open="${esc(v.oid)}">${esc(v.oid)}</button></span>`:''}<span>Tạo bởi ${esc(idName(v.by))}</span></div>
 ${v.quote?`<div class="note" style="padding:0 14px 10px;font-style:italic">“${esc(v.quote)}”</div>`:''}
 <footer>${can&&v.st==='open'?`<button class="btn s" data-iss="${v.id}|doing">Nhận xử lý</button>`:''}${can&&v.st!=='done'?`<button class="btn s p" data-iss="${v.id}|done">Đã xong</button>`:''}${can&&v.st==='done'?`<button class="btn s" data-iss="${v.id}|open">Mở lại</button>`:''}${inThread?'':`<button class="btn s rc" data-th="i:${v.id}">${rcTxt('i:'+v.id)}</button>`}</footer></div>`}
function spHTML(){
 const th=UI.th;
 if(th){const[k,id]=th.split(':');const R=ST.msgs.filter(m=>m.th===th);markTh(th);
  return `<div class="thh"><b>${k==='o'?'Đơn '+esc(id):'Vấn đề '+esc(id)}</b><button class="btn s" data-act="thClose" aria-label="Đóng">×</button></div>
  <div class="bdy" id="thb">${k==='o'?ordCard(id,true):issCard(id,true)}${R.map(m=>msgHTML(m,true)).join('')||'<div class="note">Chưa có trả lời. Trao đổi riêng về việc này ở đây để nhóm chính gọn.</div>'}</div>
  <div class="cp"><div class="cpr"><textarea id="thIn" rows="1" maxlength="2000" placeholder="Trả lời…" aria-label="Trả lời">${esc(UI.drafts[th]||'')}</textarea><button class="sendb" data-act="sendTh" aria-label="Gửi trả lời"><svg viewBox="0 0 24 24"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg></button></div></div>`}
 const tab=isSR()?'issues':UI.sp;const P=pending();
 const f=UI.ifl;const IL=myIssues().filter(v=>f==='all'||(f==='open'&&v.st!=='done')||(f==='mine'&&v.owner===MEID()&&v.st!=='done')||(f==='done'&&v.st==='done')).slice().reverse();
 return `<div class="tabs">${isSR()?'':`<button data-sp="queue" class="${tab==='queue'?'on':''}">Chờ duyệt${P.length?`<i>${P.length}</i>`:''}</button>`}<button data-sp="issues" class="${tab==='issues'?'on':''}">Vấn đề</button>${UI.spo?'<button data-act="spClose" aria-label="Đóng" style="flex:none;width:48px">×</button>':''}</div>
 <div class="bdy">${tab==='queue'?(P.length?P.map(o=>ordCard(o.id)).join(''):'<div class="empty">Không có đơn nào chờ duyệt</div>')
 :`<div class="flt">${[['open','Đang mở'],['mine','Tôi phụ trách'],['done','Đã xong'],['all','Tất cả']].map(([k,n])=>`<button class="chip ${f===k?'on':''}" data-ifl="${k}">${n}</button>`).join('')}</div><button class="btn s p" data-act="newIss">+ Tạo vấn đề</button>
 ${IL.map(v=>`<button class="mini" data-th="i:${v.id}"><b>${esc(v.title)}</b><span>${T.IST[v.st]} · ${esc(idName(v.owner))} · hạn ${dueTxt(v.due)}${late(v)?' · trễ':''} · ${repCount('i:'+v.id)} trả lời</span></button>`).join('')||'<div class="empty">Không có vấn đề nào</div>'}`}</div>`;
}
let ISF={};
function issueForm(pre={}){
 const v=ISF={title:pre.title||'',kind:pre.kind||'Giao hàng',owner:pre.owner||'npp',due:pre.due??todayVN(),rep:'once',oid:pre.oid||'',quote:pre.quote||'',cv:pre.cv||UI.cv};
 const d0=new Date(Date.now()+7*36e5),add=n=>new Date(d0.getTime()+n*864e5).toISOString().slice(0,10);const sat=add((6-d0.getUTCDay()+7)%7);
 const dues=[[todayVN(),'Hôm nay'],[add(1),'Mai'],[sat,'Thứ 7'],['','Không hạn']];
 const ords=ST.orders.filter(o=>canSee(o)).slice(-12).reverse();
 modal('iss','Tạo vấn đề',`<div class="frm">${v.quote?`<div class="calc" style="font-style:italic">“${esc(v.quote)}”</div>`:''}
 <label for="iT">Vấn đề cần xử lý</label><input type="text" id="iT" maxlength="200" value="${esc(v.title)}" placeholder="VD: Đơn Sáu Hảo giao thiếu 2 thùng LMC">
 <label>Loại</label><div class="seg2">${T.KINDS.map(k=>`<button data-isk="${esc(k)}" class="${k===v.kind?'on':''}">${esc(k)}</button>`).join('')}</div>
 <label for="iC">Đăng vào nhóm</label><select id="iC">${myConvs().map(c=>`<option value="${c.id}" ${c.id===v.cv?'selected':''}>${esc(c.n)}</option>`).join('')}</select>
 <label for="iO">Người phụ trách</label><select id="iO">${OWNERS(v.cv).map(o=>`<option value="${esc(o)}" ${o===v.owner?'selected':''}>${esc(idName(o))}</option>`).join('')}</select>
 <label>Hạn</label><div class="seg2">${dues.map(([d,n])=>`<button data-isd="${d}" class="${d===v.due?'on':''}">${n}</button>`).join('')}</div>
 <label>Kiểu</label><div class="seg2"><button data-isr="once" class="on">Một lần</button><button data-isr="week">Lặp hằng tuần</button></div>
 <label for="iD">Gắn với đơn (không bắt buộc)</label><select id="iD"><option value="">Không gắn</option>${ords.map(o=>`<option value="${o.id}" ${o.id===v.oid?'selected':''}>${o.id} · ${esc(pn(o.who))} · ${fmt(orderQty(o))} thùng</option>`).join('')}</select></div>`,
 `<button class="btn" data-act="mclose">Thôi</button><button class="btn p" data-act="mkIss">Tạo và đăng vào nhóm</button>`);
 setTimeout(()=>$('#iT')?.focus(),60);
}
async function sendMsg(){const t=$('#msgIn');const x=t.value.trim();if(!x)return;if(!isQL()&&SCMD.test(x)){smartOpen(x);return}const cv=UI.cv;UI.drafts[cv]='';t.value='';$('#pm')?.classList.remove('on');const r=await act('msg',{cv,txt:x});if(!r){UI.drafts[cv]=x;render()}$('#msgIn')?.focus()}
async function sendTh(){const t=$('#thIn');const x=t.value.trim();if(!x)return;const th=UI.th;UI.drafts[th]='';t.value='';const r=await act('reply',{th,txt:x});if(!r){UI.drafts[th]=x;render()}$('#thIn')?.focus()}

/* ---------- /lên đơn: gõ tắt trong chat ---------- */
let SM=window.SMART;if(!SM){const x=document.createElement('script');x.src='smart.js?v='+Date.now();x.onload=()=>{SM=window.SMART;try{render()}catch(_){}};document.head.append(x)}const SCMD=/^\/\s*(l[eê]n\s*đ[oơ]n|len\s*don|ld)(\s|$)/i;
const SFULL='/lên đơn ';
const smWho=()=>isSR()?ME.who:null;
function smBest(g){const nm=SM.norm(g.outlet);if(!nm)return{c:[],pick:null};const pk=(UI.smPick||{})[nm];const c=SM.outlets(g.outlet,OUTS,smWho(),6);
 const pick=pk&&outById[pk]?pk:c.length&&(SM.norm(c[0][1])===nm||c.length===1)?c[0][0]:null;return{c,pick}}
function smartUI(){if(!SM)return;const i=$('#msgIn'),g=$('#gh'),p=$('#smp');if(!i||!g||!p)return;const v=i.value;let ghost='',chips='',prev='';
 if(isQL()||!v.startsWith('/')){g.innerHTML='';p.innerHTML='';p.classList.remove('on');return}
 if(!SCMD.test(v)){const n=SM.norm(v.slice(1));if('len don'.startsWith(n)||'ld'.startsWith(n)){ghost=v.length<SFULL.length?SFULL.slice(v.length).trimEnd()+' [tên outlet] [số thùng] [SKU]':'';chips=`<button data-smc="1">/lên đơn</button><span class="note">Tab để chọn</span>`}}
 else{const body=v.replace(SCMD,'');const sp=/\s$/.test(v);const G=SM.parse(body);const L=G[G.length-1];
  if(!body.trim())ghost=(sp?'':' ')+'[tên outlet] [số thùng] [SKU] …';
  else if(!L||!L.lines.length){ghost=sp?'[số thùng] [SKU]':'';const b=L?smBest(L):{c:[]};chips=b.c.map(o=>`<button data-smo="${esc(o[0])}"><b>${esc(o[1])}</b> <small>${esc(o[2])}${o[3]&&o[3]===smWho()?' · tuyến mình':''}</small></button>`).join('')||(L&&L.outlet?'<span class="note">Không thấy outlet trong danh sách · vẫn lên được, NPP sẽ thấy tên bạn gõ</span>':'')}
  else{const ln=L.lines[L.lines.length-1];const w=ln.words.trim();
   if(!w){ghost=(sp?'':' ')+'[SKU] (ken lùn, tiger bạc, lmc…)';chips=SM.skus('').map(k=>`<button data-sms="${k}"><b>${k}</b> <small>${esc(SM.LABEL[k])}</small></button>`).join('')}
   else{ghost=sp?'[số thùng] [SKU] … · Enter để xem đơn':'';const ks=SM.skus(w);chips=ks.map(k=>`<button data-sms="${k}"><b>${k}</b> <small>${esc(SM.LABEL[k])}</small></button>`).join('')}}
  prev=G.filter(x=>x.lines.length).map(x=>{const b=smBest(x);const nm=b.pick?outName(b.pick):(x.name||x.outlet);return `<span class="pv"><b>${esc(nm||'chưa có outlet')}</b>${x.lines.map(l=>l.sku?` ${fmt(l.q)} ${l.sku}${l.guess.length?'<i title="đoán">?</i>':''}`:` <s>${fmt(l.q)} ?</s>`).join(',')}</span>`}).join('')}
 g.innerHTML=esc(v)+(ghost?`<i>${esc(ghost)}</i>`:'');
 p.innerHTML=(prev?`<div class="pvr">${prev}</div>`:'')+(chips?`<div class="chs">${chips}</div>`:'');p.classList.toggle('on',!!(prev||chips))}
function smSet(v){const i=$('#msgIn');i.value=v;UI.drafts[UI.cv]=v;i.focus();i.setSelectionRange(v.length,v.length);i.style.height='auto';i.style.height=Math.min(140,i.scrollHeight)+'px';smartUI()}
function smPickOut(code){const i=$('#msgIn');const v=i.value;const o=outById[code];if(!o)return;UI.smPick=UI.smPick||{};UI.smPick[SM.norm(o[1])]=code;
 const k=v.lastIndexOf('\n');const head=k>=0?v.slice(0,k+1):'';let line=k>=0?v.slice(k+1):v;let pre='';
 if(k<0){const m=line.match(SCMD);pre=line.slice(0,m.index+m[0].length).trimEnd()+' ';line=line.slice(pre.length)}
 const num=(line.match(/^\s*\d+\s*[.)]\s*/)||[''])[0];smSet(head+pre+num+o[1]+' ')}
function smPickSku(code){const v=$('#msgIn').value;const re=/(^|\s)(\d+)\s*(th|t|thùng|thung)?(?=\s|$)/gi;let m,last=null;
 while((m=re.exec(v))){const after=v.slice(m.index+m[0].length).trimStart();const before=SM.norm(v.slice(0,m.index)).split(' ').pop()||'';
  if(/^(ml|cl|k)\b/i.test(after))continue;if(!m[3]&&['25','33','250','330','355'].includes(m[2])&&(SM.ALIAS[before]||SM.CODE[before]||before==='ru'))continue;last=m}
 smSet(last?v.slice(0,last.index+last[0].length)+' '+code+' ':v.trimEnd()+' '+code+' ')}
let SMD=null;
function smartOpen(x){if(!SM){toast('Đang tải bộ hiểu đơn, thử lại sau 1 giây');return}const G=SM.parse(x.replace(SCMD,''));if(!G.length){toast('Gõ: /lên đơn [tên outlet] [số thùng] [SKU]');return}
 SMD=G.map(g=>{const b=smBest(g);const o=b.pick?outById[b.pick]:null;const ls={};const miss=[];let gs=[];
  for(const l of g.lines){if(!l.sku){miss.push(`${fmt(l.q)} “${l.words.trim()}”: ${l.miss}`);continue}ls[l.sku]=(ls[l.sku]||0)+l.q;if(l.guess.length)gs.push(`${l.sku} (hiểu là ${l.guess.join(', ')})`)}
  const who=isSR()?ME.who:(o&&o[3])||'';return{rid:'sm'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),raw:g.raw.trim(),name:g.name||g.outlet,c:b.c,out:b.pick||'',who,ph:b.pick?(ST.phones||{})[b.pick]||'':'',ls,miss,gs}});
 smartModal()}
function smartModal(){const okN=SMD.filter(g=>Object.keys(g.ls).length).length;
 const body=SMD.map((g,i)=>{const P=PK()[g.who];const ck=g.who?check(g.who,g.ls):{lines:Object.entries(g.ls).map(([sku,q])=>({sku,q,why:[]}))};
  const oo=g.c.filter(o=>o[0]!==g.out);
  return `<div class="smc" data-i="${i}"><div class="smh"><label>Outlet<select data-smf="out">${g.out?`<option value="${esc(g.out)}">${esc(outName(g.out))} · ${esc(g.out)}</option>`:''}${oo.map(o=>`<option value="${esc(o[0])}">${esc(o[1])} · ${esc(o[2])}</option>`).join('')}<option value="" ${g.out?'':'selected'}>${g.name?'Outlet mới: '+esc(g.name):'Chưa chọn outlet'}</option></select></label>
  ${isSR()?'':`<label>Người bán<select data-smf="who"><option value="">Chọn SR</option>${SRS().map(p=>`<option value="${esc(p.k)}" ${p.k===g.who?'selected':''}>${esc(p.n)}</option>`).join('')}</select></label>`}
  <label>SĐT outlet<input type="tel" data-smf="ph" value="${esc(g.ph)}" placeholder="không bắt buộc" maxlength="15"></label></div>
  <table><thead><tr><th>SKU</th><th class="n">SL</th>${g.who?'<th class="n">Chia còn</th><th class="n">Kho còn</th>':''}<th></th></tr></thead><tbody>${ck.lines.map(l=>`<tr><td><select data-smk="${esc(l.sku)}">${SKUS().map(s=>`<option ${s.k===l.sku?'selected':''}>${esc(s.k)}</option>`).join('')}</select></td><td class="n"><input type="number" min="0" data-smq="${esc(l.sku)}" value="${l.q}" style="width:80px;text-align:right"></td>${g.who?`<td class="n">${isFree(l.sku)?'tự do':fmt(l.cc)}</td><td class="n">${fmt(l.kc)}</td>`:''}<td>${!g.who?'':l.why.length?`<span class="tag t-blk">${l.why.map(w=>w==='chia'?'Vượt chia':'Kho thiếu').join(' + ')}</span>`:'<span class="tag t-ok">Đủ</span>'}</td></tr>`).join('')||'<tr><td colspan="5" class="note">Chưa hiểu được SKU nào</td></tr>'}</tbody></table>
  ${g.gs.length?`<div class="note" style="color:var(--a)">Em đoán: ${esc(g.gs.join(' · '))}. Kiểm lại SKU.</div>`:''}${g.miss.length?`<div class="note" style="color:var(--r)">Bỏ qua: ${esc(g.miss.join(' · '))}</div>`:''}
  <div class="note">Tin gốc: “${esc(g.raw)}”</div></div>`}).join('');
 modal('ok',`Xem lại ${SMD.length>1?SMD.length+' đơn':'đơn'} trước khi gửi`,`<div class="smm">${body}</div>`,`<button class="btn" data-act="mclose">Sửa tiếp</button><button class="btn p" data-act="smSend" ${okN?'':'disabled'}>Gửi ${okN>1?okN+' đơn':'đơn'} cho NPP</button>`)}
async function smartSend(){const todo=SMD.filter(g=>Object.keys(g.ls).length);
 for(const g of todo){if(!g.who){toast('Chọn người bán cho '+(g.out?outName(g.out):g.name||'đơn'));return}if(!g.out&&!g.name&&PK()[g.who]?.g.startsWith('Team')){toast('Chọn outlet');return}}
 const ids=[];for(const g of todo){const r=await act('place',{who:g.who,out:g.out,on:g.out?'':g.name,ph:g.ph,lines:g.ls,note:g.raw,via:'cmd',rid:g.rid});if(!r){smartModal();return}ids.push(r.id);g.ls={}}
 UI.drafts[UI.cv]='';closeAll();const i=$('#msgIn');if(i){i.value='';smartUI()}render();
 const bad=ids.map(id=>ST.orders.find(o=>o.id===id)).filter(o=>o&&o.st==='blk');
 toast(`Đã gửi ${ids.length} đơn${bad.length?` · ${bad.length} đơn bị chặn (vượt chia hoặc kho thiếu)`:''}`)}
document.addEventListener('change',e=>{const t=e.target;if(!SMD||!t.closest('.smc'))return;const g=SMD[+t.closest('.smc').dataset.i];const f=t.dataset.smf;
 if(f==='out'){g.out=t.value;if(t.value){if(!isSR()&&outById[t.value][3])g.who=outById[t.value][3];g.ph=(ST.phones||{})[t.value]||g.ph}smartModal()}
 else if(f==='who'){g.who=t.value;smartModal()}
 else if(t.dataset.smk){const o=t.dataset.smk,n=t.value;const q=g.ls[o];delete g.ls[o];g.ls[n]=(g.ls[n]||0)+q;smartModal()}});
document.addEventListener('input',e=>{const t=e.target;if(!SMD||!t.closest||!t.closest('.smc'))return;const g=SMD[+t.closest('.smc').dataset.i];
 if(t.dataset.smf==='ph')g.ph=t.value.trim();else if(t.dataset.smq){const q=Math.max(0,Math.floor(+t.value||0));if(q)g.ls[t.dataset.smq]=q;else delete g.ls[t.dataset.smq]}});

/* ---------- lên đơn ---------- */
function vOrder(){
 const c=UI.cart;const P=PK()[c.who]||SRS()[0];c.who=P.k;const needOut=P.g.startsWith('Team');
 const q=(UI.oq||'').toLowerCase();const mine=OUTS.filter(o=>o[3]===c.who);
 const list=(q?OUTS.filter(o=>(o[0]+' '+o[1]+' '+o[2]).toLowerCase().includes(q)):(mine.length?mine:OUTS)).slice(0,60);
 $('#main').innerHTML=`<div class="ord">
 <section class="card"><h3>Khách hàng</h3><div class="bd">
  ${isSR()?`<div class="note">Người bán</div><b>${esc(P.n)}</b>`:`<label class="note" for="whoSel">Người bán (NPP, SS lên đơn hộ)</label><select id="whoSel" style="width:100%">${GROUPS.map(g=>`<optgroup label="${g}">${PEOPLE().filter(p=>p.g===g).map(p=>`<option value="${esc(p.k)}" ${p.k===c.who?'selected':''}>${esc(p.n)}</option>`).join('')}</optgroup>`).join('')}</select>`}
  ${needOut?`<input type="search" id="oq" placeholder="Tìm outlet: tên, mã, xã" value="${esc(UI.oq||'')}" style="width:100%;margin-top:12px" aria-label="Tìm outlet">
  ${c.out?`<div class="selo"><span class="note">Outlet đã chọn</span><b>${esc(outName(c.out))}</b><span class="note">${esc(c.out)} · ${esc(outById[c.out]?.[2]||'')}</span></div>`:''}
  <div class="olist">${list.map(o=>`<button class="oi ${o[0]===c.out?'on':''}" data-out="${esc(o[0])}"><b>${esc(o[1])}</b><span>${esc(o[0])} · ${esc(o[2])}${o[3]===c.who?' · <span class="mine">tuyến mình</span>':''}</span></button>`).join('')||'<div class="empty">Không thấy outlet nào</div>'}</div>
  <div class="note" style="margin-top:8px">${q?'':mine.length?`${mine.length} outlet trong tuyến · gõ để tìm outlet khác`:'Gõ tên, mã hoặc xã để tìm trong '+fmt(OUTS.length)+' outlet NPP TG3'}</div>`
  :`<div class="selo"><b>Đơn lấy hàng của ${P.g==='SubD'?'SubD':'khách sỉ'}</b><span class="note">NPP nhập hộ, vẫn kiểm số chia và tồn kho</span></div>`}
 </div></section>
 <section class="card"><h3>Chọn SKU <span class="note" style="font-weight:400">thùng · số chia của ${esc(P.n)} và tồn kho NPP, đã trừ đơn đang chờ duyệt</span></h3><div class="skus">${SKUS().map(s=>skuRow(s)).join('')}</div></section>
 <aside class="card sum" id="sum"></aside></div>`;
 renderSum();
}
function skuRow(s){
 const c=UI.cart;const A=agg();const q=+c.q[s.k]||0;const free=isFree(s.k);
 const cc=A.con(c.who,s.k),kc=A.kho[s.k].con;const eC=!free&&q>cc,eK=q>kc;const st=q>0?(eC||eK?'err':'ok'):'';
 let msg='';if(q>0){const m=[];if(eC)m.push(`Vượt số chia ${fmt(q-cc)} thùng`);if(eK)m.push(`Kho thiếu ${fmt(q-kc)} thùng`);msg=m.length?`<div class="msg e">${m.join(' · ')} → đơn sẽ bị chặn</div>`:`<div class="msg o">✓ Đủ số chia và tồn kho</div>`}
 return `<div class="sku ${st}" id="r-${esc(s.k)}"><div class="nm"><b>${esc(s.k)}</b> <span>${esc(s.n)} · ${esc(s.g)}</span></div>
 <div class="cnt"><span class="cn ${free?'free':''} ${eC?'bad':''}"><small>${free?'Tự do':'Chia còn'}</small><b class="num">${free?'không giới hạn':fmt(cc)}</b></span><span class="cn ${eK?'bad':''}"><small>Kho còn${A.kho[s.k].giu?' · giữ '+fmt(A.kho[s.k].giu):''}</small><b class="num">${fmt(kc)}</b></span></div>
 <div class="step"><button data-dq="${esc(s.k)}" data-d="-1" aria-label="Bớt ${esc(s.k)}">−</button><input id="q-${esc(s.k)}" data-q="${esc(s.k)}" inputmode="numeric" value="${q||''}" placeholder="0" aria-label="Số thùng ${esc(s.k)}"><button data-dq="${esc(s.k)}" data-d="1" aria-label="Thêm ${esc(s.k)}">+</button></div>${msg}</div>`;
}
function renderSum(){
 const c=UI.cart;const ck=check(c.who,c.q);const P=PK()[c.who];const needOut=P.g.startsWith('Team');
 const tot=ck.lines.reduce((a,l)=>a+l.q,0);const bad=ck.lines.filter(l=>l.why.length);const ready=ck.lines.length&&(!needOut||c.out);
 let v;if(!ck.lines.length)v=`<div class="verd i">Chưa có SKU nào. Bấm + hoặc gõ số thùng.</div>`;
 else if(bad.length)v=`<div class="verd e">${bad.length} SKU không đủ. Gửi lúc này đơn sẽ bị chặn và hiện ngay trong nhóm chat.</div>`;
 else v=`<div class="verd o">Đủ số chia và tồn kho. Gửi là vào nhóm chat cho NPP duyệt, số được giữ ngay.</div>`;
 $('#sum').innerHTML=`<h3>Tóm tắt đơn</h3><div class="bd"><div class="note">${esc(P.n)}${needOut&&c.out?' → '+esc(outName(c.out)):''}</div>
 <div class="big num" style="margin-top:8px">${fmt(tot)} <span style="font-size:16px;font-weight:500;color:var(--mu)">thùng</span></div>
 <ul>${ck.lines.map(l=>`<li><span>${esc(l.sku)}</span><b class="num" style="color:${l.why.length?'var(--r)':'inherit'}">${fmt(l.q)}</b></li>`).join('')}</ul>${v}
 <label class="note" for="oNote">Lời nhắn cho NPP</label><input type="text" id="oNote" maxlength="300" placeholder="VD: giao trước 11h" value="${esc(c.note||'')}" style="width:100%;margin-bottom:10px">
 ${needOut&&!c.out?`<div class="note" style="margin-bottom:8px">Chọn outlet trước khi gửi</div>`:''}
 <button class="btn ${bad.length?'d':'p'}" data-act="send" ${ready?'':'disabled'}>${bad.length?'Gửi đơn (sẽ bị chặn)':'Gửi đơn cho NPP'}</button>
 ${ck.lines.length?`<button class="btn" data-act="clear" style="margin-top:8px">Xoá đơn đang soạn</button>`:''}</div>`;
}
function setQ(sku,q){q=Math.max(0,Math.floor(+q||0));const c=UI.cart;if(q)c.q[sku]=q;else delete c.q[sku];
 const row=document.getElementById('r-'+sku);const s=SKUS().find(x=>x.k===sku);const foc=document.activeElement&&document.activeElement.id==='q-'+sku;
 const tmp=document.createElement('div');tmp.innerHTML=skuRow(s);const nr=tmp.firstElementChild;
 if(foc){row.className=nr.className;row.querySelector('.cnt').replaceWith(nr.querySelector('.cnt'));row.querySelector('.msg')?.remove();const m=nr.querySelector('.msg');if(m)row.append(m)}else row.replaceWith(nr);
 renderSum();saveUI()}
async function send(){
 const c=UI.cart;const P=PK()[c.who];const r=await act('place',{who:c.who,out:c.out,lines:c.q,note:c.note||''});if(!r)return;
 const o=ST.orders.find(x=>x.id===r.id);UI.cart={who:c.who,out:null,q:{}};UI.cv=convOf(c.who);UI.mob=true;UI.th=null;render();
 if(!o)return;
 if(o.st==='pend')modal('ok',`Đơn ${o.id} đã gửi NPP`,`<p>${fmt(orderQty(o))} thùng · ${esc(P.n)}${o.out?' → '+esc(outName(o.out)):''}</p><p class="note">Số chia và tồn kho đã được giữ cho đơn này. NPP duyệt xong mới cộng vào số xuất; nếu NPP từ chối, số được trả lại.</p>`,`<button class="btn" data-act="mclose">Lên đơn tiếp</button><button class="btn p" data-go="trao-doi">Xem trong nhóm chat</button>`);
 else modal('blk',`Đơn ${o.id} không thực hiện được`,`<p class="note">Đơn đã hiện trong nhóm ${esc(T.CONVS.find(x=>x.id===convOf(o.who)).n)} để NPP và SS thấy ngay.</p><div class="scroll"><table><thead><tr><th>SKU</th><th class="n">Đặt</th><th class="n">Chia còn</th><th class="n">Kho còn</th><th>Lý do</th></tr></thead><tbody>${o.lines.map(l=>`<tr><td><b>${esc(l.sku)}</b></td><td class="n">${fmt(l.q)}</td><td class="n">${isFree(l.sku)?'tự do':fmt(l.cc)}</td><td class="n">${fmt(l.kc)}</td><td>${l.why.length?`<span class="tag t-blk">${l.why.map(w=>w==='chia'?'Vượt số chia':'Kho thiếu').join(' + ')}</span>`:'<span class="tag t-ok">Đủ</span>'}</td></tr>`).join('')}</tbody></table></div>`,
  `<button class="btn" data-act="mclose">Để sau</button><button class="btn p" data-act="fix" data-id="${o.id}">Sửa về mức còn lại</button>`);
}
function fixOrder(id){const o=ST.orders.find(x=>x.id===id);if(!o)return;const ck=check(o.who,Object.fromEntries(o.lines.map(l=>[l.sku,l.q0||l.q])));
 const q={};for(const l of ck.lines){const m=Math.min(l.q,l.max);if(m>0)q[l.sku]=m}
 UI.cart={who:o.who,out:o.out,q};UI.view='len-don';closeAll();render();
 toast(Object.keys(q).length?'Đã đưa đơn về mức còn lại · kiểm rồi bấm Gửi':'Không còn số nào để giao cho các SKU này');}

/* ---------- đơn hàng ---------- */
const ST_F=[['all','Tất cả'],['pend','Chờ duyệt'],['ok','Đã duyệt'],['nokey','Chưa key'],['rej','Từ chối'],['blk','Bị chặn'],['cancel','Đã huỷ'],['ret','Có trả hàng'],['short','Giao thiếu']];
const stMatch=(o,k)=>k==='all'||(k==='ret'?orderRet(o)>0:k==='bad'?(o.st==='blk'||o.st==='rej'):k==='nokey'?(o.st==='ok'&&!o.keyed):k==='short'?Object.keys(T.fin(o).short).length>0:o.st===k);
function filtOrders(){const f=UI.of;const q=f.q.toLowerCase();
 return ST.orders.filter(o=>canSee(o)&&(f.who==='all'||o.who===f.who)&&(f.d==='all'||o.at.startsWith(f.d))&&stMatch(o,f.st)&&
  (!q||(o.id+' '+pn(o.who)+' '+outOf(o)+' '+(o.out||'')+' '+phOf(o)+' '+o.lines.map(l=>l.sku).join(' ')).toLowerCase().includes(q))).sort((a,b)=>b.at.localeCompare(a.at)||b.id.localeCompare(a.id))}
function vOrders(){
 const f=UI.of;const mine=ST.orders.filter(canSee);const td=mine.filter(o=>o.at.startsWith(todayVN()));const L=filtOrders();const P=pending();
 const days=[...new Set(mine.map(o=>o.at.slice(0,10)))].sort().slice(-6);
 $('#main').innerHTML=`<div class="kp">
 <button class="kpi a" data-kf="st:pend"><small>Chờ NPP duyệt</small><b class="num">${P.length}</b></button>
 <button class="kpi g" data-kf="d:${todayVN()}"><small>Đã duyệt hôm nay · thùng</small><b class="num">${fmt(td.filter(o=>o.st==='ok').reduce((a,o)=>a+orderQty(o),0))}</b></button>
 <button class="kpi r" data-kf="st:bad"><small>Bị chặn · từ chối</small><b class="num">${mine.filter(o=>o.st==='blk'||o.st==='rej').length}</b></button>
 <button class="kpi" data-kf="st:nokey"><small>Đã duyệt, chưa key</small><b class="num">${mine.filter(o=>o.st==='ok'&&!o.keyed).length}</b></button>
 <button class="kpi" data-kf="st:ret"><small>Thùng trả · giao thiếu</small><b class="num">${fmt(mine.reduce((a,o)=>a+(o.st==='ok'?orderRet(o):0),0))}</b></button></div>
 ${isMgr()&&P.length?`<h3 style="margin:4px 0 10px;font-size:16px">Đơn chờ duyệt</h3><div class="queue">${P.map(o=>ordCard(o.id)).join('')}</div>`:''}
 <div class="row" style="margin-bottom:12px">${ST_F.map(([k,n])=>`<button class="chip ${f.st===k?'on':''}" data-of="st:${k}">${n} <b>${mine.filter(o=>stMatch(o,k)).length}</b></button>`).join('')}</div>
 <div class="row" style="margin-bottom:14px">${[['all','Cả tuần'],...days.map(d=>[d,d===todayVN()?'Hôm nay':dshort(d)])].map(([k,n])=>`<button class="chip ${f.d===k?'on':''}" data-of="d:${k}">${n}</button>`).join('')}
 ${isSR()?'':`<select id="ofWho" aria-label="Lọc người bán"><option value="all">Mọi người bán</option>${PEOPLE().map(p=>`<option value="${esc(p.k)}" ${f.who===p.k?'selected':''}>${esc(p.n)}</option>`).join('')}</select>`}
 <input type="search" id="ofQ" placeholder="Tìm mã đơn, outlet, SKU" value="${esc(f.q)}" aria-label="Tìm đơn" style="flex:1;min-width:180px">
 <button class="btn s" data-act="dlOrders">Tải Excel (CSV)</button></div>
 <div class="card scroll"><table class="stack"><thead><tr><th>Mã đơn</th><th>Lúc</th><th>Người bán</th><th>Outlet</th><th>SĐT</th><th>SKU</th><th class="n">Thùng</th><th class="n">Key</th><th>Trạng thái</th><th>Status</th></tr></thead><tbody>
 ${L.slice(0,300).map(o=>`<tr class="click" data-open="${o.id}"><td data-l="Mã đơn"><b>${o.id}</b></td><td data-l="Lúc" class="num" style="white-space:nowrap">${dshort(o.at)} ${o.at.slice(11)}</td><td data-l="Người bán">${esc(pn(o.who))}</td><td data-l="Outlet">${outOf(o)?esc(outOf(o))+(o.out?'':' <span class="note">(mới)</span>'):'<span class="note">—</span>'}</td><td data-l="SĐT">${telH(phOf(o))||'<span class="note">—</span>'}</td><td data-l="SKU">${o.lines.map(l=>esc(l.sku)+' '+fmt(l.q)).join(', ')}</td><td class="n" data-l="Thùng">${fmt(orderQty(o))}</td><td class="n" data-l="Key">${o.st!=='ok'?'<span class="note">—</span>':o.keyed?'<span class="tag t-ok">✓ Đủ</span>':`<span class="tag t-pend">${keyN(o)}/${o.lines.length}</span>`}</td><td data-l="Trạng thái">${stTag(o)}</td><td data-l="Status">${(()=>{const f=T.fin(o);const x=(m,l)=>Object.keys(m).length?` · ${l} ${Object.entries(m).map(([k,q])=>(k==='?'?'':k+' ')+fmt(q)).join(', ')}`:'';return esc(f.t+x(f.ret,'Trả')+x(f.short,'Thiếu'))})()}</td></tr>`).join('')||`<tr><td colspan="10"><div class="empty">Chưa có đơn nào${f.st!=='all'||f.d!=='all'||f.q?' khớp bộ lọc':''}</div></td></tr>`}
 </tbody></table>${L.length>300?`<div class="note" style="padding:10px 14px">Đang hiện 300/${L.length} đơn. Tải CSV để xem đủ.</div>`:''}</div>`;
}
function openOrder(id,mode){const o=ST.orders.find(x=>x.id===id);if(!o||o.other){toast('Đơn của người khác');return}const P=PK()[o.who];const own=!isSR()||o.who===ME.who;const R=ST.msgs.filter(m=>m.th==='o:'+id);
 const ret=mode==='ret',ed=mode==='edit';
 drawer(`Đơn ${o.id}<small>${esc(P.n)} · ${dshort(o.at)} ${o.at.slice(11)}${outOf(o)?' · '+esc(outOf(o)):''}${phOf(o)?' · '+telH(phOf(o)):''}</small>`,
 `<div class="row" style="margin-bottom:12px">${stTag(o)}</div>${finHTML(o)}
 <div class="scroll"><table><thead><tr><th>SKU</th><th class="n">Thùng</th><th class="n">Chia còn lúc gửi</th><th class="n">Kho còn lúc gửi</th><th class="n">Đã trả</th><th class="n">Key</th>${ret?'<th class="n">Trả thêm</th>':''}${ed?'<th class="n">Duyệt</th>':''}</tr></thead><tbody>
 ${o.lines.map(l=>`<tr><td><b>${esc(l.sku)}</b>${l.why&&l.why.length?` <span class="tag t-blk">${l.why.map(w=>w==='chia'?'Vượt chia':'Kho thiếu').join(' + ')}</span>`:''}</td><td class="n">${l.q0&&l.q0!==l.q?`<s class="note">${fmt(l.q0)}</s> `:''}${fmt(l.q)}</td><td class="n">${isFree(l.sku)?'tự do':fmt(l.cc)}</td><td class="n">${fmt(l.kc)}</td><td class="n">${fmt(l.r||0)}</td><td class="n">${keyCell(o,l)}</td>${ret?`<td class="n"><input type="number" min="0" max="${l.q-(l.r||0)}" data-ret="${esc(l.sku)}" placeholder="0" style="width:84px;text-align:right" aria-label="Trả ${esc(l.sku)}"></td>`:''}${ed?`<td class="n"><input type="number" min="0" max="${l.q}" data-ed="${esc(l.sku)}" value="${l.q}" style="width:84px;text-align:right" aria-label="Duyệt ${esc(l.sku)}"></td>`:''}</tr>`).join('')}</tbody></table></div>
 ${ret?`<div class="frm"><label for="retWhy">Lý do trả</label><select id="retWhy"><option>Outlet trả lại</option><option>Giao thiếu, chưa giao đủ</option><option>Sai SKU</option><option>Khác</option></select><p class="note">Chỉ ghi khi NPP đã nhận lại hàng nguyên vẹn. Trả hàng cộng lại số chia của ${esc(P.n)} và cộng lại tồn kho NPP. Hàng móp, bể ghi bằng Kiểm kê.</p></div>`:''}
 ${ed?`<div class="frm"><label for="edWhy">Lý do sửa (gửi vào nhóm)</label><input type="text" id="edWhy" maxlength="300" placeholder="VD: kho L35 giữ cho đơn tiệc"><p class="note">Chỉ giảm được, không tăng quá số SR đặt. Phần giảm được trả lại số chia của SR.</p></div>`:''}
 ${o.st==='rej'&&o.why?`<p style="color:var(--r)">Lý do từ chối: ${esc(o.why)}</p>`:''}
 ${R.length?`<h3 style="font-size:15px;margin:18px 0 8px">Trao đổi về đơn này</h3><div style="display:flex;flex-direction:column;gap:8px">${R.map(m=>msgHTML(m,true)).join('')}</div>`:''}
 <h3 style="font-size:15px;margin:18px 0 6px">Lịch sử</h3><div class="log">${o.log.map(([t,x])=>`<div><span class="note num">${dshort(t)} ${esc(t.slice(11))}</span> · ${esc(x)}</div>`).join('')}</div>`,
 ret?`<button class="btn" data-open="${o.id}">Huỷ</button><button class="btn p" data-act="doRet" data-id="${o.id}">Xác nhận trả hàng</button>`
 :ed?`<button class="btn" data-open="${o.id}">Huỷ</button><button class="btn p" data-act="doEdit" data-id="${o.id}">Duyệt với số này</button>`
 :[`<button class="btn" data-act="toTh" data-id="${o.id}">Nhắn về đơn này</button>`,
  o.st==='ok'&&isMgr()?`<button class="btn" data-act="ret" data-id="${o.id}">Trả hàng</button>`:'',
  o.st==='pend'&&isMgr()?`<button class="btn" data-act="rej" data-id="${o.id}">Từ chối</button><button class="btn" data-act="apprEdit" data-id="${o.id}">Sửa số</button><button class="btn p" data-act="appr" data-id="${o.id}">Duyệt</button>`:'',
  o.st==='pend'&&isSR()&&o.who===ME.who?`<button class="btn" data-act="cancel" data-id="${o.id}">Huỷ đơn</button>`:'',
  (o.st==='blk'||o.st==='rej')&&own?`<button class="btn p" data-act="fix" data-id="${o.id}">Sửa và gửi lại</button>`:''].join(''));
}

/* ---------- số chia & tồn ---------- */
function vMatrix(){
 const A=agg();const mv=UI.mv;const ppl=visPeople().filter(p=>isSR()||UI.mg==='all'||p.g===UI.mg);
 const val=(w,s)=>mv==='con'?A.con(w,s):mv==='xuat'?A.xuat[w][s]-A.tra[w][s]:mv==='giu'?A.giu[w][s]:A.chia[w][s];
 const cell=(w,s)=>{const v=val(w,s);const ch=A.chia[w][s];let cls='';
  if(mv==='con'&&!isFree(s)){if(v<0)cls='neg';else if(ch>0&&v<ch*.1)cls='low'}if(isFree(s)&&mv==='con')cls='fr';
  const sv=isFree(s)&&mv==='con'?A.xuat[w][s]-A.tra[w][s]:v;
  return `<td class="c ${cls}"><button data-cell="${esc(w)}|${esc(s)}" title="${esc(pn(w))} · ${esc(s)}">${sv===0?'<span class="note">·</span>':fmt(sv)}</button></td>`};
 const groups=GROUPS.filter(g=>ppl.some(p=>p.g===g));
 const need=s=>PEOPLE().reduce((a,p)=>a+Math.max(0,A.con(p.k,s)),0);
 $('#main').innerHTML=`<div class="row" style="margin-bottom:12px;justify-content:space-between">
 <div class="seg" role="group" aria-label="Hiện số">${[['con','Còn lại'],['giu','Đang giữ'],['xuat','Đã xuất'],['chia','Số chia']].map(([k,n])=>`<button data-mv="${k}" class="${mv===k?'on':''}">${n}</button>`).join('')}</div>
 ${isSR()?'':`<div class="row">${[['all','Tất cả'],...GROUPS.map(g=>[g,g])].map(([k,n])=>`<button class="chip ${UI.mg===k?'on':''}" data-mg="${k}">${n}</button>`).join('')}</div>`}
 <button class="btn s" data-act="dlMatrix">Tải Excel (CSV)</button></div>
 <div class="card scroll"><table class="mx"><thead><tr><th>Người bán</th>${SKUS().map(s=>`<th class="n" title="${esc(s.n)}">${esc(s.k)}${isFree(s.k)?'<br><span style="font-weight:400">tự do</span>':''}</th>`).join('')}</tr></thead><tbody>
 ${groups.map(g=>`<tr class="grp"><td colspan="${SKUS().length+1}">${g}</td></tr>`+ppl.filter(p=>p.g===g).map(p=>`<tr><td style="white-space:nowrap">${esc(p.n)}</td>${SKUS().map(s=>cell(p.k,s.k)).join('')}</tr>`).join('')).join('')}
 <tr class="kho"><td>Kho NPP còn đặt được</td>${SKUS().map(s=>`<td class="c"><button data-kho="${esc(s.k)}">${fmt(A.kho[s.k].con)}</button></td>`).join('')}</tr>
 ${isSR()?'':`<tr class="gap"><td>Kho − chia còn của mọi người</td>${SKUS().map(s=>{if(isFree(s.k))return '<td class="n note">tự do</td>';const g=A.kho[s.k].con-need(s.k);return `<td class="c ${g<0?'neg':''}"><button data-kho="${esc(s.k)}">${g>0?'+':''}${fmt(g)}</button></td>`}).join('')}</tr>`}
 </tbody></table></div>
 <p class="note">Số chia đầu kỳ lấy từ app Một ngày hiệu quả (đã gồm dư/lố tuần trước và luân chuyển), trừ phần đã bán theo DMS. Ô đỏ: số chia âm, đơn mới sẽ bị chặn. Ô cam: còn dưới 10%. “Còn lại” đã trừ đơn đang chờ NPP duyệt.${isSR()?'':' Dòng cuối âm: kho không đủ cho số chia còn lại của mọi người.'}</p>`;
}
let CELL={rows:[],name:''};
function openCell(w,s){const A=agg();const P=PK()[w];
 const ins=ST.adj.filter(a=>a.to===w&&a.sku===s),outs=ST.adj.filter(a=>a.from===w&&a.sku===s);
 const ol=ST.orders.filter(o=>o.who===w&&(o.st==='ok'||o.st==='pend')&&o.lines.some(l=>l.sku===s)).sort((a,b)=>b.at.localeCompare(a.at));
 const b=((ST.base||{})[w]||{})[s]||0;
 const rows=ol.map(o=>{const l=o.lines.find(x=>x.sku===s);return[o.id,o.at,outName(o.out)||'',l.q,l.r||0,o.st==='pend'?'Chờ duyệt':'Đã duyệt']});
 const why=a=>a.why?'· '+esc(a.why):'<span class="tag t-ret">chưa ghi lý do</span>';
 drawer(`${esc(P.n)} · ${esc(s)}<small>${esc((SKUS().find(x=>x.k===s)||{}).n||'')}${isFree(s)?' · tự do, chỉ kiểm tồn kho':''}</small>`,
 `<div class="calc"><div><span>Số chia đầu kỳ (MNHQ)</span><b class="num">${fmt(b)}</b></div>${ins.map(a=>`<div><span>+ ${a.from?'Nhận từ '+esc(pn(a.from)):'Tăng số chia'} ${why(a)}</span><b class="num">+${fmt(a.q)}</b></div>`).join('')}${outs.map(a=>`<div><span>− ${a.to?'Chuyển cho '+esc(pn(a.to)):a.src==='dms'?'':'Giảm số chia'} ${why(a)}</span><b class="num">−${fmt(a.q)}</b></div>`).join('')}
 <div><span>− Đã xuất qua app</span><b class="num">−${fmt(A.xuat[w][s])}</b></div><div><span>+ Trả lại</span><b class="num">+${fmt(A.tra[w][s])}</b></div><div><span>− Đang giữ (chờ NPP duyệt)</span><b class="num">−${fmt(A.giu[w][s])}</b></div>
 <div class="t"><span>${isFree(s)?'Còn (tham khảo)':'Còn lại'}</span><span class="num" style="color:${A.con(w,s)<0?'var(--r)':'inherit'}">${fmt(A.con(w,s))}</span></div></div>
 <div class="scroll"><table><thead><tr><th>Mã đơn</th><th>Lúc</th><th>Outlet</th><th class="n">Thùng</th><th class="n">Trả</th><th>Trạng thái</th></tr></thead><tbody>${rows.map(r=>`<tr class="click" data-open="${r[0]}"><td>${r[0]}</td><td class="num">${dshort(r[1])} ${r[1].slice(11)}</td><td>${esc(r[2])||'<span class="note">—</span>'}</td><td class="n">${fmt(r[3])}</td><td class="n">${r[4]?fmt(r[4]):''}</td><td>${r[5]}</td></tr>`).join('')||'<tr><td colspan="6"><div class="empty">Chưa có đơn qua app</div></td></tr>'}</tbody></table></div>`,
 `<button class="btn" data-act="dlCell">Tải danh sách (CSV)</button>${isFree(s)?'':isSR()?`<button class="btn p" data-act="askMore" data-s="${esc(s)}">Xin thêm số chia</button>`:isMgr()?`<button class="btn p" data-act="mvFrom" data-w="${esc(w)}" data-s="${esc(s)}">Luân chuyển số chia</button>`:''}`);
 CELL={rows,name:`${P.n} ${s}`};
}

/* ---------- kho ---------- */
function vStock(){const A=agg();const hasOpen=ST.stock.some(e=>e.t==='open');
 $('#main').innerHTML=`${hasOpen||!isMgr()?'':`<section class="card" style="margin-bottom:16px;border-color:var(--a)"><h3>Nhập tồn đầu (kiểm kê lúc bắt đầu dùng app)</h3><div class="bd"><p class="note" style="margin-top:0">Đếm hàng thực tế trong kho NPP rồi nhập một lần. Sau đó app tự cộng hàng về, trừ đơn đã duyệt, cộng hàng trả.</p>
 <div class="stk">${SKUS().map(s=>`<label class="sc" style="cursor:default"><div class="h"><b>${esc(s.k)}</b><span class="note">${esc(s.n)}</span></div><input type="number" min="0" data-open="" data-osku="${esc(s.k)}" placeholder="0 thùng" style="width:100%;margin-top:8px" aria-label="Tồn đầu ${esc(s.k)}"></label>`).join('')}</div>
 <button class="btn p" data-act="addOpen" style="margin-top:12px">Lưu tồn đầu</button></div></section>`}
 <div class="stk">${SKUS().map(s=>{const K=A.kho[s.k];const b=K.open+K.in;const cls=K.con<=0?'out':b&&K.con<b*.1?'low':'';return `<button class="sc ${cls}" data-kho="${esc(s.k)}"><div class="h"><b>${esc(s.k)}</b><span class="note">${esc(s.n)}</span></div><div class="v num">${fmt(K.con)}</div><div class="bar"><i style="width:${b?Math.max(0,Math.min(100,K.con/b*100)):0}%"></i></div>
 <dl><dt>Tồn đầu</dt><dd>${fmt(K.open)}</dd><dt>+ Hàng về</dt><dd>${fmt(K.in)}</dd><dt>− Xuất</dt><dd>${fmt(K.out)}</dd><dt>+ Trả</dt><dd>${fmt(K.ret)}</dd>${K.kk?`<dt>± Kiểm kê</dt><dd>${K.kk>0?'+':''}${fmt(K.kk)}</dd>`:''}<dt>− Đang giữ</dt><dd>${fmt(K.giu)}</dd></dl></button>`}).join('')}</div>
 ${isMgr()?`<div class="cols">
 <section class="card frm"><h3>Hàng về</h3><div class="bd"><label for="inSku">SKU và số thùng</label><div class="two"><select id="inSku">${SKUS().map(s=>`<option>${esc(s.k)}</option>`).join('')}</select><input type="number" id="inQ" min="1" placeholder="0"></div><label for="inWhy">Ghi chú</label><input type="text" id="inWhy" maxlength="200" placeholder="Số phiếu nhập, xe về lúc…"><button class="btn p" data-act="addIn" style="margin-top:12px;width:100%">Cộng vào tồn</button></div></section>
 <section class="card frm"><h3>Kiểm kê</h3><div class="bd"><label for="kkSku">SKU và số đếm thực tế</label><div class="two"><select id="kkSku">${SKUS().map(s=>`<option>${esc(s.k)}</option>`).join('')}</select><input type="number" id="kkQ" min="0" placeholder="0"></div><p class="note">Đếm hàng trong kho (gồm cả hàng của đơn đang chờ). Lệch so với sổ được ghi thành một dòng điều chỉnh.</p><button class="btn p" data-act="addKK" style="width:100%">Ghi kiểm kê</button></div></section>
 <section class="card frm"><h3>Luân chuyển số chia</h3><div class="bd"><label for="mvF">Từ</label><select id="mvF">${PEOPLE().map(p=>`<option value="${esc(p.k)}">${esc(p.n)}</option>`).join('')}</select><label for="mvT">Sang</label><select id="mvT">${PEOPLE().map((p,i)=>`<option value="${esc(p.k)}" ${i===1?'selected':''}>${esc(p.n)}</option>`).join('')}</select>
 <div class="two" style="margin-top:10px"><select id="mvS" aria-label="SKU">${SKUS().filter(s=>!isFree(s.k)).map(s=>`<option>${esc(s.k)}</option>`).join('')}</select><input type="number" id="mvQ" min="1" placeholder="Thùng" aria-label="Số thùng"></div><label for="mvW">Lý do (bắt buộc)</label><input type="text" id="mvW" maxlength="200" placeholder="VD: Hậu đủ đơn, nhường cho Gia Bảo"><button class="btn p" data-act="addMv" style="margin-top:12px;width:100%">Ghi luân chuyển</button></div></section></div>`:''}
 ${isSS()?`<section class="card frm" style="margin-top:16px"><h3>Chỉnh số chia (SS) · dùng cho SubD, khách sỉ hoặc chia thêm</h3><div class="bd"><div class="cols" style="margin-top:0"><div><label for="scW">Người bán</label><select id="scW">${GROUPS.map(g=>`<optgroup label="${g}">${PEOPLE().filter(p=>p.g===g).map(p=>`<option value="${esc(p.k)}">${esc(p.n)}</option>`).join('')}</optgroup>`).join('')}</select></div>
 <div><label for="scS">SKU và số thùng (âm là giảm)</label><div class="two"><select id="scS">${SKUS().map(s=>`<option>${esc(s.k)}</option>`).join('')}</select><input type="number" id="scQ" placeholder="+50 / −20"></div></div><div><label for="scWhy">Lý do (bắt buộc)</label><input type="text" id="scWhy" maxlength="200" placeholder="VD: Số chia SubD Vũ Kha tuần này"></div></div><button class="btn p" data-act="addChia" style="margin-top:12px">Ghi số chia</button></div></section>`:''}
 <section class="card" style="margin-top:16px"><h3>Sổ số chia: luân chuyển, điều chỉnh, đã bán DMS</h3><div class="bd log">${ST.adj.slice().reverse().map(a=>`<div><span class="note num">${dshort(a.at)} ${a.at.slice(11)}</span> · ${a.from&&a.to?esc(pn(a.from))+' → '+esc(pn(a.to)):a.to?'Tăng cho '+esc(pn(a.to)):'Trừ '+esc(pn(a.from))} · <b>${esc(a.sku)} ${fmt(a.q)}</b> · ${a.why?esc(a.why):'<span class="tag t-ret">chưa ghi lý do</span>'}${a.by?' · '+esc(idName(a.by)):''}</div>`).join('')||'<div class="note">Chưa có</div>'}</div></section>
 <section class="card" style="margin-top:16px"><h3>Sổ kho</h3><div class="bd log">${ST.stock.slice().reverse().map(e=>`<div><span class="note num">${dshort(e.at)} ${e.at.slice(11)}</span> · ${e.t==='open'?'Tồn đầu':e.t==='in'?'Hàng về':'Kiểm kê'} · ${Object.entries(e.lines).map(([k,q])=>`<b>${esc(k)} ${q>0&&e.t==='kk'?'+':''}${fmt(q)}</b>`).join(', ')} · ${esc(e.why||'')}</div>`).join('')||'<div class="note">Chưa có</div>'}</div></section>`;
}
let KHO={rows:[]};
function openKho(s){const A=agg();const K=A.kho[s];
 const ol=[];for(const o of ST.orders)if(o.st==='ok'||o.st==='pend')for(const l of o.lines)if(l.sku===s)ol.push([o.id,o.at,pn(o.who),outName(o.out),l.q,l.r||0,o.st==='pend'?'Chờ duyệt':'Đã duyệt']);
 ol.sort((a,b)=>b[1].localeCompare(a[1]));const need=PEOPLE().reduce((a,p)=>a+Math.max(0,A.con(p.k,s)),0);
 drawer(`Kho ${esc(s)}<small>${esc((SKUS().find(x=>x.k===s)||{}).n||'')}</small>`,`<div class="calc"><div><span>Tồn đầu</span><b class="num">${fmt(K.open)}</b></div><div><span>+ Hàng về</span><b class="num">+${fmt(K.in)}</b></div><div><span>− Xuất</span><b class="num">−${fmt(K.out)}</b></div><div><span>+ Trả lại</span><b class="num">+${fmt(K.ret)}</b></div>${K.kk?`<div><span>± Kiểm kê</span><b class="num">${fmt(K.kk)}</b></div>`:''}<div><span>= Tồn trong kho</span><b class="num">${fmt(K.ton)}</b></div><div><span>− Đang giữ cho đơn chờ duyệt</span><b class="num">−${fmt(K.giu)}</b></div><div class="t"><span>Còn đặt được</span><span class="num">${fmt(K.con)}</span></div>
 ${isFree(s)||isSR()?'':`<div><span>Số chia còn của mọi người</span><b class="num">${fmt(need)}</b></div><div><span>${K.con-need<0?'Kho thiếu so với số chia':'Kho dư so với số chia'}</span><b class="num" style="color:${K.con-need<0?'var(--r)':'var(--g)'}">${fmt(Math.abs(K.con-need))}</b></div>`}</div>
 ${isSR()?'':`<div class="scroll"><table><thead><tr><th>Mã đơn</th><th>Lúc</th><th>Người bán</th><th class="n">Thùng</th><th class="n">Trả</th><th>Trạng thái</th></tr></thead><tbody>${ol.map(r=>`<tr class="click" data-open="${r[0]}"><td>${r[0]}</td><td class="num">${dshort(r[1])} ${r[1].slice(11)}</td><td>${esc(r[2])}</td><td class="n">${fmt(r[4])}</td><td class="n">${r[5]?fmt(r[5]):''}</td><td>${r[6]}</td></tr>`).join('')||'<tr><td colspan="6"><div class="empty">Chưa có đơn</div></td></tr>'}</tbody></table></div>`}`,
 isSR()?'':`<button class="btn" data-act="dlKho" data-s="${esc(s)}">Tải danh sách (CSV)</button>`);
 KHO={rows:ol,s};}

/* ---------- tài khoản ---------- */
let USERS=null;
function vAcc(){
 $('#main').innerHTML=`<div class="cols" style="margin-top:0">
 <section class="card frm"><h3>Đổi mật khẩu</h3><div class="bd"><label for="pwO">Mật khẩu hiện tại</label><input type="password" id="pwO" autocomplete="current-password"><label for="pwN">Mật khẩu mới (ít nhất 8 ký tự)</label><input type="password" id="pwN" autocomplete="new-password"><label for="pwN2">Nhập lại mật khẩu mới</label><input type="password" id="pwN2" autocomplete="new-password"><button class="btn p" data-act="chPw" style="margin-top:12px;width:100%">Đổi mật khẩu</button></div></section>
 <section class="card"><h3>Phiên đăng nhập</h3><div class="bd"><p style="margin-top:0">Đang dùng: <b>${esc(ME.name)}</b> (${esc(ME.u)})</p><p class="note">Vai trò: ${isSR()?'SR · lên đơn, chat, vấn đề':isNPP()?'NPP · duyệt đơn, kho, chat':isQL()?'RCM/ASM · xem tất cả, chat, vấn đề':'SS · duyệt, kho, chỉnh số chia'}</p><button class="btn" data-act="logout">Đăng xuất</button></div></section>
 ${ME.admin?`<section class="card"><h3>Tài khoản trong nhóm</h3><div class="bd" id="uList"><div class="note">Đang tải…</div></div></section>`:''}</div>`;
 if(ME.admin)api('admin/users').then(L=>{USERS=L;const e=$('#uList');if(!e)return;e.innerHTML=`<div class="log">${L.map(x=>`<div style="display:flex;gap:8px;align-items:center;justify-content:space-between"><span><b>${esc(x.u)}</b> · ${esc(x.name)} <span class="note">${x.role.toUpperCase()}${x.must?' · chưa đổi mật khẩu đầu':''}</span></span>${x.u===ME.u?'':`<button class="btn s" data-reset="${esc(x.u)}">Cấp lại mật khẩu</button>`}</div>`).join('')}</div>`}).catch(e=>toast(e.message));
}

/* ---------- drawer / modal ---------- */
function drawer(t,b,f){$('#dT').innerHTML=t;$('#dB').innerHTML=b;$('#dF').innerHTML=f||'';$('#drw').classList.add('on');$('#veil').classList.add('on');$('#mdl').classList.remove('on');setTimeout(()=>$('#drw .x').focus(),50)}
function modal(kind,t,b,f){const c=kind==='ok'?'var(--g)':kind==='iss'?'var(--a)':'var(--r)';$('#mdl').innerHTML=`<div class="hd"><div class="ic" style="background:${c}">${kind==='ok'?'✓':'!'}</div><h2>${t}</h2></div><div class="mb">${b}</div><div class="mf">${f}</div>`;$('#mdl').classList.add('on');$('#veil').classList.add('on');setTimeout(()=>$('#mdl .mf .btn:last-child')?.focus(),50)}
function closeAll(){$('#drw').classList.remove('on');$('#mdl').classList.remove('on');$('#veil').classList.remove('on')}
function csv(name,rows){const s='﻿'+rows.map(r=>r.map(v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v)&&!/^-?\d+(\.\d+)?$/.test(v))v="'"+v;return /[",\r\n;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}

/* ---------- sự kiện ---------- */
const reqLines=sel=>{const o={};document.querySelectorAll(sel).forEach(i=>{const v=Math.floor(+i.value);if(v>0)o[i.dataset.ret||i.dataset.osku]=v});return o};
document.addEventListener('click',async e=>{
 const t=e.target.closest('button,tr.click,#veil');if(!t||!ST)return;const d=t.dataset;
 if(t.id==='veil'){closeAll();return}
 if(d.go){UI.view=d.go;closeAll();if(location.hash!=='#'+d.go)history.replaceState(null,'','#'+d.go);render();return}
 if(d.cv){UI.cv=d.cv;UI.th=null;UI.mob=true;render();return}
 if(d.th){UI.th=d.th;UI.spo=false;const[k,id]=d.th.split(':');const cv=k==='o'?convOf(ST.orders.find(x=>x.id===id)?.who):ST.issues.find(x=>x.id===id)?.cv;if(cv&&myConvs().some(c=>c.id===cv))UI.cv=cv;if(UI.view!=='trao-doi'){UI.view='trao-doi';closeAll()}UI.mob=true;render();return}
 if(d.sp){UI.sp=d.sp;UI.th=null;UI.spo=true;render();return}
 if(d.ifl){UI.ifl=d.ifl;render();return}
 if(d.qr){const i=$('#msgIn');i.value=(i.value?i.value+' ':'')+d.qr;UI.drafts[UI.cv]=i.value;i.focus();return}
 if(d.mkiss){const m=ST.msgs.find(x=>x.n===+d.mkiss);if(m){const ref=(m.txt.match(/DH-\d{4}-\d{3,}/)||[''])[0];issueForm({title:m.txt.length>80?m.txt.slice(0,78)+'…':m.txt,quote:`${idName(m.by)}: ${m.txt}`,oid:ref,owner:m.by==='npp'?'ss:thinh':'npp',cv:m.cv})}return}
 if(d.isk){document.querySelectorAll('[data-isk]').forEach(b=>b.classList.toggle('on',b===t));ISF.kind=d.isk;return}
 if(d.isd!==undefined){document.querySelectorAll('[data-isd]').forEach(b=>b.classList.toggle('on',b===t));ISF.due=d.isd;return}
 if(d.isr){document.querySelectorAll('[data-isr]').forEach(b=>b.classList.toggle('on',b===t));ISF.rep=d.isr;return}
 if(d.rw){$('#rjW').value=d.rw;document.querySelectorAll('[data-rw]').forEach(x=>x.classList.toggle('on',x===t));return}
 if(d.ins){const i=$('#msgIn');i.value=(i.value?i.value.trimEnd()+' ':'')+d.ins+' ';UI.drafts[UI.cv]=i.value;i.focus();return}
 if(d.iss){const[id,s]=d.iss.split('|');await act('setIssue',{id,s},s==='done'?'Đã đánh dấu xong':s==='doing'?'Bạn đang xử lý vấn đề này':'Đã mở lại');return}
 if(d.out){UI.cart.out=d.out;vOrder();saveUI();return}
 if(d.smc){smSet(SFULL);return}
 if(d.smo){smPickOut(d.smo);return}
 if(d.sms){smPickSku(d.sms);return}
 if(d.key){const[id,sku,v]=d.key.split('|');await act('key',{id,sku,v:+v},+v?(sku==='*'?'Đã key cả đơn · sales thấy ngay':'Đã key '+sku):'Đã bỏ key '+sku);if($('#drw').classList.contains('on'))openOrder(id);return}
 if(d.dq){setQ(d.dq,(+UI.cart.q[d.dq]||0)+(+d.d)*(e.shiftKey?10:1));return}
 if(d.open!==undefined&&d.open!==''){openOrder(d.open);return}
 if(d.of){const i=d.of.indexOf(':');UI.of[d.of.slice(0,i)]=d.of.slice(i+1);render();return}
 if(d.kf){const i=d.kf.indexOf(':');UI.of={st:'all',d:'all',who:'all',q:''};UI.of[d.kf.slice(0,i)]=d.kf.slice(i+1);UI.view='don-hang';render();return}
 if(d.mv){UI.mv=d.mv;render();return}
 if(d.mg){UI.mg=d.mg;render();return}
 if(d.cell){const[w,s]=d.cell.split('|');openCell(w,s);return}
 if(d.kho){openKho(d.kho);return}
 if(d.reset){modal('blk','Cấp lại mật khẩu cho '+esc(d.reset)+'?','<p>Mật khẩu cũ hết dùng ngay, người này bị đăng xuất khỏi mọi máy. Bạn sẽ thấy mật khẩu mới để gửi riêng cho họ.</p>',`<button class="btn" data-act="mclose">Thôi</button><button class="btn d" data-act="doReset" data-u="${esc(d.reset)}">Cấp lại</button>`);return}
 const a=d.act;if(!a)return;
 if(a==='close'||a==='mclose'){closeAll();return}
 if(a==='send')send();
 else if(a==='clear'){UI.cart.q={};vOrder();saveUI()}
 else if(a==='fix')fixOrder(d.id);
 else if(a==='ret')openOrder(d.id,'ret');
 else if(a==='doRet'){const r=await act('ret',{id:d.id,ret:reqLines('[data-ret]'),why:$('#retWhy').value},'Đã ghi trả hàng · cộng lại số chia và tồn kho');if(r)openOrder(d.id)}
 else if(a==='appr'){const r=await act('approve',{id:d.id},'Đã duyệt đơn '+d.id+' · cộng vào số xuất');if(r&&$('#drw').classList.contains('on'))openOrder(d.id)}
 else if(a==='apprEdit')openOrder(d.id,'edit');
 else if(a==='doEdit'){const nq={};let bad=false;document.querySelectorAll('[data-ed]').forEach(i=>{if(i.value.trim()==='')bad=true;nq[i.dataset.ed]=Math.floor(+i.value)});if(bad){toast('Ô nào cũng cần số (0 là bỏ SKU đó)');return}if(Object.values(nq).every(v=>!v)&&!confirm('Tất cả bằng 0 nghĩa là từ chối đơn. Tiếp tục?'))return;const r=await act('approve',{id:d.id,newQ:nq,why:$('#edWhy').value.trim()});if(r){toast(ST.orders.find(x=>x.id===d.id)?.st==='ok'?'Đã duyệt đơn '+d.id:'Đã từ chối đơn '+d.id);openOrder(d.id)}}
 else if(a==='rej'){modal('blk','Từ chối đơn '+esc(d.id),`<div class="frm"><label>Lý do (gửi vào nhóm cho SR)</label><div class="seg2">${['Hết hàng','Outlet còn nợ','Ngoài tuyến giao hôm nay','Sai giá, sai SKU'].map(x=>`<button data-rw="${esc(x)}">${esc(x)}</button>`).join('')}</div><input type="text" id="rjW" maxlength="300" placeholder="Hoặc ghi lý do khác" style="margin-top:10px"></div>`,`<button class="btn" data-act="mclose">Thôi</button><button class="btn d" data-act="doRej" data-id="${esc(d.id)}">Từ chối đơn</button>`)}
 else if(a==='doRej'){const w=$('#rjW').value.trim();if(!w){toast('Chọn hoặc ghi lý do');return}const r=await act('reject',{id:d.id,why:w},'Đã từ chối, số đang giữ được trả lại');if(r)closeAll()}
 else if(a==='cancel'){const r=await act('cancel',{id:d.id},'Đã huỷ đơn, trả lại số đang giữ');if(r)closeAll()}
 else if(a==='toTh'){closeAll();UI.view='trao-doi';UI.th='o:'+d.id;UI.cv=convOf(ST.orders.find(x=>x.id===d.id).who);UI.mob=true;render()}
 else if(a==='thClose'){UI.th=null;render()}
 else if(a==='spClose'){UI.spo=false;render()}
 else if(a==='mback'){UI.mob=false;UI.th=null;render()}
 else if(a==='plus'){$('#pm').classList.toggle('on')}
 else if(a==='sendMsg')sendMsg();
 else if(a==='smSend')smartSend();
 else if(a==='sendTh')sendTh();
 else if(a==='newIss')issueForm({cv:UI.cv});
 else if(a==='refOrd'){const L=ST.orders.filter(o=>canSee(o)).slice(-6).reverse();if(!L.length){toast('Chưa có đơn nào');return}$('#pm').innerHTML=L.map(o=>`<button class="btn s" data-ins="${o.id}">${o.id} · ${esc(pn(o.who))}</button>`).join('')}
 else if(a==='mkIss'){const title=$('#iT').value.trim();if(!title){toast('Ghi vấn đề cần xử lý');$('#iT').focus();return}
  const cv=$('#iC').value;const r=await act('issue',{cv,title,kind:ISF.kind,owner:$('#iO').value,due:ISF.due,rep:ISF.rep,oid:$('#iD').value,quote:ISF.quote},x=>'Đã tạo vấn đề '+x.id);if(r){closeAll();UI.cv=cv;UI.view='trao-doi';render()}}
 else if(a==='askMore'){closeAll();UI.view='trao-doi';UI.cv=convOf(ME.who);UI.drafts[UI.cv]=`Anh ơi, em xin thêm số chia ${d.s} tuần này. `;render();$('#msgIn')?.focus()}
 else if(a==='addOpen'){const l=reqLines('[data-osku]');if(!Object.keys(l).length){toast('Nhập số tồn ít nhất 1 SKU');return}await act('stockOpen',{lines:l},'Đã lưu tồn đầu')}
 else if(a==='addIn'){const q=Math.floor(+$('#inQ').value||0);if(q<=0){toast('Nhập số thùng hàng về');return}await act('stockIn',{lines:{[$('#inSku').value]:q},why:$('#inWhy').value.trim()},'Đã cộng vào tồn')}
 else if(a==='addKK'){const raw=$('#kkQ').value;if(raw===''){toast('Nhập số đếm thực tế');return}await act('kk',{sku:$('#kkSku').value,q:Math.floor(+raw)},r=>r.diff?`Đã ghi kiểm kê: lệch ${r.diff>0?'+':''}${fmt(r.diff)}`:'Khớp sổ, không cần điều chỉnh')}
 else if(a==='addMv'){const f=$('#mvF').value,to=$('#mvT').value,q=Math.floor(+$('#mvQ').value||0),w=$('#mvW').value.trim();if(f===to){toast('Chọn hai người khác nhau');return}if(q<=0){toast('Nhập số thùng');return}if(!w){toast('Cần ghi lý do');$('#mvW').focus();return}
  await act('mv',{from:f,to,sku:$('#mvS').value,q,why:w},`Đã chuyển ${fmt(q)} ${$('#mvS').value}: ${pn(f)} → ${pn(to)}`)}
 else if(a==='addChia'){const q=Math.floor(+$('#scQ').value||0),w=$('#scWhy').value.trim();if(!q){toast('Nhập số thùng (âm là giảm)');return}if(!w){toast('Cần ghi lý do');return}await act('setChia',{who:$('#scW').value,sku:$('#scS').value,q,why:w},'Đã ghi số chia')}
 else if(a==='mvFrom'){UI.view='kho';closeAll();render();$('#mvF').value=d.w;$('#mvS').value=d.s;$('#mvQ').focus()}
 else if(a==='chPw'){const o=$('#pwO').value,n=$('#pwN').value;if(n.length<8){toast('Mật khẩu mới ít nhất 8 ký tự');return}if(n!==$('#pwN2').value){toast('Hai lần nhập mật khẩu mới chưa khớp');return}
  try{await api('pass',{old:o,new:n});ME.must=false;closeAll();toast('Đã đổi mật khẩu');['#pwO','#pwN','#pwN2'].forEach(s=>{const e=$(s);if(e)e.value=''})}catch(er){toast(er.message)}}
 else if(a==='logout'){try{await api('logout',{})}catch(_){}location.href='login.html'}
 else if(a==='doReset'){try{const r=await api('admin/reset',{u:d.u});modal('ok','Mật khẩu mới của '+esc(r.u),`<p style="font-size:22px;font-weight:700;letter-spacing:.02em" class="num">${esc(r.pw)}</p><p class="note">Gửi riêng cho người này. Lần đầu đăng nhập họ sẽ được nhắc đổi mật khẩu.</p>`,'<button class="btn p" data-act="mclose">Xong</button>');vAcc()}catch(er){toast(er.message)}}
 else if(a==='dlOrders'){const L=filtOrders();csv('don-hang-TG3.csv',[['Mã đơn','Ngày giờ','Người bán','Nhóm','Mã outlet','Outlet','SĐT','SKU','Thùng','Key lúc','Trả','Giao thiếu','Trạng thái','Status','Lên bằng'],...L.flatMap(o=>{const f=T.fin(o);return o.lines.map(l=>[o.id,o.at,pn(o.who),PK()[o.who]?.g,o.out||'',outOf(o),phOf(o),l.sku,l.q,l.k||'',(l.r||0)-(f.short[l.sku]||0),f.short[l.sku]||0,{ok:'Đã duyệt',pend:'Chờ duyệt',blk:'Bị chặn',rej:'Từ chối',cancel:'Đã huỷ'}[o.st],f.t,o.via==='cmd'?'/lên đơn':'màn Lên đơn'])})])}
 else if(a==='dlMatrix'){const A=agg();csv('so-chia-ton-TG3.csv',[['Người bán','Nhóm','SKU','Số chia','Đã xuất','Trả','Đang giữ','Còn'],...visPeople().flatMap(p=>SKUS().map(s=>[p.n,p.g,s.k,A.chia[p.k][s.k],A.xuat[p.k][s.k],A.tra[p.k][s.k],A.giu[p.k][s.k],isFree(s.k)?'tự do':A.con(p.k,s.k)])),...SKUS().map(s=>['KHO NPP','',s.k,'',A.kho[s.k].out,A.kho[s.k].ret,A.kho[s.k].giu,A.kho[s.k].con])])}
 else if(a==='dlCell')csv(`${CELL.name}.csv`,[['Mã đơn','Ngày giờ','Outlet','Thùng','Trả','Trạng thái'],...CELL.rows]);
 else if(a==='dlKho')csv(`kho-${KHO.s}.csv`,[['Mã đơn','Ngày giờ','Người bán','Outlet','Thùng','Trả','Trạng thái'],...KHO.rows]);
});
document.addEventListener('input',e=>{const t=e.target;if(!ST)return;
 if(t.dataset.q){const v=t.value.replace(/\D/g,'');if(v!==t.value)t.value=v;setQ(t.dataset.q,v);return}
 if(t.id==='oq'){UI.oq=t.value;const pos=t.selectionStart;vOrder();const i=$('#oq');i.focus();i.setSelectionRange(pos,pos);return}
 if(t.id==='ofQ'){UI.of.q=t.value;const pos=t.selectionStart;vOrders();const i=$('#ofQ');i.focus();i.setSelectionRange(pos,pos);return}
 if(t.id==='msgIn'){UI.drafts[UI.cv]=t.value;smartUI()}
 if(t.id==='thIn'){UI.drafts[UI.th]=t.value}
 if(t.id==='oNote'){UI.cart.note=t.value}
 if(t.tagName==='TEXTAREA'){t.style.height='auto';t.style.height=Math.min(140,t.scrollHeight)+'px'}
});
document.addEventListener('change',e=>{const t=e.target;if(!ST)return;
 if(t.id==='whoSel'){UI.cart={who:t.value,out:null,q:{}};vOrder();saveUI()}
 if(t.id==='ofWho'){UI.of.who=t.value;render()}
 if(t.id==='iC'){const cur=$('#iO').value;$('#iO').innerHTML=OWNERS(t.value).map(o=>`<option value="${esc(o)}" ${o===cur?'selected':''}>${esc(idName(o))}</option>`).join('')}
});
document.addEventListener('keydown',e=>{const t=e.target;
 if(e.key==='Escape'){closeAll();return}
 if(e.key==='Tab'&&!e.shiftKey&&t.id==='msgIn'){const b=document.querySelector('#smp .chs button');if(b){e.preventDefault();b.click();return}}
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&(t.id==='msgIn'||t.id==='thIn')){e.preventDefault();t.id==='msgIn'?sendMsg():sendTh();return}
 if(e.key==='Enter'&&t.dataset&&t.dataset.q)t.blur()});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(VIEWS.some(v=>v[0]===h)){UI.view=h;render()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ST)reload().catch(()=>{})});

/* ---------- khởi động ---------- */
(async()=>{try{
 ME=await api('me');loadUI();const h=location.hash.slice(1);if(VIEWS.some(v=>v[0]===h))UI.view=h;
 const[o]=await Promise.all([api('outlets'),reload()]);OUTS=o;outById=Object.fromEntries(OUTS.map(x=>[x[0],x]));render();live();
 if(ME.must){UI.view='tai-khoan';render();modal('iss','Đổi mật khẩu lần đầu','<p>Bạn đang dùng mật khẩu được cấp. Đổi sang mật khẩu của riêng bạn để bảo vệ tài khoản.</p>','<button class="btn" data-act="mclose">Để sau</button><button class="btn p" data-act="mclose">Đổi ngay</button>')}
}catch(e){if(e.message!=='401')$('#main').innerHTML=`<div class="empty">Không tải được: ${esc(e.message)}. Tải lại trang.</div>`}})();
}
