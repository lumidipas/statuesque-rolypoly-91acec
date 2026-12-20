import { getStore } from '@netlify/blobs';
import { randomUUID } from 'node:crypto';

const runway='https://api.dev.runwayml.com/v1';
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const limit=()=>Math.max(0,Math.min(20,Math.floor(Number(process.env.VIRALMIND_DAILY_CLIPS)||3)));
const ready=()=>Boolean(process.env.RUNWAYML_API_SECRET)&&limit()>0;
async function runwayRequest(path,body) {
  const response=await fetch(runway+path,{
    method:body?'POST':'GET',
    headers:{Authorization:'Bearer '+process.env.RUNWAYML_API_SECRET,'X-Runway-Version':'2024-11-06','Content-Type':'application/json'},
    ...(body?{body:JSON.stringify(body)}:{})
  });
  if(!response.ok){
    const error=new Error('Runway rechazó la solicitud.');
    error.runwayStatus=response.status;
    throw error;
  }
  return response.json();
}
async function reserve(store) {
  const day=new Date().toISOString().slice(0,10);
  for(let i=0;i<limit();i++){
    const key=day+'/slot-'+i;
    const result=await store.set(key,'reserved',{onlyIfNew:true});
    if(result.modified)return key;
  }
  return false;
}
export default async function handler(req) {
  const url=new URL(req.url);
  if(req.method==='GET'&&url.searchParams.has('status')){
    return reply({videoProvider:ready(),voiceProvider:false,clipSeconds:[5,10],dailyLimit:limit()});
  }
  if(!ready())return reply({error:'Runway o el cupo diario aún no están configurados.'},503);
  const store=getStore({name:'viral-video',consistency:'strong'});
  try{
    if(req.method==='POST'){
      const raw=await req.text();
      if(raw.length>12000)return reply({error:'Solicitud demasiado grande.'},400);
      let p;try{p=JSON.parse(raw)}catch{return reply({error:'Solicitud no válida.'},400)}
      if(typeof p.idea!=='string'||!p.idea.trim()||p.idea.length>1500||![5,10].includes(p.duration)){
        return reply({error:'Escribe una idea y elige 5 o 10 segundos.'},400);
      }
      const slot=await reserve(store);
      if(!slot)return reply({error:'Se alcanzó el cupo diario de clips. Se renueva a las 00:00 UTC.'},429);
      const prompt=[p.idea,String(p.style||''),...(Array.isArray(p.scenes)?p.scenes.slice(0,5).map(s=>String(s.text||'')):[])].join('. ').slice(0,1000);
      let task;
      try{
        task=await runwayRequest('/text_to_video',{
          model:'gen4.5',promptText:prompt,duration:p.duration,
          ratio:p.platform==='YouTube horizontal'?'1280:720':'720:1280'
        });
      }catch(error){
        if(error.runwayStatus>=400&&error.runwayStatus<500)await store.delete(slot);
        throw error;
      }
      const id=randomUUID();
      await store.setJSON('job/'+id,{taskId:task.id});
      return reply({id,status:'running',stage:'Generando clip con Runway'},202);
    }
    if(req.method==='GET'){
      const id=url.searchParams.get('id')||'';
      if(!/^[0-9a-f-]{36}$/.test(id))return reply({error:'Trabajo no válido.'},400);
      const job=await store.get('job/'+id,{type:'json'});
      if(!job)return reply({error:'Trabajo no encontrado.'},404);
      const task=await runwayRequest('/tasks/'+encodeURIComponent(job.taskId));
      if(task.status==='SUCCEEDED'&&task.output?.[0])return reply({id,status:'completed',videoUrl:task.output[0]});
      if(['FAILED','CANCELED','CANCELLED'].includes(task.status))return reply({id,status:'error',error:'Runway no pudo completar el clip.'});
      return reply({id,status:'running',stage:'Runway está procesando el clip'});
    }
    return reply({error:'Método no disponible.'},405);
  }catch(error){
    const messages={400:'Runway rechazó los parámetros del video.',401:'Runway no reconoce la clave de API.',402:'Runway indica que faltan créditos.',403:'El proyecto de Runway no tiene acceso a esta generación.',429:'Runway alcanzó su límite de solicitudes. Intenta más tarde.'};
    return reply({error:messages[error.runwayStatus]||'No se pudo completar la solicitud a Runway.'},502);
  }
}
