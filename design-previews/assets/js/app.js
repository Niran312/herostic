/* Prototype behaviour only. Bag, filters and search run on a local data snapshot;
   in the theme these stay with Shopify's existing components. */
(() => {
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const {products,collections}=HX, by=h=>products.find(p=>p.h===h), q=new URLSearchParams(location.search);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const img=f=>`assets/img/${f}.webp`, money=n=>`Rs. ${n.toFixed(2)}`;
const view=(p,l)=>p.i.find(i=>i[1]===l);
const I={search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.6-4.400 3.600-6.500 7.500-6.500s6.900 2.100 7.500 6.500"/>',bag:'<path d="M5 8h14l1 13H4L5 8Z"/><path d="M8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500"/>',x:'<path d="m5 5 14 14M19 5 5 19"/>',menu:'<path d="M3 7h18M3 12h18M3 17h12"/>',turn:'<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.700M20 4v4.700h-4.700M20 12a8 8 0 0 1-13.700 5.600L4 15.300M4 20v-4.700h4.700"/>',zoom:'<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>'};
const ic=n=>`<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">${I[n]}</svg>`;
const price=p=>`<span class="price">${p.c>p.p?`<span class="vh">Sale price</span>`:''}<span>${money(p.p)}</span>${p.c>p.p?`<span class="vh">Regular price</span><s>${money(p.c)}</s>`:''}</span>`;
const badge=p=>!p.a?'<span class="badge badge--out">Sold out</span>':p.c>p.p?'<span class="badge">Sale</span>':'';
const url=p=>`product.html?p=${p.h}`;
const pic=(i,alt='',c='',lazy=1)=>`<img src="${img(i[0])}" width="${i[2]}" height="${i[3]}" alt="${alt}" class="${c}"${lazy?' loading="lazy"':''}>`;
function card(p,n=0){const f=p.i[0],b=view(p,'Back');
 return `<article class="card" data-h="${p.h}"><div class="card-media" data-wipe style="--i:${n%4}">${pic(f,`${p.n}, front`,'front')}${b?pic(b,'','back'):''}${badge(p)}${p.a?`<button class="btn btn--sm btn--amber quick" data-quick="${p.h}">${p.s.length?'Choose size':'Add to bag'}</button>`:''}${b?`<button class="turn-btn" data-turn aria-pressed="false" aria-label="Show back of ${p.n}">${ic('turn')}</button>`:''}</div><div class="card-info"><a href="${url(p)}">${p.n}</a>${price(p)}</div></article>`}
window.HXUI={card,by,ic};
/* Which design and page */
const D=document.documentElement.dataset.d, page=document.body.dataset.page, NO=['password'];
const V=HXV({by,pic,card,price,url,img,ic,collections,view,D,q})[page];if(V)$('#main').innerHTML=V();
if((page==='home')||(D==='c'&&['product','about'].includes(page))||(D!=='b'&&page==='404'))document.body.classList.add('over');
document.documentElement.classList.add('rdy');
const KEEP=`d=${D}`,fixl=a=>{const h=a.getAttribute('href');if(!h||!/^[\w-]+\.html/.test(h)||/[?&]d=/.test(h)||h.startsWith('index'))return;const[u,x]=h.split('#'),[p,s]=u.split('?');a.setAttribute('href',p+'?'+(s?s+'&':'')+KEEP+(x?'#'+x:''))};
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches('a'))fixl(n);$$('a',n).forEach(fixl)}}))).observe(document.body,{childList:true,subtree:true});$$('a').forEach(fixl);
$$('form[action]').forEach(f=>f.insertAdjacentHTML('beforeend',`<input type="hidden" name="d" value="${D}">`));

/* Scroll wipes */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;(e.target.matches('[data-rise]')?[e.target]:$$(':scope>[data-wipe]',e.target)).forEach(x=>x.classList.add('in'));io.unobserve(e.target)}),{rootMargin:'0px 120px -6% 120px'});
const observe=()=>$$('[data-wipe]:not(.in),[data-rise]:not(.in)').forEach(e=>io.observe(e.matches('[data-wipe]')?e.parentNode:e));

