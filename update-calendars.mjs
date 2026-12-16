import ICAL from 'ical.js';

// Google publica series recurrentes en iCal como una regla RRULE.
// El panel anterior sólo interpretaba DTSTART y perdía las ocurrencias.
function expandRecurringICS(raw){
  const root=new ICAL.Component(ICAL.parse(raw));
  const components=root.getAllSubcomponents('vevent');
  const exceptions=new Set(components.filter(c=>c.hasProperty('recurrence-id')).map(c=>c.getFirstPropertyValue('uid')));
  const start=new Date();start.setUTCDate(start.getUTCDate()-45);
  const end=new Date();end.setUTCDate(end.getUTCDate()+400);
  const localFormat=d=>{
    const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));
    return p.year+p.month+p.day+'T'+p.hour+p.minute+'00';
  };
  const escape=v=>String(v||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
  let extra='',count=0;
  for(const comp of components){
    if(!comp.hasProperty('rrule')||comp.hasProperty('recurrence-id'))continue;
    const ev=new ICAL.Event(comp);
    const iter=ev.iterator();
    const uid=String(comp.getFirstPropertyValue('uid')||'recurrente');
    const title=String(comp.getFirstPropertyValue('summary')||'');
    const loc=String(comp.getFirstPropertyValue('location')||'');
    const desc=String(comp.getFirstPropertyValue('description')||'');
    let occurrence,limit=0;
    while((occurrence=iter.next())&&limit++<20000){
      const date=occurrence.toJSDate();
      if(date>end)break;
      if(date<start)continue;
      // UID único por fecha para que el panel conserve todas las sesiones.
      extra+='BEGIN:VEVENT\r\nUID:'+escape(uid+'-instance-'+localFormat(date))+'\r\nDTSTART:'+localFormat(date)+'\r\nSUMMARY:'+escape(title)+'\r\nLOCATION:'+escape(loc)+'\r\nDESCRIPTION:'+escape(desc)+'\r\nEND:VEVENT\r\n';
      count++;
    }
  }
  // Se conservan los VEVENT originales y los eventos excepcionales.
  // Las ocurrencias sintéticas cubren el período de trabajo del panel.
  return {text:raw.replace('END:VCALENDAR',extra+'END:VCALENDAR'),expanded:count};
}
// Del calendario público del Intendente se conservan únicamente los
// campos necesarios para planificar cobertura. No se copian invitados,
// organizadores, notas, adjuntos ni alarmas, y se omiten eventos privados.
function minimizeMayorFeed(raw){
  const root=new ICAL.Component(ICAL.parse(raw));
  const eventFields=new Set(['uid','dtstart','dtend','duration','summary','location','rrule','rdate','exdate','recurrence-id','status','class']);
  const calendarFields=new Set(['version','prodid','calscale','x-wr-timezone']);
  for(const p of root.getAllProperties())if(!calendarFields.has(p.name))root.removeProperty(p);
  for(const component of root.getAllSubcomponents()){
    if(component.name==='vtimezone')continue;
    if(component.name!=='vevent'){root.removeSubcomponent(component);continue;}
    const classification=String(component.getFirstPropertyValue('class')||'').toUpperCase();
    if(classification==='PRIVATE'||classification==='CONFIDENTIAL'){root.removeSubcomponent(component);continue;}
    for(const p of component.getAllProperties())if(!eventFields.has(p.name))component.removeProperty(p);
    for(const child of component.getAllSubcomponents())component.removeSubcomponent(child);
  }
  return root.toString();
}
const calendars = [
  ['prensa', '5544ba9213caabc95391100bdbbf45c01574bd0112e1ad7198123c4a36a8de61@group.calendar.google.com'],
  ['municipal', 'tresarroyosprensa@gmail.com'],
  ['intendente', 'intendente.tsas@gmail.com'],
];
const snapshots = await Promise.all(calendars.map(async ([name, id]) => {
  try {
  const url = 'https://calendar.google.com/calendar/ical/'+encodeURIComponent(id)+'/public/basic.ics';
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) { console.warn(name+': HTTP '+response.status); return {name, error:'HTTP '+response.status}; }
  const text = await response.text();
  if (!text.includes('BEGIN:VCALENDAR') || !text.includes('END:VCALENDAR')) {
    console.warn(name+': respuesta no válida'); return {name,error:'respuesta no válida'};
  }
  const expanded=expandRecurringICS(name==='intendente'?minimizeMayorFeed(text):text);
  return { name, text:expanded.text, expanded:expanded.expanded, events: (expanded.text.match(/BEGIN:VEVENT/g) || []).length };
  } catch(error) { console.warn(name+': '+String(error)); return {name,error:String(error)}; }
}));
// Usa la misma conexión pública que ya utiliza el panel. Los eventos se guardan
// en su base existente; no se escriben archivos ni se publican eventos en GitHub.
const configResponse=await fetch('https://raw.githubusercontent.com/marianelahut-lang/panel-comunicacion/bc2b796cb330c12c0fe06eda2c3a82e4995bcd17/index.html',{signal:AbortSignal.timeout(15000)});
if(!configResponse.ok)throw new Error('No se pudo leer la configuración del panel');
const configText=await configResponse.text();
const supabaseUrl=configText.match(/supabaseUrl:'([^']+)'/)?.[1];
const supabaseKey=configText.match(/supabaseKey:'([^']+)'/)?.[1];
if(!supabaseUrl||!supabaseKey)throw new Error('Configuración incompleta');
const valid = snapshots.filter(x => typeof x.text === 'string');
if (!valid.length) throw new Error('Ningún calendario respondió correctamente; se conserva la copia anterior');
const previousResponse = await fetch(supabaseUrl+'/rest/v1/panel_data?key=eq.panel_calendar_feeds&select=value&limit=1', {
  headers:{apikey:supabaseKey,Authorization:'Bearer '+supabaseKey}
});
const previousRows = previousResponse.ok ? await previousResponse.json() : [];
const previous = previousRows[0]?.value || {};
const value={
  updatedAt: new Date().toISOString(),
  calendars: calendars.map(([name]) => {
    const fresh = valid.find(x => x.name === name);
    if(fresh) return {name,events:fresh.events,text:fresh.text,file:'calendar-'+name+'.ics',updatedAt:new Date().toISOString()};
    const old = (previous.calendars||[]).find(x=>x.name===name);
    const error = snapshots.find(x=>x.name===name)?.error || 'No disponible';
    // Si Google retira el acceso al Intendente, no se sirve una copia antigua del feed.
    if(name==='intendente'&&/HTTP (401|403|404|410)$/.test(error))return {name,error,stale:true,file:'calendar-'+name+'.ics'};
    return old && typeof old.text==='string' ? {...old,stale:true,error} : {name,error,stale:true,file:'calendar-'+name+'.ics'};
  }),
};
const response=await fetch(supabaseUrl+'/rest/v1/panel_data',{
  method:'POST',signal:AbortSignal.timeout(30000),
  headers:{apikey:supabaseKey,Authorization:'Bearer '+supabaseKey,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},
  body:JSON.stringify({key:'panel_calendar_feeds',value,updated_at:value.updatedAt,updated_by:'calendar-sync'})
});
if(!response.ok)throw new Error('No se pudo actualizar la fuente del panel: HTTP '+response.status);
console.log(snapshots.map(({name, events,expanded,error}) => name+': '+(events||0)+' eventos ('+(expanded||0)+' ocurrencias recurrentes) '+(error||'')).join('\n'));
