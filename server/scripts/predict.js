import {data,producerView} from '../src/services/runtime.js';console.log(JSON.stringify(data.producers.slice(0,10).map(producerView),null,2));