/* Header, footer, dialogs */
const NAV=[['Cinematic','cinematic-collections'],['Mens casuals','mens-casuals-collections'],['Sports','sports-collections'],['Travel','travel-collections'],['About us','about']];
const nurl=h=>h==='about'?'about.html':`collection.html?c=${h}`, cur=page==='collection'?(q.get('c')||'new-arrivals'):page;
const head=$('[data-header]');
if(head) head.outerHTML=`<a class="skip" href="#main">Skip to content</a><header class="site-head"><div class="wrap head-in"><div><button class="icon burger" data-open="menu" aria-label="Menu">${ic('menu')}</button><nav class="nav" aria-label="Main">${NAV.map(([t,h])=>`<a href="${nurl(h)}" data-mega="${h}"${h&&h===cur?' aria-current="page"':''}>${t}</a>`).join('')}</nav></div><a class="logo" href="home.html"><img src="assets/img/logo.svg" width="78" height="46" alt="Herostic home"></a><div class="acts"><button class="icon" data-open="search" aria-label="Search">${ic('search')}<span class="lbl">Search</span></button><button class="icon acct" data-note="Opens Shopify customer accounts on the live store" aria-label="Account">${ic('user')}<span class="lbl">Account</span></button><button class="icon" data-open="bag" aria-label="Bag">${ic('bag')}<span class="lbl">Bag</span><span class="count num"></span></button></div></div><div class="mega"><div class="wrap mega-in"></div></div></header>`;
const foot=$('[data-footer]');
if(foot) foot.outerHTML=`<footer class="foot" id="footer"><div class="wrap foot-in"><a class="logo logo--inv" href="home.html"><img src="assets/img/logo.svg" width="270" height="160" alt="Herostic"></a><nav aria-label="Quick links"><h3>Quick links</h3><ul>${NAV.map(([t,h])=>`<li><a href="${nurl(h)}">${t}</a></li>`).join('')}</ul></nav><nav aria-label="Policies"><h3>Policies</h3><ul>${[['Terms &amp; Conditions','page.html?p=terms'],['Shipping Policy','page.html?p=shipping'],['Refund Policy','page.html?p=refund'],['Privacy Policy','page.html?p=privacy'],['Contact Information','contact.html']].map(([t,h])=>`<li><a href="${h}">${t}</a></li>`).join('')}</ul></nav><div class="ad"><h3>Visit or write</h3><address>2nd Floor, D.No.22/21<br>Govindarajulu Street, Odakkadu<br>Tirupur, Tamil Nadu<br><br><a href="#footer">+91 9042006900</a><br><a href="mailto:herosticcloth@gmail.com">herosticcloth@gmail.com</a></address></div></div></footer>`;
const X=`<button class="icon" data-close aria-label="Close">${ic('x')}</button>`;
document.body.insertAdjacentHTML('beforeend',`
<dialog class="drawer drawer--l" id="menu" aria-label="Menu"><div class="d-head"><a class="logo" href="home.html"><img src="assets/img/logo.svg" width="65" height="38" alt="Herostic home"></a>${X}</div><nav class="d-body m-nav">${[['New arrivals','new-arrivals'],...NAV].map(([t,h],i)=>`<a style="--i:${i}" href="${nurl(h)}" >${t}</a>`).join('')}</nav><div class="d-foot"><button class="btn btn--line btn--full" data-note="Opens Shopify customer accounts on the live store">Account</button></div></dialog>
<dialog class="searchd" id="search" aria-label="Search"><div class="wrap"><div class="top"><label class="vh" for="sq">Search</label><input id="sq" type="search" placeholder="Search tees" autocomplete="off">${X}</div><p class="muted" role="status" id="sstat" style="margin-bottom:1rem"></p><div class="grid" id="sres"></div><a class="link" id="sall" style="margin-top:1.5rem" href="search.html">See all results</a></div></dialog>
<dialog class="drawer" id="bag" aria-label="Bag"><div class="d-head"><h2>Bag</h2>${X}</div><div class="d-body" id="blines"></div><div class="d-foot" id="bfoot"></div></dialog>
<dialog class="modal" id="quick" aria-label="Choose size"></dialog>
<dialog class="zoomd" id="zoom" aria-label="Product image"><button class="icon" data-close aria-label="Close">${ic('x')}</button><div style="height:100%"></div></dialog>
<div class="toast" role="status"></div>`);
let tt;const toast=m=>{const t=$('.toast');(document.querySelector('dialog[open]')||document.body).append(t);t.textContent=m;requestAnimationFrame(()=>t.classList.add('on'));clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)};
const open=id=>{$$('dialog[open]').forEach(d=>d.close());const d=$('#'+id);d.classList.remove('closing');d.showModal();document.body.classList.add('lock');if(id==='search'){find('');$('#sq').focus()}};
const close=d=>{if(!d)return;d.classList.add('closing');setTimeout(()=>{d.close();d.classList.remove('closing')},calm||!d.matches('.drawer')?0:240)};
$$('dialog').forEach(d=>{d.addEventListener('close',()=>{if(!$('dialog[open]'))document.body.classList.remove('lock')});d.addEventListener('click',e=>{if(e.target===d)close(d)});d.addEventListener('cancel',e=>{e.preventDefault();close(d)})});

