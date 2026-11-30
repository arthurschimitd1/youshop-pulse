import {app} from './app.js';import {config} from './config/env.js';import {pool} from './database/connection.js';
const server=app.listen(config.port,()=>console.log(`YouShop Pulse API em http://localhost:${config.port}`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(async()=>{if(pool)await pool.end();process.exit(0)}));
