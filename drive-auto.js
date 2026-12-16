/* Carga los ajustes existentes y agrega WA al filtro de agentes del tablero. */
(function(){
  'use strict';
  var originalUrl='https://cdn.jsdelivr.net/gh/marianelahut-lang/panel-comunicacion@3b0f64417298eb60c3dfc8fe49f521538f49a588/drive-auto.js';
  var WA_STORE='pcomTA_wa_filtro_agentes';
  function byId(id){return document.getElementById(id)}
  function hasFn(name){return typeof window[name]==='function'}
  function norm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
  function readStore(){try{return JSON.parse(localStorage.getItem(WA_STORE)||'{}')}catch(e){return {}}}
  function writeStore(map){try{localStorage.setItem(WA_STORE,JSON.stringify(map||{}))}catch(e){}}
  function installAgentWhatsappFilter(){
    function selectedLabel(sel){return sel&&sel.selectedOptions&&sel.selectedOptions[0]?sel.selectedOptions[0].textContent.trim():''}
    function getAgentFromSelect(sel){
      try{
        var list=(window.state&&state.agents)||[];
        var id=sel&&sel.value;
        var a=id&&hasFn('getAg')?getAg(id):list.find(function(x){return x.id===id});
        if(a)return a;
        var label=selectedLabel(sel);
        return list.find(function(x){return norm(x.name)===norm(label)})||null;
      }catch(e){return null}
    }
    function getSavedPhone(label){var map=readStore();return map[norm(label)]||''}
    function savePhone(label, phone){var map=readStore();map[norm(label)]=String(phone||'').replace(/\D/g,'');writeStore(map)}
    function cleanCardText(v){return String(v||'').replace(/\s+/g,' ').trim()}
    function visibleTasksFromBoard(){
      var out=[];
      var cols=Array.prototype.slice.call(document.querySelectorAll('#kb .kc'));
      cols.forEach(function(col){
        var head=cleanCardText(col.querySelector('.kct')?col.querySelector('.kct').textContent:'').toLowerCase();
        var status=head.indexOf('proceso')>=0?'En proceso':head.indexOf('pendiente')>=0?'Pendiente':'';
        if(!status)return;
        Array.prototype.slice.call(col.querySelectorAll('.kk')).forEach(function(card){
          var title=card.querySelector('.kkt');
          var desc=cleanCardText(title?title.textContent:card.textContent);
          if(desc)out.push({status:status,desc:desc});
        });
      });
      return out;
    }
    function buildTasksMessage(name,tasks){
      var msg='Hola '+(name||'')+'! Te paso tus tareas pendientes y en proceso, ordenadas de mas viejas a mas nuevas:\n\n';
      tasks.forEach(function(t,i){msg+=(i+1)+'. ['+t.status+'] '+t.desc+'\n'});
      msg+='\nGracias!';
      return msg;
    }
    function update(){
      var sel=byId('fAg'),btn=byId('fAgWa');
      if(!sel||!btn)return;
      var label=selectedLabel(sel),a=getAgentFromSelect(sel),phone=a&&a.phone?a.phone:getSavedPhone(label);
      btn.disabled=false;
      btn.removeAttribute('disabled');
      btn.style.opacity='';
      btn.title=!sel.value?'Elegi un agente':phone?'Enviar tareas visibles por WhatsApp a '+(a&&a.name||label):'Cargar WhatsApp de '+(a&&a.name||label);
      btn.textContent=sel.value?'WA '+(a&&a.name||label||'Agente'):'WA';
    }
    function saveAgentPhone(a, label, phone){
      phone=String(phone||'').replace(/\D/g,'');
      if(a){
        a.phone=phone;
        a.updated=Date.now();
        try{if(hasFn('saveState'))saveState();else localStorage.setItem('pcomTA_v6',JSON.stringify(state))}catch(e){}
        try{if(hasFn('renderEquipo'))renderEquipo()}catch(e){}
      }
      savePhone(label,phone);
      update();
    }
    function send(){
      var sel=byId('fAg'),label=selectedLabel(sel),a=getAgentFromSelect(sel),name=a&&a.name||label;
      if(!sel||!sel.value){if(hasFn('toast'))toast('Elegi un agente','inf');return}
      var phone=a&&a.phone?a.phone:getSavedPhone(label);
      if(!phone){
        phone=prompt('WhatsApp de '+(name||'la agente')+' con codigo pais, por ejemplo 5492983...',phone||'');
        if(!phone)return;
        phone=String(phone).replace(/\D/g,'');
        if(!phone){if(hasFn('toast'))toast('Numero invalido','err');return}
        saveAgentPhone(a,label,phone);
      }
      var tasks=visibleTasksFromBoard();
      if(!tasks.length){if(hasFn('toast'))toast('No hay tareas visibles en Pendiente o En proceso','inf');return}
      var msg=buildTasksMessage(name,tasks);
      if(hasFn('waOpen'))waOpen(phone,msg);
      else window.open('https://wa.me/'+String(phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(msg),'_blank');
    }
    function paint(){
      var sel=byId('fAg');
      if(!sel||byId('fAgWa')){update();return}
      var btn=document.createElement('button');
      btn.type='button';
      btn.id='fAgWa';
      btn.className='btn btn-w';
      btn.textContent='WA';
      btn.onclick=function(e){e.preventDefault();e.stopPropagation();send()};
      sel.insertAdjacentElement('afterend',btn);
      sel.addEventListener('change',function(){setTimeout(update,0)});
      update();
    }
    if(hasFn('renderTab')&&!renderTab.__waAgentFilter){
      var original=renderTab;
      window.renderTab=function(){var r=original.apply(this,arguments);setTimeout(paint,0);return r};
      renderTab.__waAgentFilter=true;
    }
    paint();
    setTimeout(paint,600);
    setTimeout(paint,1600);
    setInterval(update,2000);
  }
  function installTaskModalWhatsapp(){
    function selectedAgents(){
      var sel=byId('tkAsg');
      var list=(window.state&&state.agents)||[];
      if(!sel)return [];
      return Array.prototype.slice.call(sel.selectedOptions).map(function(o){
        var a=hasFn('getAg')?getAg(o.value):list.find(function(x){return x.id===o.value});
        if(a)return a;
        return list.find(function(x){return norm(x.name)===norm(o.textContent)})||{id:o.value,name:o.textContent||''};
      }).filter(Boolean);
    }
    function savePhoneToAgent(agent, phone){
      phone=String(phone||'').replace(/\D/g,'');
      if(!agent||!phone)return phone;
      agent.phone=phone;
      agent.updated=Date.now();
      try{if(hasFn('saveState'))saveState();else localStorage.setItem('pcomTA_v6',JSON.stringify(state))}catch(e){}
      return phone;
    }
    function taskMessage(){
      var desc=(byId('tkDesc')&&byId('tkDesc').value||'').trim();
      var pr=byId('tkPr')?byId('tkPr').value:'Media';
      var st=byId('tkSt')&&hasFn('statusLabel')?statusLabel(byId('tkSt').value):(byId('tkSt')?byId('tkSt').value:'Pendiente');
      var due=byId('tkDue')&&byId('tkDue').value;
      var tags=(byId('tkTags')&&byId('tkTags').value||'').trim();
      var notes=(byId('tkNotes')&&byId('tkNotes').value||'').trim();
      var id=(byId('tkId')&&byId('tkId').value||'').trim();
      var dueText=due&&hasFn('fmtDate')?fmtDate(due):due;
      var msg='Hola! Te paso esta tarea:\n\n*'+desc+'*\n\n';
      msg+='Prioridad: '+(pr||'Media')+'\n';
      msg+='Estado: '+(st||'Pendiente')+'\n';
      if(dueText)msg+='Vencimiento: '+dueText+'\n';
      if(tags)msg+='Etiquetas: '+tags+'\n';
      if(notes)msg+='\nObservaciones / link:\n'+notes+'\n';
      if(id)msg+='\nID tarea: '+id;
      return msg;
    }
    function askAndSaveMissingPhones(agents){
      var changed=false;
      agents.forEach(function(a){
        var phone=a&&a.phone?String(a.phone).replace(/\D/g,''):'';
        if(phone)return;
        phone=prompt('WhatsApp de '+(a.name||'la agente')+' con codigo pais, por ejemplo 5492983...','')||'';
        phone=String(phone).replace(/\D/g,'');
        if(phone){
          savePhoneToAgent(a,phone);
          changed=true;
        }
      });
      if(changed){
        try{if(hasFn('renderEquipo'))renderEquipo()}catch(e){}
        try{if(hasFn('renderAll'))renderAll()}catch(e){}
      }
      return agents.filter(function(a){return a&&a.phone&&String(a.phone).replace(/\D/g,'')});
    }
    function loadTaskPhones(){
      var agents=selectedAgents();
      if(!agents.length){if(hasFn('toast'))toast('Selecciona al menos un responsable','err');return}
      var missing=agents.filter(function(a){return !(a&&a.phone&&String(a.phone).replace(/\D/g,''))});
      if(!missing.length){if(hasFn('toast'))toast('Los responsables seleccionados ya tienen WhatsApp','suc');return}
      askAndSaveMissingPhones(missing);
      var stillMissing=missing.filter(function(a){return !(a&&a.phone&&String(a.phone).replace(/\D/g,''))});
      if(hasFn('toast'))toast(stillMissing.length?'Quedaron telefonos sin cargar':'Telefonos guardados','suc');
    }
    function sendTask(){
      var desc=(byId('tkDesc')&&byId('tkDesc').value||'').trim();
      if(!desc){if(hasFn('toast'))toast('Completa la descripcion antes de enviar','err');return}
      var agents=selectedAgents();
      if(!agents.length){if(hasFn('toast'))toast('Selecciona al menos un responsable','err');return}
      askAndSaveMissingPhones(agents);
      var ready=agents.filter(function(a){return a&&a.phone&&String(a.phone).replace(/\D/g,'')}).map(function(a){return {name:a.name||'',phone:String(a.phone).replace(/\D/g,'')}});
      if(!ready.length){if(hasFn('toast'))toast('Carga el WhatsApp del responsable para enviar','err');return}
      if(ready.length>1&&!confirm('Se abriran '+ready.length+' chats de WhatsApp. Continuar?'))return;
      var msg=taskMessage();
      ready.forEach(function(a){
        if(hasFn('waOpen'))waOpen(a.phone,msg);
        else window.open('https://wa.me/'+a.phone+'?text='+encodeURIComponent(msg),'_blank');
      });
      if(hasFn('toast'))toast('WhatsApp abierto','suc');
    }
    function paintTaskButton(){
      var footer=document.querySelector('#tkMod .mf');
      if(!footer||byId('tkWaTask'))return;
      var loadBtn=document.createElement('button');
      loadBtn.type='button';
      loadBtn.id='tkLoadPhones';
      loadBtn.className='btn';
      loadBtn.textContent='Cargar telefonos';
      loadBtn.onclick=function(e){e.preventDefault();e.stopPropagation();loadTaskPhones()};
      var btn=document.createElement('button');
      btn.type='button';
      btn.id='tkWaTask';
      btn.className='btn btn-w';
      btn.textContent='WA tarea';
      btn.onclick=function(e){e.preventDefault();e.stopPropagation();sendTask()};
      var cancel=footer.querySelector('button[onclick*="closeModal"]');
      footer.insertBefore(loadBtn,cancel||footer.firstChild);
      footer.insertBefore(btn,cancel||footer.firstChild);
    }
    if(hasFn('editTask')&&!editTask.__waTaskModal){
      var originalEditTask=editTask;
      window.editTask=function(){var r=originalEditTask.apply(this,arguments);setTimeout(paintTaskButton,0);return r};
      editTask.__waTaskModal=true;
    }
    paintTaskButton();
    setTimeout(paintTaskButton,600);
    setTimeout(paintTaskButton,1600);
  }
  function installAll(){installAgentWhatsappFilter();installTaskModalWhatsapp()}
  function loadOriginal(){
    var s=document.createElement('script');
    s.src=originalUrl;
    s.async=false;
    s.onload=function(){
      setTimeout(installAll,0);
      try{window.dispatchEvent(new Event('pcom-original-ready'))}catch(e){}
    };
    s.onerror=function(){installAll()};
    document.head.appendChild(s);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadOriginal,{once:true});else loadOriginal();
})();

/* Productividad y cuidado de espacio: resumen diario + limpieza segura. */
(function(){
  'use strict';
  var LS_KEY='pcomTA_v6';
  var OPT_META_KEY='pcomTA_last_optimize_meta';
  var warnedLarge=false;

  function byId(id){return document.getElementById(id)}
  function hasFn(name){return typeof window[name]==='function'}
  function ready(){try{return typeof state==='object'&&state&&state.config&&hasFn('saveState')}catch(e){return false}}
  function toastSafe(msg,type){try{if(hasFn('toast'))toast(msg,type||'inf')}catch(e){}}
  function isDataUrl(v){return typeof v==='string'&&/^data:[^;]+;base64,/.test(v)}
  function storageBytes(){try{return (localStorage.getItem(LS_KEY)||'').length*2}catch(e){return 0}}
  function fmtBytes(n){
    if(!n)return '0 KB';
    if(n<1024*1024)return Math.round(n/1024)+' KB';
    return (n/1024/1024).toFixed(1)+' MB';
  }
  function today(){
    if(hasFn('todayISO'))return todayISO();
    var d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function dateLabel(iso){try{return hasFn('fmtDate')?fmtDate(iso):iso}catch(e){return iso}}
  function personName(id){
    try{
      if(!id)return '';
      var a=hasFn('getAg')?getAg(id):(state.agents||[]).find(function(x){return x.id===id});
      return a&&a.name||id;
    }catch(e){return id||''}
  }
  function compactAttachment(a, stats){
    if(!a||typeof a!=='object')return a;
    if(isDataUrl(a.data)&&(a.drive||a.driveId||a.webViewLink||a.url)){
      delete a.data;
      a.optimized=true;
      stats.driveCopies++;
    }
    return a;
  }
  function optimizeSpace(silent){
    if(!ready())return {changed:false};
    var stats={flyers:0,driveCopies:0,changed:false};
    (state.recursos||[]).forEach(function(r){
      if(!r||typeof r!=='object')return;
      var isFlyer=r.autoFlyer||r.cat==='Flyers generados';
      if(isFlyer&&isDataUrl(r.url)){
        r.url='';
        r.drivePendiente=false;
        r.optimized=true;
        r.updated=Date.now();
        if(String(r.desc||'').indexOf('PNG no guardado')<0){
          r.desc=(r.desc?r.desc+' · ':'')+'PNG no guardado para ahorrar espacio';
        }
        stats.flyers++;
      }
    });
    (state.publicaciones||[]).forEach(function(p){
      if(Array.isArray(p.archivos))p.archivos=p.archivos.map(function(a){return compactAttachment(a,stats)});
    });
    (state.reclamos||[]).forEach(function(r){
      if(Array.isArray(r.fotos))r.fotos=r.fotos.map(function(a){return compactAttachment(a,stats)});
    });
    stats.changed=stats.flyers>0||stats.driveCopies>0;
    if(stats.changed){
      try{localStorage.setItem(OPT_META_KEY,JSON.stringify({at:Date.now(),flyers:stats.flyers,driveCopies:stats.driveCopies}))}catch(e){}
      try{window.__pcomOptimizing=true;saveState()}finally{window.__pcomOptimizing=false}
      try{if(hasFn('renderRec'))renderRec();if(hasFn('renderAll'))renderAll()}catch(e){}
    }
    if(!silent){
      toastSafe(stats.changed?'Espacio optimizado: '+stats.flyers+' flyers y '+stats.driveCopies+' copias de Drive compactadas':'No habia archivos seguros para compactar','suc');
    }
    updateStorageBox();
    return stats;
  }
  function currentPendingBoardTasks(){
    var board=byId('kb');
    if(!board)return [];
    var out=[],seen={};
    Array.prototype.slice.call(board.querySelectorAll('.kc')).forEach(function(col){
      var head=String((col.querySelector('.kct')||{}).textContent||'').toLowerCase();
      var status=head.indexOf('proceso')>=0?'En proceso':head.indexOf('pendiente')>=0?'Pendiente':'';
      if(!status)return;
      Array.prototype.slice.call(col.querySelectorAll('.kk')).forEach(function(card){
        var title=card.querySelector('.kkt');
        var desc=String(title?title.textContent:card.textContent||'').replace(/\s+/g,' ').trim();
        if(!desc)return;
        var key=status+'|'+desc;
        if(seen[key])return;
        seen[key]=true;
        out.push({status:status,desc:desc});
      });
    });
    return out;
  }
  function buildDaySummary(){
    if(!ready())return '';
    var d=today();
    var lines=['Resumen de hoy - '+dateLabel(d),''];
    var guardia=(state.guardias&&state.guardias[d])||{};
    var g=[];
    if(guardia.titular)g.push('Titular: '+personName(guardia.titular));
    if(guardia.soporte)g.push('Soporte: '+personName(guardia.soporte));
    lines.push('Guardia: '+(g.length?g.join(' | '):'Sin asignar'));
    var ev=(state.events||[]).filter(function(x){return x.date===d}).sort(function(a,b){return String(a.time||'').localeCompare(String(b.time||''))});
    lines.push('', 'Eventos ('+ev.length+')');
    lines=lines.concat(ev.length?ev.map(function(e){return '- '+(e.time?e.time+' ':'')+(e.desc||'Evento')+(e.loc?' - '+e.loc:'')}):['- Sin eventos']);
    var pub=(state.publicaciones||[]).filter(function(x){return x.date===d}).sort(function(a,b){return String(a.time||'').localeCompare(String(b.time||''))});
    lines.push('', 'Publicaciones ('+pub.length+')');
    lines=lines.concat(pub.length?pub.map(function(p){return '- '+(p.time?p.time+' ':'')+(p.desc||'Publicacion')+' ['+(p.status||'Pendiente')+']'}):['- Sin publicaciones']);
    var ent=(state.entrevistas||[]).filter(function(x){return x.date===d}).sort(function(a,b){return String(a.time||'').localeCompare(String(b.time||''))});
    lines.push('', 'Entrevistas ('+ent.length+')');
    lines=lines.concat(ent.length?ent.map(function(e){return '- '+(e.time?e.time+' ':'')+(e.medio||'Medio')+' / '+(e.funcionario||'Funcionario')+(e.tema?' - '+e.tema:'')}):['- Sin entrevistas']);
    var tasks=currentPendingBoardTasks().slice(0,12);
    lines.push('', 'Tareas pendientes del tablero ('+tasks.length+')');
    lines=lines.concat(tasks.length?tasks.map(function(t){return '- ['+t.status+'] '+(t.desc||'Tarea')}):['- Sin tareas pendientes']);
    return lines.join('\n');
  }
  async function copyDaySummary(){
    var text=buildDaySummary();
    try{await navigator.clipboard.writeText(text)}
    catch(e){var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove()}
    toastSafe('Resumen de hoy copiado','suc');
  }
  function paintDaySummaryButton(){
    var view=byId('v-hoy');
    if(!view||byId('copyDaySummary'))return;
    var host=view.querySelector('.hero')||view;
    var btn=document.createElement('button');
    btn.type='button';
    btn.id='copyDaySummary';
    btn.className='btn btn-p btn-s';
    btn.style.marginTop='12px';
    btn.textContent='Copiar resumen de hoy';
    btn.onclick=function(e){e.preventDefault();e.stopPropagation();copyDaySummary()};
    host.appendChild(btn);
  }
  function updateStorageBox(){
    var box=byId('storageCareBox');
    if(!box)return;
    var bytes=storageBytes();
    var last='';
    try{
      var meta=JSON.parse(localStorage.getItem(OPT_META_KEY)||'null');
      if(meta)last='Ultima limpieza: '+new Date(meta.at).toLocaleString('es-AR')+' · '+(meta.flyers||0)+' flyers · '+(meta.driveCopies||0)+' copias Drive';
    }catch(e){}
    box.querySelector('[data-size]').textContent='Datos del panel: '+fmtBytes(bytes);
    box.querySelector('[data-last]').textContent=last||'No borra adjuntos que no tengan copia en Drive.';
  }
  function paintStorageBox(){
    var mod=byId('cfgMod');
    var body=mod&&mod.querySelector('.mb');
    if(!body||byId('storageCareBox')){updateStorageBox();return}
    var box=document.createElement('div');
    box.id='storageCareBox';
    box.className='card';
    box.style.margin='0 0 14px';
    box.innerHTML='<div class="fb"><div><div class="ct-t">Espacio y datos</div><div class="ct-s" data-size>Datos del panel: --</div><div class="ct-s" data-last>No borra adjuntos que no tengan copia en Drive.</div></div><button class="btn btn-p btn-s" type="button" data-opt>Optimizar espacio</button></div>';
    body.insertBefore(box,body.firstChild);
    box.querySelector('[data-opt]').onclick=function(e){e.preventDefault();optimizeSpace(false)};
    updateStorageBox();
  }
  function installSaveGuard(){
    if(!ready()||saveState.__storageCare)return false;
    var original=saveState;
    window.saveState=function(){
      if(!window.__pcomOptimizing){
        try{
          var before=storageBytes();
          if(before>3.5*1024*1024)optimizeSpace(true);
          if(before>4.5*1024*1024&&!warnedLarge){
            warnedLarge=true;
            toastSafe('El panel tiene muchos datos guardados. Conviene subir archivos a Drive y optimizar espacio.','inf');
          }
        }catch(e){}
      }
      return original.apply(this,arguments);
    };
    saveState.__storageCare=true;
    return true;
  }
  function install(){
    if(!ready())return false;
    installSaveGuard();
    optimizeSpace(true);
    paintDaySummaryButton();
    paintStorageBox();
    if(hasFn('renderHoy')&&!renderHoy.__summaryButton){
      var originalHoy=renderHoy;
      window.renderHoy=function(){var r=originalHoy.apply(this,arguments);setTimeout(paintDaySummaryButton,0);return r};
      renderHoy.__summaryButton=true;
    }
    if(hasFn('openModal')&&!openModal.__storageBox){
      var originalOpen=openModal;
      window.openModal=function(id){var r=originalOpen.apply(this,arguments);if(id==='cfgMod')setTimeout(paintStorageBox,0);return r};
      openModal.__storageBox=true;
    }
    setInterval(updateStorageBox,5000);
    return true;
  }
  function boot(){
    var tries=0;
    var iv=setInterval(function(){
      tries++;
      if(install()||tries>30)clearInterval(iv);
    },500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* Importación pública: PRENSA, Prensa Municipal e Intendente. */
(function(){
  'use strict';
  // El HTML puede cargar este archivo más de una vez durante el arranque.
  if(window.__pcomCalendarSyncInstalled)return;
  window.__pcomCalendarSyncInstalled=true;
  var CALENDARS=[
    {
      id:'5544ba9213caabc95391100bdbbf45c01574bd0112e1ad7198123c4a36a8de61@group.calendar.google.com',
      url:'https://calendar.google.com/calendar/ical/5544ba9213caabc95391100bdbbf45c01574bd0112e1ad7198123c4a36a8de61%40group.calendar.google.com/public/basic.ics',
      label:'PRENSA',type:'Prensa / Medio',prefix:'gcal_prensa_',file:'prensa.ics'
    },
    {
      id:'tresarroyosprensa@gmail.com',
      url:'https://calendar.google.com/calendar/ical/tresarroyosprensa%40gmail.com/public/basic.ics',
      label:'Prensa Municipal',type:'Municipal',prefix:'gcal_municipal_',file:'municipal.ics'
    },
    {
      id:'intendente.tsas@gmail.com',
      url:'https://calendar.google.com/calendar/ical/intendente.tsas%40gmail.com/public/basic.ics',
      label:'Intendente',type:'Agenda Intendente',prefix:'gcal_intendente_',file:'intendente.ics'
    }
  ];
  var SYNC_MS=5*60*1000;
  var timer=null;
  var syncing=false;
  var calendarFeeds=null;

  function byId(id){return document.getElementById(id)}
  function hasFn(name){return typeof window[name]==='function'}
  function ready(){
    try{return typeof state==='object'&&state&&state.config&&Array.isArray(state.events)&&hasFn('saveState')}
    catch(e){return false}
  }
  function toastSafe(msg,type){try{if(hasFn('toast'))toast(msg,type||'inf')}catch(e){}}
  function setStatus(html,color){
    var el=byId('gcStat');
    if(!el)return;
    el.innerHTML=html;
    if(color)el.style.color=color;
  }
  function refreshControls(){
    if(!ready())return;
    var gc=byId('gcUrl');
    if(gc)gc.value=CALENDARS.map(function(c){return c.label}).join(' + ');
    var btn=byId('autoSyncBtn');
    if(btn)btn.textContent=state.config.googleAutoSync?' Auto-sync: ON (3 calendarios · cada 5 min)':' Auto-sync: OFF';
    var del=byId('gcDel');
    if(del)del.classList.toggle('hide',false);
  }
  function ensureConfig(){
    if(!ready())return false;
    state.config.googleCalendarId=CALENDARS[0].id;
    state.config.googleCalendarUrl=CALENDARS[0].url;
    state.config.googleCalendarIds=CALENDARS.map(function(c){return c.id});
    state.config.googleCalendarUrls=CALENDARS.map(function(c){return c.url});
    state.config.googleAutoSync=true;
    state.config.syncMode='auto';
    state.config.__calendarRealtimeConfigured=true;
    state.config.__threeCalendarsConfigured=true;
    try{if(typeof currentUser!=='undefined'&&currentUser)saveState()}catch(e){}
    refreshControls();
    return true;
  }
  function localParts(date,zone){
    var parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
    return Object.fromEntries(parts.map(function(p){return [p.type,p.value]}));
  }
  function parseDate(s,zone){
    if(!s)return null;
    var m=String(s).match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(?:\d{2})?(Z)?)?/);
    if(!m)return null;
    if(!m[4]||!m[5])return {date:m[1]+'-'+m[2]+'-'+m[3],time:''};
    if(m[6]||zone){
      try{
        var instant=Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]);
        if(!m[6]&&zone){
          var requested=instant;
          for(var i=0;i<3;i++){
            var p=localParts(new Date(instant),zone);
            var observed=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);
            instant+=requested-observed;
            if(requested===observed)break;
          }
        }
        var local=localParts(new Date(instant),'America/Argentina/Buenos_Aires');
        return {date:local.year+'-'+local.month+'-'+local.day,time:local.hour+':'+local.minute};
      }catch(err){/* A timezone that the browser does not recognize is treated as local. */}
    }
    return {date:m[1]+'-'+m[2]+'-'+m[3],time:m[4]+':'+m[5]};
  }
  function parseICS(text){
    if(!text||text.indexOf('BEGIN:VCALENDAR')<0)return [];
    var lines=text.replace(/\r\n[ \t]/g,'').replace(/\n[ \t]/g,'').split(/\r?\n/);
    var events=[],cur=null;
    lines.forEach(function(line){
      if(line==='BEGIN:VEVENT'){cur={};return}
      if(line==='END:VEVENT'){if(cur)events.push(cur);cur=null;return}
      if(!cur)return;
      var idx=line.indexOf(':');
      if(idx<0)return;
      var header=line.slice(0,idx);
      var key=header.split(';')[0].toUpperCase();
      var zone=header.match(/(?:^|;)TZID="?([^";]+)"?/i);
      if(zone)cur[key+'__TZID']=zone[1];
      var val=line.slice(idx+1).replace(/\\n/g,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\');
      cur[key]=val;
    });
    // The workflow expands RRULE series. Avoid importing the raw master twice
    // when its first occurrence is already represented by a synthetic record.
    var synthetic=new Set(events.filter(function(ev){return /-instance-\d{8}T\d{6}$/.test(ev.UID||'')}).map(function(ev){return ev.UID}));
    return events.filter(function(ev){
      if(!ev.RRULE||!ev.UID)return true;
      var dt=parseDate(ev.DTSTART,ev.DTSTART__TZID);
      if(!dt||!dt.time)return true;
      var stamp=dt.date.replace(/-/g,'')+'T'+dt.time.replace(':','')+'00';
      return !synthetic.has(ev.UID+'-instance-'+stamp);
    });
  }
  function uniqueUID(ev){
    if(!ev.UID)return '';
    if(!ev['RECURRENCE-ID'])return ev.UID;
    var rec=parseDate(ev['RECURRENCE-ID'],ev['RECURRENCE-ID__TZID']);
    if(!rec)return ev.UID+'-recurrence-'+ev['RECURRENCE-ID'];
    return ev.UID+'-instance-'+rec.date.replace(/-/g,'')+'T'+(rec.time||'00:00').replace(':','')+'00';
  }
  function eventId(cal,ev,dt){
    return cal.prefix+(uniqueUID(ev)||(dt.date+'_'+dt.time+'_'+(ev.SUMMARY||'').slice(0,20)));
  }
  function dedupeCalendarEvents(){
    var out=[],seen={};
    (state.events||[]).forEach(function(e){
      var managed=e&&(e.gcalSource||/^gcal_/.test(String(e.id||'')));
      if(!managed){out.push(e);return}
      var uid=String(e.gcalUID||'').trim();
      var sig=[String(e.date||''),String(e.time||''),String(e.desc||'').toLowerCase().replace(/\s+/g,' ').trim()].join('|');
      var key=(e.gcalCalendarId||e.gcalLabel||'unknown')+'|'+(uid?'uid:'+uid:'sig:'+sig);
      var prev=seen[key];
      if(!prev){seen[key]=e;out.push(e);return}
      var cover=!!(prev.cover||e.cover);
      if(Number(e.updated||0)>=Number(prev.updated||0))Object.assign(prev,e);
      prev.cover=cover;
    });
    state.events=out;
  }
  async function fetchICS(cal){
    if(!calendarFeeds)return null;
    var feed=calendarFeeds.calendars.find(function(item){return 'calendar-'+cal.file===item.file});
    if(!feed||typeof feed.text!=='string')return null;
    var age=Date.now()-Date.parse(feed.updatedAt||calendarFeeds.updatedAt);
    var stale=!!feed.stale||!Number.isFinite(age)||age>15*60*1000;
    if(feed.text.indexOf('BEGIN:VCALENDAR')>=0&&feed.text.indexOf('END:VCALENDAR')>=0)return {text:feed.text,via:'Google Calendar',stale:stale,error:feed.stale?'Google no pudo entregar el calendario':'',updatedAt:feed.updatedAt||calendarFeeds.updatedAt};
    return null;
  }
  async function loadCalendarFeeds(){
    var controller=new AbortController();
    var timeout=setTimeout(function(){controller.abort()},12000);
    try{
      var base=state.config.supabaseUrl+'/rest/v1/panel_data?key=eq.panel_calendar_feeds&select=value&limit=1';
      var metaResponse=await fetch(base,{cache:'no-store',signal:controller.signal,headers:{apikey:state.config.supabaseKey,Authorization:'Bearer '+state.config.supabaseKey}});
      if(!metaResponse.ok)return null;
      var rows=await metaResponse.json();
      var meta=rows[0]&&rows[0].value;
      if(!meta||!Array.isArray(meta.calendars))return null;
      var age=Date.now()-Date.parse(meta.updatedAt);
      if(!Number.isFinite(age)||age< -5*60*1000)return null;
      // GitHub Actions no garantiza la frecuencia del cron. La última copia sigue siendo útil.
      return meta;
    }catch(e){}finally{clearTimeout(timeout)}
    return null;
  }
  async function syncOne(cal){
    var got=await fetchICS(cal);
    if(!got)return {label:cal.label,ok:false,error:'Google no entregó el calendario; se conservan los eventos existentes',imported:0,updated:0,removed:0,skipped:0};
    var imported=0,updated=0,skipped=0,seen={};
    var records=new Map();
    parseICS(got.text).forEach(function(ev){
      var dt=parseDate(ev.DTSTART,ev.DTSTART__TZID);
      if(!dt||!dt.date){skipped++;return}
      var id=eventId(cal,ev,dt);
      var prior=records.get(id);
      if(!prior||ev['RECURRENCE-ID'])records.set(id,{ev:ev,dt:dt});
    });
    records.forEach(function(record,id){
      var ev=record.ev,dt=record.dt;
      if(String(ev.STATUS||'').toUpperCase()==='CANCELLED'){skipped++;return;}
      seen[id]=true;
      var data={
        id:id,date:dt.date,time:dt.time,desc:ev.SUMMARY||'(sin titulo)',loc:ev.LOCATION||'',
        type:cal.type,cover:false,gcalSource:true,gcalCalendarId:cal.id,gcalLabel:cal.label,gcalColor:cal.type==='Agenda Intendente'?'#4285f4':cal.file==='prensa.ics'?'#f691b2':'#f83a22',
        gcalUID:uniqueUID(ev),notes:cal.type==='Agenda Intendente'?'':ev.DESCRIPTION||'',updated:Date.now()
      };
      var exists=state.events.find(function(x){
        return x.id===id||(x.gcalCalendarId===cal.id&&x.gcalUID&&data.gcalUID&&x.gcalUID===data.gcalUID);
      });
      if(exists){
        seen[exists.id]=true;
        if(got.stale)return; // Una copia antigua jamás pisa una actividad ya guardada.
        // Preserve the existing ID, which other modules use for assignments.
        var currentCover=exists.cover, currentId=exists.id;
        var changed=['date','time','desc','loc','type','gcalSource','gcalCalendarId','gcalLabel','gcalColor','gcalUID'].some(function(k){return exists[k]!==data[k]});
        if(changed){
          var previousNotes=exists.notes;
          Object.assign(exists,data);
          exists.id=currentId;
          if(typeof currentCover==='boolean')exists.cover=currentCover;
          if(previousNotes)exists.notes=previousNotes;
          updated++;
        }
      }else{
        state.events.push(data);
        imported++;
      }
    });
    // Nunca borrar eventos por ausencia en una lectura parcial del feed.
    var before=state.events.length;
    return {
      label:cal.label,ok:true,imported:imported,updated:updated,
      removed:before-state.events.length,skipped:skipped,via:got.via,stale:got.stale,error:got.error,updatedAt:got.updatedAt
    };
  }
  async function syncAllCalendars(opts){
    opts=opts||{};
    if(syncing||typeof currentUser==='undefined'||!currentUser||!ensureConfig())return;
    syncing=true;
    try{
      calendarFeeds=await loadCalendarFeeds();
      if(!calendarFeeds){
        setStatus('<span style="color:var(--rd)">Sin conexión con la agenda de Google. Se conservan los eventos guardados.</span>');
        if(!opts.silent)toastSafe('No hay datos recientes de Google Calendar','err');
        return [];
      }
      var results=[];
      for(var i=0;i<CALENDARS.length;i++){
        setStatus('Actualizando '+CALENDARS[i].label+'...','var(--ac)');
        results.push(await syncOne(CALENDARS[i]));
      }
      // Do not destructively deduplicate historical records: some have linked coverage.
      if(results.some(function(r){return r.imported||r.updated}))saveState();
      try{
        if(hasFn('renderCal'))renderCal();
        if(hasFn('renderCalDay'))renderCalDay();
        if(hasFn('renderHoy'))renderHoy();
        if(hasFn('updateBadges'))updateBadges();
      }catch(e){}
      var failed=results.filter(function(r){return !r.ok});
      var cached=results.filter(function(r){return r.ok&&r.stale});
      var failedSource=results.filter(function(r){return r.ok&&r.error});
      var imported=results.reduce(function(n,r){return n+r.imported},0);
      var updated=results.reduce(function(n,r){return n+r.updated},0);
      var removed=results.reduce(function(n,r){return n+r.removed},0);
      if(failed.length||cached.length){
        var details=[];
        if(failed.length)details.push('No disponible: '+failed.map(function(r){return r.label}).join(', '));
        if(failedSource.length)details.push('Google no entregó: '+failedSource.map(function(r){return r.label}).join(', '));
        if(cached.length)details.push('Última copia disponible: '+cached.map(function(r){return r.label+' ('+new Date(r.updatedAt).toLocaleString('es-AR')+')'}).join(', '));
        setStatus('<span style="color:var(--rd)">Agenda parcialmente actualizada</span><br><span class="t-m">'+details.join('<br>')+'<br>Se conservan las actividades guardadas.</span>');
        if(!opts.silent)toastSafe('Agenda parcialmente actualizada; revisá el estado de cada calendario','err');
      }else{
        setStatus('<span style="color:var(--gr)">3 calendarios actualizados</span><br><span class="t-m">'+imported+' nuevos · '+updated+' actualizados · '+removed+' quitados<br>Última lectura de Google: '+new Date(calendarFeeds.updatedAt).toLocaleString('es-AR')+'</span>');
        if(!opts.silent)toastSafe('3 calendarios sincronizados','suc');
      }
      refreshControls();
      return results;
    }finally{
      syncing=false;
    }
  }
  function schedule(){
    if(timer)clearInterval(timer);
    if(!ensureConfig())return;
    timer=setInterval(function(){syncAllCalendars({silent:true})},SYNC_MS);
  }
  var installed=false;
  function installOverrides(){
    if(installed)return true;
    if(!ready())return false;
    installed=true;
    if(hasFn('openGCal')&&!window.openGCal.__threeCalendars){
      var originalOpenGCal=window.openGCal;
      window.openGCal=function(){
        var result=originalOpenGCal.apply(this,arguments);
        setTimeout(refreshControls,0);
        return result;
      };
      window.openGCal.__threeCalendars=true;
    }
    window.syncGoogleCal=function(){return syncAllCalendars({silent:false})};
    window.syncGoogleCal.__driveAutoDeletePatch=true;
    window.syncThreeCalendars=syncAllCalendars;
    window.scheduleAutoSync=schedule;
    // Refresh as soon as the user signs in rather than waiting for the interval.
    if(hasFn('startApp')&&!window.startApp.__calendarLogin){
      var start=window.startApp;
      window.startApp=function(){
        var result=start.apply(this,arguments);
        setTimeout(function(){syncAllCalendars({silent:true})},1500);
        return result;
      };
      window.startApp.__calendarLogin=true;
    }
    window.autoSyncToggle=function(){
      ensureConfig();
      schedule();
      syncAllCalendars({silent:true});
      toastSafe('Auto-sync activado para 3 calendarios','suc');
    };
    schedule();
    setTimeout(function(){syncAllCalendars({silent:true})},1200);
    refreshControls();
    return true;
  }
  function boot(){
    var tries=0;
    var iv=setInterval(function(){
      tries++;
      if(installOverrides()||tries>30)clearInterval(iv);
    },500);
  }
  window.addEventListener('pcom-original-ready',function(){
    setTimeout(installOverrides,0);
  },{once:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* Etiquetas visibles por calendario, sin modificar los eventos originales. */
(function(){
  var palette={
    'Agenda Intendente':['INTENDENTE · PRIORIDAD MÁXIMA','#4285f4'],
    'Prensa / Medio':['PRENSA','#f691b2'],
    'Municipal':['DEPENDENCIAS MUNICIPALES','#f83a22']
  };
  function paint(){
    if(!window.state||!Array.isArray(state.events))return;
    var roots=['#calDay','#calBody','#calGrid','#hoyEventos','#calendario'];
    roots.forEach(function(selector){
      var root=document.querySelector(selector);
      if(!root)return;
      var nodes=root.querySelectorAll('div,li,article');
      Array.prototype.forEach.call(nodes,function(el){
        if(el.dataset&&el.dataset.gcalTagged)return;
        if(el.children.length>8||el.textContent.length>450)return;
        var t=(el.textContent||'').trim();
        if(!t)return;
        var match=state.events.find(function(e){
          return e.gcalSource&&e.desc&&t.indexOf(e.desc)>=0&&e.desc.length>5;
        });
        if(!match)return;
        if(Array.prototype.some.call(el.children,function(ch){return ch.dataset&&ch.dataset.gcalTagged}))return;
        var p=palette[match.type];
        if(!p)return;
        var badge=document.createElement('span');
        badge.dataset.gcalTagged='1';
        badge.textContent=p[0];
        badge.style.cssText='display:inline-block;margin:3px 5px;padding:2px 8px;border-radius:99px;background:'+p[1]+';color:#fff;font-size:11px;font-weight:700;vertical-align:middle';
        el.insertBefore(badge,el.firstChild);
        el.dataset.gcalTagged='1';
      });
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setInterval(paint,1800)});
  else setInterval(paint,1800);
})();
