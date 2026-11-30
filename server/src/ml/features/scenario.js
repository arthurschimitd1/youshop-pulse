const allowed = new Set(['revenue30','activity7','activeCreators','openTickets']);
export function applyScenario(original, changes) {
  const f={...original}, assumptions=[];
  for(const [key,value] of Object.entries(changes)) {
    if(!allowed.has(key)||!Number.isFinite(value)||value<0) throw Object.assign(new Error('Cenário inválido: '+key),{status:400});
    const max={revenue30:Math.max(1000000,original.revenue30*3),activity7:150,activeCreators:100,openTickets:20}[key];
    if(value>max||(key!=='revenue30'&&!Number.isInteger(value)))throw Object.assign(new Error('Valor fora do limite: '+key),{status:400});
    f[key]=value;
  }
  if('revenue30' in changes){
    f.revenueChange=f.previousRevenue30?(f.revenue30-f.previousRevenue30)/f.previousRevenue30:0;
    f.revenue90=original.revenue90-original.revenue30+f.revenue30;
    f.orders30=original.avgTicket?Math.round(f.revenue30/original.avgTicket):0;
    f.avgTicket=f.orders30?f.revenue30/f.orders30:0;
    assumptions.push('Ticket médio aproximadamente constante para estimar a quantidade de vendas.');
  }
  if('activity7' in changes){
    f.activity30=original.activity30-original.activity7+f.activity7;
    f.activityChange=f.previousActivity30?(f.activity30-f.previousActivity30)/f.previousActivity30:0;
    assumptions.push('A mudança afeta os últimos 7 dias e mantém os acessos dos 23 dias anteriores.');
  }
  if('activeCreators' in changes)f.creatorChange=f.previousCreators?(f.activeCreators-f.previousCreators)/f.previousCreators:0;
  return {features:f,assumptions};
}
