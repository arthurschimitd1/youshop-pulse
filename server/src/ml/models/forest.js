import randomForest from 'ml-random-forest';
const {RandomForestClassifier}=randomForest;
// ml-random-forest 2.1 exposes probability estimates and JSON serialization.
// We pass only documented options. Tree depth uses the library default.
export function fitForest(X,y,{trees=40,seed=71}={}){const model=new RandomForestClassifier({seed,maxFeatures:Math.min(.8,Math.sqrt(X[0].length)/X[0].length),replacement:true,nEstimators:trees});model.train(X,y);return{type:'random-forest',model,config:{trees,seed,maxFeatures:Math.min(.8,Math.sqrt(X[0].length)/X[0].length),replacement:true,depth:'library default',probability:'predictProbability(X, 1)'}}}
export function predictForest(model,row){const values=model.model.predictProbability([row],1);return Math.max(0,Math.min(1,Number(values[0]??0)))}