/* Mega menu */
const mega=$('.mega');let mt;
if(mega){const show=a=>{clearTimeout(mt);const c=collections[a.dataset.mega];$$('.nav a').forEach(n=>n.classList.toggle('on',n===a&&!!c));if(!c)return hide();
  $('.mega-in').innerHTML=`<div><h2 class="mega-t">${c.t}</h2><a class="link" href="${nurl(a.dataset.mega)}">View all ${c.h.length}</a></div>`+c.h.slice(0,4).map(h=>by(h)).map(p=>`<article class="card"><div class="card-media">${pic(p.i[0],'','front')}${view(p,'Back')?pic(view(p,'Back'),'','back'):''}</div><div class="card-info"><a href="${url(p)}">${p.n}</a>${price(p)}</div></article>`).join('');
  mega.classList.add('on');document.body.classList.add('mega-on')};
 const hide=()=>{mega.classList.remove('on');document.body.classList.remove('mega-on');$$('.nav a').forEach(n=>n.classList.remove('on'))};
 $$('.nav a').forEach(a=>{a.addEventListener('pointerenter',()=>{clearTimeout(mt);mt=setTimeout(()=>show(a),90)});a.addEventListener('focus',()=>show(a))});
 const h=$('.site-head');h.addEventListener('pointerleave',()=>{clearTimeout(mt);mt=setTimeout(hide,160)});mega.addEventListener('pointerenter',()=>clearTimeout(mt));
 h.addEventListener('focusout',e=>{if(!h.contains(e.relatedTarget))hide()});addEventListener('keydown',e=>e.key==='Escape'&&hide());window.HXUI.mega=()=>show($('.nav a'))}
const onScroll=()=>document.body.classList.toggle('scrolled',scrollY>40);addEventListener('scroll',onScroll,{passive:true});onScroll();

/* Search */
function find(t){t=t.trim().toLowerCase();const r=t?products.filter(p=>(p.n+' '+p.t).toLowerCase().includes(t)):collections['new-arrivals'].h.slice(0,4).map(by);
 $('#sstat').textContent=t?`${r.length} result${r.length===1?'':'s'} for “${t}”`:'New arrivals';$('#sres').innerHTML=r.slice(0,8).map(card).join('');$$('#sres [data-wipe]').forEach(e=>e.classList.add('in'));$('#sall').href=`search.html?q=${encodeURIComponent(t)}&${KEEP}`;$('#sall').style.display=r.length&&t?'':'none'}
$('#sq').addEventListener('input',e=>find(e.target.value));

