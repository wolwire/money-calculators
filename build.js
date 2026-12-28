// Makes the public website: one real page per calculator.
// Use:  SITE=https://mayankagrawal.in/money-calculators node build.js   (SITE adds the sitemap and the tags that need a full address)
const fs = require('fs'), path = require('path'), C = require('./calcs.js'), pages = require('./pages.js');
const SITE = (process.env.SITE || '').replace(/\/+$/, ''), OUT = process.env.OUT || path.join(__dirname, 'docs');
const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const put = (s, a, b) => { if (!s.includes(a)) throw Error('Missing in index.html: ' + a); return s.replace(a, () => b); };
const SYM = { INR: '₹', USD: '$' };
const show = (v, t, cur) => { const l = cur === 'INR' ? 'en-IN' : 'en-US', n = (d, m = 0) => Math.abs(v).toLocaleString(l, { maximumFractionDigits: d, minimumFractionDigits: m });
  if (t === 'mo') { const y = Math.floor(v / 12), m = v % 12, s = (k, w) => k + ' ' + w + (k === 1 ? '' : 's'); return y ? s(y, 'year') + (m ? ' ' + s(m, 'month') : '') : s(m, 'month'); }
  return (v < 0 ? '−' : '') + (t === 'p' ? n(2) + '%' : t === 'n' ? n(2) : t === 'y' ? n(1) + (v === 1 ? ' year' : ' years') : SYM[cur] + (t === 'c' ? n(2, 2) : n(0))); };
