import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

function ffmpeg(args) {
  return new Promise((resolve,reject)=>{
    const child=spawn('ffmpeg',args,{stdio:'ignore'});
    child.on('error',reject);
    child.on('exit',code=>code===0?resolve():reject(new Error('Falló el montaje con FFmpeg.')));
  });
}
// Adaptador local opcional. Requiere el SDK oficial de Runway y FFmpeg.
export async function generateVideo(project, reportStage) {
  if (!process.env.RUNWAYML_API_SECRET) throw new Error('Falta configurar Runway.');
  if(project.duration>90)throw new Error('Este adaptador local admite hasta 90 segundos.');
  const { default: RunwayML } = await import('@runwayml/sdk');
  const client = new RunwayML();
  await ffmpeg(['-version']);
  const dir=await mkdtemp(path.join(tmpdir(),'viralmind-'));
  const count=Math.ceil(project.duration/10);
  const durations=Array.from({length:count},(_,i)=>Math.floor(project.duration/count)+(i<project.duration%count?1:0));
  for(let i=0;i<count;i++){
    reportStage(`Generando clip ${i+1} de ${count}`);
    const scene=Array.isArray(project.scenes)&&project.scenes.length?project.scenes[Math.min(i,project.scenes.length-1)]:null;
    const brief=scene?.brief||{};
    const task=await client.textToVideo.create({
      model:'gen4.5',
      promptText:`${project.idea}. Escena ${i+1} de ${count}. Estilo ${project.style}. ${scene?.text||''} ${brief.shot||''}. ${brief.lighting||''}. ${brief.action||''}. Movimiento natural de cámara.`.slice(0,3000),
      ratio:project.platform==='YouTube horizontal'?'1280:720':'720:1280',
      duration:durations[i]
    }).waitForTaskOutput();
    if(!task.output?.[0])throw new Error('Runway no devolvió un clip.');
    const response=await fetch(task.output[0]);
    if(!response.ok)throw new Error('No se pudo descargar el clip.');
    await writeFile(path.join(dir,`clip-${i}.mp4`),Buffer.from(await response.arrayBuffer()));
  }
  reportStage('Montando clips');
  await writeFile(path.join(dir,'clips.txt'),durations.map((_,i)=>`file 'clip-${i}.mp4'`).join('\n'));
  const videoFile=path.join(dir,'montaje.mp4');
  await ffmpeg(['-v','error','-f','concat','-safe','0','-i',path.join(dir,'clips.txt'),'-c','copy',videoFile]);
  return {videoFile};
}
