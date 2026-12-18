(function(){
const MOBILE = document.body.dataset.mode === 'm';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
let D = null, DATES = [], cur = 0, pages = [], termMap = {}, fontStep = 0;

const ICON = {
  economy:'<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  business:'<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9h18"/><path d="M9 20v-6h6v6"/>',
  fitness:'<path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/>',
  politics:'<path d="M3 21h18"/><path d="M4 10h16"/><path d="M12 3l9 5H3z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>',
  life:'<path d="M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-4v4"/><circle cx="16.5" cy="14" r="1.5"/>',
  health:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/><path d="M3.5 12h4l2-3 3 6 2-3h6"/>',
  realty:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  mkt:'<path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>',
  sns:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
  glossary:'<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  schedule:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  front:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
  why:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
  me:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  vs:'<path d="M4 6h7M4 12h7M4 18h7M13 6h7M13 12h7M13 18h7"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
};
const COLOR = {front:'#b8913a', economy:'#2563eb', business:'#059669', fitness:'#ea580c', health:'#db2777', politics:'#7c3aed', life:'#0891b2', realty:'#65a30d', mkt:'#c026d3', sns:'#f59e0b', glossary:'#b45309', schedule:'#475569'};
const PALETTE = ['#2563eb','#059669','#ea580c','#7c3aed','#0891b2','#db2777'];
const icon = (name, size=22) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[name] || ICON[baseId(name)] || ICON.front}</svg>`;
const baseId = id => String(id||'').replace(/-\d+$/,'');
const imgs = p => (p && (p.images || (p.image ? [p.image] : []))) || [];
const imgTag = (im, fail) => `<img src="${esc(im.src)}" alt="${esc(im.caption||'')}" loading="lazy" referrerpolicy="no-referrer" onerror="${fail}">`;

async function load(){
  const q = new URLSearchParams(location.search).get('d');
  try { DATES = (await (await fetch('data/index.json?v=' + Date.now())).json()).dates || []; } catch(e) {}
  const date = q || DATES[0];
  if(!date){ $('#main').innerHTML = '<p class="empty">아직 발행된 신문이 없어요.</p>'; return; }
  D = await (await fetch('data/' + date + '.json?v=' + Date.now())).json();
  buildArchive(DATES, date);
  build();
}

function buildArchive(dates, date){
  const sel = $('#archive'); if(!sel) return;
  sel.innerHTML = dates.map(d => `<option value="${d}" ${d===date?'selected':''}>${d}</option>`).join('');
  sel.onchange = () => { location.search = '?d=' + sel.value; };
  const k = dates.indexOf(date);
  if (k >= 0 && $('#issue')) $('#issue').textContent = `제${dates.length - k}호`;
}

function build(){
  const [y,m,d] = D.date.split('-');
  $('#dateline').textContent = `${y}년 ${+m}월 ${+d}일 ${D.weekday||''}요일`;
  pages = [{id:'front', section:'1면', front:true}].concat(D.pages || []);
  if (D.glossary && D.glossary.length) pages.push({id:'glossary', section:'용어', title:'오늘 기사에 나온 말', glossaryPage:true});
  if (D.schedule && D.schedule.length) pages.push({id:'schedule', section:'일정', title:'앞으로 2주 일정', schedulePage:true});
  pages.forEach((p,i) => p.color = p.color || COLOR[p.id] || COLOR[String(p.id).replace(/-\d+$/,'')] || PALETTE[i % PALETTE.length]);
  termMap = {};
  (D.pages||[]).forEach(p => (p.terms||[]).forEach(t => { if(t.w) termMap[t.w] = t; }));
  (D.glossary||[]).forEach(t => { if(t.w && !termMap[t.w]) termMap[t.w] = t; });
  $('#tabs').innerHTML = pages.map((p,i) => `<button data-i="${i}" style="--sec:${p.color}"><i class="dot"></i>${esc(p.section)}</button>`).join('');
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if(b) go(+b.dataset.i); };
  const h = location.hash.replace('#','');
  const idx = pages.findIndex(p => p.id === h);
  go(idx >= 0 ? idx : 0);
}

function markTerms(text, terms){
  let html = esc(text);
  if (MOBILE || !terms) return html;
  const used = new Set();
  terms.slice().sort((a,b)=>b.w.length-a.w.length).forEach(t => {
    if(!t.w || used.has(t.w)) return;
    const w = esc(t.w); const i = html.indexOf(w);
    if (i < 0) return;
    const before = html.slice(0,i);
    if (before.lastIndexOf('<') > before.lastIndexOf('>')) return;
    html = before + `<span class="term" data-w="${w}">${w}</span>` + html.slice(i + w.length);
    used.add(t.w);
  });
  return html;
}

function mediaCredit(im){
  const a=(url,label)=>/^https?:\/\//i.test(url||'') ? '<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a>' : esc(label);
  return [esc(im.caption),a(im.link,im.credit||''),a(im.licenseUrl,im.license||'')].filter(Boolean).join(' · ');
}
function hero(p, title, kicker, big){
  const im = imgs(p)[0];
  const H = big ? 'h1' : 'h2';
  return `<div class="hero ${big?'cover':''} ${im?'':'noimg'}">
    ${im ? imgTag(im, "this.parentNode.classList.add('noimg');this.remove()") : ''}
    <div class="hero-art">${icon(p.id, 190)}</div>
    <div class="hero-txt"><span class="pill">${icon(p.id,15)} ${esc(kicker)}</span><${H}>${esc(title)}</${H}></div>
    ${im && im.credit ? `<span class="credit">${mediaCredit(im)}</span>` : ''}
  </div>`;
}

function photo(im){
  return `<figure class="photo zoomable">${imgTag(im, "this.closest('figure').remove()").replace('<img ', '<img onload="if(this.naturalWidth<760)this.classList.add(\'small\')" ')}
    ${(im.caption||im.credit) ? `<figcaption>${mediaCredit(im)}</figcaption>` : ''}</figure>`;
}

function dday(s){
  const m = String(s).match(/(\d{1,2})\/(\d{1,2})/); if(!m) return '';
  const [y,mm,dd] = D.date.split('-').map(Number);
  let yy = y; if (+m[1] < mm - 6) yy++;
  const n = Math.round((new Date(yy, +m[1]-1, +m[2]) - new Date(y, mm-1, dd)) / 864e5);
  return n === 0 ? 'D-DAY' : (n > 0 ? 'D-' + n : '지남');
}

function nextTeaser(i){
  const n = pages[i+1];
  if (!n) return `<div class="endnote">오늘 신문은 여기까지. 내일 아침 7시에 새 호가 나와요.</div>`;
  const im = imgs(n)[0];
  return `<button class="nextcard" data-go="${i+1}" style="--sec:${n.color}">
    <span class="nt"><span class="nl">다음 면 · ${esc(n.section)}</span><b>${esc(n.title||'')}</b></span>
    ${im ? imgTag(im, "this.remove()") : `<span class="nic">${icon(n.id,34)}</span>`}
    <span class="arr">→</span></button>`;
}

function renderFront(){
  const p = pages[0];
  const cover = D.cover || imgs((D.pages||[])[0])[0];
  const fp = {id:'front', images: cover ? [cover] : []};
  const cards = (D.pages||[]).map((x,i) => {
    const im = imgs(x)[0], c = pages[i+1].color;
    return `<a class="card" data-go="${i+1}" style="--sec:${c}">
      <div class="th ${im?'':'noimg'}">${im ? imgTag(im, "this.parentNode.classList.add('noimg');this.remove()") : ''}<span class="th-ic">${icon(x.id,44)}</span></div>
      <div class="cb"><span class="pill sm">${icon(x.id,13)} ${esc(x.section)}</span><h4>${esc(x.title)}</h4><p>${esc(x.lead||'')}</p></div></a>`;
  }).join('');
  const gi = pages.findIndex(x=>x.glossaryPage), si = pages.findIndex(x=>x.schedulePage);
  const mini = [gi>=0 ? `<a class="mini-a" data-go="${gi}" style="--sec:${pages[gi].color}">${icon('glossary',26)}<span><b>오늘의 용어</b><small>${(D.glossary||[]).map(t=>esc(t.w)).join(' · ')}</small></span></a>` : '',
                si>=0 ? `<a class="mini-a" data-go="${si}" style="--sec:${pages[si].color}">${icon('schedule',26)}<span><b>앞으로 2주 일정</b><small>${(D.schedule||[]).length}건 · 가장 가까운 일정 ${esc((D.schedule||[])[0]?.date||'')}</small></span></a>` : ''].join('');
  return `<article class="page front" style="--sec:${p.color}">
    ${hero(fp, D.headline||'', '오늘 꼭 알 것', true)}
    <div class="inner">
      <h3 class="desk-label">오늘의 세 줄</h3><div class="sumcards">${(D.summary||[]).map((s,i)=>`<div class="sc"><b>${i+1}</b><p>${esc(s)}</p></div>`).join('')}</div>
      <h3 class="sh">${icon('front',20)} 오늘의 지면</h3>
      <div class="cards">${cards}</div>
      <div class="mini">${mini}</div>
    </div></article>`;
}

function renderPage(p, i){
  if (p.front) return renderFront();
  if (p.glossaryPage){
    return `<article class="page" style="--sec:${p.color}">${hero(p, '오늘 기사에 나온 말', '오늘의 용어')}
      <div class="inner"><div class="gcards">${(D.glossary||[]).map((t,k)=>`<div class="gcard" style="--sec:${PALETTE[k%PALETTE.length]}">
        ${t.hanja?`<div class="gbg">${esc(t.hanja)}</div>`:''}
        <div class="gw">${esc(t.w)}${t.hanja?`<span>${esc(t.hanja)}</span>`:''}</div>
        ${t.parts?`<div class="gp">${esc(t.parts)}</div>`:''}
        <div class="gm">${esc(t.mean)}</div>${t.ex?`<div class="ge">예) ${esc(t.ex)}</div>`:''}</div>`).join('')}</div>
      ${nextTeaser(i)}</div></article>`;
  }
  if (p.schedulePage){
    return `<article class="page" style="--sec:${p.color}">${hero(p, '앞으로 2주 일정', '다가오는 일정')}
      <div class="inner"><ol class="tl">${(D.schedule||[]).map(s=>{ const dd = dday(s.date); return `<li><div class="dt"><b>${esc(s.date)}</b>${dd?`<span class="dd ${dd==='D-DAY'?'today':''}">${dd}</span>`:''}</div>
        <div class="it"><h4>${esc(s.item)}</h4>${s.note?`<p>${esc(s.note)}</p>`:''}</div></li>`; }).join('')}</ol>
      ${nextTeaser(i)}</div></article>`;
  }
  const ims = imgs(p).slice(1);
  const fig = p.figure && p.figure.items && p.figure.items.length ? `<figure class="fig zoomable"><figcaption>${esc(p.figure.title||'')}</figcaption><div class="nums">${p.figure.items.map(it=>`<div class="num"><div class="v">${esc(it.value)}</div><div class="l">${esc(it.label)}</div>${it.note?`<div class="n">${esc(it.note)}</div>`:''}</div>`).join('')}</div></figure>` : '';
  const nb = (p.body||[]).length, at = {};
  ims.forEach((im,j) => { const s = Math.min(j+1, Math.max(nb-1,0)); (at[s] = at[s] || []).push(im); });
  const body = (p.body||[]).map((b,k) => `<p>${markTerms(b,p.terms)}</p>` + (at[k]||[]).map(photo).join('')).join('') + (nb === 0 ? ims.map(photo).join('') : '');
  const views = p.views ? `<section class="views"><h3>${icon('vs',20)} 같은 일, 다른 해석</h3><div class="vcols">
      <div class="v1"><h4>진보 쪽 시각</h4><p>${markTerms(p.views.progressive,p.terms)}</p></div>
      <div class="vs">VS</div>
      <div class="v2"><h4>보수 쪽 시각</h4><p>${markTerms(p.views.conservative,p.terms)}</p></div></div>
      ${p.views.note?`<p class="vnote"><b>핵심 차이</b>${esc(p.views.note)}</p>`:''}</section>` : '';
  const src = (p.sources||[]).map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}<small>${esc(s.date||'')}</small></a></li>`).join('');
  return `<article class="page" style="--sec:${p.color}">
    ${hero(p, p.title, p.section)}
    <div class="inner">
      ${p.lead?`<p class="lead">${markTerms(p.lead,p.terms)}</p>`:''}
      ${fig}
      <div class="body">${body}</div>
      ${p.why?`<section class="box why"><span class="bi">${icon('why',20)}</span><div><h3>왜 중요할까</h3><p>${markTerms(p.why,p.terms)}</p></div></section>`:''}
      ${p.impact?`<section class="box impact"><span class="bi">${icon('me',20)}</span><div><h3>나에게는</h3><p>${markTerms(p.impact,p.terms)}</p></div></section>`:''}
      ${views}
      ${src?`<section class="src"><h4>${icon('link',14)} 출처</h4><ul>${src}</ul></section>`:''}
      ${nextTeaser(i)}
    </div></article>`;
}