/* Bag (kept in this tab only) */
let bag=[];try{bag=JSON.parse(sessionStorage.hxbag||'[]')}catch{}
if(page==='cart'&&!bag.length){let s;try{s=sessionStorage.hxseed;sessionStorage.hxseed=1}catch{}if(!s)bag=[{h:'oversized-t-shirt-estd-1978-invisible',s:'L',q:1},{h:'raglan-hope-oversize-t-shirt',s:'M',q:2}]}
function draw(pop){cp();try{sessionStorage.hxbag=JSON.stringify(bag)}catch{}
 const n=bag.reduce((a,l)=>a+l.q,0);$$('.count').forEach(c=>{c.textContent=n||'';if(pop){c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop')}});
 $('#blines').innerHTML=bag.length?bag.map((l,i)=>{const p=by(l.h);return `<div class="line">${pic(p.i[0],p.n)}<div><b>${p.n}</b>${l.s?`<span class="muted">Size ${l.s}</span>`:''}${price(p)}<div class="row"><span class="qty"><button data-q="${i},-1" aria-label="Decrease quantity">−</button><span class="num">${l.q}</span><button data-q="${i},1" aria-label="Increase quantity">+</button></span><button class="link" data-q="${i},-99">Remove</button></div></div></div>`}).join(''):`<div class="empty"><h3>Your bag is empty</h3><a class="btn" href="collection.html?c=new-arrivals">Shop new arrivals</a></div>`;
 $('#bfoot').hidden=!bag.length;$('#bfoot').style.display=bag.length?'':'none';
 $('#bfoot').innerHTML=`<div class="code"><label class="vh" for="dc">Discount code</label><input class="input" id="dc" placeholder="Discount code"><button class="btn btn--line btn--sm" data-note="Discount codes stay with Shopify on the live store">Apply</button></div><div class="tot num"><span>Estimated total</span><span>${money(bag.reduce((a,l)=>a+l.q*by(l.h).p,0))}</span></div><button class="btn btn--full" data-note="Preview only. Checkout is untouched on the live store">Check out</button><a class="link" style="justify-self:center" href="cart.html">View bag</a><p class="note">Design preview. Nothing here reaches the real store.</p>`}
const cp=()=>{const c=$('#cartpage');if(!c)return;if(!bag.length){c.innerHTML='<div class="empty"><h2>Your bag is empty</h2><a class="btn" href="collection.html?c=new-arrivals">Continue shopping</a></div>';return}
 c.innerHTML=`<div class="cp-l">${bag.map((l,i)=>{const p=by(l.h);return `<article class="cp"><a class="cp-i" href="${url(p)}">${pic(p.i[0],p.n)}</a><div class="cp-t"><h2><a href="${url(p)}">${p.n}</a></h2>${l.s?`<span class="muted">Size ${l.s}</span>`:''}${price(p)}</div><div class="cp-q"><span class="qty"><button data-q="${i},-1" aria-label="Decrease quantity">−</button><span class="num">${l.q}</span><button data-q="${i},1" aria-label="Increase quantity">+</button></span><button class="link" data-q="${i},-99">Remove</button></div><b class="cp-s num">${money(p.p*l.q)}</b></article>`}).join('')}</div><aside class="sum"><h2>Summary</h2><div class="code"><input class="input" aria-label="Discount code" placeholder="Discount code"><button class="btn btn--line btn--sm" data-note="Discount codes stay with Shopify on the live store">Apply</button></div><div class="tot num"><span>Estimated total</span><span>${money(bag.reduce((a,l)=>a+l.q*by(l.h).p,0))}</span></div><button class="btn btn--full" data-note="Preview only. Checkout is untouched on the live store">Check out</button><p class="slot slot--sm">Express checkout buttons load here</p><p class="note">Delivery charges are calculated at checkout. Sample items are added for this preview.</p></aside>`};
function add(h,s,n=1,b){const go=()=>{const l=bag.find(l=>l.h===h&&l.s===s);l?l.q+=n:bag.push({h,s,q:n});draw(1);const bt=b&&b.textContent;if(b){b.classList.remove('busy');b.textContent='Added';setTimeout(()=>b.textContent=bt,1500)}setTimeout(()=>open('bag'),b?420:0)};
 if(b){b.classList.add('busy');setTimeout(go,480)}else go()}
draw();

const sizes=(p,id)=>`<div class="sizes">${p.s.map(([s,ok])=>`<label class="${ok?'':'out'}"><input type="radio" name="${id}" value="${s}"${s===(p.s.find(x=>x[1])||p.s[0])[0]?' checked':''}><span>${s}${ok?'':'<span class="vh"> sold out</span>'}</span></label>`).join('')}</div>`;
function quick(h){const p=by(h);if(!p.s.length)return add(h,'');$('#quick').innerHTML=`<div class="d-head"><h2>${p.n}</h2>${X}</div><div class="qa">${pic(p.i[0],p.n)}<div>${price(p)}<fieldset><legend class="opt-head">Size</legend>${sizes(p,'qs')}</fieldset><button class="btn btn--full" data-qadd="${h}">Add to bag</button><a class="link" style="justify-self:start" href="${url(p)}">View full details</a></div></div>`;
 const sync=()=>{const ok=p.s.find(x=>x[0]===$('#quick input:checked').value)[1],b=$('[data-qadd]');b.disabled=!ok;b.textContent=ok?'Add to bag':'Sold out'};$('#quick').onchange=sync;open('quick')}

/* Turntable: steps through Front, Side, Back like stop motion */
function turntable(el,views,btns,onView){let at=0,busy;const im=$$('img',el);
 const set=i=>{at=i;im.forEach((m,k)=>m.classList.toggle('on',k===i));$$('button',btns).forEach((b,k)=>b.setAttribute('aria-pressed',k===i));onView&&onView(views[i][1])};
 const go=to=>{clearInterval(busy);if(calm||Math.abs(to-at)<2)return set(to);const d=Math.sign(to-at);set(at+d);busy=setInterval(()=>{if(at===to)return clearInterval(busy);set(at+d)},130)};
 $$('button',btns).forEach((b,i)=>b.addEventListener('click',()=>go(i)));
 let x0=null,a0;el.addEventListener('pointerdown',e=>{clearInterval(busy);x0=e.clientX;a0=at;el.setPointerCapture(e.pointerId)});
 el.addEventListener('pointermove',e=>{if(x0===null)return;const n=Math.max(0,Math.min(im.length-1,a0+Math.round((x0-e.clientX)/90)));if(n!==at)set(n)});
 ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,()=>x0=null));
 set(0);return{go,set}}
const spin=p=>['Front','Side','Back'].map(l=>view(p,l)).filter(Boolean).sort((a,b)=>'FSB'.indexOf(a[1][0])-'FSB'.indexOf(b[1][0]));
const vbtn=v=>v.map(x=>`<button aria-pressed="false">${x[1]}</button>`).join('');

/* Home */
const hero=$('.hero');
if(hero&&$('.turn',hero)){const p=by('oversized-t-shirt-estd-1978-invisible'),v=spin(p),t=$('.turn',hero),b=$('.views',hero);t.innerHTML=v.map(x=>pic(x,`${p.n}, ${x[1].toLowerCase()}`,'',0)).join('');b.innerHTML=vbtn(v);$('.hero-p').innerHTML=`<b>${p.n}</b>${price(p)}`;
 const l=$$('h1 span',hero),tb=turntable(t,v,b,n=>{l[0].classList.toggle('lit',n!=='Back');l[1].classList.toggle('lit',n==='Back')});
 let touched;hero.addEventListener('pointerdown',()=>touched=1);hero.addEventListener('keydown',()=>touched=1);
 if(calm)tb.set(v.length-1);else Promise.all($$('img',t).map(i=>i.decode().catch(()=>{}))).then(()=>setTimeout(()=>touched||tb.go(v.length-1),1300))}
$$('[data-grid]').forEach(g=>g.innerHTML=collections[g.dataset.grid].h.slice(0,+g.dataset.n||99).map((h,i)=>card(by(h),i)).join(''));
const rail=$('.rail');
if(rail){rail.innerHTML=['herostic-oversized-graphic-t-shirt-for-men-tribal-print','black-wasted-doctor-sleeve','classic-fall-in-rise-tees','black-butterfly-doctor-sleeve','storm-lightning-t-shirt','night-watcher-owl-oversized-t-shirt-for-men','raglan-hope-oversize-t-shirt'].map(by).map((p,i)=>`<a href="${url(p)}" draggable="false"><div class="pic" data-wipe style="--i:${i}">${pic(view(p,'Back'),`${p.n}, back print`).replace('<img','<img draggable="false"')}</div><b>${p.n}</b>${price(p)}</a>`).join('');
 let x,s,m;rail.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;x=e.clientX;s=rail.scrollLeft;m=0});addEventListener('pointermove',e=>{if(x==null)return;if(Math.abs(e.clientX-x)>6){m=1;rail.classList.add('drag')}if(m)rail.scrollLeft=s-(e.clientX-x)});addEventListener('pointerup',()=>{x=null;setTimeout(()=>rail.classList.remove('drag'),0)});
 $$('[data-rail]').forEach(b=>b.addEventListener('click',()=>rail.scrollBy({left:b.dataset.rail*rail.clientWidth*.6,behavior:calm?'auto':'smooth'})))}
