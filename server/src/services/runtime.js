import {makeData, DATA_VERSION} from './synthetic.js';
import {readFile} from 'node:fs/promises';
import randomForest from 'ml-random-forest';
import {trainModels} from '../ml/pipeline/train.js';
import {featureNames} from '../ml/features/index.js';
import {predictLogistic} from '../ml/models/logistic.js';
import {predictForest} from '../ml/models/forest.js';
import {diagnose} from '../ml/explainability/diagnosis.js';
const {RandomForestClassifier} = randomForest;
export const data = makeData();
async function loadPipeline() {
  try {
    const a = JSON.parse(await readFile(new URL('../ml/artifacts/current-model.json', import.meta.url), 'utf8'));
    if (a.pipelineVersion !== 'submission-v3' || a.dataVersion !== DATA_VERSION || a.seed !== data.seed || a.producerCount !== data.producers.length || !a.referenceValues) throw new Error('Artefato incompatível');
    a.models.forest.model = RandomForestClassifier.load(a.models.forest.model);
    a.selected = a.models[a.selectedName]; return a;
  } catch { return trainModels(data.observations, featureNames); }
}
export const trained = await loadPipeline();
export const predict = row => trained.selectedName === 'logistic'
  ? predictLogistic(trained.selected, featureNames.map(k => row[k] ?? 0))
  : predictForest(trained.selected, featureNames.map(k => row[k] ?? 0));
export const risk = p => p >= .75 ? 'Crítico' : p >= .5 ? 'Alto' : p >= .25 ? 'Moderado' : 'Baixo';
export const interventions = [];
const cache = new Map();
export function explain(p) {
  if (!cache.has(p.id)) cache.set(p.id, diagnose(p, trained, predict));
  return cache.get(p.id);
}
export function producerView(p) {
  const diagnosis = explain(p), factor = diagnosis.drivers[0];
  return {id: p.id, name: p.name, segment: p.segment, registrationDate: p.registrationDate, accountStatus: p.accountStatus,
    features: p.features, probability: diagnosis.probability, risk: risk(diagnosis.probability),
    topFactor: factor?.title || 'Sem sinal de elevação', evidence: factor?.detail || 'Previsão abaixo da referência.',
    recommendation: diagnosis.recommendations[0]?.action || 'Acompanhar a evolução do histórico.',
    interventionStatus: interventions.find(i => i.producer_id === p.id)?.status || 'Sem intervenção'};
}
