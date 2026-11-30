import axios from 'axios';
const staticDemo=import.meta.env.VITE_DEMO_MODE==='static';
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:3001/api',timeout:30000});
async function request(method,path,data){
 if(staticDemo){const {demoRequest}=await import('./demo.js');return demoRequest(method,path,data);}
 return (await api.request({method,url:path,data})).data;
}
export const get=path=>request('GET',path);
export const post=(path,data)=>request('POST',path,data);
export const patch=(path,data)=>request('PATCH',path,data);
