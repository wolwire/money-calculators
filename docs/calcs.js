// Every calculator: fields, sums and words. No page code here, so it can be tested alone.
// Field: [id, label, type, default for rupees, default for other money, min, max]
// type: m money, p percent, y years, n number, or a list of [value, label]
// Result: big [label, value, type], rows, parts (one bar), years {names, rows, stack}, note, bad (message)
{
const mrate = p => p / 1200;
const emi = (P, p, n) => { const r = mrate(p); return n <= 0 ? P : r ? P * r / (1 - (1 + r) ** -n) : P / n; };
const loanFor = (pay, p, n) => { const r = mrate(p); return r ? pay * (1 - (1 + r) ** -n) / r : pay * n; };
// Pays a loan month by month. Returns null if it never ends.
const payoff = (bal, p, pay) => {
  const r = mrate(p), left = [bal]; let interest = 0, n = 0;
  if (bal > 0 && pay <= bal * r) return null;
  while (bal > 0.005 && n < 12000) { const i = bal * r; interest += i; bal = Math.max(0, bal + i - pay); n++; if (n % 12 === 0 || bal <= 0.005) left.push(bal); }
  return bal > 0.005 ? null : { n, interest, left };
};
const slabs = (x, list) => list.reduce((t, [from, rate], i) => t + Math.max(0, Math.min(x, list[i + 1]?.[0] ?? Infinity) - from) * rate, 0);

// India, new regime, FY 2026-27
const IN = [[0, 0], [4e5, .05], [8e5, .1], [12e5, .15], [16e5, .2], [20e5, .25], [24e5, .3]];
const SUR = [[2e7, .25], [1e7, .15], [5e6, .1]];
const taxIndia = x => {
  let t = slabs(x, IN);
  if (x <= 12e5) t = 0; else t = Math.min(t, x - 12e5);
  const withSur = y => slabs(y, IN) * (1 + (SUR.find(s => y > s[0])?.[1] ?? 0));
  const s = SUR.find(s => x > s[0]);
  if (s) t = Math.min(withSur(x), withSur(s[0]) + x - s[0]);
  return t * 1.04;
};
// United States, federal, 2026
const RATES = [.1, .12, .22, .24, .32, .35, .37];
const US = {
  single: { std: 16100, more: 200000, cut: [0, 12400, 50400, 105700, 201775, 256225, 640600] },
  joint: { std: 32200, more: 250000, cut: [0, 24800, 100800, 211400, 403550, 512450, 768700] },
  head: { std: 24150, more: 200000, cut: [0, 17700, 67450, 105700, 201750, 256200, 640600] }
};
const taxUS = (x, who) => slabs(x, US[who].cut.map((c, i) => [c, RATES[i]]));
const fica = (pay, who) => Math.min(pay, 184500) * .062 + pay * .0145 + Math.max(0, pay - US[who].more) * .009;
const WHO = ['who', 'Filing as', [['single', 'Single'], ['joint', 'Married, filing together'], ['head', 'Head of household']], 'single', 'single'];
const place = cur => cur === 'INR' ? 'IN' : cur === 'USD' ? 'US' : 'XX';

const list = [
{ id: 'loan', also: 'home car personal loan emi monthly payment', group: 'Borrow', name: 'Loan EMI', ask: 'How much do I pay each month?', how: 'You borrow a big pile of money and give it back in small, equal pieces, plus a little extra.',
  f: [['amt', 'Loan amount', 'm', 5000000, 300000], ['rate', 'Interest a year', 'p', 8.5, 6.5, 0, 100], ['yrs', 'Years to pay', 'y', 20, 30, 1, 50]],
  run({ amt, rate, yrs }) {
    const n = Math.round(yrs * 12), e = emi(amt, rate, n), tot = e * n, r = mrate(rate), rows = []; let b = amt, pi = 0;
    for (let k = 1; k <= n; k++) { const i = b * r; pi += i; b = Math.max(0, b + i - e); if (k % 12 === 0 || k === n) rows.push([Math.ceil(k / 12), b, pi]); }
    return { big: ['You pay each month', e], rows: [['Extra you pay (interest)', tot - amt], ['Total you pay', tot]], parts: [['Loan', amt], ['Interest', tot - amt]], years: { names: ['Still owed', 'Interest so far'], rows } };
  } },
{ id: 'mortgage', also: 'home loan house payment', group: 'Borrow', name: 'Mortgage', ask: 'What will my house cost each month?', how: 'You pay for the house bit by bit. Home tax and insurance tag along.',
  f: [['price', 'Home price', 'm', 6000000, 400000], ['down', 'Money you put down', 'm', 1200000, 80000], ['rate', 'Interest a year', 'p', 8.5, 6.5, 0, 100], ['yrs', 'Years to pay', 'y', 20, 30, 1, 50], ['tax', 'Home tax a year', 'm', 6000, 4400], ['ins', 'Home insurance a year', 'm', 5000, 2000], ['hoa', 'Society or HOA fee each month', 'm', 3000, 0]],
  run({ price, down, rate, yrs, tax, ins, hoa }) {
    if (down > price) return { bad: 'The money you put down is more than the price.' };
    const n = Math.round(yrs * 12), L = price - down, e = emi(L, rate, n), x = tax / 12 + ins / 12 + hoa, r = mrate(rate), rows = []; let b = L, pi = 0;
    for (let k = 1; k <= n; k++) { const i = b * r; pi += i; b = Math.max(0, b + i - e); if (k % 12 === 0 || k === n) rows.push([Math.ceil(k / 12), b, pi]); }
    return { big: ['You pay each month', e + x], rows: [['Loan', L], ['Loan payment each month', e], ['Tax, insurance and fees each month', x], ['Interest over the whole loan', e * n - L]], parts: [['Loan payment', e], ['Home tax', tax / 12], ['Insurance', ins / 12], ['Fees', hoa]], years: { names: ['Still owed', 'Interest so far'], rows }, note: 'Leaves out loan insurance (PMI), which many US lenders add if you put down less than 20%.' };
  } },
{ id: 'affordability', also: 'eligibility how much house borrow', group: 'Borrow', name: 'Affordability', ask: 'How big a loan can I handle?', how: 'Only part of your pay should go to loans, so there is still enough left for food and fun.',
  f: [['inc', 'Income each month', 'm', 100000, 7000], ['debt', 'Loan payments you already make', 'm', 10000, 400], ['share', 'Most of your income for loans', 'p', 40, 36, 1, 100], ['rate', 'Interest a year', 'p', 8.5, 6.5, 0, 100], ['yrs', 'Years to pay', 'y', 20, 30, 1, 50], ['down', 'Money you can put down', 'm', 1000000, 40000]],
  run({ inc, debt, share, rate, yrs, down }) {
    const cap = inc * share / 100, pay = Math.max(0, cap - debt), L = loanFor(pay, rate, yrs * 12);
    return { big: ['Biggest loan', L], rows: [['New payment each month', pay], ['Price you can afford', L + down], ['Income left each month', inc - debt - pay]], parts: [['Existing loans', debt], ['New loan', pay], ['Left for you', Math.max(0, inc - debt - pay)]], note: pay ? 'Lenders may use a lower limit. Home tax and insurance are not included.' : 'Your current loans already use up the limit.' };
  } },
{ id: 'refinance', also: 'prepayment extra payment', group: 'Borrow', name: 'Refinance or prepay', ask: 'Do I save by switching or paying early?', how: 'A loan charges you for every day you keep it. Pay sooner, or at a lower rate, and it charges less.',
  f: [['bal', 'Loan left', 'm', 4000000, 250000], ['rate', 'Interest now', 'p', 9, 7, 0, 100], ['yrs', 'Years left', 'y', 15, 25, 1, 50], ['nrate', 'New interest (same if not switching)', 'p', 8.25, 6.25, 0, 100], ['fee', 'Cost to switch', 'm', 20000, 5000], ['extra', 'Extra each month', 'm', 5000, 100], ['lump', 'One extra payment today', 'm', 0, 0]],
  run({ bal, rate, yrs, nrate, fee, extra, lump }) {
    if (lump > bal) return { bad: 'The payment today is bigger than the loan left.' };
    const n = Math.round(yrs * 12), old = emi(bal, rate, n), oi = old * n - bal, pay = emi(bal, nrate, n) + extra, w = payoff(bal - lump, nrate, pay), sv = oi - w.interest - fee;
    return { big: [sv >= 0 ? 'You save' : 'You lose', Math.abs(sv)], rows: [['Done sooner by', n - w.n, 'mo'], ['Payment now', old], ['New payment', pay], ['Interest now', oi], ['New interest', w.interest]], bars: [['Now', oi], ['New plan', w.interest + fee]], barsName: 'Interest and fees' };
  } },
{ id: 'debt-payoff', also: 'credit card debt', group: 'Borrow', name: 'Card payoff', ask: 'When will I owe nothing?', how: 'Card debt is a leaky bucket. Pay more than the leak and it empties. Pay less and it never does.',
  f: [['bal', 'You owe', 'm', 100000, 5000], ['rate', 'Interest a year', 'p', 40, 22, 0, 200], ['pay', 'You pay each month', 'm', 8000, 250]],
  run({ bal, rate, pay }) {
    const w = payoff(bal, rate, pay);
    if (!w) return { bad: 'This payment is too small, so the debt never ends. Pay more each month.' };
    const f = payoff(bal, rate, pay * 1.5);
    return { big: ['Debt free in', w.n, 'mo'], rows: [['Interest you pay', w.interest], ['Total you pay', bal + w.interest], ['If you pay half more each month', f.n, 'mo'], ['Interest that would save', w.interest - f.interest]], parts: [['Debt', bal], ['Interest', w.interest]], years: { names: ['Still owed'], rows: w.left.slice(1).map((v, i) => [i + 1, v]) }, note: 'Assumes you buy nothing new on the card.' };
  } },
{ id: 'rent-vs-buy', also: 'rent vs buy house', group: 'Borrow', name: 'Rent or buy', ask: 'Rent a house or own one?', how: 'Two friends spend the same money. One buys. One rents and saves the difference. Who has more at the end?',
  f: [['price', 'Home price', 'm', 8000000, 400000], ['down', 'Down payment', 'p', 20, 20, 0, 100], ['rate', 'Loan interest a year', 'p', 8.5, 6.5, 0, 100], ['term', 'Loan years', 'y', 20, 30, 1, 50], ['stay', 'Years you will stay', 'y', 10, 10, 1, 50], ['rent', 'Rent each month', 'm', 22000, 2000], ['rup', 'Rent goes up a year', 'p', 6, 3, 0, 50], ['hup', 'Home price goes up a year', 'p', 6, 3.5, 0, 50], ['keep', 'Upkeep and home tax a year', 'p', 1, 2, 0, 20], ['ret', 'Savings grow a year', 'p', 9, 6, 0, 50], ['buyc', 'Cost to buy', 'p', 7, 3, 0, 30], ['sell', 'Cost to sell', 'p', 2, 6, 0, 30]],
  run(o) {
    const L = o.price * (1 - o.down / 100), n = Math.round(o.term * 12), e = emi(L, o.rate, n), g = (1 + o.hup / 100) ** (1 / 12), k = (1 + o.ret / 100) ** (1 / 12), rows = [];
    let H = o.price, B = L, R = o.price * o.down / 100 + o.price * o.buyc / 100, S = 0, rent = o.rent, even = 0;
    const months = Math.round(o.stay * 12);
    for (let m = 1; m <= months; m++) {
      const own = (m <= n ? e : 0) + H * o.keep / 1200;
      R = (R + Math.max(0, own - rent)) * k; S = (S + Math.max(0, rent - own)) * k;
      if (m <= n) B = Math.max(0, B * (1 + mrate(o.rate)) - e);
      H *= g;
      if (m % 12 === 0 || m === months) { const b = H * (1 - o.sell / 100) - B + S; rows.push([Math.ceil(m / 12), b, R]); rent *= 1 + o.rup / 100; if (b >= R) even ||= Math.ceil(m / 12); else even = 0; }
    }
    const [, b, r] = rows.at(-1);
    return { big: [b >= r ? 'Buying leaves you ahead by' : 'Renting leaves you ahead by', Math.abs(b - r)], rows: [['Buyer has', b], ['Renter has', r], ['Loan payment each month', e], ['Buying wins from', even ? 'Year ' + even : 'Not in this time', 't']], years: { names: ['Buyer has', 'Renter has'], rows, side: true }, note: 'Leaves out income tax effects.' };
  } },

{ id: 'compound-interest', group: 'Grow', name: 'Compound interest', ask: 'How big will my money grow?', how: 'Your money has babies. Then the babies have babies.',
  f: [['amt', 'Money you start with', 'm', 100000, 10000], ['rate', 'Growth a year', 'p', 8, 7, 0, 100], ['yrs', 'Years', 'y', 15, 20, 1, 60], ['often', 'Interest is added', [['1', 'Every year'], ['4', 'Every 3 months'], ['12', 'Every month'], ['365', 'Every day']], '1', '12']],
  run({ amt, rate, yrs, often }) {
    const at = y => amt * (1 + rate / 100 / often) ** (often * y), end = at(yrs), rows = [];
    for (let y = 1; y <= Math.ceil(yrs); y++) rows.push([y, amt, at(Math.min(y, yrs)) - amt]);
    return { big: ['You will have', end], rows: [['You put in', amt], ['Growth', end - amt]], parts: [['Put in', amt], ['Growth', end - amt]], years: { names: ['Put in', 'Growth'], rows, stack: true } };
  } },
{ id: 'sip', also: 'mutual fund step up investment', group: 'Grow', name: 'SIP (monthly investing)', ask: 'What if I save a little every month?', how: 'Drop one coin in the jar each month. The jar slowly makes its own coins.',
  f: [['pay', 'You invest each month', 'm', 10000, 500], ['up', 'Raise it each year by', 'p', 5, 0, 0, 100], ['rate', 'Growth a year', 'p', 12, 8, 0, 100], ['yrs', 'Years', 'y', 15, 20, 1, 60]],
  run({ pay, up, rate, yrs }) {
    let v = 0, put = 0, p = pay; const rows = [], n = Math.round(yrs * 12);
    for (let m = 1; m <= n; m++) { v = (v + p) * (1 + mrate(rate)); put += p; if (m % 12 === 0 || m === n) { rows.push([Math.ceil(m / 12), put, v - put]); p *= 1 + up / 100; } }
    return { big: ['You will have', v], rows: [['You put in', put], ['Growth', v - put]], parts: [['Put in', put], ['Growth', v - put]], years: { names: ['Put in', 'Growth'], rows, stack: true }, note: 'Real markets go up and down. Growth is a guess, not a promise.' };
  } },
{ id: 'swp', also: 'systematic withdrawal', group: 'Grow', name: 'SWP (monthly withdrawal)', ask: 'How long will my money last?', how: 'Take a few coins from the jar each month. The rest keep making new coins.',
  f: [['amt', 'Money you start with', 'm', 5000000, 500000], ['pay', 'You take out each month', 'm', 30000, 2500], ['up', 'Take more each year by', 'p', 0, 0, 0, 100], ['rate', 'Growth a year', 'p', 8, 6, 0, 100], ['yrs', 'Years', 'y', 20, 25, 1, 60]],
  run({ amt, pay, up, rate, yrs }) {
    let v = amt, out = 0, p = pay, end = 0; const rows = [], n = Math.round(yrs * 12);
    for (let m = 1; m <= n; m++) { v *= 1 + mrate(rate); const t = Math.min(v, p); v -= t; out += t; if (!end && t < p - 0.005) end = m; if (m % 12 === 0 || m === n) { rows.push([Math.ceil(m / 12), v, out]); p *= 1 + up / 100; } }
    return { big: end ? ['Your money runs out in', end, 'mo'] : ['Left at the end', v], rows: [['You took out', out], ['Growth', v + out - amt]], bars: [['Start', amt], ['End', v]], barsName: 'Money in the jar', years: { names: ['Left', 'Taken out so far'], rows }, note: 'Real markets go up and down. A bad start can empty the jar sooner.' };
  } },
{ id: 'ppf', also: 'public provident fund', group: 'Grow', name: 'PPF', ask: 'How big will my PPF grow?', how: 'A piggy bank kept by the government of India. It stays shut for 15 years.', only: 'INR',
  f: [['pay', 'You put in each year', 'm', 150000, 150000, 500, 150000], ['rate', 'Interest a year', 'p', 7.1, 7.1, 0, 20], ['yrs', 'Years', 'y', 15, 15, 15, 50]],
  run({ pay, rate, yrs }) {
    let v = 0; const rows = [], n = Math.round(yrs);
    for (let y = 1; y <= n; y++) { v = (v + pay) * (1 + rate / 100); rows.push([y, pay * y, v - pay * y]); }
    return { big: ['You will have', v], rows: [['You put in', pay * n], ['Interest', v - pay * n]], parts: [['Put in', pay * n], ['Interest', v - pay * n]], years: { names: ['Put in', 'Interest'], rows, stack: true }, note: 'Assumes you pay at the start of each year (by 5 April). The government can change the rate every 3 months, so check today’s rate.' };
  } },
{ id: 'fixed-deposit', also: 'fd cd rate', group: 'Grow', name: 'Fixed deposit or CD', ask: 'What do I get back at the end?', how: 'Lock your money in a box. The bank pays you for not touching it.',
  f: [['amt', 'Money you lock in', 'm', 200000, 10000], ['rate', 'Interest a year', 'p', 7, 4, 0, 100], ['mon', 'Months', 'n', 36, 12, 1, 600], ['often', 'Interest is added', [['4', 'Every 3 months'], ['12', 'Every month'], ['1', 'Every year'], ['365', 'Every day']], '4', '365'], ['tax', 'Tax on the interest', 'p', 0, 0, 0, 100]],
  run({ amt, rate, mon, often, tax }) {
    const i = amt * (1 + rate / 100 / often) ** (often * mon / 12) - amt, t = i * tax / 100;
    return { big: ['You get back', amt + i - t], rows: [['Interest', i], ['Tax on interest', t], ['Real yearly rate', ((1 + rate / 100 / often) ** often - 1) * 100, 'p']], parts: [['Put in', amt], ['Interest you keep', i - t]] };
  } },
{ id: 'returns', also: 'roi cagr percentage', group: 'Grow', name: 'Return (ROI and CAGR)', ask: 'How fast did my money grow?', how: 'ROI is how much taller you got. CAGR is how much you grew each year.',
  f: [['a', 'Money at the start', 'm', 100000, 10000, 0.01], ['b', 'Money at the end', 'm', 180000, 16000], ['yrs', 'Years', 'y', 5, 5, 0.1, 100]],
  run({ a, b, yrs }) {
    return { big: ['Growth each year (CAGR)', ((b / a) ** (1 / yrs) - 1) * 100, 'p'], rows: [['Total growth (ROI)', (b / a - 1) * 100, 'p'], [b >= a ? 'You gained' : 'You lost', Math.abs(b - a)]], bars: [['Start', a], ['End', b]], barsName: 'Your money', note: 'Assumes you added or took out nothing in between.' };
  } },
{ id: 'inflation', group: 'Grow', name: 'Inflation', ask: 'What will my money buy later?', how: 'Prices creep up. The same coin buys fewer sweets each year.',
  f: [['amt', 'Price today', 'm', 1000, 100], ['rate', 'Prices go up a year', 'p', 5, 3, 0, 100], ['yrs', 'Years', 'y', 20, 20, 1, 60]],
  run({ amt, rate, yrs }) {
    const g = 1 + rate / 100, rows = [];
    for (let y = 1; y <= Math.ceil(yrs); y++) { const t = Math.min(y, yrs); rows.push([y, amt * g ** t, amt / g ** t]); }
    return { big: ['It will cost', amt * g ** yrs], rows: [['Same money will feel like', amt / g ** yrs], ['Prices rise in total', (g ** yrs - 1) * 100, 'p']], bars: [['Price today', amt], ['Price later', amt * g ** yrs]], barsName: 'Price of the same thing', years: { names: ['Price', 'Same money feels like'], rows, side: true } };
  } },

{ id: 'retirement', also: 'pension 401k fire', group: 'Plan', name: 'Retirement', ask: 'How much do I need to stop working?', how: 'Fill a big jar while you work. Eat from it when you stop.',
  f: [['age', 'Your age', 'n', 30, 35, 1, 100], ['stop', 'Stop working at', 'n', 60, 65, 1, 110], ['till', 'Plan until age', 'n', 85, 90, 1, 120], ['exp', 'You would spend each month, in today’s money', 'm', 40000, 3500], ['inf', 'Prices go up a year', 'p', 6, 3, 0, 50], ['have', 'Saved so far', 'm', 500000, 60000], ['pre', 'Growth a year before stopping', 'p', 11, 7, 0, 50], ['post', 'Growth a year after stopping', 'p', 7, 5, 0, 50]],
  run(o) {
    if (o.stop <= o.age) return { bad: 'The age you stop must be more than your age now.' };
    if (o.till <= o.stop) return { bad: 'The last age must be more than the age you stop.' };
    const y = o.stop - o.age, N = Math.round(o.till - o.stop), E = o.exp * 12 * (1 + o.inf / 100) ** y, q = (1 + o.inf / 100) / (1 + o.post / 100); let need = 0;
    for (let k = 0; k < N; k++) need += E * q ** k;
    const r = mrate(o.pre), n = Math.round(y * 12), got = o.have * (1 + r) ** n, gap = Math.max(0, need - got), f = r ? ((1 + r) ** n - 1) / r * (1 + r) : n;
    return { big: ['Save each month', gap / f], rows: [['Jar you need at ' + o.stop, need], ['Your savings will become', got], ['Monthly spending by then', E / 12]], parts: [['From savings you have', Math.min(got, need)], ['Still to build', gap]], note: 'Leaves out pensions, state benefits and tax.' };
  } },
{ id: 'savings-goal', also: 'target', group: 'Plan', name: 'Savings goal', ask: 'How long until I can buy it?', how: 'Count how many weeks of pocket money the toy costs.',
  f: [['goal', 'It costs', 'm', 300000, 12000], ['have', 'You have', 'm', 50000, 2000], ['pay', 'You save each month', 'm', 10000, 400], ['rate', 'Growth a year', 'p', 6, 4, 0, 100]],
  run({ goal, have, pay, rate }) {
    let v = have, n = 0; while (v < goal - 0.005 && n < 1200) { v = v * (1 + mrate(rate)) + pay; n++; }
    if (v < goal - 0.005) return { bad: 'This would take over 100 years. Save more each month.' };
    const put = have + pay * n;
    return { big: ['You get there in', n, 'mo'], rows: [['You put in', put], ['Growth', v - put], ['Needed each month to do it in 1 year', Math.max(0, (goal - have * (1 + mrate(rate)) ** 12) / (rate ? ((1 + mrate(rate)) ** 12 - 1) / mrate(rate) : 12))]], parts: [['You have', Math.min(have, goal)], ['Still to go', Math.max(0, goal - have)]] };
  } },
{ id: 'emergency-fund', group: 'Plan', name: 'Emergency fund', ask: 'How much for a rainy day?', how: 'An umbrella made of money. Keep it before the rain.',
  f: [['home', 'Rent or home loan each month', 'm', 20000, 1600], ['food', 'Food', 'm', 10000, 600], ['bills', 'Bills and insurance', 'm', 6000, 450], ['other', 'Other must-pays', 'm', 6000, 350], ['mon', 'Months to cover', 'n', 6, 6, 1, 60], ['have', 'You have', 'm', 80000, 4000], ['pay', 'You save each month', 'm', 10000, 500]],
  run(o) {
    const m = o.home + o.food + o.bills + o.other, need = m * o.mon, gap = Math.max(0, need - o.have);
    return { big: ['Keep this much', need], rows: [['Must-pays each month', m], ['Still to save', gap], ['Your money lasts now', m ? (o.have / m).toFixed(1) + ' months' : 'No must-pays', 't'], ['Full in', gap ? (o.pay ? Math.ceil(gap / o.pay) : 'Save something each month') : 'Already full', gap && o.pay ? 'mo' : 't']], parts: [['You have', Math.min(o.have, need)], ['Still to save', gap]] };
  } },
{ id: 'life-insurance', also: 'term insurance', group: 'Plan', name: 'Life insurance need', ask: 'How much would my family need?', how: 'If you were not here, this jar would pay for home, food and school.',
  f: [['exp', 'Family needs each year', 'm', 600000, 50000], ['yrs', 'For how many years', 'y', 20, 18, 1, 60], ['real', 'Growth above inflation a year', 'p', 2, 2, 0, 20], ['debt', 'Loans to clear', 'm', 3000000, 220000], ['goal', 'Big goals, like school', 'm', 2000000, 100000], ['save', 'Savings they could use', 'm', 1000000, 50000], ['cover', 'Cover you already have', 'm', 2500000, 100000]],
  run(o) {
    const r = o.real / 100, live = r ? o.exp * (1 - (1 + r) ** -o.yrs) / r * (1 + r) : o.exp * o.yrs, need = live + o.debt + o.goal, gap = Math.max(0, need - o.save - o.cover);
    return { big: ['More cover you need', gap], rows: [['Total need', need], ['Savings and cover you have', o.save + o.cover]], parts: [['Living', live], ['Loans', o.debt], ['Goals', o.goal]] };
  } },
{ id: 'net-worth', also: 'assets', group: 'Plan', name: 'Net worth', ask: 'What do I own, minus what I owe?', how: 'Count your toys. Give back the borrowed ones. What is left is yours.',
  f: [['cash', 'Cash and bank', 'm', 200000, 12000], ['inv', 'Investments', 'm', 800000, 45000], ['ret', 'Retirement money', 'm', 600000, 90000], ['home', 'Home value', 'm', 6000000, 350000], ['oth', 'Car, gold and more', 'm', 500000, 18000], ['hl', 'Home loan left', 'm', 3500000, 240000], ['cl', 'Other loans', 'm', 200000, 15000], ['cc', 'Card debt', 'm', 30000, 3000]],
  run(o) {
    const own = o.cash + o.inv + o.ret + o.home + o.oth, owe = o.hl + o.cl + o.cc;
    return { big: ['You are worth', own - owe], rows: [['You own', own], ['You owe', owe], ['Owed out of every 100 you own', own ? owe / own * 100 : 0, 'n']], bars: [['You own', own], ['You owe', owe]], barsName: 'Own and owe' };
  } },

{ id: 'income-tax', also: 'tax refund slab bracket', group: 'Every day', name: 'Income tax', ask: 'How much goes to the government?', how: 'Your pay fills buckets. The first bucket is taxed least. Only the money in the higher buckets is taxed more.',
  f: cur => ({ IN: [['inc', 'Salary a year', 'm', 1800000, 0]], US: [['inc', 'Income a year', 'm', 0, 85000], WHO, ['ded', 'Pre-tax savings, like a 401(k)', 'm', 0, 5000]], XX: [['inc', 'Income a year', 'm', 0, 45000], ['free', 'Tax-free part', 'm', 0, 12000], ['rate', 'Your tax rate', 'p', 0, 25, 0, 100]] })[place(cur)],
  run(o, cur) {
    const p = place(cur), std = p === 'IN' ? 75000 : p === 'US' ? US[o.who].std : o.free, x = Math.max(0, o.inc - (o.ded || 0) - std);
    const t = p === 'IN' ? taxIndia(x) : p === 'US' ? taxUS(x, o.who) : x * o.rate / 100;
    return { big: ['Tax for the year', t], rows: [['Taxed part of your income', x], ['Out of every 100 you earn', o.inc ? t / o.inc * 100 : 0, 'n'], ['Left after tax', o.inc - t]], parts: [['You keep', o.inc - t], ['Tax', t]], note: p === 'IN' ? 'India, new regime, FY 2026-27, resident on salary. Includes the 75,000 standard deduction, rebate, surcharge and 4% cess.' : p === 'US' ? 'US federal income tax for 2026 with the standard deduction. No state tax or credits.' : 'One simple rate. Pick ₹ or $ at the top for real India or US tax.' };
  } },
{ id: 'take-home-pay', also: 'paycheck salary in hand ctc', group: 'Every day', name: 'Take-home pay', ask: 'How much of my salary do I keep?', how: 'Your pay is a pizza. Others take slices first. This is the part you eat.',
  f: cur => ({ IN: [['inc', 'Salary a year, without employer PF', 'm', 1500000, 0], ['basic', 'Basic pay, share of salary', 'p', 50, 0, 0, 100], ['pf', 'Your PF, share of basic', 'p', 12, 0, 0, 100], ['pt', 'Professional tax a year', 'm', 2400, 0]], US: [['inc', 'Salary a year', 'm', 0, 85000], WHO, ['k', '401(k), share of salary', 'p', 0, 5, 0, 100], ['st', 'State tax rate', 'p', 0, 4, 0, 20], ['ins', 'Pre-tax health cover each month', 'm', 0, 150]], XX: [['inc', 'Salary a year', 'm', 0, 45000], ['tax', 'Tax and social share', 'p', 0, 28, 0, 100], ['pen', 'Pension share', 'p', 0, 5, 0, 100]] })[place(cur)],
  run(o, cur) {
    const p = place(cur); let cuts, note;
    if (p === 'IN') { cuts = [['Income tax', taxIndia(Math.max(0, o.inc - 75000))], ['PF', o.inc * o.basic / 100 * o.pf / 100], ['Professional tax', o.pt]]; note = 'India, new regime, FY 2026-27.'; }
    else if (p === 'US') { const ins = o.ins * 12, k = o.inc * o.k / 100, x = Math.max(0, o.inc - k - ins - US[o.who].std); cuts = [['Federal tax', taxUS(x, o.who)], ['State tax', x * o.st / 100], ['Social Security and Medicare', fica(Math.max(0, o.inc - ins), o.who)], ['401(k)', k], ['Health cover', ins]]; note = 'US 2026 rates. State tax is a rough guess using your one rate.'; }
    else { cuts = [['Tax and social', o.inc * o.tax / 100], ['Pension', o.inc * o.pen / 100]]; note = 'One simple rate. Pick ₹ or $ at the top for real India or US tax.'; }
    const net = o.inc - cuts.reduce((s, c) => s + c[1], 0);
    if (net < 0) return { bad: 'The cuts are bigger than the salary. Check your numbers.' };
    return { big: ['You keep each month', net / 12], rows: [['You keep each year', net], ...cuts.map(c => [c[0] + ' a year', c[1]])], parts: [['You keep', net], ['Taken out', o.inc - net]], note };
  } },
{ id: 'budget', also: '50 30 20 rule', group: 'Every day', name: 'Budget planner', ask: 'Where does my money go?', how: 'Give every coin a job. A common plan is 50 for needs, 30 for fun, 20 to save.',
  f: [['inc', 'Money in each month', 'm', 80000, 5000], ['home', 'Home', 'm', 22000, 1600], ['food', 'Food', 'm', 9000, 550], ['go', 'Getting around', 'm', 4000, 350], ['bills', 'Bills and loans', 'm', 7000, 400], ['fun', 'Fun and shopping', 'm', 14000, 900], ['save', 'Saving', 'm', 15000, 700]],
  run(o) {
    const need = o.home + o.food + o.go + o.bills, left = o.inc - need - o.fun - o.save, of = v => o.inc ? v / o.inc * 100 : 0;
    return { big: [left >= 0 ? 'Left over' : 'Short by', Math.abs(left)], rows: [['Needs, out of 100 (plan 50)', of(need), 'n'], ['Fun, out of 100 (plan 30)', of(o.fun), 'n'], ['Saving, out of 100 (plan 20)', of(o.save), 'n']], parts: [['Needs', need], ['Fun', o.fun], ['Saving', o.save], ['Left', Math.max(0, left)]] };
  } },
{ id: 'gst', also: 'vat', group: 'Every day', name: 'GST or sales tax', ask: 'What is the price with tax?', how: 'The shop adds a little for the government. Add it on, or peel it off.',
  f: [['amt', 'Price', 'm', 1000, 100], ['rate', 'Tax rate', 'p', 18, 8, 0, 100], ['way', 'What to do', [['add', 'Add tax'], ['cut', 'Take tax out of the price']], 'add', 'add']],
  run({ amt, rate, way }, cur) {
    const net = way === 'add' ? amt : amt / (1 + rate / 100), t = net * rate / 100;
    return { big: [way === 'add' ? 'Price with tax' : 'Price without tax', way === 'add' ? net + t : net, 'c'], rows: [['Tax', t, 'c'], ...(cur === 'INR' ? [['CGST half', t / 2, 'c'], ['SGST half', t / 2, 'c']] : []), ['Price before tax', net, 'c'], ['Price after tax', net + t, 'c']], parts: [['Price', net], ['Tax', t]] };
  } },
{ id: 'currency', also: 'exchange rate forex', group: 'Every day', name: 'Currency converter', ask: 'What is my money worth there?', how: 'Swap your marbles for theirs. The shop keeps a few for itself.',
  f: [['amt', 'Money you have', 'm', 50000, 500], ['rate', '1 of yours buys this much of theirs', 'n', 0.011, 0.85, 0.000001], ['fee', 'Fee', 'p', 2, 2, 0, 100]],
  run({ amt, rate, fee }) {
    return { big: ['You get, in their money', amt * (1 - fee / 100) * rate, 'n'], rows: [['Fee, in your money', amt * fee / 100, 'c'], ['Without the fee', amt * rate, 'n'], ['1 of theirs costs you', 1 / rate, 'c']], parts: [['Swapped', amt * (1 - fee / 100)], ['Fee', amt * fee / 100]], note: 'The rate is only an example, not live. Type today’s rate.' };
  } },
{ id: 'split-bill', also: 'gratuity', group: 'Every day', name: 'Tip and bill split', ask: 'What is my share?', how: 'Add a thank-you, then cut the bill into equal slices.',
  f: [['bill', 'Bill', 'm', 2400, 86], ['tip', 'Tip', 'p', 10, 18, 0, 100], ['ppl', 'People', 'n', 4, 4, 1, 100]],
  run({ bill, tip, ppl }) {
    if (ppl % 1) return { bad: 'People must be a whole number.' };
    const t = bill * tip / 100;
    return { big: ['Each person pays', (bill + t) / ppl, 'c'], rows: [['Tip', t, 'c'], ['Total', bill + t, 'c'], ['Tip each', t / ppl, 'c']], parts: [['Bill', bill], ['Tip', t]] };
  } }
];
const api = { list, fields: (c, cur) => typeof c.f === 'function' ? c.f(cur) : c.f, taxIndia, taxUS, fica };
if (typeof module !== 'undefined') module.exports = api; else self.Calcs = api;
}
