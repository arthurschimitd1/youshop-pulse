import pg from 'pg';import {config} from '../config/env.js';
export const pool=config.databaseUrl?new pg.Pool({connectionString:config.databaseUrl,ssl:process.env.NODE_ENV==='production'?{rejectUnauthorized:false}:undefined}):null;
