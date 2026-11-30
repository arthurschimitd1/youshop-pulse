import {featureNames, featureLabels} from '../features/index.js';
const currency = n => new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL', maximumFractionDigits: 0}).format(n);
const percentage = n => `${(n * 100).toFixed(1).replace('.', ',')}%`;
const actions = {
  revenueChange: 'Investigar a queda de vendas e revisar campanhas, catálogo e conversão com o produtor.',
  revenue30: 'Revisar a evolução comercial e identificar produtos ou campanhas com perda de vendas.',
  revenue90: 'Revisar o histórico comercial e a adequação das campanhas ao período.',
  orders30: 'Investigar a redução de pedidos e conferir o funil comercial.',
  avgTicket: 'Conferir mudanças no mix de produtos e no ticket médio.',
  daysSinceSale: 'Contatar o produtor para entender a interrupção das vendas e oferecer apoio.',
  activity7: 'Investigar o afastamento da plataforma e oferecer apoio ao reengajamento.',
  activityChange: 'Contatar o produtor para entender a redução do uso da plataforma.',
  activeCreators: 'Revisar os vínculos com criadores de conteúdo e a estratégia de divulgação.',
  creatorChange: 'Identificar criadores que deixaram de gerar vendas e revisar a estratégia de divulgação.',
  approvalRate: 'Investigar as recusas de pagamento e encaminhar os casos ao suporte financeiro.',
  refundRate: 'Revisar os motivos dos reembolsos e a experiência de compra.',
  chargebackRate: 'Analisar os motivos de contestação das transações.',
  openTickets: 'Priorizar os chamados pendentes e alinhar prazo de resolução com o produtor.',
  tenureMonths: 'Revisar o histórico de relacionamento antes de definir o contato.'
};
function evidenceFor(p, key, reference) {
  const f = p.features;
  const compare = (now, before, format) => ({current: now, previous: before, currentText: format(now), previousText: format(before)});
  const moneyComparison = compare(f.revenue30, f.previousRevenue30, currency);
  const activityComparison = compare(f.activity30, f.previousActivity30, n => `${n} ${n === 1 ? 'acesso' : 'acessos'}`);
  const creatorComparison = compare(f.activeCreators, f.previousCreators, n => `${n} ${n === 1 ? 'criador' : 'criadores'}`);
  switch (key) {
    case 'revenueChange': case 'revenue30': return {...moneyComparison, title: f.revenueChange < 0 ? 'Queda de faturamento' : 'Faturamento recente', detail: `${currency(f.previousRevenue30)} → ${currency(f.revenue30)} (${percentage(f.revenueChange)}).`, source: 'Vendas aprovadas', window: 'Últimos 30 dias × 30 dias anteriores'};
    case 'activity7': case 'activityChange': return {...activityComparison, title: f.activityChange < 0 ? 'Redução dos acessos' : 'Atividade na plataforma', detail: `${f.previousActivity30} → ${f.activity30} acessos (${percentage(f.activityChange)}). Últimos 7 dias: ${f.activity7}.`, source: 'Eventos de acesso', window: 'Últimos 30 dias × 30 dias anteriores'};
    case 'creatorChange': case 'activeCreators': return {...creatorComparison, title: f.creatorChange < 0 ? 'Redução de criadores ativos' : 'Criadores ativos', detail: `${f.previousCreators} criadores antes, ${f.activeCreators} ${f.activeCreators === 1 ? 'criador' : 'criadores'} agora (${percentage(f.creatorChange)}).`, source: 'Vínculos ativos de criadores', window: 'Referência atual × 30 dias antes'};
    case 'approvalRate': return {...compare(f.approvalRate, f.previousApprovalRate, percentage), title: f.approvalRate < f.previousApprovalRate ? 'Redução da aprovação de pagamentos' : 'Aprovação de pagamentos', detail: `${percentage(f.previousApprovalRate)} → ${percentage(f.approvalRate)} de pagamentos aprovados.`, source: 'Tentativas e vendas aprovadas', window: 'Últimos 30 dias × 30 dias anteriores'};
    case 'refundRate': return {...compare(f.refundRate, f.previousRefundRate, percentage), title: 'Taxa de reembolso', detail: `${percentage(f.previousRefundRate)} → ${percentage(f.refundRate)} de reembolsos.`, source: 'Eventos de reembolso', window: 'Últimos 30 dias × 30 dias anteriores'};
    case 'openTickets': return {...compare(f.openTickets, f.previousOpenTickets, n => `${n} ${n === 1 ? 'chamado' : 'chamados'}`), title: 'Chamados pendentes', detail: `${f.previousOpenTickets} → ${f.openTickets} chamados sem resolução na referência.`, source: 'Aberturas e resoluções de chamados', window: 'Referência atual × 30 dias antes'};
    case 'daysSinceSale': return {title: 'Dias sem vender', current: f.daysSinceSale, previous: reference, currentText: `${f.daysSinceSale} dias`, previousText: `${reference} dias`, detail: `${f.daysSinceSale} dias sem venda. Referência do treinamento: ${reference} dias.`, source: 'Data da última venda aprovada', window: 'Dias até a referência × mediana do treinamento'};
    default: return {title: featureLabels[key], current: f[key], previous: reference, currentText: Number(f[key]).toFixed(2), previousText: Number(reference).toFixed(2), detail: `Valor observado: ${Number(f[key]).toFixed(2)}; mediana do treinamento: ${Number(reference).toFixed(2)}.`, source: key === 'tenureMonths' ? 'Data de cadastro' : 'Histórico de vendas', window: 'Valor na referência × mediana do treinamento'};
  }
}
export function diagnose(p, trained, predict) {
  const probability = predict(p.features), refs = trained.referenceValues;
  const logistic = trained.selectedName === 'logistic';
  const model = trained.models.logistic;
  const allItems = featureNames.map((feature, j) => {
    const value = p.features[feature], referenceValue = refs[feature];
    const counterfactual = predict({...p.features, [feature]: referenceValue});
    const contribution = logistic ? (value - model.means[j]) / model.stds[j] * model.coefficients[j + 1] : probability - counterfactual;
    return {feature, label: featureLabels[feature], value, referenceValue, contribution, delta: contribution, hypotheticalProbability: counterfactual,
      direction: contribution > 0 ? 'Eleva o risco' : contribution < 0 ? 'Reduz o risco' : 'Neutro', ...evidenceFor(p, feature, referenceValue), action: actions[feature]};
  });
  const ordered = [...allItems].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  // Display actual positive model contributions before protective evidence.
  const drivers = allItems.filter(x => x.contribution > .0001).sort((a, b) => b.contribution - a.contribution);
  const protective = allItems.filter(x => x.contribution < -.0001).sort((a, b) => a.contribution - b.contribution);
  const signals = ['revenueChange', 'activityChange', 'creatorChange', 'approvalRate', 'openTickets'].map(k => allItems.find(x => x.feature === k));
  return {model: trained.selectedName, probability, scale: logistic ? 'log-odds' : 'probability difference', intercept: logistic ? model.coefficients[0] : null,
    reconstructedProbability: logistic ? 1 / (1 + Math.exp(-(model.coefficients[0] + allItems.reduce((s, x) => s + x.contribution, 0)))) : null,
    summary: drivers.length ? `${drivers.slice(0, 3).map(x => x.title).join('; ')} são os principais fatores que elevam esta previsão.` : 'Os atributos observados não elevaram o risco acima da referência do modelo.',
    drivers: drivers.slice(0, 4), protective: protective.slice(0, 2), items: ordered.slice(0, 6), allItems, signals,
    recommendations: [...new Map(drivers.map(x => [x.action, {action: x.action, evidence: x.detail, factor: x.title}])).values()].slice(0, 3),
    period: {reference: p.features.date, currentStart: new Date(Date.parse(p.features.date) - 29 * 86400000).toISOString().slice(0, 10), comparison: '30 dias anteriores'},
    method: logistic ? 'Cada contribuição é β × atributo padronizado. Intercepto + todas as contribuições reconstrói o logit da probabilidade. A unidade log-odds não é ponto percentual.' : 'Cada contribuição é P(original) − P(atributo substituído pela mediana do treinamento). As diferenças não são aditivas.',
    caveat: 'Evidências sintéticas e associações do modelo. Não comprovam o motivo pessoal da saída nem o efeito causal de uma intervenção.'};
}
