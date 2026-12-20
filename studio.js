(() => {
  const priorView = view, priorRender = render;
  function cloudForm() {
    if(!location.hostname.endsWith('netlify.app'))return;
    const form=document.querySelector('#createForm');
    if(!form)return;
    const submit=form.querySelector('button[type=submit]'),notice=document.querySelector('#providerNotice');
    if(!providerReady){
      if(submit)submit.textContent='Preparar borrador';
      return;
    }
    const duration=form.elements.duration,previous=Number(duration.value);
    duration.innerHTML='<option value="5">5 segundos</option><option value="10">10 segundos</option>';
    duration.value=previous===10?'10':'5';
    document.querySelector('#customField')?.classList.add('hidden');
    if(submit)submit.textContent='Generar clip real con Runway';
    if(notice)notice.textContent='Genera un clip real de 5 o 10 segundos. La solicitud consume créditos de Runway y está sujeta al cupo diario del sitio.';
  }
  window.addEventListener('video-provider-ready',cloudForm);
  const priorGenerate = generateProject;
  generateProject=async d=>{
    if(!providerReady)return priorGenerate(d);
    const count=Math.ceil(d.duration/10);
    modal('Generación con proveedor',`<p class="muted">Se solicitarán hasta ${count} clips. El proveedor puede consumir créditos.</p>
      <div class="actions"><button class="primary" id="confirmGeneration">Generar</button><button id="cancelGeneration">Cancelar</button></div>`);
    document.querySelector('#cancelGeneration').onclick=closeModal;
    document.querySelector('#confirmGeneration').onclick=()=>{
      closeModal();
      const p=state.projects.find(x=>x.id===d.id);
      if(p)d.scenes=p.scenes.map(s=>({text:s.text,brief:s.brief||{}}));
      priorGenerate(d);
    };
  };
  bindVoices=()=>{};
  const studioNav = [
    ['home','Inicio','home'],['create','Crear video','video'],
    ['story','Story Studio','layers'],['voices','Voice Studio','mic'],
    ['director','AI Film Director','image'],['retention','Retention Engine','trend'],
    ['projects','Mis proyectos','folder'],['templates','Plantillas','layers'],
    ['media','Biblioteca','image'],['ideas','Viral Ideas','spark'],
    ['scripts','Guiones','file'],['trends','Tendencias','trend'],
    ['calendar','Calendario','calendar'],['settings','Configuración','settings'],
    ['plans','Mi suscripción','card']
  ];
  navs.splice(0, navs.length, ...studioNav);
  const art = `<div class="film-art" aria-label="Ilustración conceptual de una escena cinematográfica">
    <svg viewBox="0 0 480 310" role="img" aria-label="Paisaje de montañas ilustrado">
      <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#333148"/><stop offset=".55" stop-color="#8a748c"/><stop offset="1" stop-color="#d6a788"/></linearGradient>
      <linearGradient id="hill" x2="0" y2="1"><stop stop-color="#65546a"/><stop offset="1" stop-color="#302d40"/></linearGradient></defs>
      <rect width="480" height="310" fill="url(#sky)"/><circle cx="342" cy="101" r="32" fill="#e6b99a" opacity=".85"/>
      <path d="M0 170L65 108 103 145 172 73 246 153 302 110 388 158 443 103 480 143V310H0Z" fill="#776579"/>
      <path d="M0 205L91 131 141 175 214 112 292 194 356 144 480 204V310H0Z" fill="url(#hill)"/>
      <path d="M0 225L74 198 129 218 198 181 268 223 341 187 415 212 480 191V310H0Z" fill="#393449"/>
      <path d="M0 249Q95 211 182 248T350 235T480 226V310H0Z" fill="#242334"/>
      <g fill="none" stroke="#eee0df" stroke-opacity=".65"><path d="M16 39V16h23 M441 16h23v23 M16 270v23h23 M441 293h23v-23"/></g>
      <rect class="scan" x="17" y="17" width="446" height="276" fill="none" stroke="#c5adff" stroke-opacity=".35"/>
    </svg><div class="film-meta"><span>CONCEPTO VISUAL</span><span>01 / 03</span></div></div>`;
  hero = function() {
    return `<div class="hero"><div class="herocopy"><div class="eyebrow"><span class="dot"></span> ESTUDIO AUDIOVISUAL</div>
      <h1>${landing?'De una idea a <span class="gradient">una historia.</span>':'Tu estudio de <span class="gradient">producción.</span>'}</h1>
      <p>${landing?'De una idea a millones de posibilidades. Prepara historias, escenas y narraciones para tus videos.':'Organiza tus historias, define la dirección visual y prepara cada escena desde un mismo espacio.'}</p>
      <div class="actions">${btn(landing?'Comenzar gratis':'Crear video','create','primary')}${landing?'<button id="explore">Explorar funciones</button>':btn('Abrir Story Studio','story','ghost')}</div>
      </div><div class="art">${art}</div></div>`;
  };
  function field(label,id,value='',type='text',extra='') {
    return `<div class="studio-field"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${esc(value)}" ${extra}></div>`;
  }
  function select(label,id,values,chosen) {
    return `<div class="studio-field"><label for="${id}">${label}</label><select id="${id}">${opts(values,chosen)}</select></div>`;
  }
  function area(label,id,value='',rows=4) {
    return `<div class="studio-field"><label for="${id}">${label}</label><textarea id="${id}" rows="${rows}" maxlength="3000" required>${esc(value)}</textarea></div>`;
  }
  const genres=['Cuento animado','Terror','Historia emocional','Documental','Curiosidades','Misterio','Motivación','Educación','Publicidad','Anime'];
  const directions=['Animación 3D cinematográfica','Animación familiar','Anime','Realismo cinematográfico','Fantasía','Terror','Suspenso','Documental','Ciencia ficción','Stop motion','Ilustración animada'];
  function storyView() {
    return head('Story Studio','Construye un guion por escenas y guárdalo como proyecto editable.')+
      `<div class="layout"><form class="card" id="storyForm">
        ${field('Título de la historia','storyTitle','','text','required maxlength="75"')}
        ${area('Idea y personajes','storyIdea')}
        <div class="voice-row">${select('Tipo de historia','storyGenre',genres)}${select('Dirección visual','storyStyle',directions)}</div>
        ${select('Duración total','storyDuration',[15,30,60,90],30)}
        <button class="primary">Preparar escenas</button>
        <p class="studio-note" style="margin-top:12px">Se prepara una estructura local editable. La generación narrativa con IA requiere un proveedor de texto.</p>
      </form><div class="card"><div class="tag">Flujo de trabajo</div><h3 style="margin:9px 0">De la historia al montaje</h3>
        ${['Define la premisa','Revisa las escenas','Ajusta la dirección visual','Genera clips con un proveedor conectado'].map((x,i)=>`<div class="step"><span class="num">${i+1}</span>${x}</div>`).join('')}
        <div class="notice">Los clips y la continuidad visual dependen del modelo de video elegido.</div></div></div><div id="storyResult"></div>`;
  }
  function makeStory(title,idea,genre,style,duration) {
    const beats=[
      ['Apertura','Presenta una imagen inicial que despierte una pregunta.','Plano general'],
      ['Conflicto','Introduce un obstáculo que cambie la situación.','Plano medio'],
      ['Desarrollo','Muestra una decisión y sus consecuencias.','Seguimiento'],
      ['Giro','Revela un detalle inesperado que cambie la perspectiva.','Primer plano'],
      ['Desenlace','Resuelve la pregunta inicial con una imagen final.','Plano general']
    ];
    let count=duration<=15?3:5;
    return (count===3?[beats[0],beats[1],beats[4]]:beats).map(([name,action,shot],i)=>({
      text:i===0?idea:action,seconds:Math.floor(duration/count)+(i<duration%count?1:0),
      image:'',transition:'Corte',brief:{name,shot,style,lighting:'Luz ambiental',action,characters:idea,dialogue:''}
    }));
  }
  function showStory() {
    const title=document.querySelector('#storyTitle').value.trim(), idea=document.querySelector('#storyIdea').value.trim();
    if(!title||!idea)return;
    const genre=document.querySelector('#storyGenre').value, style=document.querySelector('#storyStyle').value;
    const duration=Number(document.querySelector('#storyDuration').value);
    const scenes=makeStory(title,idea,genre,style,duration);
    const result=document.querySelector('#storyResult');
    result.innerHTML=section('Escenas propuestas','Edita el texto antes de guardar el proyecto.')+
      `<div class="studio-list">${scenes.map((s,i)=>`<div class="card"><div class="studio-title"><h3>${i+1}. ${s.brief.name}</h3><span class="studio-badge">${s.seconds}s</span></div>
        ${area('Narración o acción','storyScene'+i,s.text,3)}<p class="studio-note">${esc(s.brief.shot)} · ${esc(style)}</p></div>`).join('')}
      <button class="primary" id="saveStory">Guardar en Mis proyectos</button></div>`;
    document.querySelector('#saveStory').onclick=()=>{
      scenes.forEach((s,i)=>s.text=document.querySelector('#storyScene'+i).value.trim());
      if(scenes.some(s=>!s.text)){toast('Completa el texto de cada escena.');return}
      let id=crypto.randomUUID();
      state.projects.unshift({id,title,idea,genre,platform:'TikTok',duration,style,voice:'Sin narración',language:'Español',extras:[],status:'Borrador',date:new Date().toISOString().slice(0,10),scenes});
      save();selected=id;sceneIndex=0;go('editor');toast('Historia guardada.');
    };
  }
  function analysisFor(p) {
    const texts=p.scenes.map(s=>s.text.trim()), words=t=>t.split(/\s+/).filter(Boolean).length;
    const first=texts[0]||'',last=texts.at(-1)||'', total=p.scenes.reduce((a,s)=>a+Number(s.seconds||0),0);
    return [
      ['Gancho',/[¿?¡!]/.test(first)?85:45,'Prueba abrir con una pregunta o un conflicto concreto.'],
      ['Claridad',texts.every(t=>words(t)>=4)?80:45,'Completa las escenas con acciones específicas.'],
      ['Ritmo',total&&p.scenes.every(s=>s.seconds<=20)?80:50,'Divide las escenas largas en momentos breves.'],
      ['Coherencia',texts.length>=3&&last!==first?75:40,'Conecta el desenlace con la apertura.'],
      ['Originalidad',new Set(texts).size===texts.length&&texts.length>1?65:35,'Evita repetir el mismo texto en varias escenas.']
    ];
  }
  function retentionView() {
    return head('Retention Engine','Revisa indicadores orientativos de tus borradores.')+
      `<div class="card">${state.projects.length?`<div class="studio-field"><label for="retProject">Proyecto</label><select id="retProject"><option value="">Seleccionar proyecto</option>${state.projects.map(p=>`<option value="${p.id}">${esc(p.title)}</option>`).join('')}</select></div><div id="retResult"></div>`:empty('Sin proyectos','Crea una historia para analizarla.',btn('Abrir Story Studio','story','primary'))}</div>`;
  }
  function showRetention(id) {
    let p=state.projects.find(x=>x.id===id), out=document.querySelector('#retResult');if(!p){out.innerHTML='';return}
    let metrics=analysisFor(p);
    out.innerHTML=`<div class="notice">Evaluación por reglas de texto. Las puntuaciones son orientativas y no predicen visualizaciones.</div>
      <div class="studio-list">${metrics.map(([n,v,d])=>`<div class="card"><div class="studio-title"><h3>${n}</h3><span class="studio-badge">${v}/100</span></div><div class="studio-score"><span style="width:${v}%"></span></div><p>${d}</p></div>`).join('')}</div>
      <div class="actions"><button id="retImprove" class="primary">Proponer apertura alternativa</button></div><div id="retProposal"></div>`;
    document.querySelector('#retImprove').onclick=()=>{
      let proposed='¿Qué ocurriría si todo cambiara en un instante? '+p.scenes[0].text;
      document.querySelector('#retProposal').innerHTML=`${area('Apertura propuesta','retText',proposed,3)}<button id="applyRet" class="primary">Aplicar al borrador</button>`;
      document.querySelector('#applyRet').onclick=()=>{let t=document.querySelector('#retText').value.trim();if(!t)return;p.scenes[0].text=t;delete p.videoUrl;p.status='Borrador';save();showRetention(id);toast('Apertura actualizada.')};
    };
  }
  function directorView() {
    return head('AI Film Director','Define planos, luz y acción para cada escena de un proyecto.')+
      `<div class="card">${state.projects.length?`<div class="studio-field"><label for="dirProject">Proyecto</label><select id="dirProject"><option value="">Seleccionar proyecto</option>${state.projects.map(p=>`<option value="${p.id}">${esc(p.title)}</option>`).join('')}</select></div><div id="dirResult"></div>`:empty('Sin proyectos','Crea primero una historia.',btn('Story Studio','story','primary'))}</div>`;
  }
  function showDirector(id) {
    let p=state.projects.find(x=>x.id===id),out=document.querySelector('#dirResult');if(!p){out.innerHTML='';return}
    out.innerHTML=`<div class="studio-list">${p.scenes.map((s,i)=>{
      let b=s.brief||{};
      return `<form class="card dirForm" data-index="${i}"><h3 style="margin-bottom:10px">Escena ${i+1}</h3>
        ${select('Plano','shot'+i,['Plano general','Plano medio','Primer plano','Seguimiento','Plano detalle'],b.shot)}
        ${field('Iluminación','light'+i,b.lighting||'Luz ambiental')}
        ${area('Acción y emoción','action'+i,b.action||s.text,3)}
        ${field('Ambiente sonoro','sound'+i,b.sound||'')}
        <button class="primary">Guardar dirección</button></form>`}).join('')}</div>`;
    out.querySelectorAll('.dirForm').forEach(f=>f.onsubmit=e=>{
      e.preventDefault();let i=Number(f.dataset.index),s=p.scenes[i];
      s.brief={...s.brief,shot:document.querySelector('#shot'+i).value,lighting:document.querySelector('#light'+i).value,action:document.querySelector('#action'+i).value,sound:document.querySelector('#sound'+i).value};
      save();toast('Dirección guardada.');
    });
  }
  let voiceList=[],voiceTimer=null;
  function voiceView() {
    return head('Voice Studio','Escucha las voces disponibles en tu dispositivo y guarda tus favoritas.')+
      `<div class="layout"><div class="card"><div class="studio-field"><label for="voiceText2">Narración</label><textarea id="voiceText2" rows="6">Una historia comienza con una pregunta.</textarea></div>
      <div class="studio-field"><label for="voiceDevice">Voz disponible</label><select id="voiceDevice"></select></div>
      <div class="voice-row">${field('Velocidad','voiceRate','1','number','min=".5" max="2" step=".1"')}${field('Tono','voicePitch','1','number','min=".5" max="2" step=".1"')}</div>
      ${field('Pausa entre líneas (ms)','voicePause','500','number','min="0" max="5000" step="100"')}
      <div class="row"><button class="primary" id="voicePlay2">Escuchar</button><button id="voiceStop2">Detener</button><button id="voiceFav">Guardar favorita</button></div>
      <div class="notice">La síntesis usa voces reales del navegador. La descarga de audio y las voces de proveedor requieren una integración de texto a voz.</div></div>
      <div class="card"><h3>Diálogo</h3><p style="margin:8px 0">Escribe una intervención por línea. Se reproducirán en orden con la voz seleccionada.</p>
      <textarea id="dialogueText" rows="7" placeholder="Una intervención por línea"></textarea><button id="dialoguePlay" style="margin-top:10px">Escuchar diálogo</button>
      <div class="tag" style="margin-top:20px">Favoritas</div><div id="voiceFavorites"></div></div></div>
      <div class="card" style="margin-top:16px"><h3>Audio con Runway</h3>
      <p style="margin:8px 0" class="studio-note" id="runwayVoiceStatus">Comprobando disponibilidad del servidor.</p>
      ${select('Voz de proveedor','runwayVoice',['Maya','Arjun','Serene','Bernard','Mabel','Leslie','Eleanor','Elias','Sandra','Martin','Noah','James','Rina','Claudia'])}
      <button id="runwaySpeak" class="primary" disabled>Generar audio con Runway</button><div id="runwayAudio"></div></div>`;
  }
  function bindVoiceStudio() {
    const synth=window.speechSynthesis,sel=document.querySelector('#voiceDevice');if(!sel)return;
    const status=document.querySelector('#runwayVoiceStatus'), run=document.querySelector('#runwaySpeak');
    if(location.protocol==='http:'||location.protocol==='https:'){
      fetch(videoApi('status')).then(r=>r.ok?r.json():null).then(data=>{
        if(!status.isConnected)return;
        run.disabled=!data?.voiceProvider;
        status.textContent=data?.voiceProvider?'La generación usa créditos de Runway.':'Proveedor pendiente. Disponible al ejecutar el servidor local con Runway configurado.';
      }).catch(()=>{status.textContent='Proveedor pendiente de configuración.'});
    } else status.textContent='Proveedor pendiente de configuración.';
    run.onclick=async()=>{
      let text=document.querySelector('#voiceText2').value.trim(), voice=document.querySelector('#runwayVoice').value;
      if(!text||text.length>3000){toast('Escribe hasta 3000 caracteres.');return}
      run.disabled=true;status.textContent='Generando audio con Runway…';
      try{
        let r=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,voice})});
        let data=await r.json();if(!r.ok)throw Error(data.error||'No se pudo generar el audio.');
        let out=document.querySelector('#runwayAudio');out.replaceChildren();
        let audio=document.createElement('audio');audio.controls=true;audio.src=data.audioUrl;out.appendChild(audio);
        let link=document.createElement('a');link.href=data.audioUrl;link.target='_blank';link.rel='noopener';link.textContent='Abrir audio generado';out.appendChild(link);
        status.textContent='Audio disponible.';
      }catch{status.textContent='No se pudo completar la generación.'}finally{run.disabled=false}
    };
    function fill() {
      voiceList=synth?.getVoices()||[];
      sel.innerHTML=voiceList.length?voiceList.map((v,i)=>`<option value="${i}">${esc(v.name)} · ${esc(v.lang)}</option>`).join(''):'<option value="">Sin voces disponibles</option>';
      const favorites=state.voiceFavorites||[];
      document.querySelector('#voiceFavorites').innerHTML=favorites.length?favorites.map(n=>`<p class="studio-note">${esc(n)}</p>`).join(''):'<p class="studio-note">Aún no hay favoritas.</p>';
    }
    fill();if(synth)synth.onvoiceschanged=fill;
    function stop(){clearTimeout(voiceTimer);synth?.cancel()}
    function speak(text,lines=false) {
      stop();if(!synth||!voiceList.length){toast('No hay voces disponibles en este dispositivo.');return}
      let parts=lines?text.split(/\n+/).filter(x=>x.trim()):[text];let index=0;
      function next(){
        if(index>=parts.length)return;
        let u=new SpeechSynthesisUtterance(parts[index++]);u.voice=voiceList[Number(sel.value)];
        u.rate=Math.min(2,Math.max(.5,Number(document.querySelector('#voiceRate').value)||1));
        u.pitch=Math.min(2,Math.max(.5,Number(document.querySelector('#voicePitch').value)||1));
        u.onend=()=>{if(lines)voiceTimer=setTimeout(next,Math.min(5000,Math.max(0,Number(document.querySelector('#voicePause')?.value)||0)))};
        synth.speak(u);
      }next();
    }
    document.querySelector('#voicePlay2').onclick=()=>speak(document.querySelector('#voiceText2').value);
    document.querySelector('#voiceStop2').onclick=stop;
    document.querySelector('#dialoguePlay').onclick=()=>speak(document.querySelector('#dialogueText').value,true);
    document.querySelector('#voiceFav').onclick=()=>{let v=voiceList[Number(sel.value)];if(!v){toast('No hay una voz seleccionada.');return}state.voiceFavorites=[...new Set([...(state.voiceFavorites||[]),v.name])];save();fill();toast('Voz guardada como favorita.')};
  }
  view=function(){
    if(!landing){
      if(page==='story')return storyView();
      if(page==='voices')return voiceView();
      if(page==='retention')return retentionView();
      if(page==='director')return directorView();
    }
    return priorView();
  };
  render=function(){
    priorRender();
    if(landing)return;
    if(page==='story')document.querySelector('#storyForm').onsubmit=e=>{e.preventDefault();showStory()};
    if(page==='voices')bindVoiceStudio();
    if(page==='retention'){let e=document.querySelector('#retProject');if(e)e.onchange=()=>showRetention(e.value)}
    if(page==='director'){let e=document.querySelector('#dirProject');if(e)e.onchange=()=>showDirector(e.value)}
    if(page==='create'){
      cloudForm();
      let form=document.querySelector('#createForm'),idea=document.querySelector('#idea');
      if(form&&idea){
        let bar=document.createElement('div');bar.className='notice';
        bar.innerHTML='<label class="check"><input type="checkbox" id="autoMode"> Ajustar estilo automáticamente según la idea</label>';
        form.prepend(bar);
        form.querySelector('#autoMode').onchange=e=>{
          if(!e.target.checked)return;
          let t=idea.value.toLowerCase(),style=form.elements.style;
          style.value=/terror|miedo|fantasma/.test(t)?'Terror':/ciencia ficción|espacio|marte/.test(t)?'Ciencia ficción':/historia|cuento/.test(t)?'Storytelling':'Cinematográfico';
          toast('Estilo sugerido. Puedes cambiarlo.');
        };
      }
    }
    if(page==='editor'){
      let p=current(),panel=document.querySelector('#saveScene')?.parentElement;
      if(p&&panel){
        let extra=document.createElement('div');extra.className='editor-extra';
        extra.innerHTML=`<div class="row"><button id="editDirection">Editar dirección de escena</button><button id="prepareGeneration" class="primary">Preparar generación</button></div><p class="studio-note" style="margin-top:8px">Los cambios se guardan como decisiones de montaje. Exportar un video editado requiere renderizado.</p>`;
        panel.appendChild(extra);document.querySelector('#editDirection').onclick=()=>{let id=p.id,i=sceneIndex;go('director');let sel=document.querySelector('#dirProject');sel.value=id;showDirector(id);document.querySelectorAll('.dirForm')[i]?.scrollIntoView({behavior:'smooth'})};
        document.querySelector('#prepareGeneration').onclick=()=>{
          draft={id:p.id,idea:p.idea||p.title,platform:p.platform,duration:p.duration,
            style:styles.includes(p.style)?p.style:'Cinematográfico',voice:p.voice||'Sin narración',language:p.language||'Español',extras:p.extras||[]};
          go('create');
        };
      }
    }
  };
  render();
})();
