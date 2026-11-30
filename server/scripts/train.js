import {data,trained} from '../src/services/runtime.js';import {writeFile,mkdir} from 'node:fs/promises';
const dir=new URL('../src/ml/artifacts/',import.meta.url);await mkdir(dir,{recursive:true});const {selected,...pipeline}=trained;
await writeFile(new URL('current-model.json',dir),JSON.stringify({...pipeline,pipelineVersion:'submission-v3',dataVersion:data.version,seed:data.seed,producerCount:data.producers.length}));console.log('Modelo e referências de treinamento salvos.');
