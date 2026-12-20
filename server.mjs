import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { generateSpeech, presetVoices } from './runway-voice.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const jobs = new Map();
const mediaFiles = new Map();
let provider = null;
if (process.env.VIRALMIND_PROVIDER) {
  const module = await import(pathToFileURL(path.resolve(process.env.VIRALMIND_PROVIDER)).href);
  if (typeof module.generateVideo !== 'function') throw new Error('El adaptador debe exportar generateVideo.');
  provider = module.generateVideo;
}
function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 12000) throw new Error('Solicitud demasiado grande.');
  }
  return JSON.parse(body);
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(await readFile(path.join(root, 'index.html')));
    } else if (req.method === 'GET' && ['/studio.css','/studio.js'].includes(url.pathname)) {
      const type = url.pathname.endsWith('.css') ? 'text/css' : 'text/javascript';
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
      res.end(await readFile(path.join(root, url.pathname.slice(1))));
    } else if (req.method === 'GET' && url.pathname === '/api/status') {
      json(res, 200, { videoProvider: Boolean(provider), voiceProvider: Boolean(process.env.RUNWAYML_API_SECRET), mode: provider ? 'provider' : 'demo' });
    } else if (req.method === 'POST' && url.pathname === '/api/voice') {
      const d = await readJson(req);
      if (!process.env.RUNWAYML_API_SECRET) return json(res, 503, { error: 'Runway no está configurado.' });
      if (typeof d.text !== 'string' || !d.text.trim() || d.text.length > 3000 || !presetVoices.includes(d.voice)) {
        return json(res, 400, { error: 'Texto o voz no válidos.' });
      }
      json(res, 200, await generateSpeech(d.text, d.voice));
    } else if (req.method === 'POST' && url.pathname === '/api/jobs') {
      if (!provider) return json(res, 503, { error: 'No hay proveedor de video conectado.' });
      const d = await readJson(req);
      if (typeof d.idea !== 'string' || !d.idea.trim() || d.idea.length > 1500 ||
          !Number.isInteger(d.duration) || d.duration < 5 || d.duration > 600 ||
          !['TikTok','YouTube Shorts','Instagram Reels','YouTube horizontal'].includes(d.platform) ||
          !['Cinematográfico','Realista','Documental','Animación 3D','Anime','Terror','Ciencia ficción','Motivacional','Educativo','Noticias','Storytelling'].includes(d.style) ||
          !['Masculina','Femenina','Narrador profesional','Voz juvenil','Voz documental','Sin narración'].includes(d.voice) ||
          !['Español','Inglés','Portugués','Francés','Alemán','Italiano','Japonés'].includes(d.language) ||
          !Array.isArray(d.extras) || d.extras.some(n => !Number.isInteger(n) || n < 0 || n > 6)) {
        return json(res, 400, { error: 'Datos de proyecto no válidos.' });
      }
      const job = { id: randomUUID(), status: 'queued', stage: 'En cola' };
      jobs.set(job.id, job);
      json(res, 202, job);
      setImmediate(async () => {
        job.status = 'running';
        job.stage = 'Procesando con el proveedor';
        try {
          const result = await provider(d, stage => { job.stage = String(stage).slice(0, 120); });
          if (result.videoFile) {
            mediaFiles.set(job.id, result.videoFile);
            Object.assign(job, { status: 'completed', videoUrl: '/media/' + job.id, stage: 'Video disponible' });
          } else {
            const videoUrl = new URL(result.videoUrl);
            if (videoUrl.protocol !== 'https:') throw new Error('El proveedor debe devolver una URL HTTPS.');
            Object.assign(job, { status: 'completed', videoUrl: videoUrl.href, stage: 'Video disponible' });
          }
        } catch {
          Object.assign(job, { status: 'error', error: 'El proveedor no pudo completar la generación.' });
        }
      });
    } else if (req.method === 'GET' && url.pathname.startsWith('/api/jobs/')) {
      const job = jobs.get(url.pathname.slice('/api/jobs/'.length));
      json(res, job ? 200 : 404, job || { error: 'Trabajo no encontrado.' });
    } else if (req.method === 'GET' && url.pathname.startsWith('/media/')) {
      const file = mediaFiles.get(url.pathname.slice('/media/'.length));
      if (!file) return json(res, 404, { error: 'Video no disponible.' });
      res.writeHead(200, { 'Content-Type': 'video/mp4' });
      createReadStream(file).pipe(res);
    } else {
      json(res, 404, { error: 'Ruta no encontrada.' });
    }
  } catch {
    if (!res.headersSent) json(res, 400, { error: 'Solicitud no válida.' });
  }
});
const port = Number(process.env.PORT || 3000);
server.listen(port, '127.0.0.1', () => console.log(`VIRALMIND AI en http://127.0.0.1:${port}`));
