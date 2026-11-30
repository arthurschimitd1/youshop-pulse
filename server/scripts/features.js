import {data} from '../src/services/runtime.js';console.log(`${data.observations.length} observações temporais; atributos: ${Object.keys(data.observations[0].features).join(', ')}`);