const cl=$('.cine-list');
if(cl){const ps=collections[cl.dataset.c||'cinematic-collections'].h.slice(0,+cl.dataset.n||6).map(by);cl.innerHTML=ps.map((p,i)=>`<a href="${url(p)}" class="${i?'':'on'}"><span>${p.n.replace(/ Tee$/,'')}</span>${price(p)}</a>`).join('');$('.cine-pic').innerHTML=ps.map((p,i)=>pic(view(p,'Back')||p.i[0],`${p.n}, back print`,i?'':'on')).join('');
 const as=$$('a',cl),im=$$('.cine-pic img'),sel=i=>{if(as[i].classList.contains('on'))return;im.forEach(m=>m.classList.remove('was'));$('.cine-pic .on')?.classList.add('was');im.forEach((m,k)=>m.classList.toggle('on',k===i));as.forEach((a,k)=>a.classList.toggle('on',k===i))};
 as.forEach((a,i)=>{a.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&sel(i));a.addEventListener('focus',()=>sel(i))});
 if(matchMedia('(hover:none),(max-width:749px)').matches){const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&sel(as.indexOf(e.target))),{rootMargin:'-62% 0px -32%'});as.forEach(a=>io.observe(a))}}
$$('.compare input').forEach(r=>r.addEventListener('input',()=>r.parentNode.style.setProperty('--x',r.value+'%')));

