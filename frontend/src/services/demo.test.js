import {describe,it,expect} from 'vitest';import {readFileSync} from 'node:fs';
import {predictDemo} from './demo.js';import {diagnose} from '../../../server/src/ml/explainability/diagnosis.js';
const d=JSON.parse(readFileSync(new URL('../../public/demo/snapshot.json',import.meta.url),'utf8'));
describe('contrato da demonstração publicada',()=>{
 it('contém somente dados sintéticos e não publica rótulos ou eventos futuros individuais',()=>{expect(d.metadata.synthetic).toBe(true);expect(d.producers.length).toBeGreaterThan(0);for(const p of d.producers){expect(p.syntheticOutcome).toBeUndefined();for(const point of p.history){expect(point.label).toBeUndefined();expect(point.date<=d.metadata.referenceDate).toBe(true);}}});
 it('reconstrói a probabilidade a partir das contribuições do modelo serializado',()=>{for(const p of d.producers.filter((_,i)=>i%200===0)){const predict=f=>predictDemo(d.trained,f),e=diagnose(p,d.trained,predict);expect(e.probability).toBeGreaterThanOrEqual(0);expect(e.probability).toBeLessThanOrEqual(1);expect(e.reconstructedProbability).toBeCloseTo(e.probability,12);}});
});