function termCard(t){
  return `<div class="tcard"><div class="tw">${esc(t.w)}${t.hanja?` <span class="hj">${esc(t.hanja)}</span>`:''}</div>
    ${t.parts?`<div class="tp">${esc(t.parts)}</div>`:''}
    <div class="tm">${esc(t.mean)}</div>${t.ex?`<div class="te">예) ${esc(t.ex)}</div>`:''}</div>`;
}

function go(i){
  if (i < 0 || i >= pages.length) return;
  cur = i;
  const p = pages[i];
  $('#main').innerHTML = renderPage(p, i);
  window.scrollTo(0,0);
  document.documentElement.style.setProperty('--cur', p.color);
  const bar = $('#bar'); if (bar) bar.style.width = ((i+1) / pages.length * 100) + '%';
  document.querySelectorAll('#tabs button').forEach((b,k)=>b.classList.toggle('on',k===i));
  const ab = document.querySelector('#tabs button.on'); if(ab) ab.scrollIntoView({inline:'center',block:'nearest'});
  $('#pageno').textContent = `${i+1} / ${pages.length}`;
  history.replaceState(null,'', location.search + '#' + p.id);
  if (!MOBILE) showDictHome();
}

/* ---------- reader (big view) ---------- */
function openReader(html){
  const rb = $('#reader-body');
  rb.style.setProperty('--sec', pages[cur].color);
  rb.innerHTML = html;
  $('#reader').classList.add('open');
}
function closeReader(){ $('#reader').classList.remove('open'); }