/* Product page */
if(document.body.dataset.page==='product'){const p=by(q.get('p'))||by('oversized-t-shirt-estd-1978-invisible'),v=spin(p),rest=p.i.filter(i=>!v.includes(i));document.title=p.n+' – Herostic preview';
 const S=$('.stage');if(S){$('.stage-t')&&($('.stage-t').textContent=p.n.replace(/ Tee$/,'').split(' / ').pop());S.innerHTML=v.map(x=>pic(x,`${p.n}, ${x[1].toLowerCase()}`,'',0)).join('');const vb=$('.stage-wrap .views');vb.innerHTML=vbtn(v);vb.hidden=v.length<2;if(v.length<2)vb.style.display='none';turntable($('.stage'),v,vb);
 $('.zoom').innerHTML=ic('zoom');$('.zoom').onclick=()=>zoom($('.stage .on').getAttribute('src'))}
 $('.more').innerHTML=(S?rest:p.i).map((x,i)=>`<button data-zoom="${img(x[0])}" aria-label="Enlarge: ${x[1].toLowerCase()}">${pic(x)}</button>`).join('');
 const size=p.s.length?`<fieldset><legend class="vh">Size</legend><div class="opt-head"><b>Size</b><button class="link" data-chart>Size chart</button></div>${sizes(p,'size')}</fieldset>`:'';
 $('.buy').innerHTML=`<div class="bi"><div style="display:grid;gap:.75rem"><h1>${p.n}</h1><div class="row">${price(p)}${badge(p)}</div></div><div class="slot slot--sm"><span><b>Judge.me</b> star rating loads here</span></div></div><div class="bo">${size}${p.o.filter(o=>o[0]!=='Age group').map(([n,o])=>o.length>1?`<fieldset><legend class="opt-head"><b>${n}</b></legend><div class="sizes">${o.map((c,i)=>`<label><input type="radio" name="o-${n}" ${i?'':'checked'}><span style="padding-inline:1rem">${c}</span></label>`).join('')}</div></fieldset>`:`<p><b>${n}</b> &nbsp;${o[0]}</p>`).join('')}<p class="stock" role="status"></p><div class="add"><span class="qty"><button data-n="-1" aria-label="Decrease quantity">−</button><span class="num" id="qn">1</span><button data-n="1" aria-label="Increase quantity">+</button></span><button class="btn" id="atb">Add to bag</button><button class="btn btn--line" id="bin" data-note="Shopify's own express checkout button sits here">Buy it now</button></div></div><details class="desc" open><summary>Description</summary><div>${p.b}</div></details>`;
 const st=$('.sticky');st.innerHTML=`<div class="wrap">${pic(p.i[0])}<div><b>${p.n}</b>${price(p)}</div><button class="btn btn--amber btn--sm" id="atb2">Add to bag</button></div>`;
 const pick=()=>$('.buy input[name=size]:checked')?.value||'',sync=()=>{const s=pick(),ok=p.s.length?p.s.find(x=>x[0]===s)[1]:p.a;$('.stock').textContent=ok?'In stock':'Out of stock';$('.stock').classList.toggle('no',!ok);['#atb','#atb2','#bin'].forEach(b=>$(b).disabled=!ok);['#atb','#atb2'].forEach(b=>$(b).textContent=ok?'Add to bag':'Sold out')};sync();$('.buy').addEventListener('change',sync);
 let n=1;$$('[data-n]').forEach(b=>b.onclick=()=>$('#qn').textContent=n=Math.max(1,n+ +b.dataset.n));$('#atb').onclick=e=>add(p.h,pick(),n,e.currentTarget);$('#atb2').onclick=e=>add(p.h,pick(),n,e.currentTarget);
 const stick=()=>st.classList.toggle('on',$('.add').getBoundingClientRect().bottom<0);addEventListener('scroll',stick,{passive:true});stick();
 const c=Object.entries(collections).find(([k,c])=>k!=='new-arrivals'&&c.h.includes(p.h))||Object.entries(collections)[0];$('#rec').innerHTML=c[1].h.filter(h=>h!==p.h).slice(0,4).map((h,i)=>card(by(h),i)).join('')}
