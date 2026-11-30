import 'dotenv/config';
export const config={port:Number(process.env.PORT||3001),seed:Number(process.env.SYNTHETIC_SEED||2027),producerCount:Number(process.env.SYNTHETIC_PRODUCERS||3000),databaseUrl:process.env.DATABASE_URL};
