/* Colour options for design D. Only active with ?theme=name; without it the design keeps its normal colours. */
window.HXC={
black:{n:'Black and stone',t:'Plain and premium. The tees bring all the colour.',a:'#111216',on:'#fff',d:'#44464e',h:'#dcd8d0',f:'#111216',u:'#111216',l:'#111216',im:['07_0','07_3','07_1']},
orange:{n:'Burnt orange',t:'Warm and bold. Taken from the ESTD 1978 tee.',a:'#b9430f',on:'#fff',d:'#86300a',h:'#b9430f',f:'#fff',u:'#111216',l:'#a63a0b',im:['03_0','03_2','03_1']},
wine:{n:'Deep wine',t:'Rich and dramatic. Suits the cinema tees.',a:'#7d1128',on:'#fff',d:'#560a1a',h:'#7d1128',f:'#fff',u:'#4c0917',l:'#7d1128',im:['09_0','10_0','09_1']},
green:{n:'Forest green',t:'Calm and grown-up. Blends with your studio photos.',a:'#14503a',on:'#fff',d:'#0b3526',h:'#14503a',f:'#fff',u:'#0b3526',l:'#14503a',im:['00_0','00_1','00_2']},
marigold:{n:'Marigold and black',t:'Loud and young. Picks up the Urban Style print.',a:'#ffb91a',on:'#111216',d:'#eda400',h:'#ffb91a',f:'#111216',u:'#111216',l:'#111216',im:['02_0','02_1','02_2']},
chocolate:{n:'Chocolate and cream',t:'Earthy and vintage. The colours of the Raglan Hope sleeves.',a:'#5b3121',on:'#fff',d:'#3c1f14',h:'#5b3121',f:'#f6ead9',u:'#3c1f14',l:'#5b3121',im:['03_0','03_2','03_1']},
navy:{n:'Midnight navy',t:'Sharp and trusted. Makes the lightning print glow.',a:'#14254d',on:'#fff',d:'#0b1733',h:'#14254d',f:'#fff',u:'#0b1733',l:'#14254d',im:['07_0','07_3','07_1']},
purple:{n:'Royal purple',t:'Fan energy. Taken from the Superstar back print.',a:'#4a2684',on:'#fff',d:'#31175c',h:'#3d1f70',f:'#fff',u:'#26114a',l:'#4a2684',im:['05_2','05_3','05_1']},
teal:{n:'Peacock teal',t:'Fresh and festive. Sets off the white tees.',a:'#0b5c63',on:'#fff',d:'#063f45',h:'#0b5c63',f:'#fff',u:'#063f45',l:'#0b5c63',im:['10_0','10_1','06_0']},
gold:{n:'Night and gold',t:'Full dark site with gold. Looks the most expensive.',dark:1,a:'#e2b04a',on:'#111216',d:'#f0c66e',h:'#1b1813',f:'#eec06a',u:'#000',l:'#eabb58',im:['12_0','12_1','09_1']},
lime:{n:'Night and lime',t:'Full dark site with neon. Pure streetwear.',dark:1,a:'#c8f23a',on:'#111216',d:'#dcff62',h:'#c8f23a',f:'#111216',u:'#000',l:'#c8f23a',lt:1,im:['01_0','01_1','01_2']}};
(()=>{const k=new URLSearchParams(location.search).get('theme'),c=HXC[k];if(!c)return;window.HXT=c;const lt=c.lt=c.f==='#111216';
const s=document.createElement('style');s.textContent=`:root{--blue:${c.a};--deep:${c.d};--on:${c.on};--link:${c.l};--hero:${c.h};--hf:${c.f}}
.btn:not(.btn--line,.btn--white,:disabled,.busy),.count,.qs button:hover,.skip,.sz label:not(.out) input:checked+span,.compare i::after{color:var(--on)}.btn--line:hover,.btn--white:hover{color:#fff!important}
.util{background:${c.u}}.link,.seg [aria-pressed=true],.tabbar [aria-current],.perks .ic,.ship .ic,.crumb a:hover,.pol nav [aria-current],.post:hover h2{color:var(--link)}${c.l!==c.a||k==='black'?'.link{text-decoration:underline;text-underline-offset:.25em}':''}
:focus-visible,.sz input:focus-visible+span{outline-color:var(--link)}.input:focus,.find form:focus-within{border-color:var(--link)}
.chips .on{background:color-mix(in srgb,var(--blue) 16%,#fff);color:var(--ink)}.deal a:first-child,.abh,.soon,.gc{background:var(--hero);color:var(--hf)}
${lt?'.soon .logo img,.gc img{filter:none}.gc i{border-color:#111216}.sl:first-child .btn--white,.soon .btn--white{background:#111216;color:#fff}':''}${c.dark?`
:root{color-scheme:dark;--bg:#0d0e11;--soft:#1a1c21;--ink:#f3f1ec;--grey:#a9acb5;--line:#2c2f37;--green:#52d08d}
.head,.mega,.sug,.tabbar,.mbar,.stick,.flt.open,.flt-f,dialog,.qs,.find form:focus-within{background:#14161a}.zoomd{background:#000}
.head .logo img,.dh .logo img{filter:invert(1)}.tag,.heart,.btn--white,.gm figcaption,.zoomd .icon{color:#111216}.tag--f{background:#111216;color:#fff}.tag--o{color:#fff}.heart[aria-pressed=true] .ic{fill:#111216;stroke:#111216}
.btn--line{background:none;color:var(--ink)}.btn--line:hover,.btn--white:hover{background:var(--ink);color:#111216!important}
.tabs button,.chips a,.chips button,.sel,.input{background:#14161a;color:var(--ink)}.tabs [aria-pressed=true],.chips [aria-current]{background:var(--ink);color:#111216}.seg [aria-pressed=true]{background:#33363f}
.chips .on{background:#33363f}.deal a+a{background:#1f2229;color:#fff}.fit{color:#111216}.fit .btn--line{color:#111216;box-shadow:inset 0 0 0 1.5px #111216}.foot{background:#060708;color:#fff}.toast{background:var(--ink);color:#111216}.acc details>div,.prose{color:#d3d5da}
.ban-n.dk .d[aria-current=true] i,.ban-n.dk .p{background:#111216}.sz .out input:checked+span{color:var(--ink)}.save{background:#163d29;color:#9fe8bf}.flt i{box-shadow:inset 0 0 0 1px #777b85}`:''}`;
addEventListener('DOMContentLoaded',()=>document.head.append(s));document.head.append(s);
/* keep the colour while clicking around */
const fix=u=>{const x=new URL(u,location.href);if(/\.html$/.test(x.pathname)&&!/(index|color-options)\.html$/.test(x.pathname))x.searchParams.set('theme',k);return x.href};
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&!/^(mailto|tel):|^#/.test(a.getAttribute('href')))a.href=fix(a.href)},true);
document.addEventListener('submit',e=>{if(e.target.getAttribute('role')==='search'&&!e.target.theme){const i=document.createElement('input');i.type='hidden';i.name='theme';i.value=k;e.target.append(i)}},true)})();
