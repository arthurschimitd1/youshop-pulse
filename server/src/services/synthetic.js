import {config} from '../config/env.js';

export const DATA_VERSION = 'events-v2';
const SEGMENTS = ['Iniciante', 'Consolidado', 'Sazonal', 'Em crescimento', 'Em deterioração'];
const AS_OF = '2026-10-01';
const REFERENCE_DAY = 539;
const FOLLOW_UP = 60;
const dayDate = day => new Date(Date.parse(`${AS_OF}T00:00:00Z`) + (day - REFERENCE_DAY) * 86400000).toISOString().slice(0, 10);
function randomGenerator(seed) { let state = seed >>> 0; return () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296); }
const ratio = (a, b) => b ? a / b : 0;
const change = (a, b) => b ? (a - b) / b : 0;
const sum = (days, end, length, key) => days.slice(Math.max(0, end - length + 1), end + 1).reduce((s, d) => s + d[key], 0);

// A producer experiences stochastic commercial episodes. Sales, logins and support
// events are sampled daily. Withdrawal is a later random transition competing
// with recovery; labels are derived only after observing closure / 30 silent days.
export function makeData(count = config.producerCount, seed = config.seed) {
  const random = randomGenerator(seed), producers = [], observations = [];
  for (let id = 1; id <= count; id++) {
    const segment = SEGMENTS[Math.floor(random() * SEGMENTS.length)];
    const registrationDay = -120 - Math.floor(random() * 1400);
    const baseOrders = (segment === 'Iniciante' ? 1.5 : 5) * (.5 + random() * 2);
    const ticket = 70 + random() * 260, baseCreators = 3 + Math.floor(random() * 15);
    let issue = null, issueStart = 0, withdrawn = false, closedAt = null;
    let lastSale = -1, lastActivity = -1, silentDays = 0, churnStart = null, confirmation = null;
    let openTickets = 0, creators = baseCreators;
    const days = [], history = [];
    for (let day = 0; day <= REFERENCE_DAY + FOLLOW_UP; day++) {
      if (!withdrawn && !issue && random() < (segment === 'Em deterioração' ? .003 : .0017)) {
        issue = ['activity', 'creators', 'payments', 'support'][Math.floor(random() * 4)]; issueStart = day;
      }
      const age = issue ? day - issueStart : 0;
      const severity = issue ? Math.min(1, age / 45) : 0;
      if (issue && age > 42 && !withdrawn) {
        const event = random();
        if (event < .017) { issue = null; creators = Math.max(creators, Math.floor(baseCreators * .7)); }
        else if (event < .067) { withdrawn = true; if (random() < .35) closedAt = day; }
      }
      const level = issue ? severity : 0;
      const growth = segment === 'Em crescimento' ? 1 + day / 1000 : 1;
      const season = segment === 'Sazonal' ? .65 + .55 * (1 + Math.sin(day * Math.PI * 2 / 365)) : 1;
      const demand = withdrawn ? 0 : Math.max(.03, 1 - level * .87);
      const approval = Math.max(.35, .94 - (issue === 'payments' ? level * .46 : level * .04));
      const attempts = Math.max(0, Math.round(baseOrders * demand * growth * season * (.4 + random() * 1.2)));
      let orders = 0;
      for (let n = 0; n < attempts; n++) if (random() < approval) orders++;
      const revenue = Math.round(orders * ticket * (.8 + random() * .4));
      const logins = withdrawn ? 0 : random() < Math.max(.07, .87 - level * .75) ? 1 + (random() < .3 ? 1 : 0) : 0;
      if (orders) lastSale = day;
      if (logins) lastActivity = day;
      silentDays = orders || logins ? 0 : silentDays + 1;
      if (churnStart === null && silentDays === 30) { churnStart = day - 29; confirmation = day; }
      if (closedAt === day && (churnStart === null || day < churnStart)) { churnStart = day; confirmation = day; }
      if (!withdrawn && random() < (issue === 'support' ? .08 + level * .25 : .035)) openTickets++;
      if (openTickets && random() < (issue === 'support' ? .04 : .23)) openTickets--;
      if (day % 7 === 0) {
        const target = withdrawn ? 0 : Math.round(baseCreators * (1 - (issue === 'creators' ? level * .9 : level * .32)));
        creators += Math.sign(target - creators);
        creators = Math.max(0, creators);
      }
      const refunds = Math.round(orders * (.02 + (issue === 'support' ? level * .14 : .01)) * random() * 2);
      days.push({orders, attempts, revenue, logins, creators, openTickets, refunds, chargebacks: orders && random() < .015 ? 1 : 0, daysSinceSale: day - lastSale, daysSinceAccess: day - lastActivity});
    }
    // Feature extraction uses days <= T. Future records are consulted only for labels.
    for (let t = 89; t <= REFERENCE_DAY; t += 30) {
      const d = days[t], revenue30 = sum(days, t, 30, 'revenue'), previousRevenue30 = sum(days, t - 30, 30, 'revenue');
      const orders30 = sum(days, t, 30, 'orders'), attempts30 = sum(days, t, 30, 'attempts');
      const activity30 = sum(days, t, 30, 'logins'), previousActivity30 = sum(days, t - 30, 30, 'logins');
      const previousOrders = sum(days, t - 30, 30, 'orders'), previousAttempts = sum(days, t - 30, 30, 'attempts');
      const features = {revenue30, revenue90: sum(days, t, 90, 'revenue'), revenueChange: change(revenue30, previousRevenue30), orders30,
        avgTicket: ratio(revenue30, orders30), daysSinceSale: d.daysSinceSale, activity7: sum(days, t, 7, 'logins'),
        activityChange: change(activity30, previousActivity30), activeCreators: d.creators, creatorChange: change(d.creators, days[t - 30].creators),
        approvalRate: ratio(orders30, attempts30), refundRate: ratio(sum(days, t, 30, 'refunds'), orders30),
        chargebackRate: ratio(sum(days, t, 30, 'chargebacks'), orders30), openTickets: d.openTickets, tenureMonths: (t - registrationDay) / 30,
        activity30, daysSinceAccess: d.daysSinceAccess, previousRevenue30, previousActivity30, previousCreators: days[t - 30].creators,
        previousOpenTickets: days[t - 30].openTickets, previousApprovalRate: ratio(previousOrders, previousAttempts),
        previousRefundRate: ratio(sum(days, t - 30, 30, 'refunds'), previousOrders)};
      const date = dayDate(t), eligible = churnStart === null || churnStart > t;
      const label = eligible && churnStart !== null && churnStart <= t + 30 ? 1 : 0;
      history.push({date, ...features});
      if (eligible) observations.push({producerId: id, date, features, label, labelObservedThrough: dayDate(t + 60)});
    }
    const name = `${['Aurora', 'Raiz', 'Casa', 'Ateliê', 'Norte', 'Verde', 'Maré', 'Campo'][id % 8]} ${['Studio', 'Natural', '& Co.', 'Orgânico', 'Lab', 'Mercado', 'Essencial', 'Design'][Math.floor(random() * 8)]} ${String(id).padStart(4, '0')}`;
    producers.push({id, name, segment, registrationDate: dayDate(registrationDay), accountStatus: churnStart !== null && churnStart <= REFERENCE_DAY ? 'inativo' : 'ativo',
      history, features: history.at(-1), syntheticOutcome: churnStart === null ? null : {start: dayDate(churnStart), confirmedAt: dayDate(confirmation)}});
  }
  return {producers, observations, seed, version: DATA_VERSION, referenceDate: AS_OF, generatedAt: new Date().toISOString(), synthetic: true};
}
