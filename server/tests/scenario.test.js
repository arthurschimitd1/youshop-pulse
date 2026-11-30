import {describe,it,expect} from 'vitest';
import {applyScenario} from '../src/ml/features/scenario.js';
const original={revenue30:1000,revenue90:4200,previousRevenue30:2000,orders30:10,avgTicket:100,activity7:1,activity30:5,previousActivity30:10,activeCreators:1,previousCreators:4,creatorChange:-.75,openTickets:2};
describe('coerência dos cenários hipotéticos',()=>{
 it('atualiza as janelas e relações sem alterar o histórico',()=>{const result=applyScenario(original,{revenue30:3000,activity7:8,activeCreators:4});expect(result.features.revenueChange).toBe(.5);expect(result.features.revenue90).toBe(6200);expect(result.features.orders30).toBe(30);expect(result.features.activity30).toBe(12);expect(result.features.activityChange).toBe(.2);expect(result.features.creatorChange).toBe(0);expect(original.revenue30).toBe(1000);expect(original.activity7).toBe(1);});
 it('rejeita atributos não editáveis, quantidades fracionárias e valores negativos',()=>{for(const changes of [{producerId:1},{activity7:1.5},{openTickets:-1},{activeCreators:101}])expect(()=>applyScenario(original,changes)).toThrow();});
});
