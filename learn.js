// Turns learn-content.js into web pages. pages(root) is the website; draft() is one private file with everything.
const { ch, extra, loans, S, big } = require('./learn-content.js'), names = Object.fromEntries(require('./pages.js').map(p => [p.slug, p.h1]));
const all = [...ch, ...extra, ...loans], byId = Object.fromEntries(all.map(a => [a.id, a])), DATE = '28 December 2026';
const css = `:root{color-scheme:light dark;--bg:light-dark(#fff,#070f26);--ink:light-dark(#0b1f4b,#eef2ff);--dim:light-dark(#4a5878,#a9b5d6);--line:light-dark(#cfd6e6,#2a3963);--band:light-dark(#0b1f4b,#0f2657);--hot:light-dark(#d00f56,#ff6b9d);--pink:light-dark(#fdeaf1,#2c1531);--c1:light-dark(#0b1f4b,#8fabff)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "Red Hat Text",system-ui,sans-serif;overflow-x:clip}
h1,h2,h3{font-family:"Red Hat Display",system-ui,sans-serif;font-weight:700;line-height:1.1;margin:0;text-wrap:balance}h1{font-size:clamp(34px,5.4vw,52px)}h2{font-size:26px;margin:38px 0 12px}h3{font-size:20px}
a{color:inherit;text-underline-offset:3px}a:hover{color:var(--hot)}:focus-visible{outline:3px solid var(--hot);outline-offset:2px}
h1:focus{outline:0}
.w{max-width:1140px;margin:auto;padding-inline:clamp(16px,4vw,48px)}p{margin:0 0 12px;max-width:66ch}
header,footer{background:var(--band);color:#fff}header a:hover,footer a:hover{color:#ffb3cd}nav{display:flex;flex-wrap:wrap;gap:0 24px;padding-block:8px}nav a{color:#fff;font-weight:600;text-decoration:none;min-height:44px;display:flex;align-items:center}
.top{padding-block:24px 40px}.top p{margin:14px 0 0;color:#d5def7;font-size:19px}
.art{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:0 60px;padding-block:36px 48px}.story{font-size:20px;color:var(--dim)}
.idea{background:var(--pink);padding:20px 24px;border-radius:8px;font-size:20px;line-height:1.45;margin:20px 0 0;max-width:none}
aside>div{margin-bottom:28px}aside h2{margin-top:0;font-size:20px}aside a{display:block;padding:9px 0;border-top:1px solid var(--line)}
.todo label{display:flex;gap:12px;padding:10px 0;border-top:1px solid var(--line);cursor:pointer;line-height:1.4}.todo input{width:22px;height:22px;flex:none;accent-color:var(--hot);margin:0}
.todo input:checked+span{text-decoration:line-through;color:var(--dim)}
table{width:100%;border-collapse:collapse;font-size:16px;margin:0 0 14px}th,td{text-align:left;padding:10px 12px 10px 0;border-bottom:1px solid var(--line);vertical-align:top}td:first-child{font-weight:600}
dt{font-weight:600;margin-top:12px}dd{margin:0;max-width:66ch}dl{margin:0 0 12px}ol,ul{margin:0 0 12px;padding-left:22px;max-width:66ch}li{margin:6px 0}
.steps{list-style:none;padding:0;counter-reset:n}.steps li{counter-increment:n;display:flow-root;padding:12px 0 12px 46px;border-top:1px solid var(--line);position:relative;margin:0}.steps li::before{content:counter(n);position:absolute;left:0;top:11px;width:30px;height:30px;border-radius:50%;background:var(--hot);color:var(--bg);font-weight:600;text-align:center;line-height:30px;font-size:15px}
figure{margin:28px 0}figcaption{font-weight:600;margin-bottom:8px}.b{margin:8px 0}.b span{display:flex;justify-content:space-between;gap:12px;font-size:15px}.b i{display:block;height:26px;border-radius:4px;background:var(--c1);min-width:3px}.b:nth-of-type(1) i{background:var(--hot)}
.src{font-size:14px;color:var(--dim)}.src p{max-width:none}
.next{border-top:1px solid var(--line);padding-block:20px 48px;display:flex;flex-wrap:wrap;gap:8px 32px;justify-content:space-between}.next a{min-height:44px;display:flex;align-items:center;font-weight:600}
.hub{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 48px}.hub a{display:block;padding:14px 0;border-top:1px solid var(--line);text-decoration:none}.hub b{display:block;font-size:18px}.hub span{color:var(--dim)}
.sos{display:block;background:var(--hot);color:var(--bg);padding:16px 22px;border-radius:8px;font-weight:600;text-decoration:none;margin:32px 0 0}.sos:hover{color:var(--bg);text-decoration:underline}
footer{padding-block:22px;font-size:14px}footer p{margin:0;max-width:none;color:#d5def7}
.jar{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:32px;align-items:end}.jar svg{display:block;width:100%;max-height:260px}.jar .top{padding-bottom:44px}
@media(max-width:820px){.art{grid-template-columns:minmax(0,1fr)}aside{margin-top:32px}.jar,.hub{grid-template-columns:minmax(0,1fr)}.jar .top{padding-bottom:12px}}
@media(max-width:600px){.stack thead{display:none}.stack tr{display:block;padding:10px 0;border-bottom:1px solid var(--line)}.stack td{display:block;border:0;padding:2px 0}.stack td[data-l]::before{content:attr(data-l) ": ";color:var(--dim)}}
@media print{header nav,aside,.next,footer,.sos{display:none}header{background:none;color:#000}.top p{color:#000}.art{display:block}}`;
const label = h => h.replace(/<table class="stack">.*?<\/table>/gs, t => { const n = [...t.matchAll(/<th>(.*?)<\/th>/g)].map(m => m[1]); return t.replace(/<tr>(<td>.*?)<\/tr>/gs, (r) => { let i = 0; return r.replace(/<td>/g, () => i++ ? `<td data-l="${n[i - 1]}">` : '<td>'); }); });
const val = (v, f) => f === 'n' ? String(v) : f === 'p' ? v.toFixed(1).replace(/\.0$/, '') + '%' : big(v);
const fig = c => { const m = Math.max(...c[1].map(x => x[1])); return `<figure><figcaption>${c[0]}</figcaption>${c[1].map(x => `<div class="b"><span><span>${x[0]}</span><b>${val(x[1], x[2])}</b></span><i style="width:${(x[1] / m * 100).toFixed(1)}%"></i></div>`).join('')}</figure>`; };
const group = a => ch.includes(a) ? ch : loans.includes(a) ? loans : extra;
const body = (a, L, h = 'h1') => {
  const g = group(a), i = g.indexOf(a), [x, y] = [g[i - 1], g[i + 1]];
  return `<div class="w"><div class="art"><div>${a.story ? `<p class="story">${a.story}</p>` : ''}<p class="idea">${a.idea}</p>${a.s.map((s, k) => `<h2>${s[0]}</h2>${label(s[1])}${k === 0 && a.chart ? fig(a.chart) : ''}`).join('')}${a.traps.length ? `<h2>Traps to dodge</h2><table class="stack"><thead><tr><th>Trap</th><th>Do this</th></tr></thead><tbody>${a.traps.map(t => `<tr><td>${t[0]}</td><td>${t[1]}</td></tr>`).join('')}</tbody></table>` : ''}
<div class="src"><h2>${a.src.length ? 'Sources' : 'About this page'}</h2>${a.src.length ? `<p>${a.src.map(k => `<a href="${S[k][1]}">${S[k][0]}</a>`).join(' · ')}</p>` : ''}<p>Written ${DATE}. Rules change, so check before you act. People in the stories are made up. This teaches; it is not personal advice.</p></div></div>
<aside><div class="todo"><h2>Do this today</h2>${a.todo.map((t, k) => `<label for="${a.id}-${k}"><input type="checkbox" id="${a.id}-${k}"><span>${t}</span></label>`).join('')}</div>${a.calc.length ? `<div><h2>Try it with your numbers</h2>${a.calc.map(c => `<a href="${L.calc(c)}">${names[c]}</a>`).join('')}</div>` : ''}${a.more ? `<div><h2>Read next</h2>${a.more.map(m => `<a href="${L.page(m)}">${byId[m].t}</a>`).join('')}</div>` : ''}</aside></div>
<div class="next">${x ? `<a href="${L.page(x.id)}">Back: ${x.t}</a>` : `<a href="${L.hub}">All chapters</a>`}${y ? `<a href="${L.page(y.id)}">Next: ${y.t}</a>` : x ? `<a href="${L.hub}">All chapters</a>` : ''}</div></div>`;
};
const jar = `<svg viewBox="0 0 420 260" role="img" aria-label="A jar of coins with a padlock"><path d="M60 60h190l14 26v150q0 24-24 24H70q-24 0-24-24V86z" fill="#1b3a7a"/><path d="M46 150h218v86q0 24-24 24H70q-24 0-24-24z" fill="#e0115f"/>${[[78, 150], [122, 146], [168, 151], [214, 147], [98, 170], [146, 168], [194, 170], [238, 168]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="28" ry="12" fill="#ff86ae" stroke="#a30a43" stroke-width="2"/>`).join('')}<rect x="50" y="36" width="210" height="28" rx="6" fill="#dbe2f5"/><rect x="50" y="52" width="210" height="12" rx="4" fill="#b4c1e4"/><path d="M66 96v120" stroke="#fff" stroke-opacity=".35" stroke-width="10" stroke-linecap="round"/><path d="M306 172v-26a32 32 0 0 1 64 0v26" fill="none" stroke="#b4c1e4" stroke-width="14"/><rect x="286" y="168" width="104" height="92" rx="12" fill="#f4f6fd"/><path d="M356 168h22q12 0 12 12v68q0 12-12 12h-22z" fill="#b4c1e4"/><circle cx="338" cy="206" r="11" fill="#0b1f4b"/><path d="M333 210h10l4 26h-18z" fill="#0b1f4b"/></svg>`;
const hubTop = '<h1>Don’t lose your money</h1><p>A simple guide to money choices, traps and scams in India. No jargon. No one is selling you anything.</p>';
const li = (a, L) => `<a href="${L.page(a.id)}"><b>${a.t}</b><span>${a.d}</span></a>`;
const hub = L => `<div class="w" style="padding-bottom:56px"><a class="sos" href="${L.page('scam-first-hour')}">Scammed right now? Call 1930, then open this page.</a><h2>The guide: 12 short chapters</h2><div class="hub">${ch.map(a => li(a, L)).join('')}</div><h2>Loan guide: types of loans and how to pay less</h2><div class="hub">${loans.map(a => li(a, L)).join('')}</div><h2>To print and share</h2><div class="hub">${extra.map(a => li(a, L)).join('')}</div></div>`;
const FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@700&family=Red+Hat+Text:wght@400;600&display=swap">';
const ticks = `for(const e of document.querySelectorAll('.todo input')){try{e.checked=localStorage.getItem('todo-'+e.id)==='1'}catch{}e.addEventListener('change',()=>{try{localStorage.setItem('todo-'+e.id,e.checked?'1':'0')}catch{}})}`;
const foot = `<footer><div class="w"><p>For learning only. India, ${DATE}. Fraud helpline: 1930.</p></div></footer>`;
const esc = s => s.replace(/<[^>]+>/g, '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const site = SITE => {
  const make = (a, root) => {
    const L = { calc: c => `${root}${c}/`, page: i => `${root}learn/${i}/`, hub: root + 'learn/' }, url = `${SITE}/learn/${a ? a.id + '/' : ''}`, t = a ? a.t : 'Money guide for India: loans, traps and scams', d = a ? `${a.d} ${a.idea}`.replace(/<[^>]+>/g, '').slice(0, 158) : 'Free, simple guide to money in India: budgeting, loans, insurance, investing, scams and how to save on a home loan.';
    return `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t)}</title><meta name="description" content="${esc(d)}"><meta property="og:type" content="article"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(d)}">${SITE ? `<link rel="canonical" href="${url}"><meta property="og:image" content="${SITE}/share.png">` : ''}<link rel="icon" href="${root}icon.svg" type="image/svg+xml">${FONT}<style>${css}</style></head><body><header><div class="w"><nav><a href="${L.hub}">Money guide</a><a href="${root}">Calculators</a></nav>${a ? `<div class="top"><h1>${a.t}</h1><p>${a.d}</p></div>` : `<div class="jar"><div class="top">${hubTop}</div>${jar}</div>`}</div></header><main>${a ? body(a, L) : hub(L)}</main>${foot}<script>${ticks}</script></body></html>\n`;
  };
  return [['learn/index.html', make(null, '../')], ...all.map(a => [`learn/${a.id}/index.html`, make(a, '../../')])];
};
const draft = base => {
  const L = { calc: c => `${base}/${c}/`, page: i => '#' + i, hub: '#home' };
  return `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Money guide draft</title><meta name="claude:search" content="Draft of a plain-English money guide for India: 12 short chapters on budgeting, insurance, investing and scams, a loan guide on home, car, gold and education loans, and two print pages. Readers open a chapter, tick a to-do list and follow links to calculators. Navy, white and magenta.">${FONT}<style>${css}</style></head><body><header><div class="w"><nav><a href="#home">Money guide</a><a href="${base}/">Calculators</a></nav></div></header><main><section id="p-home"><header><div class="w jar"><div class="top">${hubTop}</div>${jar}</div></header>${hub(L)}</section>${all.map(a => `<section id="p-${a.id}" hidden><header><div class="w"><div class="top"><h1 tabindex="-1">${a.t}</h1><p>${a.d}</p></div></div></header>${body(a, L)}</section>`).join('\n')}</main>${foot}<script>{${ticks}
const go=e=>{const w='p-'+(location.hash.slice(1)||'home'),s=document.querySelectorAll('main>section'),on=document.getElementById(w)||s[0];s.forEach(x=>x.hidden=x!==on);if(e){scrollTo(0,0);on.querySelector('h1').focus({preventScroll:true})}};addEventListener('hashchange',go);go()}</script></body></html>\n`;
};
module.exports = { site, draft, urls: ['learn/', ...all.map(a => `learn/${a.id}/`)] };
if (require.main === module) { require('fs').writeFileSync(process.argv[2], draft('https://mayankagrawal.in/money-calculators')); console.log('draft', all.length, 'pages'); }
