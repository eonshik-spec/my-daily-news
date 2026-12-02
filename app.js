(function(){
const MOBILE = document.body.dataset.mode === 'm';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
let D = null, cur = 0, pages = [], termMap = {}, fontStep = 0;

async function load(){
  const q = new URLSearchParams(location.search).get('d');
  let dates = [];
  try { dates = (await (await fetch('data/index.json?v=' + Date.now())).json()).dates || []; } catch(e) {}
  const date = q || dates[0];
  if(!date){ $('#main').innerHTML = '<p class="empty">아직 발행된 신문이 없어요.</p>'; return; }
  D = await (await fetch('data/' + date + '.json?v=' + Date.now())).json();
  buildArchive(dates, date);
  build();
}

function buildArchive(dates, date){
  const sel = $('#archive'); if(!sel) return;
  sel.innerHTML = dates.map(d => `<option value="${d}" ${d===date?'selected':''}>${d}</option>`).join('');
  sel.onchange = () => { location.search = '?d=' + sel.value; };
}

function build(){
  const [y,m,d] = D.date.split('-');
  $('#dateline').textContent = `${y}년 ${+m}월 ${+d}일 ${D.weekday||''}요일`;
  pages = [{id:'front', section:'1면', front:true}].concat(D.pages || []);
  if (D.glossary && D.glossary.length) pages.push({id:'glossary', section:'용어', glossaryPage:true});
  if (D.schedule && D.schedule.length) pages.push({id:'schedule', section:'일정', schedulePage:true});
  termMap = {};
  (D.pages||[]).forEach(p => (p.terms||[]).forEach(t => { if(t.w) termMap[t.w] = t; }));
  (D.glossary||[]).forEach(t => { if(t.w && !termMap[t.w]) termMap[t.w] = t; });
  $('#tabs').innerHTML = pages.map((p,i) => `<button data-i="${i}">${esc(p.section)}</button>`).join('');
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
    // avoid replacing inside an existing tag
    const before = html.slice(0,i);
    if (before.lastIndexOf('<') > before.lastIndexOf('>')) return;
    html = before + `<span class="term" data-w="${w}">${w}</span>` + html.slice(i + w.length);
    used.add(t.w);
  });
  return html;
}

function renderPage(p){
  if (p.front){
    const toc = (D.pages||[]).map((x,i)=>`<li data-i="${i+1}"><b>${esc(x.section)}</b> ${esc(x.title)}</li>`).join('');
    return `<article class="page front"><div class="kicker">오늘 꼭 알 것</div><h1>${esc(D.headline||'')}</h1>
      <ol class="summary">${(D.summary||[]).map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
      <h3>오늘의 지면</h3><ul class="toc">${toc}</ul></article>`;
  }
  if (p.glossaryPage){
    return `<article class="page"><div class="kicker">오늘의 용어</div><h2>오늘 기사에 나온 말</h2>${(D.glossary||[]).map(t=>termCard(t)).join('')}</article>`;
  }
  if (p.schedulePage){
    return `<article class="page"><div class="kicker">다가오는 일정</div><h2>앞으로 2주</h2><table class="sched">${(D.schedule||[]).map(s=>`<tr><td>${esc(s.date)}</td><td><b>${esc(s.item)}</b>${s.note?`<br><span>${esc(s.note)}</span>`:''}</td></tr>`).join('')}</table></article>`;
  }
  const fig = p.figure && p.figure.items && p.figure.items.length ? `<figure class="fig zoomable"><figcaption>${esc(p.figure.title||'')}</figcaption><div class="nums">${p.figure.items.map(it=>`<div class="num"><div class="v">${esc(it.value)}</div><div class="l">${esc(it.label)}</div>${it.note?`<div class="n">${esc(it.note)}</div>`:''}</div>`).join('')}</div></figure>` : '';
  const views = p.views ? `<section class="views"><h3>같은 일, 다른 해석</h3><div class="vcols"><div class="v1"><h4>진보 쪽 시각</h4><p>${markTerms(p.views.progressive,p.terms)}</p></div><div class="v2"><h4>보수 쪽 시각</h4><p>${markTerms(p.views.conservative,p.terms)}</p></div></div>${p.views.note?`<p class="vnote">${esc(p.views.note)}</p>`:''}</section>` : '';
  const src = (p.sources||[]).map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a> ${esc(s.date||'')}</li>`).join('');
  return `<article class="page">
    <div class="kicker">${esc(p.section)}</div>
    <h2>${esc(p.title)}</h2>
    ${p.lead?`<p class="lead">${markTerms(p.lead,p.terms)}</p>`:''}
    ${fig}
    <div class="body">${(p.body||[]).map(b=>`<p>${markTerms(b,p.terms)}</p>`).join('')}</div>
    ${p.why?`<section class="box why"><h3>왜 중요할까</h3><p>${markTerms(p.why,p.terms)}</p></section>`:''}
    ${p.impact?`<section class="box impact"><h3>나에게는</h3><p>${markTerms(p.impact,p.terms)}</p></section>`:''}
    ${views}
    ${src?`<section class="src"><h4>출처</h4><ul>${src}</ul></section>`:''}
  </article>`;
}

function termCard(t){
  return `<div class="tcard"><div class="tw">${esc(t.w)}${t.hanja?` <span class="hj">${esc(t.hanja)}</span>`:''}</div>
    ${t.parts?`<div class="tp">${esc(t.parts)}</div>`:''}
    <div class="tm">${esc(t.mean)}</div>${t.ex?`<div class="te">예) ${esc(t.ex)}</div>`:''}</div>`;
}

function go(i){
  if (i < 0 || i >= pages.length) return;
  cur = i;
  $('#main').innerHTML = renderPage(pages[i]);
  $('#main').scrollTop = 0; window.scrollTo(0,0);
  document.querySelectorAll('#tabs button').forEach((b,k)=>b.classList.toggle('on',k===i));
  const ab = document.querySelector('#tabs button.on'); if(ab) ab.scrollIntoView({inline:'center',block:'nearest'});
  $('#pageno').textContent = `${i+1} / ${pages.length}`;
  history.replaceState(null,'', '#' + pages[i].id);
  document.querySelectorAll('.toc li').forEach(li => li.onclick = () => go(+li.dataset.i));
  if (!MOBILE) showDictHome();
}

/* ---------- reader (big view) ---------- */
function openReader(html){
  $('#reader-body').innerHTML = html;
  $('#reader').classList.add('open');
}
function closeReader(){ $('#reader').classList.remove('open'); }

/* ---------- dictionary (PC only) ---------- */
function showDictHome(){
  const p = pages[cur];
  const terms = p.terms || (p.glossaryPage ? D.glossary : []) || [];
  $('#dict-body').innerHTML = `<p class="dhint">밑줄 친 말을 누르거나, 모르는 말을 마우스로 드래그해 보세요.</p>` +
    (terms.length ? `<h4>이 면의 어려운 말</h4>` + terms.map(t=>`<button class="dchip" data-w="${esc(t.w)}">${esc(t.w)}</button>`).join('') : '');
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
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') go(cur+1);
    if (e.key === 'ArrowLeft') go(cur-1);
  });
  $('#big').onclick = () => openReader($('#main').innerHTML);
  $('#reader-close').onclick = closeReader;
  $('#reader').onclick = e => { if (e.target.id === 'reader') closeReader(); };
  $('#main').addEventListener('click', e => {
    const z = e.target.closest('.zoomable'); if (z) { openReader(z.outerHTML); return; }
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