/* ---------- dictionary (PC only) ---------- */
function showDictHome(){
  const p = pages[cur];
  const terms = p.terms || (p.glossaryPage ? D.glossary : []) || [];
  $('#dict-body').innerHTML = `<p class="dhint">밑줄 친 말을 누르거나, 모르는 말을 마우스로 드래그해 보세요.</p>` +
    (terms.length ? `<h4>이 면의 어려운 말</h4><div class="chips">` + terms.map(t=>`<button class="dchip" data-w="${esc(t.w)}">${esc(t.w)}</button>`).join('') + '</div>' : '');
}
function showTerm(w){
  const t = termMap[w];
  $('#dict-body').innerHTML = (t ? termCard(t) : `<div class="tcard"><div class="tw">${esc(w)}</div><div class="tm">오늘 신문 용어집에는 없는 말이에요. 아래 사전에서 찾아보세요.</div></div>`) + lookupLinks(w) + `<button class="dback">← 이 면 용어 목록</button>`;
}
function lookupLinks(w){
  const q = encodeURIComponent(w);
  return `<div class="dlinks"><a target="dict" href="https://ko.dict.naver.com/#/search?query=${q}">네이버 국어사전</a>
    <a target="dict" href="https://hanja.dict.naver.com/#/search?query=${q}">네이버 한자사전</a>
    <a target="dict" href="https://terms.naver.com/search.naver?query=${q}">지식백과</a></div>`;
}

