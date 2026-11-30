import {fitLogistic, predictLogistic} from '../models/logistic.js';
import {fitForest, predictForest} from '../models/forest.js';
import {evaluate} from '../evaluation/metrics.js';
const rule = f => f.daysSinceSale >= 20 && f.activity7 <= 3 ? .8 : f.revenueChange < -.5 && f.activityChange < -.5 ? .6 : .08;
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
export function trainModels(records, featureNames) {
  const dates = [...new Set(records.map(r => r.date))].sort();
  const validStart = dates[Math.floor(dates.length * .65)], testStart = dates[Math.floor(dates.length * .88)];
  const fullTrain = records.filter(r => r.labelObservedThrough < validStart);
  const valid = records.filter(r => r.date >= validStart && r.labelObservedThrough < testStart);
  const test = records.filter(r => r.date >= testStart);
  if (!fullTrain.length || !valid.length || !test.length) throw new Error('Histórico insuficiente para separar os períodos com embargo temporal.');
  const stride = Math.max(1, Math.ceil(fullTrain.length / 7500));
  const train = fullTrain.filter((_, i) => i % stride === 0);
  const X = r => featureNames.map(k => r.features[k]);
  const logistic = fitLogistic(train.map(X), train.map(r => r.label), {l2: .003, epochs: 1000});
  logistic.featureNames = featureNames;
  const forest = fitForest(train.map(X), train.map(r => r.label));
  const prevalence = train.reduce((s, r) => s + r.label, 0) / train.length;
  const run = (set, fn) => evaluate(set.map(r => r.label), set.map(fn));
  const predictors = {logistic: r => predictLogistic(logistic, X(r)), forest: r => predictForest(forest, X(r)), prevalence: () => prevalence, commercialRule: r => rule(r.features)};
  const validation = Object.fromEntries(Object.entries(predictors).map(([k, fn]) => [k, run(valid, fn)]));
  const selectedName = validation.logistic.averagePrecision >= validation.forest.averagePrecision * .98 ? 'logistic' : 'forest';
  const testMetrics = Object.fromEntries(Object.entries(predictors).map(([k, fn]) => [k, run(test, fn)]));
  const period = rows => { const d = rows.map(r => r.date).sort(); return [d[0], d.at(-1)]; };
  return {models: {logistic, forest}, selectedName, selected: selectedName === 'logistic' ? logistic : forest,
    metrics: {validation, test: testMetrics}, periods: {train: period(train), validation: period(valid), test: period(test)},
    counts: {train: train.length, validation: valid.length, test: test.length}, prevalence,
    referenceValues: Object.fromEntries(featureNames.map(k => [k, median(train.map(r => r.features[k]))])),
    methodology: 'Desfecho: início de 30 dias sem vendas/atividade, ou encerramento. Acompanhamento futuro de 60 dias. Embargo de 60 dias entre partições. Avaliação futura em produtores conhecidos; referência de perturbação: mediana do treinamento.'};
}