const zoom=s=>{$('#zoom div').innerHTML=`<img src="${s}" alt="Enlarged product view">`;open('zoom')};
const chart=()=>{$('#quick').innerHTML=`<div class="d-head"><h2>Size chart</h2>${X}</div><table><thead><tr><th>Size</th><th>Chest, flat</th><th>Length</th><th>Sleeve</th></tr></thead><tbody>${[['S','20','26','9'],['M','21','27','9.5'],['L','22','28','10'],['XL','23','29','10.5']].map(r=>`<tr>${r.map((c,i)=>`<td>${c}${i?' in':''}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="note" style="margin-top:1rem">Sample figures from the Ganapathy tees. On the live store this opens each product's own size chart image.</p>`;open('quick')};

/* Collection */
if(document.body.dataset.page==='collection'){const key=q.get('c')||'new-arrivals',c=collections[key]||{t:key==='travel-collections'?'Travel':'Collection',h:[]},all=c.h.map(by),g=$('#cgrid'),form=$('.bar form');document.title=c.t+' – Herostic preview';$('.coll-head h1 span').textContent=c.t;$('.coll-head h1').style.setProperty('--n',c.t.length);
 $('.tabs').innerHTML=Object.entries(collections).map(([k,x])=>`<a href="collection.html?c=${k}"${k===key?' aria-current="page"':''}>${x.t}</a>`).join('');
 const sz=['XS','S','M','L','XL','2XL'].filter(s=>all.some(p=>p.s.some(x=>x[0]===s)));$('#fs').innerHTML=sz.map(s=>`<label><input type="checkbox" name="size" value="${s}">${s}</label>`).join('');
 const run=()=>{const f=new FormData(form),S=f.getAll('size'),A=f.getAll('avail'),R=f.getAll('price');let r=all.filter(p=>(!S.length||p.s.some(x=>S.includes(x[0])&&x[1]))&&(!A.length||A.includes(p.a?'In stock':'Out of stock'))&&(!R.length||R.includes(p.p<450?'Under Rs. 450':'Rs. 450 and above')));
  const o=$('#sort').value;if(o==='lo')r.sort((a,b)=>a.p-b.p);if(o==='hi')r.sort((a,b)=>b.p-a.p);if(o==='az')r.sort((a,b)=>a.n.localeCompare(b.n));
  g.innerHTML=r.map(card).join('')||`<div class="empty" style="grid-column:1/-1"><h3>${all.length?'No tees match those filters':'Nothing here yet'}</h3>${all.length?'<button class="btn" data-clear>Clear filters</button>':'<a class="btn" href="collection.html?c=new-arrivals">Shop new arrivals</a>'}</div>`;$$('[data-n-items]').forEach(e=>e.textContent=`${r.length} item${r.length===1?'':'s'}`);
  $('.chips').innerHTML=[...S,...A,...R].map(v=>`<button type="button" data-un="${v}" aria-label="Remove filter ${v}">${v} ×</button>`).join('');observe()};
 const upd=()=>document.startViewTransition&&!calm?document.startViewTransition(run):run();
 form.addEventListener('change',upd);form.addEventListener('submit',e=>{e.preventDefault();form.classList.remove('sheet');document.body.classList.remove('lock')});$('#sort').addEventListener('change',upd);
 $('.f-open').onclick=()=>{form.classList.add('sheet');document.body.classList.add('lock');$$('.f',form).forEach(d=>d.open=true);$('.sheet-head button').focus()};$('.sheet-head button').innerHTML=ic('x');$('.sheet-head button').onclick=()=>form.requestSubmit();
 addEventListener('keydown',e=>{if(e.key==='Escape'){if(form.matches('.sheet'))form.requestSubmit();else $$('.f[open]').forEach(d=>d.open=false)}});
 document.addEventListener('click',e=>{if(!form.matches('.sheet')&&!(D==='b'&&innerWidth>1023))$$('.f[open]').forEach(d=>d.contains(e.target)||(d.open=false));const u=e.target.closest('[data-un]');if(u){$$('input',form).find(i=>i.value===u.dataset.un).checked=false;upd()}if(e.target.closest('[data-clear]')){form.reset();upd()}});
 $$('.dens button').forEach(b=>b.onclick=()=>{$$('.dens button').forEach(x=>x.setAttribute('aria-pressed',x===b));const f=()=>{if(b.dataset.d){g.style.setProperty('--cols',innerWidth<750?1:2)}else g.style.removeProperty('--cols')};document.startViewTransition&&!calm?document.startViewTransition(f):f()});
 if(D==='b'&&innerWidth>1023)$$('.f',form).forEach(d=>d.open=true);
 run()}

/* Search page */
if(page==='search'){const i=$('#pq'),t0=q.has('q')?q.get('q'):'black';i.value=t0;const run=()=>{const t=i.value.trim().toLowerCase(),r=t?products.filter(p=>(p.n+' '+p.t).toLowerCase().includes(t)):[],o=$('#psort').value;if(o)r.sort((a,b)=>o==='lo'?a.p-b.p:b.p-a.p);$('#pstat').textContent=t?`${r.length} result${r.length===1?'':'s'} for “${i.value.trim()}”`:'Type to search the store';$('#pres').innerHTML=r.map(card).join('')||(t?'<div class="empty" style="grid-column:1/-1"><h2>No results</h2><p>Check the spelling or use a different word.</p><a class="btn" href="collection.html?c=new-arrivals">Shop new arrivals</a></div>':'');observe()};i.addEventListener('input',run);$('#psort').addEventListener('change',run);$('.srch form').addEventListener('submit',e=>{e.preventDefault();run()});run()}
$$('[data-form]').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();toast(f.dataset.form)}));
const pl=$('[data-play]');if(pl)pl.onclick=()=>$$('.mo').forEach(m=>{m.classList.remove('go');void m.offsetWidth;m.classList.add('go')});