function bind(){
  $('#prev').onclick = () => go(cur-1);
  $('#next').onclick = () => go(cur+1);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeReader();
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowRight') go(cur+1);
    if (e.key === 'ArrowLeft') go(cur-1);
  });
  $('#big').onclick = () => openReader($('#main').innerHTML);
  $('#reader-close').onclick = closeReader;
  $('#reader').onclick = e => { if (e.target.id === 'reader') closeReader(); };
  $('#main').addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { go(+g.dataset.go); return; }
    const z = e.target.closest('.zoomable'); if (z) { openReader(`<div class="zoomwrap">${z.outerHTML}</div>`); return; }
  });
  document.querySelectorAll('.fs').forEach(b => b.onclick = () => {
    fontStep = Math.max(-1, Math.min(4, fontStep + (+b.dataset.d)));
    document.documentElement.style.setProperty('--fs', (17 + fontStep*2) + 'px');
  });
  if (MOBILE){
    let x0 = null, y0 = null;
    $('#main').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive:true});
    $('#main').addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    return;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('.term, .dchip'); if (t) { showTerm(t.dataset.w); return; }
    if (e.target.closest('.dback')) showDictHome();
  });
  document.addEventListener('mouseup', e => {
    if (e.target.closest('#dict')) return;
    const s = String(window.getSelection() || '').trim();
    if (s && s.length <= 20) showTerm(s);
  });
  $('#dict-search').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.value.trim()) showTerm(e.target.value.trim()); });
}

bind(); load();
})();