const links = {};
for (const p of pages) { const l = links[p.id] ||= {}; l['*'] ||= p.slug; if (p.force) l[p.cur] ||= p.slug; }
for (const c of C.list) if (!links[c.id]) throw Error('No page for ' + c.id);
const calc = p => C.list.find(c => c.id === p.id);
const answer = (p, over = {}) => {
  const o = {}; for (const f of C.fields(calc(p), p.cur)) { const v = over[f[0]] ?? p.preset?.[f[0]] ?? (p.cur === 'INR' ? f[3] : f[4]); o[f[0]] = Array.isArray(f[2]) && !/^\d+$/.test(v) ? v : +v; }
  const r = calc(p).run(o, p.cur); if (r.bad) throw Error(p.slug + ': ' + r.bad); return { o, r };
};
const learn = p => {
  const fs = C.fields(calc(p), p.cur), { o, r } = answer(p), val = f => Array.isArray(f[2]) ? f[2].find(x => x[0] === String(o[f[0]]))[1] : show(o[f[0]], f[2], p.cur);
  let t = '';
  if (p.vary) {
    const f = fs.find(f => f[0] === p.vary[0]), rs = p.vary[1].map(v => [v, answer(p, { [f[0]]: v }).r.big]);
    if (new Set(rs.map(x => x[1][0])).size > 1) throw Error(p.slug + ': answers change meaning');
    t = `<h2>Quick answers</h2><p class="dim">Everything else as in the example.</p><table><thead><tr><th>${esc(f[1])}</th><th>${esc(rs[0][1][0])}</th></tr></thead><tbody>${rs.map(x => `<tr><td>${show(x[0], f[2], p.cur)}</td><td>${show(x[1][1], x[1][2], p.cur)}</td></tr>`).join('')}</tbody></table>`;
  }
  return `<section class="learn"><h2>Example</h2><p>${fs.map(f => esc(f[1]) + ': ' + esc(val(f))).join('. ')}.</p><p><b>${esc(r.big[0])}: ${show(r.big[1], r.big[2], p.cur)}.</b></p>${t}<h2>The sum</h2><p>${esc(p.sum)}</p><h2>Questions</h2>${p.faq.map(q => `<div><h3>${esc(q[0])}</h3><p>${esc(q[1])}</p></div>`).join('')}</section>`;
};
const make = (p, root) => {
  const url = SITE + '/' + (p.slug ? p.slug + '/' : ''), ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: p.h1, description: p.desc, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, ...(SITE && { url }) };
  let h = put(src, '<title>Money calculators</title>', `<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta name="twitter:card" content="summary_large_image">
${SITE ? `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/share.png">\n` : ''}<link rel="icon" href="${root}icon.svg" type="image/svg+xml">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`);
  h = h.replace(/<meta name="claude:search"[^>]*>\n/, '');
  h = put(h, '<a href="#home">', `<a href="${root}">`);
  h = put(h, '<script src="calcs.js"></script>', `<script>self.PAGE=${JSON.stringify({ id: p.id, slug: p.slug, cur: p.cur, force: p.force, preset: p.preset, root, links })}</script>\n<script src="${root}calcs.js"></script>`);
  if (process.env.LEARN) h = put(h, '>Money calculators</a><label', `>Money calculators</a><a href="${root}learn/" style="margin-left:auto">Money guide</a><label`);
  const a = q => `<a href="${root}${q.slug}/">`;
  if (p.id) {
    h = put(h, 'id="hero" class="hero"', 'id="hero" class="hero" hidden'); h = put(h, 'id="home" class="w"', 'id="home" class="w" hidden');
    h = put(h, 'class="top" hidden', 'class="top"'); h = put(h, 'id="page" class="w" hidden', 'id="page" class="w"');
    h = put(h, '<h1>What do you want to work out?</h1>', '<p>What do you want to work out?</p>');
    h = put(h, 'tabindex="-1"></h1><p id="how"></p>', `tabindex="-1">${esc(p.h1)}</h1><p id="how">${esc(calc(p).how)}</p>`);
    h = put(h, '<!--learn-->', learn(p));
    h = put(h, '<div id="more"></div>', `<div id="more">${pages.filter(q => q !== p && calc(q).group === calc(p).group).map(q => a(q) + esc(q.h1) + '</a>').join('')}</div>`);
  } else {
    h = put(h, '<!--learn-->', '');
    h = put(h, '<div id="groups" class="groups"></div>', `<div id="groups" class="groups">${pages.map(q => a(q) + `<b>${esc(q.h1)}</b></a>`).join('')}</div>`);
    h = put(h, '<footer><div class="w">', `<footer><div class="w"><div class="pop" style="margin:0 0 12px">${pages.map(q => a(q) + esc(q.h1) + '</a>').join('')}</div>`);
  }
  return h;
};
fs.mkdirSync(OUT, { recursive: true });
const w = (f, s) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), s); };
w('index.html', make({ slug: '', h1: 'Money calculators', title: 'Free Money Calculators: SIP, EMI, Tax, Mortgage and More', desc: '24 free money calculators in simple words. SIP, EMI, income tax, mortgage, retirement and more. No sign-up.' }, './'));
for (const p of pages) w(p.slug + '/index.html', make(p, '../'));
fs.copyFileSync(path.join(__dirname, 'calcs.js'), path.join(OUT, 'calcs.js'));
w('icon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0b1f4b"/><circle cx="16" cy="16" r="9" fill="#e0115f"/><circle cx="16" cy="16" r="5.5" fill="none" stroke="#fff" stroke-width="2"/></svg>');
w('.nojekyll', '');
w('robots.txt', 'User-agent: *\nAllow: /\n' + (SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''));
// LEARN=1 also adds the money guide
const G = process.env.LEARN ? require('./learn.js') : null;
if (G) for (const [f, t] of G.site(SITE)) w(f, t);
if (SITE) w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...pages.map(p => p.slug + '/'), ...(G ? G.urls : [])].map(s => `<url><loc>${SITE}/${s}</loc></url>`).join('\n')}\n</urlset>\n`);
if (fs.existsSync(path.join(__dirname, 'share.png'))) fs.copyFileSync(path.join(__dirname, 'share.png'), path.join(OUT, 'share.png'));
console.log(pages.length + 1, 'pages in', OUT, SITE || '(no SITE set: no sitemap yet)');