/* C homepage reel: title cards */
const reel=$('.reel');
if(reel){const R=[['toxic-tees','Rocking Star'],['black-wasted-doctor-sleeve','Wasted'],['toxic-tees-1','Toxic Yash'],['black-butterfly-doctor-sleeve','Butterfly']].map(([h,t])=>[by(h),t]);
 $('.reel-s').innerHTML=R.map(([p,t],i)=>`<div class="rs" ${i?'inert':''}>${pic(p.i[0],`${p.n}, front`,'',0)}<div class="rs-t"><h${i?2:1} style="--n:${t.length}">${t}</h${i?2:1}><div class="row"><a class="btn btn--amber" href="${url(p)}">Shop this tee</a>${price(p)}</div></div></div>`).join('');
 $('.reel-l').innerHTML=R.map(([p,t],i)=>`<button data-r="${i}">${t}</button>`).join('');
 const ss=$$('.rs'),bs=$$('[data-r]'),pb=$('[data-pause]');let at=-1,tm,on=!calm;const show=i=>{ss.forEach((s,k)=>{s.classList.toggle('was',k===at);s.classList.toggle('on',k===i);s.inert=k!==i});bs.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));at=i},tick=()=>{clearInterval(tm);if(on)tm=setInterval(()=>document.hidden||show((at+1)%R.length),5000);pb.textContent=on?'Pause':'Play'};
 bs.forEach((b,i)=>b.onclick=()=>{on=false;show(i);tick()});pb.onclick=()=>{on=!on;tick()};reel.addEventListener('focusin',e=>{if(on&&e.target!==pb&&e.target.matches(':focus-visible')){on=false;tick()}});show(0);tick()}

/* Review bar: for comparing designs, not part of any design */
const PG=[['home','Home','home.html'],['collection','Collection','collection.html?c=new-arrivals'],['product','Product','product.html'],['cart','Cart','cart.html'],['search','Search results','search.html'],['collections','All collections','collections.html'],['about','About (proposed)','about.html'],['contact','Contact','contact.html'],['policy','Policies','page.html'],['blog','Blog','blog.html'],['article','Article','article.html'],['404','Page not found','404.html'],['password','Opening soon','password.html'],['gift','Gift card','gift-card.html'],['nav','Header and menus','navigation.html'],['kit','Components','components.html']];
window.HXPG=PG;
if(self===top){document.documentElement.classList.add('rbar');const sw=d=>{const u=new URLSearchParams(location.search);u.set('d',d);return '?'+u};
 document.body.insertAdjacentHTML('beforeend',`<div class="rb" role="region" aria-label="Design review"><a href="index.html">All pages</a><select aria-label="Page">${PG.map(([k,t,u])=>`<option value="${u}"${k===page?' selected':''}>${t}</option>`).join('')}</select><div>${[['a','Turn Around'],['b','Sunlit Everyday'],['c','First Show']].map(([k,t])=>`<a href="${sw(k)}"${k===D?' aria-current="true"':''}><b>${k.toUpperCase()}</b><span> ${t}</span></a>`).join('')}</div></div>`);
 $('.rb select').onchange=e=>location.href=e.target.value+(e.target.value.includes('?')?'&':'?')+KEEP}

observe();window.HXUI.observe=observe;

document.addEventListener('click',e=>{const t=e.target.closest('button,a');if(!t)return;const d=t.dataset;
 if(d.open)open(d.open);else if('close' in d)close(t.closest('dialog'));else if(d.quick)quick(d.quick);else if(d.qadd)add(d.qadd,$('#quick input:checked').value);
 else if('turn' in d){const on=t.closest('.card').classList.toggle('turned');t.setAttribute('aria-pressed',on)}
 else if(d.q){const[i,n]=d.q.split(',').map(Number);bag[i].q+=n;if(bag[i].q<1)bag.splice(i,1);draw()}
 else if(d.zoom)zoom(d.zoom);else if('chart' in d)chart();else if(d.mega==='x')window.HXUI.mega();
 if(d.note){if(t.tagName==='A')e.preventDefault();toast(d.note)}});
})();
