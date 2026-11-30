import {diagnose} from '../../../server/src/ml/explainability/diagnosis.js';
import {featureNames,featureLabels} from '../../../server/src/ml/features/index.js';
import {predictLogistic} from '../../../server/src/ml/models/logistic.js';
import {applyScenario} from '../../../server/src/ml/features/scenario.js';
let snapshot;
const diagnoses=new Map();
const key='pulse-demo-interventions-v3';
const statuses=['Pendente','Em acompanhamento','Concluída','Descartada'];
export const risk=p=>p>=.75?'Crítico':p>=.5?'Alto':p>=.25?'Moderado':'Baixo';
export function predictDemo(artifact,features){return predictLogistic(artifact.models.logistic,featureNames.map(k=>features[k]??0));}
const fail=(message,status=400)=>{const e=new Error(message);e.response={status,data:{error:message}};throw e;};
function items(){try{return JSON.parse(localStorage.getItem(key)||'[]');}catch{return [];}}
function save(list){try{localStorage.setItem(key,JSON.stringify(list));}catch{fail('Não foi possível salvar neste navegador.');}}
async function load(){
 if(!snapshot)snapshot=fetch(import.meta.env.BASE_URL+'demo/snapshot.json').then(r=>{if(!r.ok)throw new Error('Base de demonstração indisponível.');return r.json();}).catch(e=>{snapshot=null;throw e;});
 return snapshot;
}
export async function demoRequest(method,path,body={}){
 const d=await load(),u=new URL(path,'https://pulse.invalid/'),route=u.pathname.replace(/^\//,''),predict=f=>predictDemo(d.trained,f);
 function explanation(p){if(!diagnoses.has(p.id))diagnoses.set(p.id,diagnose(p,d.trained,predict));return diagnoses.get(p.id);}
 function view(p){const e=explanation(p);return {id:p.id,name:p.name,segment:p.segment,registrationDate:p.registrationDate,accountStatus:p.accountStatus,features:p.features,probability:e.probability,risk:risk(e.probability),topFactor:e.drivers[0]?.title||'Sem sinal de elevação',evidence:e.drivers[0]?.detail||'',recommendation:e.recommendations[0]?.action||'Acompanhar o histórico.',interventionStatus:items().find(i=>i.producer_id===p.id)?.status||'Sem intervenção'};}
 const rows=()=>d.producers.map(view).sort((a,b)=>b.probability-a.probability);
 if(method==='GET'&&route.startsWith('dashboard/')){
  const a=rows(),name=route.split('/')[1];
  if(name==='summary'){const priority=a.filter(p=>p.probability>=.5);return{total:a.length,totalGenerated:d.metadata.producersGenerated,priorityCount:priority.length,highRisk:priority.length,critical:a.filter(p=>p.probability>=.75).length,averageProbability:priority.reduce((s,p)=>s+p.probability,0)/(priority.length||1),expectedChurn:a.reduce((s,p)=>s+p.probability,0),prioritySales:priority.reduce((s,p)=>s+p.features.revenue90,0),updatedAt:d.metadata.generatedAt,referenceDate:d.metadata.referenceDate,synthetic:true,model:d.trained.selectedName};}
  if(name==='risk-distribution')return ['Baixo','Moderado','Alto','Crítico'].map(level=>({level,count:a.filter(p=>p.risk===level).length}));
  if(name==='risk-history')return d.riskHistory;
  if(name==='segments')return [...new Set(a.map(p=>p.segment))].map(segment=>{const b=a.filter(p=>p.segment===segment);return{segment,count:b.length,averageRisk:b.reduce((s,p)=>s+p.probability,0)/b.length,highRisk:b.filter(p=>p.probability>=.5).length};});
 }
 if(method==='GET'&&route==='producers'){
  const q=(u.searchParams.get('q')||'').toLocaleLowerCase('pt-BR'),level=u.searchParams.get('risk'),segment=u.searchParams.get('segment');
  let a=rows().filter(p=>(!q||p.name.toLocaleLowerCase('pt-BR').includes(q))&&(!level||p.risk===level)&&(!segment||p.segment===segment));
  if(u.searchParams.get('sort')==='name')a.sort((a,b)=>a.name.localeCompare(b.name)*(u.searchParams.get('order')==='asc'?1:-1));
  const page=Math.max(1,Number(u.searchParams.get('page'))||1),limit=Math.min(100,Math.max(1,Number(u.searchParams.get('limit'))||25));
  return{items:a.slice((page-1)*limit,page*limit),total:a.length,page,limit,segments:[...new Set(d.producers.map(p=>p.segment))]};
 }
 const match=route.match(/^producers\/(\d+)(?:\/(\w+))?$/);
 if(method==='GET'&&match){const p=d.producers.find(p=>p.id===Number(match[1]));if(!p)fail('Produtor não encontrado.',404);switch(match[2]){case'history':return p.history.map(h=>({...h,probability:predict(h)}));case'features':return p.features;case'explanation':return explanation(p);case'prediction':return{probability:predict(p.features),risk:risk(predict(p.features)),model:d.trained.selectedName};default:return view(p);}}
 if(method==='GET'&&route==='models')return ['logistic','forest','prevalence','commercialRule'].map(name=>({name,version:'3.0.0',selected:name===d.trained.selectedName,metrics:d.trained.metrics.test[name],validation:d.trained.metrics.validation[name]}));
 if(method==='GET'&&route==='models/current')return {name:d.trained.selectedName,version:'3.0.0',periods:d.trained.periods,counts:d.trained.counts,methodology:d.trained.methodology,trainedAt:d.metadata.generatedAt};
 if(method==='GET'&&route==='models/metrics')return {...d.trained.metrics,periods:d.trained.periods,counts:d.trained.counts};
 if(method==='GET'&&route==='models/comparison')return Object.entries(d.trained.metrics.test).map(([name,v])=>({name,...v}));
 if(method==='GET'&&route==='models/feature-importance')return featureNames.map((feature,j)=>({feature,label:featureLabels[feature],coefficient:d.trained.models.logistic.coefficients[j+1],importance:Math.abs(d.trained.models.logistic.coefficients[j+1])})).sort((a,b)=>b.importance-a.importance);
 if(method==='GET'&&route==='analysis/summary')return d.analysis;
 if(method==='POST'&&route==='simulation'){const p=d.producers.find(p=>p.id===Number(body.producerId));if(!p)fail('Produtor não encontrado.',404);let scenario;try{scenario=applyScenario(p.features,body.changes||{});}catch(e){fail(e.message);}const original=predict(p.features),hypothetical=predict(scenario.features);return{original,hypothetical,difference:hypothetical-original,changes:body.changes,assumptions:scenario.assumptions,features:scenario.features,causal:false};}
 if(route==='interventions'&&method==='GET')return items();
 if(route==='interventions'&&method==='POST'){
  const p=d.producers.find(p=>p.id===Number(body.producerId));if(!p||!body.type?.trim()||!body.responsible?.trim())fail('Informe produtor, ação e responsável.');
  const record={id:Date.now(),producer_id:p.id,producer_name:p.name,intervention_type:body.type.slice(0,500),responsible_user:body.responsible.slice(0,200),status:statuses.includes(body.status)?body.status:'Pendente',notes:(body.notes||'').slice(0,2000),intervention_date:new Date().toISOString()};save([record,...items()]);return record;
 }
 const patch=route.match(/^interventions\/(\d+)$/);
 if(patch&&method==='PATCH'){const list=items(),record=list.find(i=>i.id===Number(patch[1]));if(!record)fail('Ação não encontrada.',404);if(body.status&&!statuses.includes(body.status))fail('Status inválido.');for(const k of ['status','notes','outcome'])if(body[k]!==undefined)record[k]=String(body[k]).slice(0,2000);save(list);return record;}
 fail('Recurso não encontrado.',404);
}
