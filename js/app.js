/* VOC · anticipo de facturas para PYMES
   App de una sola página, sin dependencias. Los datos viven en el localStorage del navegador:
   es una demostración académica y los servicios externos (SRI, buró, firma, banco, SMS) son simulados. */
(()=>{
'use strict';

/* ---------- utilidades ---------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const r2=n=>Math.round((Number(n)||0)*100)/100;
const fmt=n=>r2(n).toLocaleString('es-EC',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=n=>'$ '+fmt(n);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>iso(new Date());
const pd=s=>{const [y,m,d]=String(s).slice(0,10).split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const days=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIA=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const fd=s=>{if(!s)return '—';const d=pd(s);return `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}`};
const fdt=t=>{const d=new Date(t);return `${d.getDate()} ${MES[d.getMonth()]} · ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const longToday=()=>{const d=new Date();const w=DIA[d.getDay()];return `${w[0].toUpperCase()+w.slice(1)} ${d.getDate()} de ${MESL[d.getMonth()]} de ${d.getFullYear()}`};
const nice=s=>String(s||'').toLowerCase().split(' ').map((w,i)=>{if(['s.a.','c.a.'].includes(w))return w.toUpperCase();if(w==='cia.')return 'Cía.';if(w==='ltda.')return 'Ltda.';if(i>0&&['de','del','la','las','los','y'].includes(w))return w;return w.charAt(0).toUpperCase()+w.slice(1)}).join(' ');
const pct=t=>String(r2(t*100)).replace('.',',');
const code4=n=>'VOC-'+String(n).padStart(4,'0');
async function hash(s){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return 'h'+h}}
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const FINE=matchMedia('(hover: hover) and (pointer: fine)');

const IC={home:'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',upload:'M12 16V4M7 9l5-5 5 5M4 15v5h16v-5',download:'M12 4v12M7 11l5 5 5-5M4 20h16',cobros:'M9 6h11M9 12h11M9 18h11M4 5h2v2H4zM4 11h2v2H4zM4 17h2v2H4z',bell:'M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9M10 20a2 2 0 0 0 4 0',user:'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c0-4 3.6-7 8-7s8 3 8 7',panel:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',file:'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6',check:'M5 12.5l4.5 4.5L19 7',x:'M6 6l12 12M18 6 6 18',out:'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10',eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',alert:'M12 3 2 20h20zM12 10v4M12 17v.5',clock:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 2',lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',arrow:'M5 12h14M13 6l6 6-6 6',trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const checkIc=draw=>`<svg class="i${draw?' draw-check':''}" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="${IC.check}"/></svg>`;

/* ---------- reglas del negocio y datos de ejemplo ---------- */
const P={ant:.85,tasa:.018,tarifa:20,vig:48};
const PAYERS=[
 {ruc:'0992345671001',nombre:'SUPERMERCADOS DEL PACIFICO S.A.',sem:'verde'},
 {ruc:'1791234560001',nombre:'CEMENTOS CORDILLERA C.A.',sem:'verde'},
 {ruc:'1790987654001',nombre:'ALIMENTOS SIERRA NORTE S.A.',sem:'amarillo'},
 {ruc:'0991122334001',nombre:'DISTRIBUIDORA COSTA AZUL CIA. LTDA.',sem:'verde'},
 {ruc:'1790555666001',nombre:'CONSTRUCTORA CHIMBORAZO S.A.',sem:'amarillo'}];
const BANCOS=['Banco Pichincha','Banco Guayaquil','Banco del Pacífico','Produbanco','Banco Bolivariano','Banco Internacional','Cooperativa JEP'];
const ESTADOS=[['revision','En revisión'],['desembolsada','Desembolsada'],['porcobrar','Por cobrar'],['cobrada','Cobrada'],['vencida','Vencida']];
const ELAB=Object.fromEntries(ESTADOS.concat([['rechazada','Rechazada']]));
const DEMO={ruc:'1792345678001',email:'demo@voc.ec',pass:'Demo2026!'};
function dv11(s){let sum=0,w=2;for(let i=s.length-1;i>=0;i--){sum+=Number(s[i])*w;w=w===7?2:w+1}const r=11-(sum%11);return r===11?0:r===10?1:r}
function makeClave(fechaIso,ruc,serie,sec){const d=pd(fechaIso);const b=`${pad(d.getDate())}${pad(d.getMonth()+1)}${d.getFullYear()}01${ruc}2${serie}${sec}${String(Math.floor(Math.random()*1e8)).padStart(8,'0')}1`;return b+dv11(b)}
const claveOk=c=>/^\d{49}$/.test(c)&&dv11(c.slice(0,48))===Number(c[48]);
const groupClave=c=>String(c).replace(/(\d{8})(\d{2})(\d{13})(\d)(\d{6})(\d{9})(\d{8})(\d)(\d)/,'$1 $2 $3 $4 $5 $6 $7 $8 $9');
function rucOk(r){if(!/^\d{13}$/.test(r))return 'El RUC tiene 13 dígitos.';const pr=Number(r.slice(0,2));if(!((pr>=1&&pr<=24)||pr===30))return 'Los dos primeros dígitos deben ser un código de provincia válido.';if(!r.endsWith('001'))return 'El RUC de una empresa termina en 001.';return ''}
function semaforo(ruc){const p=PAYERS.find(x=>x.ruc===ruc);let s=p?p.sem:null;if(!s){const sum=[...ruc].reduce((a,c)=>a+Number(c),0)%10;s=sum<=6?'verde':sum<=8?'amarillo':'rojo'}if(C.operaciones.some(o=>o.pagadorRuc===ruc&&vis(o)==='vencida'))s='rojo';return s}
const SEMTXT={verde:'Verde · paga a tiempo',amarillo:'Amarillo · retrasos leves',rojo:'Rojo · riesgo alto'};
function calc(monto,venc,desde){const d=Math.max(1,days(desde||today(),venc));const ant=r2(monto*P.ant);const meses=d/30;const interes=r2(ant*P.tasa*meses);const costo=r2(interes+P.tarifa);return {monto:r2(monto),ant,dias:d,meses,interes,costo,saldo:r2(monto-ant-costo)}}
const vis=o=>((o.estado==='desembolsada'||o.estado==='porcobrar')&&o.venc<today())?'vencida':o.estado;

/* ---------- almacenamiento: Supabase si está configurado, si no este navegador ---------- */
const LISTS=['cuentas','facturas','ofertas','operaciones','movimientos','notificaciones','bancos','pagadores','auditoria'];
const C=Object.fromEntries(LISTS.map(n=>[n,[]]));
let LS=null;try{localStorage.setItem('voc.t','1');localStorage.removeItem('voc.t');LS=localStorage}catch(e){}
const memLS={};let quotaWarned=false;
const lget=k=>{try{return LS?LS.getItem(k):memLS[k]}catch(e){return memLS[k]}};
const lset=(k,v)=>{try{if(LS)LS.setItem(k,v);else memLS[k]=v}catch(e){memLS[k]=v;if(!quotaWarned){quotaWarned=true;toast('El navegador no deja guardar más datos. Lo nuevo se perderá al recargar.','warn',8000)}}};
const ldel=k=>{try{if(LS)LS.removeItem(k);delete memLS[k]}catch(e){}};
function loadLocal(){for(const n of LISTS){let o={};try{o=JSON.parse(lget('voc.'+n)||'{}')}catch(e){}C[n]=Object.entries(o).map(([id,v])=>({...v,id}))}}
function saveLocal(n){const o={};for(const r of C[n]){const {id,...rest}=r;o[id]=rest}lset('voc.'+n,JSON.stringify(o))}
let SB=null; // cliente de Supabase; null = modo local
const TBL={cuentas:'empresas'};const tbl=n=>TBL[n]||n;const pk=n=>n==='pagadores'?'ruc':'id';
const snake=k=>k.replace(/[A-Z]/g,m=>'_'+m.toLowerCase());
const camel=k=>k.replace(/_([a-z0-9])/g,(_,c)=>c.toUpperCase());
const fromRow=(n,r)=>{const o=Object.fromEntries(Object.entries(r).map(([k,v])=>[camel(k),v]));if(n==='pagadores')o.id=o.ruc;return o};
const toRow=(n,o)=>Object.fromEntries(Object.entries(o).filter(([k])=>!(n==='pagadores'&&k==='id')).map(([k,v])=>[snake(k),v]));
function cache(n,rec){const i=C[n].findIndex(x=>x.id===rec.id);if(i>=0)C[n][i]=rec;else C[n].push(rec);return rec}
function clearCache(){for(const n of LISTS)C[n]=[]}
function cloudMsg(e){const m=String(e?.message||e||'');
 if(/fetch|network|load failed/i.test(m))return 'Sin conexión con la base de datos. Revisa tu internet e intenta de nuevo.';
 if(e?.code==='42501'||/row-level security|permission denied/i.test(m))return 'La base de datos no permite este cambio con tu cuenta.';
 if(e?.code==='23505')return 'Ese registro ya existe en la base de datos.';
 if(e?.code==='42P01'||/does not exist|schema cache/i.test(m))return 'Faltan las tablas en Supabase: ejecuta supabase/esquema.sql en el SQL Editor.';
 return 'Error de la base de datos: '+m}
async function put(n,id,data){const body=JSON.parse(JSON.stringify(data));delete body.id;const old=C[n].find(x=>x.id===id);
 if(!SB){const rec=cache(n,{...body,id});saveLocal(n);return rec}
 const row=toRow(n,{...body,id});
 let r=old?await SB.from(tbl(n)).update(row).eq(pk(n),id).select().single():await SB.from(tbl(n)).insert(row).select().single();
 if(r.error&&r.error.code==='23505'&&n==='pagadores')r=await SB.from(tbl(n)).update(row).eq(pk(n),id).select().single();
 if(r.error)throw new Error(cloudMsg(r.error));
 return cache(n,fromRow(n,r.data))}
async function cloudLoad(){const res=await Promise.all(LISTS.map(n=>SB.from(tbl(n)).select('*')));
 res.forEach((r,i)=>{if(r.error)throw new Error(cloudMsg(r.error));C[LISTS[i]]=r.data.map(x=>fromRow(LISTS[i],x))})}
let chan=null;
function cloudLive(){cloudStop();chan=SB.channel('voc-datos');
 for(const n of LISTS)chan.on('postgres_changes',{event:'*',schema:'public',table:tbl(n)},p=>{if(p.eventType==='DELETE'){const k=p.old?.[pk(n)];C[n]=C[n].filter(x=>x.id!==k)}else if(p.new&&Object.keys(p.new).length)cache(n,fromRow(n,p.new));liveRender()});
 chan.subscribe()}
function cloudStop(){if(chan){try{SB.removeChannel(chan)}catch(e){}chan=null}}
async function isStaff(){if(!SB)return true;const r=await SB.rpc('es_equipo');return !r.error&&r.data===true}
const canAct=()=>!SB||S.equipo;
async function audit(accion,detalle){try{await put('auditoria',newId(),{cuenta:S.cuenta?.id||null,accion,detalle:detalle||'',fecha:new Date().toISOString()})}catch(e){console.warn('auditoría:',e.message)}}
async function notify(cuenta,titulo,texto){await put('notificaciones',newId(),{cuenta,titulo,texto,leida:false,fecha:new Date().toISOString()})}
async function move(cuenta,texto,monto,op){await put('movimientos',newId(),{cuenta,texto,monto:r2(monto),op:op||null,fecha:new Date().toISOString()})}
const mine=n=>C[n].filter(x=>x.cuenta===S.cuenta?.id);
const byDate=(a,b)=>String(b.fecha||b.creado||'').localeCompare(String(a.fecha||a.creado||''));
function wipe(){for(const n of LISTS)ldel('voc.'+n);ldel('voc.sesion');history.replaceState(null,'',location.pathname+location.search);location.reload()}

/* ---------- estado de la interfaz ---------- */
const S={view:'inicio',cuenta:null,equipo:false,auth:{tab:'login',step:'form',err:'',data:null},flow:null,filter:'todas',sel:null,ptab:'ops',codes:{},tries:0,lockUntil:0,addBankC:false};
let root=null;

/* ---------- tema claro, oscuro o del sistema ---------- */
const temaGet=()=>{const t=lget('voc.tema');return t==='light'||t==='dark'?t:'system'};
function applyTheme(){const t=temaGet();const r=document.documentElement;if(t==='system')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);paintThemeColor()}
function paintThemeColor(){const t=temaGet();$$('meta[name="theme-color"]').forEach(m=>{const sysDark=/dark/.test(m.media);const dark=t==='dark'||(t==='system'&&sysDark);m.content=!S.cuenta&&innerWidth<=980?'#0b0b0b':dark?'#0d0d0c':'#f3f3f1'})}

/* ---------- mensajes emergentes y códigos ---------- */
function dismiss(t){if(!t||t.classList.contains('out'))return;t.classList.add('out');setTimeout(()=>t.remove(),RM.matches?150:200)}
function toast(msg,kind,ms){const t=document.createElement('div');t.className='toast '+(kind||'');t.setAttribute('role','status');t.innerHTML=kind==='warn'?ic('alert')+'<span></span>':'<span></span>';t.querySelector('span').textContent=msg;$('#toasts').append(t);setTimeout(()=>dismiss(t),ms||4200)}
function sms(code,dest){const t=document.createElement('div');t.className='toast sms';t.innerHTML=`<span class="lab" style="display:flex;justify-content:space-between;gap:8px">SMS simulado · ${esc(dest)}<button class="link" style="color:inherit;font-size:13px" data-act="xtoast">Cerrar</button></span><span>VOC: tu código de verificación es</span><b>${esc(code)}</b><span class="lab">Caduca en 5 minutos. En producción llega por SMS y correo.</span>`;$('#toasts').append(t);setTimeout(()=>dismiss(t),20000)}
function sendCode(purpose,dest){const c=String(Math.floor(100000+Math.random()*900000));S.codes[purpose]={c,exp:Date.now()+5*60e3};setTimeout(()=>sms(c,dest),700);return c}
function checkCode(purpose,v){const k=S.codes[purpose];if(!k)return 'Pide un código nuevo.';if(Date.now()>k.exp)return 'El código caducó. Pide uno nuevo.';if(String(v).trim()!==k.c)return 'El código no coincide. Revisa el SMS.';delete S.codes[purpose];$$('.toast.sms').forEach(dismiss);return ''}
function busy(btn,on){if(!btn)return;btn.classList.toggle('busy',on);btn.disabled=on}
function otpHTML(id,label,shake){return `<div class="field"><label for="${id}">${label}</label><div class="otp${shake?' shake':''}"><input id="${id}" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" enterkeyhint="done" required autofocus><div class="cells" aria-hidden="true">${'<span></span>'.repeat(6)}</div></div></div>`}
function paintOtp(i){const v=i.value;i.closest('.otp').querySelectorAll('.cells span').forEach((c,k)=>{c.textContent=v[k]||'';c.classList.toggle('fill',!!v[k]);c.classList.toggle('cur',k===Math.min(v.length,5))})}

/* ---------- sesión ---------- */
function saveSession(){lset('voc.sesion',JSON.stringify({cuenta:S.cuenta.id,exp:Date.now()+8*3600e3,token:btoa(JSON.stringify({alg:'HS256'})).replace(/=/g,'')+'.'+btoa(JSON.stringify({sub:S.cuenta.id,ruc:S.cuenta.ruc})).replace(/=/g,'')+'.'+newId()}))}
function readSession(){try{const s=JSON.parse(lget('voc.sesion')||'null');if(s&&s.exp>Date.now())return s}catch(e){}return null}
async function logout(){await audit('Cierre de sesión','');ldel('voc.sesion');S.cuenta=null;S.equipo=false;
 if(SB){cloudStop();try{await SB.auth.signOut()}catch(e){}clearCache()}S.view='inicio';S.flow=null;S.sel=null;S.auth={tab:'login',step:'form',err:'',data:null};history.replaceState(null,'',location.pathname+location.search);render();scrollTo(0,0)}

/* ---------- la factura partida ---------- */
let ANIM=false; // true solo en el render que estrena una vista
function splitHTML(o,opts={}){const m=o.monto||1;const pa=o.ant/m*100,pc=Math.max(0,o.costo)/m*100,ps=Math.max(0,o.saldo)/m*100;
 return `<div class="split${opts.draw&&ANIM?' draw':''}">${opts.cap?`<div class="cap">${opts.cap}</div>`:''}<div class="bar" role="img" aria-label="Factura de ${money(o.monto)}: ${money(o.ant)} hoy, ${money(o.costo)} de costo, ${money(o.saldo)} al cobro"><div class="seg a" style="width:${pa}%"></div><div class="seg c" style="width:${pc}%"></div><div class="seg s" style="width:${ps}%"></div></div>
 <div class="legend"><div><span class="k lab"><i class="key a"></i>Recibes hoy · ${Math.round(P.ant*100)} %</span><span class="v">${money(o.ant)}</span></div><div><span class="k lab"><i class="key c"></i>Costo VOC</span><span class="v">${money(o.costo)}</span></div><div><span class="k lab"><i class="key s"></i>Recibes al cobro</span><span class="v">${money(o.saldo)}</span></div></div></div>`}

/* ---------- pantallas de acceso ---------- */
const maskMail=m=>{const [u,d]=String(m||'').split('@');return u?(u[0]+'•••@'+(d||'')):''};
function authHTML(){const A=S.auth;const ex=calc(10000,addDays(today(),60));const err=A.err?`<div class="alert" role="alert">${ic('alert')}<span>${esc(A.err)}</span></div>`:'';
 let form='';
 if(A.step==='code'){const d=A.data;form=`<h2>Verifica que eres tú</h2><p class="sub">Enviamos un código de 6 dígitos al celular terminado en ${esc((d.cel||'').slice(-2)||'••')} y a ${esc(maskMail(d.email))}.</p>${err}
  <form data-form="code" novalidate>${otpHTML('f-code','Código de verificación',!!A.err)}<button class="btn wide" type="submit">Verificar y entrar</button></form>
  <div class="alt"><button class="link" data-act="resend">Enviar un código nuevo</button><button class="link" data-act="authback">Volver</button></div>`}
 else if(A.tab==='login'){form=`<h2>Iniciar sesión</h2><p class="sub">Entra con el RUC de tu empresa y tu correo.</p>
  <div class="seg-tabs" data-ind="auth" role="tablist"><button class="on" role="tab" aria-selected="true" data-act="tab" data-t="login">Iniciar sesión</button><button role="tab" aria-selected="false" data-act="tab" data-t="registro">Crear cuenta</button></div>${err}
  <form data-form="login" novalidate>
  <div class="field"><label for="l-ruc">RUC de la empresa</label><input id="l-ruc" name="ruc" inputmode="numeric" maxlength="13" autocomplete="username" value="${esc(A.data?.ruc||'')}" required></div>
  <div class="field"><label for="l-mail">Correo electrónico</label><input id="l-mail" name="email" type="email" autocomplete="email" value="${esc(A.data?.email||'')}" required></div>
  <div class="field"><label for="l-pass">Contraseña</label><div class="pw"><input id="l-pass" name="pass" type="password" autocomplete="current-password" value="${esc(A.data?.pass||'')}" required><button type="button" data-act="eye" aria-label="Mostrar contraseña">${ic('eye')}</button></div></div>
  <button class="btn wide" type="submit">Continuar</button></form>
  <div class="alt"><button class="btn ghost" data-act="demo">Usar la cuenta de demostración</button><span class="lab">La cuenta de demostración trae tres operaciones de ejemplo para recorrer todos los estados.</span></div>`}
 else{form=`<h2>Crear cuenta</h2><p class="sub">Registra tu empresa para anticipar facturas.</p>
  <div class="seg-tabs" data-ind="auth" role="tablist"><button role="tab" aria-selected="false" data-act="tab" data-t="login">Iniciar sesión</button><button class="on" role="tab" aria-selected="true" data-act="tab" data-t="registro">Crear cuenta</button></div>${err}
  <form data-form="registro" novalidate>
  <div class="field"><label for="r-razon">Razón social</label><input id="r-razon" name="razon" autocomplete="organization" value="${esc(A.data?.razon||'')}" required></div>
  <div class="row2"><div class="field"><label for="r-ruc">RUC</label><input id="r-ruc" name="ruc" inputmode="numeric" maxlength="13" value="${esc(A.data?.ruc||'')}" required><span class="hint">13 dígitos, termina en 001</span></div>
  <div class="field"><label for="r-cel">Celular</label><input id="r-cel" name="cel" inputmode="tel" maxlength="10" placeholder="09" value="${esc(A.data?.cel||'')}" required></div></div>
  <div class="field"><label for="r-mail">Correo electrónico</label><input id="r-mail" name="email" type="email" autocomplete="email" value="${esc(A.data?.email||'')}" required></div>
  <div class="row2"><div class="field"><label for="r-pass">Contraseña</label><div class="pw"><input id="r-pass" name="pass" type="password" autocomplete="new-password" required><button type="button" data-act="eye" aria-label="Mostrar contraseña">${ic('eye')}</button></div><span class="hint">8 caracteres o más, con letras y números</span></div>
  <div class="field"><label for="r-pass2">Repite la contraseña</label><input id="r-pass2" name="pass2" type="password" autocomplete="new-password" required></div></div>
  <div class="row2"><div class="field"><label for="r-banco">Banco para recibir anticipos</label><select id="r-banco" name="banco">${BANCOS.map(b=>`<option${A.data?.banco===b?' selected':''}>${b}</option>`).join('')}</select></div>
  <div class="field"><label for="r-cta">Número de cuenta corriente</label><input id="r-cta" name="cta" inputmode="numeric" maxlength="14" value="${esc(A.data?.cta||'')}" required><span class="hint">Solo guardamos los últimos 4 dígitos</span></div></div>
  <label class="check"><input type="checkbox" name="lopdp" required><span>Acepto los términos del servicio y el tratamiento de mis datos según la Ley Orgánica de Protección de Datos Personales.</span></label>
  <button class="btn wide" type="submit">Crear cuenta</button></form>`}
 return `<div class="auth"><section class="side"><div class="wm">VOC</div><div><h1>Cobra hoy lo que te pagan en 60 días.</h1><p class="lab" style="margin-top:16px;max-width:40ch">Sube tu factura electrónica y conoce el costo exacto antes de aceptar: ${Math.round(P.ant*100)} % de anticipo, ${pct(P.tasa)} % mensual y una tarifa fija de USD ${P.tarifa}.</p></div>
 <div>${splitHTML(ex,{cap:`<span class="lab">Ejemplo: factura de ${money(10000)} a 60 días</span>`})}</div></section><section class="form"><div class="in">${form}</div></section></div>`}

/* ---------- estructura ---------- */
const NAV=[['inicio','Inicio','home'],['subir','Subir factura','upload'],['cobros','Cobros','cobros'],['avisos','Notificaciones','bell'],['cuenta','Cuenta','user']];
const TABS=[['inicio','Inicio','home'],['subir','Subir','upload'],['cobros','Cobros','cobros'],['avisos','Avisos','bell'],['cuenta','Cuenta','user']];
function unread(){return mine('notificaciones').filter(n=>!n.leida).length}
function shell(inner){const u=unread();const cur=S.view==='oferta'||S.view==='firma'?'subir':S.view;
 return `<div class="app"><aside class="rail"><div class="wm">VOC</div><div class="co">${esc(nice(S.cuenta.razon))}<br>RUC ${esc(S.cuenta.ruc)}</div>
 <nav aria-label="Principal" data-ind="rail">${NAV.map(([k,t,i])=>`<button class="nv${cur===k?' on':''}" data-go="${k}"${cur===k?' aria-current="page"':''}>${ic(i)}<span>${t}</span>${k==='avisos'&&u?`<span class="ct">${u}</span>`:''}</button>`).join('')}
 <div class="sec">Equipo VOC</div><button class="nv${cur==='panel'?' on':''}" data-go="panel"${cur==='panel'?' aria-current="page"':''}>${ic('panel')}<span>Panel interno</span></button></nav>
 <div class="foot"><span class="sync"><i></i>${SB?'Conectado a Supabase':LS?'Guardado en este navegador':'Solo en memoria: se borra al recargar'}</span><button class="nv" data-act="logout">${ic('out')}<span>Cerrar sesión</span></button></div></aside>
 <header class="top"><span class="wm">VOC</span><span class="tb"><button data-go="avisos" aria-label="Notificaciones">${ic('bell')}${u?`<span class="ct">${u}</span>`:''}</button><button data-act="logout" aria-label="Cerrar sesión">${ic('out')}</button></span></header>
 <main id="main"><div class="page">${inner}</div></main>
 <nav class="tabbar" aria-label="Principal" data-ind="tab">${TABS.map(([k,t,i])=>{const on=cur===k||(k==='cuenta'&&cur==='panel');return `<button class="${on?'on':''}" data-go="${k}"${on?' aria-current="page"':''}>${ic(i)}<span>${t}</span></button>`}).join('')}</nav></div>`}
function head(title,sub,acts){return `<div class="head"><div><h1>${title}</h1>${sub?`<p class="lab">${sub}</p>`:''}</div>${acts?`<div class="acts">${acts}</div>`:''}</div>`}

/* ---------- inicio ---------- */
function cupo(c){const vig=C.operaciones.filter(o=>o.cuenta===c.id&&o.estado!=='cobrada'&&o.estado!=='rechazada').reduce((a,o)=>a+o.ant,0);return {aprobado:c.cupo,usado:r2(vig),disp:r2(c.cupo-vig)}}
function stateMark(o){const v=vis(o);return `<span class="mark ${v}">${v==='cobrada'?ic('check'):''}${ELAB[v]}</span>`}
function diasTxt(o){if(o.estado==='cobrada')return '—';const d=days(today(),o.venc);return d>=0?`${d} días`:`${-d} días de mora`}
function opsTable(ops,opts={}){if(!ops.length)return `<div class="empty"><span>Todavía no hay operaciones.</span>${opts.cta?'<button class="btn" data-go="subir">'+ic('upload')+'Subir una factura</button>':''}</div>`;
 const multi=opts.panel&&new Set(ops.map(o=>o.cuenta)).size>1;
 return `<table class="stack"><thead><tr><th>Código</th><th>Factura y pagador</th>${multi?'<th>Empresa</th>':''}<th class="r">Monto anticipado</th><th>Vencimiento</th><th>Días</th><th>Estado</th>${opts.panel?'<th>Acción</th>':''}</tr></thead><tbody>
 ${ops.map(o=>`<tr class="${opts.panel?'':'click'}${S.sel===o.id&&!opts.panel?' sel':''}" ${opts.panel?'':`data-act="sel" data-id="${esc(o.id)}" tabindex="0"`}><td class="num">${esc(o.codigo)}</td><td>${esc(nice(o.pagador))}<div class="lab">Factura <span class="num">${esc(o.numero)}</span></div>${opts.panel?miniSplit(o):''}</td>${multi?`<td>${esc(nice(C.cuentas.find(c=>c.id===o.cuenta)?.razon||'—'))}</td>`:''}<td class="r num">${money(o.ant)}</td><td class="num">${fd(o.venc)}</td><td class="num">${diasTxt(o)}</td><td>${stateMark(o)}</td>${opts.panel?`<td>${panelAction(o)}</td>`:''}</tr>`).join('')}</tbody></table>`}
function miniSplit(o){const m=o.monto||1;return `<div class="mini" title="${money(o.ant)} hoy · ${money(o.costo)} costo · ${money(o.saldo)} al cobro"><i class="a" style="width:${o.ant/m*100}%"></i><i class="c" style="width:${Math.max(0,o.costo)/m*100}%"></i><i class="s" style="width:${Math.max(0,o.saldo)/m*100}%"></i></div>`}
function ntfHTML(n){return `<button class="ntf${n.leida?' read':''}" data-act="read" data-id="${esc(n.id)}"><i class="dot"></i><span><b>${esc(n.titulo)}</b><p>${esc(n.texto)}</p></span><span class="d">${fdt(n.fecha)}</span></button>`}
function vInicio(){const c=S.cuenta;const q=cupo(c);const ops=mine('operaciones').sort(byDate);const act=ops.filter(o=>o.estado!=='cobrada'&&o.estado!=='rechazada');
 const byVenc=(a,b)=>a.venc.localeCompare(b.venc);
 const prox=act.filter(o=>o.estado!=='revision').sort(byVenc)[0]||[...act].sort(byVenc)[0];
 const last=ops[0];const movs=mine('movimientos').sort(byDate).slice(0,5);const nts=mine('notificaciones').sort(byDate).slice(0,4);
 const pend=mine('ofertas').filter(o=>!o.decision&&new Date(o.vence)>Date.now()).sort(byDate)[0];
 const pendHTML=pend?`<div class="note" style="margin-top:20px;color:var(--ink);flex-wrap:wrap;align-items:center">${ic('clock')}<span style="flex:1;min-width:200px">Tienes una oferta pendiente de ${money(pend.ant)} que vence el ${fdt(pend.vence)}.</span><button class="btn sm" data-act="resume" data-id="${esc(pend.id)}">Ver oferta</button></div>`:'';
 return head(esc(nice(c.razon)),`RUC ${esc(c.ruc)} · ${longToday()}`,`${c.demo?`<span class="badge-demo">${ic('alert')}Datos de ejemplo</span>`:''}<button class="btn hide-sm" data-go="subir">${ic('upload')}Subir factura</button>`)+
 `<div class="g12"><div class="c6 card cupo glow cq"><div class="lab">Cupo disponible</div><div class="big" style="margin-top:14px" data-count="${q.disp}">${money(q.disp)}</div><div class="meter" aria-hidden="true"><i style="width:${Math.min(100,q.usado/(q.aprobado||1)*100)}%"></i></div><div class="lab" style="margin-top:10px">Usado ${money(q.usado)} de ${money(q.aprobado)} aprobados</div></div>
 <div class="c3 card stat cq"><div class="lab"><span class="lg">Facturas anticipadas activas</span><span class="sh">Facturas activas</span></div><div class="mid">${act.length}</div><div class="lab">${act.filter(o=>o.estado==='revision').length} en revisión</div></div>
 <div class="c3 card stat cq"><div class="lab">Próximo cobro<span class="lg">${prox?' · '+fd(prox.venc):''}</span></div><div class="mid">${prox?money(prox.monto):'—'}</div><div class="lab"><span class="sh">${prox?fd(prox.venc):'Sin cobros pendientes'}</span><span class="lg">${prox?esc(nice(prox.pagador)):'Sin cobros pendientes'}</span></div></div></div>
 ${last?`<section class="card block"><h2>Última operación <button class="link" data-act="open" data-id="${esc(last.id)}">Ver detalle</button></h2>${splitHTML(last,{cap:`<span>${esc(last.codigo)} · ${esc(nice(last.pagador))} · factura ${esc(last.numero)}</span><span>${stateMark(last)}</span>`})}${pendHTML}</section>`:`<section class="card block"><h2>Empieza aquí</h2><div class="empty" style="padding-top:4px"><span>Sube el XML de una factura que un cliente te pagará a 30, 60 o 90 días. En segundos ves cuánto recibes hoy.</span><button class="btn" data-go="subir">${ic('upload')}Subir mi primera factura</button></div>${pendHTML}</section>`}
 <div class="g12 block"><section class="c6 card"><h2>Últimos movimientos</h2>${movs.length?`<div class="list">${movs.map(m=>`<div><span class="d">${fd(m.fecha.slice(0,10))}</span><span>${esc(m.texto)}</span><span class="num ${m.monto>0?'pos':''}">${m.monto>0?'+ ':'− '}${money(Math.abs(m.monto))}</span></div>`).join('')}</div>`:'<div class="empty">Aún no hay movimientos.</div>'}</section>
 <section class="c6 card"><h2>Notificaciones <button class="link" data-go="avisos">Ver todas</button></h2>${nts.length?nts.map(ntfHTML).join(''):'<div class="empty">Sin notificaciones.</div>'}</section></div>
 <section class="card block"><h2>Operaciones <button class="link" data-go="cobros">Ver cobros</button></h2>${opsTable(ops.slice(0,5),{cta:true})}</section>`}

/* ---------- subir factura ---------- */
function stepsHTML(k){const s=[['subir','Factura'],['oferta','Oferta'],['firma','Firma']];const i=s.findIndex(x=>x[0]===k);return `<div class="steps" aria-label="Paso ${i+1} de 3">${s.map(([,t],j)=>`<span class="${j===i?'on':j<i?'done':''}"><b>${j<i?ic('check'):j+1}</b>${t}</span>`).join('')}</div>`}
function progRow(s){return `<span class="st">${s.st==='ok'?checkIc(s.fresh):s.st==='fail'?ic('x'):''}</span><span><span class="${s.st==='wait'?'wait':''}">${esc(s.t)}</span>${s.d?`<div class="det">${esc(s.d)}</div>`:''}</span>`}
function progHTML(list){return `<div class="prog card" id="prog" aria-live="polite">${list.map(s=>`<div class="${s.st}">${progRow(s)}</div>`).join('')}</div>`}
function updRow(list,i){const row=$('#prog')?.children[i];if(row){row.className=list[i].st;row.innerHTML=progRow(list[i])}list[i].fresh=false}
function vSubir(){const F=S.flow;
 if(!F||F.stage==='pick')return head('Subir factura','Factura electrónica autorizada por el SRI, en formato XML')+stepsHTML('subir')+
 `${F?.err?`<div class="alert" role="alert">${ic('alert')}<span>${esc(F.err)}</span></div>`:''}<label class="drop" id="drop" for="xmlfile"><span class="ico">${ic('upload')}</span><span class="t">Arrastra aquí el XML de tu factura o selecciónalo</span><span class="lab">Solo archivos .xml de hasta 1 MB. Leemos la clave de acceso, el pagador, la fecha y el monto.</span><span class="btn ghost sm">Elegir archivo</span></label><input id="xmlfile" type="file" accept=".xml,text/xml,application/xml" hidden>
 <div class="actions"><button class="btn ghost" data-act="sample">${ic('file')}Usar una factura de ejemplo</button><a class="btn ghost" href="ejemplos/factura-ejemplo.xml" download>${ic('download')}Descargar XML de muestra</a></div><p class="lab" style="margin-top:12px;max-width:70ch">La factura de ejemplo se genera para tu RUC con datos ficticios. El XML de muestra lo emite Textiles Andinos, la empresa de la cuenta de demostración.</p>`;
 const x=F.x;
 if(F.stage==='review'){const venc=F.venc||addDays(today(),60);const pl=days(today(),venc);
  return head('Subir factura','Revisa los datos leídos del XML y confirma la fecha de vencimiento')+stepsHTML('subir')+
  `<div class="g12"><div class="c8 card"><div class="note" style="margin-bottom:12px">${ic('file')}<span><b style="color:var(--ink);font-weight:500">${esc(F.name)}</b> · ${(F.size/1024).toFixed(1).replace('.',',')} KB</span></div>
  <div class="kv"><div>Clave de acceso<span class="src">Se extrae del XML · 49 dígitos</span></div><div class="clave">${esc(groupClave(x.clave))}</div>
  <div>Número de factura<span class="src">Se extrae del XML</span></div><div>${esc(x.numero)}</div>
  <div>Pagador<span class="src">Se extrae del XML</span></div><div>${esc(nice(x.pagador))}<div class="lab">RUC ${esc(x.pagadorRuc)}</div></div>
  <div>Fecha de emisión<span class="src">Se extrae del XML</span></div><div>${fd(x.emision)}</div>
  <div>Monto total<span class="src">Se extrae del XML</span></div><div class="mid" style="font-size:28px">${money(x.total)}</div></div></div>
  <div class="c4 card"><form data-form="venc"><div class="field"><label for="v-date">Fecha de vencimiento</label><input id="v-date" type="date" name="venc" min="${addDays(today(),10)}" max="${addDays(today(),120)}" value="${venc}" required><span class="hint">La escribes tú: el día en que tu cliente pagará.</span></div>
  <div class="chips">${[30,60,90].map(d=>`<button type="button" class="${pl===d?'on':''}" data-act="plazo" data-d="${d}">${d} días</button>`).join('')}</div>
  <p class="lab" style="margin-bottom:18px">Plazo: <span id="plazo">${pl} días</span></p>
  ${F.err?`<div class="alert" role="alert">${ic('alert')}<span>${esc(F.err)}</span></div>`:''}
  <button class="btn wide" type="submit">Validar y ver oferta</button></form><button class="link" style="margin-top:16px" data-act="reset">Cambiar archivo</button></div></div>`}
 if(F.stage==='check')return head('Validando tu factura','Esto toma unos segundos')+stepsHTML('subir')+progHTML(F.steps)+
  (F.failed?`<div class="actions"><button class="btn" data-act="reset">${ic('upload')}Subir otra factura</button><button class="btn ghost" data-go="inicio">Ir al inicio</button></div>`:'');
 return ''}
function sampleXML(){const c=S.cuenta;const p=PAYERS[Math.floor(Math.random()*PAYERS.length)];const em=addDays(today(),-(1+Math.floor(Math.random()*8)));const sec=String(4000+Math.floor(Math.random()*5999)).padStart(9,'0');
 const total=Math.round((3000+Math.random()*15000)/10)*10;const base=r2(total/1.15);const iva=r2(total-base);const i1=r2(base*.68);const i2=r2(base-i1);const cl=makeClave(em,c.ruc,'001002',sec);const d=pd(em);const fe=`${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`;const X=s=>esc(s);
 const inner=`<factura id="comprobante" version="1.1.0"><infoTributaria><ambiente>2</ambiente><tipoEmision>1</tipoEmision><razonSocial>${X(c.razon.toUpperCase())}</razonSocial><ruc>${c.ruc}</ruc><claveAcceso>${cl}</claveAcceso><codDoc>01</codDoc><estab>001</estab><ptoEmi>002</ptoEmi><secuencial>${sec}</secuencial></infoTributaria><infoFactura><fechaEmision>${fe}</fechaEmision><razonSocialComprador>${X(p.nombre)}</razonSocialComprador><identificacionComprador>${p.ruc}</identificacionComprador><totalSinImpuestos>${base.toFixed(2)}</totalSinImpuestos><totalConImpuestos><totalImpuesto><codigo>2</codigo><codigoPorcentaje>4</codigoPorcentaje><baseImponible>${base.toFixed(2)}</baseImponible><valor>${iva.toFixed(2)}</valor></totalImpuesto></totalConImpuestos><importeTotal>${total.toFixed(2)}</importeTotal><moneda>DOLAR</moneda></infoFactura><detalles><detalle><descripcion>Producto terminado lote A</descripcion><precioTotalSinImpuesto>${i1.toFixed(2)}</precioTotalSinImpuesto></detalle><detalle><descripcion>Producto terminado lote B</descripcion><precioTotalSinImpuesto>${i2.toFixed(2)}</precioTotalSinImpuesto></detalle></detalles></factura>`;
 return {name:`factura-001-002-${sec}.xml`,xml:`<?xml version="1.0" encoding="UTF-8"?>\n<autorizacion><estado>AUTORIZADO</estado><numeroAutorizacion>${cl}</numeroAutorizacion><fechaAutorizacion>${em}T10:00:00-05:00</fechaAutorizacion><ambiente>PRODUCCION</ambiente><comprobante><![CDATA[${inner}]]></comprobante></autorizacion>`}}
function parseXML(text){const dp=new DOMParser();let doc=dp.parseFromString(text,'application/xml');if(doc.querySelector('parsererror'))throw new Error('El archivo no es un XML válido. Descarga de nuevo el comprobante desde el portal del SRI.');
 let estado=null;const aut=doc.getElementsByTagName('autorizacion')[0];
 if(aut){estado=(aut.getElementsByTagName('estado')[0]?.textContent||'').trim().toUpperCase();const comp=aut.getElementsByTagName('comprobante')[0];if(comp){const inner=dp.parseFromString(comp.textContent.trim(),'application/xml');if(inner.querySelector('parsererror'))throw new Error('El comprobante dentro del XML está dañado.');doc=inner}}
 const g=t=>(doc.getElementsByTagName(t)[0]?.textContent||'').trim();
 if(!doc.getElementsByTagName('factura').length)throw new Error('El XML no es una factura electrónica del SRI: no tiene el nodo factura.');
 const fe=g('fechaEmision').split('/');const x={clave:g('claveAcceso'),numero:`${g('estab')}-${g('ptoEmi')}-${g('secuencial')}`,emisorRuc:g('ruc'),emisor:g('razonSocial'),pagadorRuc:g('identificacionComprador'),pagador:g('razonSocialComprador'),emision:fe.length===3?`${fe[2]}-${fe[1]}-${fe[0]}`:'',total:parseFloat(g('importeTotal')),estadoXml:estado};
 const miss=[];if(!x.clave)miss.push('clave de acceso');if(!x.pagadorRuc)miss.push('RUC del pagador');if(!x.emision)miss.push('fecha de emisión');if(!(x.total>0))miss.push('monto total');
 if(miss.length)throw new Error('Al XML le falta: '+miss.join(', ')+'.');return x}
function takeFile(name,size,text){if(size>1048576){S.flow={stage:'pick',err:'El archivo pesa más de 1 MB.'};return render()}
 try{const x=parseXML(text);S.flow={stage:'review',name,size,text,x,venc:addDays(today(),60)}}catch(e){S.flow={stage:'pick',err:e.message}}render()}
async function runCheck(){const F=S.flow;const c=S.cuenta;const x=F.x;
 F.steps=[{t:'Guardando el archivo',st:'run'},{t:'Consultando al SRI con la clave de acceso',st:'wait'},{t:'Revisando que la factura no se haya anticipado',st:'wait'},{t:'Evaluando al pagador con historial y buró de crédito',st:'wait'},{t:'Calculando tu oferta',st:'wait'}];F.stage='check';F.failed=false;render();
 const step=async(i,fn)=>{F.steps[i].st='run';updRow(F.steps,i);await wait(650+Math.random()*500);
  try{F.steps[i].d=await fn();F.steps[i].st='ok';F.steps[i].fresh=true;updRow(F.steps,i);return true}
  catch(e){F.steps[i].st='fail';F.steps[i].d=e.message;F.failed=true;for(let j=i+1;j<F.steps.length;j++)F.steps[j].d='';if(S.flow===F)render();await audit('Validación rechazada',`${x.numero}: ${e.message}`);return false}};
 const fid=newId();let ruta=null;
 if(!await step(0,async()=>{if(!SB)return 'Guardado junto a la factura en este navegador.';
  const path=`${c.id}/${fid}.xml`;const up=await SB.storage.from('facturas').upload(path,new Blob([F.text],{type:'text/xml'}),{contentType:'text/xml',upsert:false});
  if(up.error)return 'Guardado junto a la factura en la base de datos.';ruta=path;return 'Guardado en Supabase Storage.'}))return;
 if(!await step(1,async()=>{if(!claveOk(x.clave))throw new Error('La clave de acceso no es válida: el dígito verificador no coincide. El SRI no la reconoce.');if(x.estadoXml&&x.estadoXml!=='AUTORIZADO')throw new Error(`El SRI reporta el comprobante como ${x.estadoXml}. Solo se anticipan facturas autorizadas.`);if(x.emisorRuc!==c.ruc)throw new Error(`La factura la emitió el RUC ${x.emisorRuc} y tu empresa es ${c.ruc}. Solo puedes anticipar facturas propias.`);return `Comprobante AUTORIZADO · emitido el ${fd(x.emision)} (servicio simulado).`}))return;
 if(!await step(2,async()=>{let cod=C.operaciones.find(o=>o.clave===x.clave&&o.estado!=='rechazada')?.codigo;
  if(!cod&&SB){const r=await SB.rpc('clave_anticipada',{p_clave:x.clave});if(r.error)throw new Error(cloudMsg(r.error));cod=r.data}
  if(cod)throw new Error(`Esta factura ya fue anticipada en la operación ${cod}. Cada factura se anticipa una sola vez.`);return SB?'Sin anticipos previos para esta clave en ninguna empresa.':'Sin anticipos previos para esta clave.'}))return;
 let sem;
 if(!await step(3,async()=>{sem=semaforo(x.pagadorRuc);if(sem==='rojo')throw new Error(`${nice(x.pagador)} está en rojo: tiene facturas vencidas o alertas en el buró. No podemos ofertar sobre esta factura.`);const h=C.operaciones.filter(o=>o.pagadorRuc===x.pagadorRuc&&o.estado==='cobrada').length;return `Semáforo ${sem}. Historial interno: ${h} ${h===1?'factura cobrada':'facturas cobradas'}. Buró sin alertas (simulado).`}))return;
 let of;
 if(!await step(4,async()=>{of=calc(x.total,F.venc);const q=cupo(c);if(of.ant>q.disp)throw new Error(`El anticipo de ${money(of.ant)} supera tu cupo disponible de ${money(q.disp)}.`);return `Anticipo de ${money(of.ant)} a ${of.dias} días.`}))return;
 const oid=newId();const now=new Date();
 try{
 await put('pagadores',x.pagadorRuc,{ruc:x.pagadorRuc,nombre:x.pagador,sem,actualizado:now.toISOString()});
 await put('facturas',fid,{cuenta:c.id,archivo:{nombre:F.name,bytes:F.size,ruta},xml:F.text.length<150000?F.text:null,clave:x.clave,numero:x.numero,pagadorRuc:x.pagadorRuc,pagador:x.pagador,emision:x.emision,total:x.total,venc:F.venc,sri:'autorizada',creado:now.toISOString()});
 await put('ofertas',oid,{cuenta:c.id,factura:fid,...of,pctAnt:P.ant,tasa:P.tasa,tarifa:P.tarifa,sem,vence:new Date(now.getTime()+P.vig*3600e3).toISOString(),decision:null,creado:now.toISOString()});
 await audit('Oferta generada',`${x.numero} · ${money(of.ant)}`);
 }catch(e){F.steps[4].st='fail';F.steps[4].d=e.message;F.failed=true;if(S.flow===F)render();return}
 await wait(450);if(S.flow!==F)return;S.flow={stage:'offer',fid,oid};go('oferta')}

/* ---------- oferta ---------- */
function vOferta(){const F=S.flow;const of=C.ofertas.find(o=>o.id===F?.oid);const fa=C.facturas.find(f=>f.id===F?.fid);if(!of||!fa){return head('Tu oferta','')+`<div class="card empty" style="padding:24px">No hay una oferta abierta.<button class="btn" data-go="subir">Subir factura</button></div>`}
 const left=new Date(of.vence)-Date.now();const exp=left<=0;const h=Math.max(0,Math.floor(left/3600e3)),m=Math.max(0,Math.floor(left%3600e3/60e3));
 const done=C.operaciones.find(o=>o.oferta===of.id);
 return head('Tu oferta',`Factura ${esc(fa.numero)} · ${esc(nice(fa.pagador))}`,done?'':`<span class="vig">${ic('clock')}${exp?'Oferta vencida':`Vigente hasta ${fdt(of.vence)} · ${h} h ${m} min`}</span>`)+stepsHTML('oferta')+
 `<section class="card"><div class="offer-top"><div class="c6 cq"><div class="lab">Recibes hoy</div><div class="big" style="margin-top:12px" data-count="${of.ant}">${money(of.ant)}</div></div><div class="c6"><div class="lab">De una factura de</div><div class="mid" style="margin-top:12px">${money(of.monto)}</div><div class="lab" style="margin-top:6px">Vence el ${fd(fa.venc)} · ${of.dias} días</div></div></div>
 ${splitHTML(of,{draw:true})}</section>
 <div class="g12 block"><div class="c8 card"><div class="calc">
 <div><span>Monto de la factura</span><span class="num">${money(of.monto)}</span></div>
 <div><span>Porcentaje de anticipo</span><span class="num">${Math.round(of.pctAnt*100)} %</span></div>
 <div class="tot"><span>Monto a recibir hoy</span><span class="num">${money(of.ant)}</span></div>
 <div><span>Tasa mensual<span class="f">${pct(of.tasa)} % × ${of.meses.toFixed(2).replace('.',',')} meses sobre el anticipo</span></span><span class="num">${money(of.interes)}</span></div>
 <div><span>Tarifa fija</span><span class="num">${money(of.tarifa)}</span></div>
 <div class="tot"><span>Costo total</span><span class="num">${money(of.costo)}</span></div>
 <div class="tot"><span>Saldo a recibir al cobro<span class="f">Lo transferimos cuando el pagador cancele la factura</span></span><span class="num">${money(of.saldo)}</span></div></div></div>
 <div class="c4 card paybox"><span class="lab">Semáforo del pagador</span><span class="sem ${of.sem}"><i></i>${SEMTXT[of.sem]}</span><b style="font-weight:500">${esc(nice(fa.pagador))}</b><span class="lab">RUC ${esc(fa.pagadorRuc)}. Calculado con el historial interno de VOC y una consulta simulada al buró de crédito.</span></div></div>
 <div class="actions">${done?`<button class="btn" data-act="open" data-id="${esc(done.id)}">Ya firmaste esta oferta · ver ${esc(done.codigo)}</button>`:exp?`<button class="btn" data-act="recalc">Recalcular oferta</button>`:`<button class="btn" data-act="accept">Aceptar oferta${ic('arrow')}</button>`}${done?'':`<button class="btn ghost" data-act="reject">Rechazar</button>`}</div>`}

/* ---------- firma ---------- */
function contratoHTML(c,fa,of,banco,firma){return `<h3>Contrato de cesión de factura</h3><p class="cen">${firma?`Firmado electrónicamente · ${esc(firma.id)} · ${fdt(firma.fecha)}`:'Borrador generado por VOC · se firma electrónicamente'}</p>
 <p>En la ciudad de Quito, comparecen <b>${esc(nice(c.razon))}</b>, RUC ${esc(c.ruc)}, en adelante «el Cedente», y <b>VOC, Valoración de Obligaciones Comerciales</b>, en adelante «el Cesionario».</p>
 <p><b>Primera. Objeto.</b> El Cedente cede al Cesionario los derechos de cobro de la factura electrónica No. ${esc(fa.numero)}, clave de acceso ${esc(fa.clave)}, emitida el ${fd(fa.emision)} a cargo de ${esc(nice(fa.pagador))}, RUC ${esc(fa.pagadorRuc)}, por un valor total de ${money(fa.total)}, con vencimiento el ${fd(fa.venc)}.</p>
 <p><b>Segunda. Precio.</b> El Cesionario anticipa el ${Math.round(of.pctAnt*100)} % del valor de la factura, esto es ${money(of.ant)}, mediante transferencia a la cuenta ${esc(banco?banco.banco+' terminada en '+banco.ult4:'que el Cedente seleccione')}. El costo de la operación es ${money(of.costo)}: ${pct(of.tasa)} % mensual sobre el anticipo por ${of.dias} días (${money(of.interes)}) más una tarifa fija de ${money(of.tarifa)}.</p>
 <p><b>Tercera. Liquidación.</b> Cuando el pagador cancele la factura, el Cesionario descontará el costo y transferirá al Cedente el saldo de ${money(of.saldo)}.</p>
 <p><b>Cuarta. Notificación.</b> El Cesionario notificará la cesión al pagador para que realice el pago a su favor. El Cedente declara que la factura es legítima, está autorizada por el SRI y no ha sido cedida antes.</p>
 <p><b>Quinta. Datos personales.</b> Las partes tratarán los datos de esta operación conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador.</p>
 <div class="firm">Documento de demostración: no tiene validez legal ni mueve dinero real.</div>`}
function bankForm(){return `<form data-form="bank" style="margin-top:12px;border-top:1px solid var(--line);padding-top:16px"><div class="field"><label for="b-banco">Banco</label><select id="b-banco" name="banco">${BANCOS.map(b=>`<option>${b}</option>`).join('')}</select></div><div class="field"><label for="b-tipo">Tipo</label><select id="b-tipo" name="tipo"><option>Corriente</option><option>Ahorros</option></select></div><div class="field"><label for="b-num">Número de cuenta</label><input id="b-num" name="num" inputmode="numeric" maxlength="14" required></div><button class="btn sm" type="submit">Guardar cuenta</button></form>`}
function vFirma(){const F=S.flow;const of=C.ofertas.find(o=>o.id===F?.oid);const fa=C.facturas.find(f=>f.id===F?.fid);if(!of||!fa)return head('Confirmar y firmar','')+`<div class="card empty" style="padding:24px">No hay una oferta aceptada.<button class="btn" data-go="subir">Subir factura</button></div>`;
 if(F.done){const op=C.operaciones.find(o=>o.id===F.done);return head('Confirmar y firmar','')+stepsHTML('firma')+`<section class="card success"><span class="ok">${checkIc(true)}</span><h1>Operación ${esc(op.codigo)} creada</h1><p style="max-width:60ch">El equipo VOC revisará la operación y transferirá ${money(op.ant)} a ${esc(op.banco)} ••${esc(op.ult4)}. Te avisaremos en Notificaciones en cada cambio de estado.</p>
 <div class="kv"><div>Firma electrónica</div><div class="num">${esc(op.firmaId)}</div><div>Fecha y hora</div><div>${fdt(op.firmado)}</div><div>Estado</div><div>${stateMark(op)}</div><div>Contrato</div><div><button class="link" data-act="contract" data-id="${esc(op.id)}">Ver contrato firmado</button></div></div>
 <div class="actions" style="margin-top:4px"><button class="btn" data-act="open" data-id="${esc(op.id)}">Ver en Cobros</button><button class="btn ghost" data-go="inicio">Ir al inicio</button></div></section>`}
 const bancos=mine('bancos');const sb=F.banco||bancos[0]?.id;const banco=bancos.find(b=>b.id===sb);
 if(F.signing)return head('Firmando el contrato','No cierres esta ventana')+stepsHTML('firma')+progHTML(F.signing);
 return head('Confirmar y firmar',`Anticipo de ${money(of.ant)} · factura ${esc(fa.numero)}`)+stepsHTML('firma')+
 `<div class="g12"><div class="c4 card"><h2>Cuenta de destino</h2>
 ${bancos.map(b=>`<label class="acct"><input type="radio" name="banco" value="${esc(b.id)}" ${b.id===sb?'checked':''} data-act="banco"><span><b style="font-weight:500;display:block">${esc(b.banco)}</b><span class="lab">${esc(b.tipo)} ••${esc(b.ult4)}</span></span></label>`).join('')}
 ${F.addBank?bankForm():`<button class="link" style="margin-top:6px" data-act="addbank">Agregar otra cuenta</button>`}</div>
 <div class="c8 card"><h2>Contrato de cesión</h2><div class="doc" tabindex="0">${contratoHTML(S.cuenta,fa,of,banco)}</div>
 ${F.err?`<div class="alert" role="alert" style="margin-top:16px">${ic('alert')}<span>${esc(F.err)}</span></div>`:''}
 ${F.codeSent?`<form data-form="sign" novalidate style="margin-top:20px;max-width:380px">${otpHTML('s-code','Código de firma enviado a tu celular',!!F.err)}<button class="btn wide" type="submit">${ic('lock')}Confirmar firma</button><button type="button" class="link" style="margin-top:14px" data-act="signcode">Enviar otro código</button></form>`:
 `<label class="check" style="margin-top:20px"><input type="checkbox" id="terms" ${F.terms?'checked':''} data-act="terms"><span>Leí el contrato y acepto ceder esta factura a VOC en estas condiciones.</span></label><button class="btn" data-act="signcode" ${F.terms&&banco?'':'disabled'}>${ic('lock')}Firmar electrónicamente</button>`}</div></div>`}
async function doSign(){const F=S.flow;const of=C.ofertas.find(o=>o.id===F.oid);const fa=C.facturas.find(f=>f.id===F.fid);const b=mine('bancos').find(x=>x.id===(F.banco||mine('bancos')[0]?.id));
 F.signing=[{t:'Verificando el código',st:'run'},{t:'Firmando con el proveedor de firma electrónica',st:'wait'},{t:'Guardando el contrato firmado en PDF',st:'wait'},{t:'Creando la operación',st:'wait'}];render();
 const firma={id:'FE-'+Math.random().toString(36).slice(2,6).toUpperCase()+'-'+Date.now().toString().slice(-6),fecha:new Date().toISOString()};
 const det=['Código correcto.',`Identificador de firma ${firma.id} (servicio simulado).`,'Contrato almacenado y vinculado a la operación.',''];
 for(let i=0;i<4;i++){await wait(700+Math.random()*500);F.signing[i].st='ok';F.signing[i].d=det[i];F.signing[i].fresh=true;updRow(F.signing,i);if(F.signing[i+1]){F.signing[i+1].st='run';updRow(F.signing,i+1)}}
 const n=Math.max(0,...C.operaciones.map(o=>Number(String(o.codigo).slice(4))||0))+1;const id=newId();const now=new Date().toISOString();
 const op={codigo:code4(n),cuenta:S.cuenta.id,factura:fa.id,oferta:of.id,clave:fa.clave,numero:fa.numero,pagadorRuc:fa.pagadorRuc,pagador:fa.pagador,monto:of.monto,ant:of.ant,costo:of.costo,interes:of.interes,saldo:of.saldo,dias:of.dias,venc:fa.venc,banco:b.banco,ult4:b.ult4,terminos:true,firmaId:firma.id,firmado:firma.fecha,contrato:{generado:now,pdf:'contrato-'+code4(n)+'.pdf'},estado:'revision',historial:[{e:'revision',f:now}],creado:now};
 if(SB){delete op.codigo;delete op.contrato.pdf} // en la nube el código lo asigna la secuencia de la base
 let rec;
 try{rec=await put('operaciones',id,op);await put('ofertas',of.id,{...of,decision:'aceptada',decidido:now})}
 catch(e){F.signing[3].st='fail';F.signing[3].d=e.message;updRow(F.signing,3);toast(e.message,'warn',8000);await wait(1500);F.signing=null;F.codeSent=false;F.err=e.message;if(S.view==='firma')render();return}
 await notify(S.cuenta.id,`Operación ${rec.codigo} en revisión`,`Recibimos el contrato firmado. Revisaremos y transferiremos ${money(op.ant)} a ${op.banco} ••${op.ult4}.`);
 await audit('Contrato firmado',`${rec.codigo} · ${firma.id}`);
 await wait(350);F.signing=null;F.done=id;S.sel=id;if(S.view==='firma')render()}

/* ---------- cobros ---------- */
function vCobros(){const ops=mine('operaciones').sort(byDate);const cnt=k=>ops.filter(o=>vis(o)===k).length;const list=S.filter==='todas'?ops:ops.filter(o=>vis(o)===S.filter);const sel=ops.find(o=>o.id===S.sel);
 return head('Cobros','Sigue cada factura anticipada hasta que el pagador la cancele',`<button class="btn hide-sm" data-go="subir">${ic('upload')}Subir factura</button>`)+
 `<div class="seg-tabs" data-ind="f-cobros" role="tablist" style="margin-bottom:16px">${[['todas','Todas',ops.length]].concat(ESTADOS.map(([k,t])=>[k,t,cnt(k)])).map(([k,t,n])=>`<button role="tab" aria-selected="${S.filter===k}" class="${S.filter===k?'on':''}" data-act="filter" data-f="${k}">${t}<span>${n}</span></button>`).join('')}</div>
 <section class="card">${list.length||!ops.length?opsTable(list,{cta:true}):'<div class="empty" style="padding-top:0">No hay operaciones con este estado.</div>'}</section>
 ${sel?detailHTML(sel):''}`}
function detailHTML(o){const v=vis(o);const order=['revision','desembolsada','porcobrar','cobrada'];const hi=Object.fromEntries((o.historial||[]).map(h=>[h.e,h.f]));const cur=order.indexOf(o.estado);
 return `<section class="card detail" id="detail" aria-label="Detalle de ${esc(o.codigo)}"><div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:flex-start"><div><h2>${esc(o.codigo)} · ${esc(nice(o.pagador))}</h2><p class="lab" style="margin-top:4px">Factura ${esc(o.numero)} · vence ${fd(o.venc)} · ${diasTxt(o)}</p></div>${stateMark(o)}</div>
 ${splitHTML(o)}
 <div class="tl">${order.map((k,i)=>`<div class="${hi[k]||i<=cur?'done':''}${i===cur?' now':''}"><b>${ELAB[k]}</b><span class="lab">${hi[k]?fdt(hi[k]):'Pendiente'}</span></div>`).join('')}</div>
 ${v==='vencida'?`<div class="alert" style="margin-top:20px">${ic('alert')}<span>El pagador no ha cancelado la factura. VOC gestiona el cobro; te avisaremos cuando se regularice.</span></div>`:''}
 <div class="kv" style="margin-top:20px"><div>Monto anticipado</div><div class="num">${money(o.ant)}</div><div>Cuenta de destino</div><div>${esc(o.banco)} ••${esc(o.ult4)}</div><div>Firma electrónica</div><div class="num">${esc(o.firmaId)} · ${fdt(o.firmado)}</div><div>Saldo liquidado</div><div class="num ${o.estado==='cobrada'?'pos':''}">${o.estado==='cobrada'?money(o.saldo):'Se calcula al cobro'}</div></div>
 <div class="actions" style="margin-top:16px"><button class="btn ghost sm" data-act="contract" data-id="${esc(o.id)}">${ic('file')}Ver contrato firmado</button></div></section>`}

/* ---------- notificaciones ---------- */
function vAvisos(){const n=mine('notificaciones').sort(byDate);const u=unread();return head('Notificaciones',u?`${u} sin leer`:'Todo al día',u?`<button class="btn ghost" data-act="readall">Marcar todas como leídas</button>`:'')+`<section class="card" style="padding-block:8px">${n.length?n.map(ntfHTML).join(''):'<div class="empty">No tienes notificaciones.</div>'}</section>`}

/* ---------- cuenta ---------- */
function vCuenta(){const c=S.cuenta;const q=cupo(c);const s=readSession();const bancos=mine('bancos');const au=C.auditoria.filter(a=>a.cuenta===c.id).sort(byDate).slice(0,8);
 const n=k=>C[k].filter(x=>k==='cuentas'||x.cuenta===c.id).length;const here=SB?'Supabase · PostgreSQL':LS?'Este navegador (localStorage)':'Memoria de esta pestaña';const tema=temaGet();
 return head('Cuenta',esc(nice(c.razon)))+
 `<div class="g12"><section class="c6 card"><h2>Empresa</h2><div class="kv"><div>Razón social</div><div>${esc(nice(c.razon))}</div><div>RUC</div><div class="num">${esc(c.ruc)}</div><div>Correo</div><div>${esc(c.email)}</div><div>Celular</div><div class="num">${esc(c.cel)}</div><div>Cupo aprobado</div><div class="num">${money(q.aprobado)}</div><div>Cliente desde</div><div>${fd(c.creado.slice(0,10))}</div></div></section>
 <section class="c6 card"><h2>Cuentas bancarias</h2>${bancos.length?`<div class="list">${bancos.map(b=>`<div style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(b.banco)}<div class="lab">${esc(b.tipo)}</div></span><span class="num">••${esc(b.ult4)}</span></div>`).join('')}</div>`:''}
 ${S.addBankC?bankForm():`<button class="link" style="margin-top:14px" data-act="addbankc">Agregar una cuenta</button>`}</section></div>
 <section class="card block"><h2>Apariencia</h2><div class="seg-tabs" data-ind="tema" role="radiogroup" aria-label="Tema">${[['system','Sistema'],['light','Claro'],['dark','Oscuro']].map(([k,t])=>`<button role="radio" aria-checked="${tema===k}" class="${tema===k?'on':''}" data-act="tema" data-t="${k}">${t}</button>`).join('')}</div></section>
 <section class="card block"><h2>Seguridad</h2><div class="kv"><div>Sesión en este dispositivo</div><div>Activa hasta ${s?fdt(s.exp):'—'}</div><div>Contraseña</div><div>${SB?'La gestiona Supabase Auth: solo se guarda su hash (bcrypt)':'Guardada solo como hash SHA-256 con sal'}</div>${SB?`<div>Permisos</div><div>${S.equipo?'PYME y equipo VOC (panel interno)':'PYME'}</div>`:''}<div>Código de verificación</div><div>6 dígitos por SMS y correo, caduca en 5 minutos</div><div>Intentos fallidos</div><div>A los 5 intentos la cuenta se bloquea 1 minuto</div></div><div class="actions"><button class="btn ghost" data-act="logout">${ic('out')}Cerrar sesión</button><button class="btn ghost" data-go="panel">${ic('panel')}Abrir el panel interno</button></div></section>
 <section class="card block"><h2>Dónde se guardan tus datos</h2><table class="stack"><thead><tr><th>Información</th><th>En esta demostración</th><th>En producción</th><th class="r">Registros</th></tr></thead><tbody>
 <tr><td>Usuarios y empresas</td><td>${here}</td><td>PostgreSQL en AWS RDS</td><td class="r">${n('cuentas')}</td></tr>
 <tr><td>Facturas y ofertas</td><td>${here}</td><td>PostgreSQL en AWS RDS</td><td class="r">${n('facturas')+n('ofertas')}</td></tr>
 <tr><td>Operaciones y movimientos</td><td>${here}</td><td>PostgreSQL en AWS RDS</td><td class="r">${n('operaciones')+n('movimientos')}</td></tr>
 <tr><td>XML de facturas</td><td>${SB?'Supabase Storage (bucket privado)':'Dentro del registro de la factura'}</td><td>Amazon S3</td><td class="r">${n('facturas')}</td></tr>
 <tr><td>Códigos de verificación</td><td>Memoria temporal, se borran al caducar</td><td>Redis, caducan a los 5 minutos</td><td class="r">${Object.keys(S.codes).length}</td></tr>
 <tr><td>Token de sesión</td><td>${SB?'Supabase Auth (JWT) en este dispositivo':'Este dispositivo'}</td><td>Redis y el dispositivo</td><td class="r">1</td></tr>
 <tr><td>Bitácora de auditoría</td><td>${here}</td><td>PostgreSQL en AWS RDS</td><td class="r">${C.auditoria.filter(a=>a.cuenta===c.id).length}</td></tr></tbody></table>
 <p class="lab" style="margin-top:14px;max-width:72ch">${SB?'Los datos viven en Supabase. Entra con la misma cuenta desde cualquier computadora o celular y verás lo mismo, con los cambios al instante. Las reglas de seguridad de la base hacen que cada empresa vea solo lo suyo.':'Esta demostración no usa servidor: todo queda en este navegador. Desde otro dispositivo, crea una cuenta o entra con la cuenta de demostración.'}</p>
 ${SB?'':`<div class="actions"><button class="btn ghost sm" data-act="wipe">${ic('trash')}Borrar los datos de este navegador</button></div>`}</section>
 <section class="card block"><h2>Bitácora de auditoría</h2>${au.length?`<div class="list">${au.map(a=>`<div><span class="d">${fdt(a.fecha)}</span><span>${esc(a.accion)}<div class="lab">${esc(a.detalle)}</div></span><span></span></div>`).join('')}</div>`:'<div class="empty">Sin registros.</div>'}</section>`}

/* ---------- panel interno ---------- */
function panelAction(o){if(!canAct()&&['revision','desembolsada','porcobrar'].includes(o.estado))return '<span class="lab">Solo el equipo VOC</span>';if(o.estado==='revision')return `<button class="btn sm" data-act="adv" data-id="${esc(o.id)}" data-to="desembolsada">Aprobar y desembolsar</button>`;if(o.estado==='desembolsada')return `<button class="btn sm ghost" data-act="adv" data-id="${esc(o.id)}" data-to="porcobrar">Notificar al pagador</button>`;if(o.estado==='porcobrar')return `<button class="btn sm ghost" data-act="adv" data-id="${esc(o.id)}" data-to="cobrada">Registrar pago</button>`;return '<span class="lab">Sin acciones</span>'}
function vPanel(){const ops=[...C.operaciones].sort(byDate);const vig=ops.filter(o=>o.estado!=='cobrada'&&o.estado!=='rechazada');const pag=Object.values(ops.reduce((a,o)=>{(a[o.pagadorRuc]??={ruc:o.pagadorRuc,nombre:o.pagador,n:0,exp:0}).n++;if(o.estado!=='cobrada')a[o.pagadorRuc].exp+=o.monto;return a},{}));
 const tab=S.ptab;
 return head('Panel de operaciones','Equipo VOC · revisa, desembolsa y registra cobros',`<span class="badge-demo">${ic('lock')}Acceso de demostración</span>`)+
 `<div class="figs"><div class="card"><span class="lab">Cartera vigente</span><div class="mid">${money(vig.reduce((a,o)=>a+o.ant,0))}</div></div><div class="card"><span class="lab">En revisión</span><div class="mid">${ops.filter(o=>o.estado==='revision').length}</div></div><div class="card"><span class="lab">Vencidas</span><div class="mid">${ops.filter(o=>vis(o)==='vencida').length}</div></div><div class="card"><span class="lab">Cobrado total</span><div class="mid">${money(ops.filter(o=>o.estado==='cobrada').reduce((a,o)=>a+o.monto,0))}</div></div></div>
 <div class="tabs-row"><div class="seg-tabs" data-ind="f-panel" role="tablist">${[['ops','Operaciones'],['pag','Pagadores'],['par','Parámetros']].map(([k,t])=>`<button role="tab" aria-selected="${tab===k}" class="${tab===k?'on':''}" data-act="ptab" data-t="${k}">${t}</button>`).join('')}</div></div>
 <section class="card">${tab==='ops'?opsTable(ops,{panel:true}):tab==='pag'?(pag.length?`<table class="stack"><thead><tr><th>Pagador</th><th>RUC</th><th>Semáforo</th><th class="r">Operaciones</th><th class="r">Monto expuesto</th></tr></thead><tbody>${pag.map(p=>{const s=semaforo(p.ruc);return `<tr><td>${esc(nice(p.nombre))}</td><td class="num">${esc(p.ruc)}</td><td><span class="sem ${s}"><i></i>${s[0].toUpperCase()+s.slice(1)}</span></td><td class="r">${p.n}</td><td class="r num">${money(p.exp)}</td></tr>`}).join('')}</tbody></table>`:'<div class="empty">Aún no hay pagadores.</div>'):
 `<table><thead><tr><th>Parámetro</th><th class="r">Valor</th></tr></thead><tbody><tr><td>Porcentaje de anticipo</td><td class="r">${Math.round(P.ant*100)} %</td></tr><tr><td>Tasa mensual sobre el anticipo</td><td class="r">${pct(P.tasa)} %</td></tr><tr><td>Tarifa fija por operación</td><td class="r">${money(P.tarifa)}</td></tr><tr><td>Vigencia de la oferta</td><td class="r">${P.vig} horas</td></tr><tr><td>Plazo permitido</td><td class="r">10 a 120 días</td></tr></tbody></table>`}</section>
 <p class="lab" style="margin-top:16px;max-width:80ch">${!SB?'En esta demostración el panel muestra todas las empresas registradas en este navegador.':S.equipo?'Tu cuenta pertenece al equipo VOC: ves y gestionas las operaciones de todas las empresas.':'Tu cuenta no pertenece al equipo VOC: ves solo tus operaciones y no puedes cambiar su estado. La cuenta de demostración sí tiene permisos de equipo.'}</p>`}
async function advance(id,to,btn){busy(btn,true);await wait(700);const o=C.operaciones.find(x=>x.id===id);if(!o)return;const now=new Date().toISOString();
 await put('operaciones',id,{...o,estado:to,historial:[...(o.historial||[]),{e:to,f:now}]});
 if(to==='desembolsada'){await move(o.cuenta,`Anticipo ${o.codigo} · ${o.banco} ••${o.ult4}`,o.ant,id);await notify(o.cuenta,`Anticipo transferido · ${o.codigo}`,`Transferimos ${money(o.ant)} a ${o.banco} ••${o.ult4}.`)}
 if(to==='porcobrar')await notify(o.cuenta,`Cesión notificada · ${o.codigo}`,`Avisamos a ${nice(o.pagador)} que debe pagar la factura ${o.numero} a VOC el ${fd(o.venc)}.`);
 if(to==='cobrada'){await move(o.cuenta,`Costo VOC ${o.codigo}`,-o.costo,id);await move(o.cuenta,`Saldo liquidado ${o.codigo}`,o.saldo,id);await notify(o.cuenta,`Factura cobrada · ${o.codigo}`,`${nice(o.pagador)} pagó ${money(o.monto)}. Descontamos ${money(o.costo)} y te transferimos ${money(o.saldo)}.`)}
 await audit('Panel: '+ELAB[to],o.codigo);toast(`${o.codigo} pasó a ${ELAB[to].toLowerCase()}.`);render()}

/* ---------- cuenta de demostración ---------- */
const demoEmpresa=()=>({razon:'TEXTILES ANDINOS S.A.',ruc:DEMO.ruc,email:DEMO.email,cel:'0991234567',cupo:60000,demo:true,creado:addDays(today(),-130)+'T09:00:00.000Z'});
async function ensureDemo(){if(SB)return ensureDemoCloud();
 let c=C.cuentas.find(x=>x.ruc===DEMO.ruc&&x.email===DEMO.email);if(c)return c;
 const salt=newId();const id=newId();
 c=await put('cuentas',id,{...demoEmpresa(),salt,pass:await hash(salt+DEMO.pass)});await seedDemo(id);return c}
// En Supabase la cuenta demo es un usuario real: se crea la primera vez y luego solo se comprueba.
async function ensureDemoCloud(){let r=await SB.auth.signInWithPassword({email:DEMO.email,password:DEMO.pass});
 if(r.error){if(!/invalid/i.test(r.error.message))throw new Error(cloudMsg(r.error));
  r=await SB.auth.signUp({email:DEMO.email,password:DEMO.pass});if(r.error)throw new Error(cloudMsg(r.error));
  if(!r.data.session)throw new Error(CONFIRM_MSG)}
 const uid=r.data.user.id;
 try{const e=await SB.from('empresas').select('id').eq('id',uid).maybeSingle();if(e.error)throw new Error(cloudMsg(e.error));
  if(!e.data){clearCache();await put('cuentas',uid,demoEmpresa());await seedDemo(uid)}}
 finally{try{await SB.auth.signOut()}catch(x){}clearCache()}}
const CONFIRM_MSG='Supabase pide confirmar el correo antes de entrar. En Supabase desactiva Authentication → Sign In / Providers → Email → "Confirm email".';
async function seedDemo(id){const now=new Date();
 await put('bancos',newId(),{cuenta:id,banco:'Banco Pichincha',tipo:'Corriente',ult4:'4821',creado:now.toISOString()});
 const seeds=[{p:PAYERS[2],monto:4000,crea:-110,venc:-50,estado:'cobrada'},{p:PAYERS[1],monto:7200,crea:-45,venc:15,estado:'porcobrar'},{p:PAYERS[0],monto:12400,crea:-1,venc:38,estado:'revision'}];
 let n=Math.max(0,...C.operaciones.map(o=>Number(String(o.codigo).slice(4))||0));
 for(const s of seeds){n++;const em=addDays(today(),s.crea-2);const venc=addDays(today(),s.venc);const sec=String(4400+n*37).padStart(9,'0');const cl=makeClave(em,DEMO.ruc,'001002',sec);const of=calc(s.monto,venc,addDays(today(),s.crea));const fid=newId(),oid=newId(),opid=newId();const t=d=>addDays(today(),d)+'T15:30:00.000Z';
  await put('pagadores',s.p.ruc,{ruc:s.p.ruc,nombre:s.p.nombre,sem:s.p.sem,actualizado:t(s.crea)});
  await put('facturas',fid,{cuenta:id,archivo:{nombre:`factura-001-002-${sec}.xml`,bytes:2140},xml:null,clave:cl,numero:'001-002-'+sec,pagadorRuc:s.p.ruc,pagador:s.p.nombre,emision:em,total:s.monto,venc,sri:'autorizada',creado:t(s.crea)});
  await put('ofertas',oid,{cuenta:id,factura:fid,...of,pctAnt:P.ant,tasa:P.tasa,tarifa:P.tarifa,sem:s.p.sem,vence:t(s.crea+2),decision:'aceptada',creado:t(s.crea)});
  const hist=[{e:'revision',f:t(s.crea)}];if(s.estado!=='revision')hist.push({e:'desembolsada',f:t(s.crea+1)});if(s.estado==='porcobrar'||s.estado==='cobrada')hist.push({e:'porcobrar',f:t(s.crea+2)});if(s.estado==='cobrada')hist.push({e:'cobrada',f:t(s.venc)});
  const op={codigo:code4(n),cuenta:id,factura:fid,oferta:oid,clave:cl,numero:'001-002-'+sec,pagadorRuc:s.p.ruc,pagador:s.p.nombre,monto:of.monto,ant:of.ant,costo:of.costo,interes:of.interes,saldo:of.saldo,dias:of.dias,venc,banco:'Banco Pichincha',ult4:'4821',terminos:true,firmaId:'FE-DEMO-'+String(n).padStart(4,'0'),firmado:t(s.crea),contrato:{generado:t(s.crea),pdf:'contrato-'+code4(n)+'.pdf'},estado:s.estado,historial:hist,creado:t(s.crea)};
  if(SB){delete op.codigo;delete op.contrato.pdf}
  const cod=(await put('operaciones',opid,op)).codigo;
  if(s.estado!=='revision')await put('movimientos',newId(),{cuenta:id,texto:`Anticipo ${cod} · Banco Pichincha ••4821`,monto:of.ant,op:opid,fecha:t(s.crea+1)});
  if(s.estado==='cobrada'){await put('movimientos',newId(),{cuenta:id,texto:`Costo VOC ${cod}`,monto:-of.costo,op:opid,fecha:t(s.venc)});await put('movimientos',newId(),{cuenta:id,texto:`Saldo liquidado ${cod}`,monto:of.saldo,op:opid,fecha:t(s.venc)});await put('notificaciones',newId(),{cuenta:id,titulo:`Factura cobrada · ${cod}`,texto:`${nice(s.p.nombre)} pagó ${money(s.monto)}. Te transferimos ${money(of.saldo)}.`,leida:true,fecha:t(s.venc)})}
  if(s.estado==='porcobrar')await put('notificaciones',newId(),{cuenta:id,titulo:`Cesión notificada · ${cod}`,texto:`Avisamos a ${nice(s.p.nombre)} que debe pagar la factura a VOC el ${fd(venc)}.`,leida:false,fecha:t(s.crea+2)});
  if(s.estado==='revision')await put('notificaciones',newId(),{cuenta:id,titulo:`Operación ${cod} en revisión`,texto:`Recibimos el contrato firmado. Revisaremos y transferiremos ${money(of.ant)}.`,leida:false,fecha:t(s.crea)});
 }
 await put('auditoria',newId(),{cuenta:id,accion:'Cuenta de demostración creada',detalle:'Datos de ejemplo',fecha:now.toISOString()})}

/* ---------- movimiento ---------- */
const IND=new Map(); // última posición del indicador de cada grupo de pestañas
function placeInds(animate=true){$$('[data-ind]').forEach(box=>{
 if(!box.getClientRects().length)return;
 let p=box.querySelector(':scope>.pill');if(!p){p=document.createElement('i');p.className='pill';p.setAttribute('aria-hidden','true');box.prepend(p)}
 const k=box.dataset.ind;const on=box.querySelector(':scope>.on');
 if(!on){p.style.opacity='0';IND.delete(k);return}
 const b=box.getBoundingClientRect(),r=on.getBoundingClientRect();
 const g={x:r.left-b.left+box.scrollLeft-box.clientLeft,y:r.top-b.top+box.scrollTop-box.clientTop,w:r.width,h:r.height};
 const prev=IND.get(k);IND.set(k,g);
 const set=q=>{p.style.width=q.w+'px';p.style.height=q.h+'px';p.style.transform=`translate(${q.x}px,${q.y}px)`};
 p.style.opacity='1';
 if(animate&&prev&&!RM.matches&&(prev.x!==g.x||prev.y!==g.y||prev.w!==g.w||prev.h!==g.h)){p.style.transition='none';set(prev);p.getBoundingClientRect();p.style.transition='transform .25s var(--ease),width .25s var(--ease),height .25s var(--ease)';set(g)}
 else{p.style.transition='none';set(g)}
 if(on.offsetLeft<box.scrollLeft||on.offsetLeft+on.offsetWidth>box.scrollLeft+box.clientWidth)box.scrollTo({left:on.offsetLeft-16,behavior:RM.matches?'auto':'smooth'});
})}
function countUp(el){const to=Number(el.dataset.count)||0;if(RM.matches||to<=0)return;const t0=performance.now(),d=900;let done=false;el.textContent=money(0);
 const f=()=>{if(done||!el.isConnected)return;const p=Math.min(1,Math.max(0,(performance.now()-t0)/d));el.textContent=money(to*(1-Math.pow(1-p,4)));if(p<1)requestAnimationFrame(f);else done=true};requestAnimationFrame(f);
 setTimeout(()=>{done=true;if(el.isConnected)el.textContent=money(to)},d+300)} // garantiza la cifra final aunque la pestaña no pinte cuadros
function paintTop(){const t=$('.top');if(t)t.classList.toggle('scrolled',scrollY>4)}

/* ---------- navegación y render ---------- */
const VIEWS=['inicio','subir','oferta','firma','cobros','avisos','cuenta','panel'];
const hashView=()=>{const v=location.hash.replace(/^#\/?/,'');return VIEWS.includes(v)?v:null};
const safeView=v=>(v==='oferta'||v==='firma')&&!S.flow?'subir':(v||'inicio');
function go(v,opts={}){S.view=v;const h='#/'+v;if(location.hash!==h)history[opts.replace?'replaceState':'pushState'](null,'',h);render();scrollTo(0,0)}
function viewKey(){if(!S.cuenta)return `auth:${S.auth.tab}:${S.auth.step}`;const F=S.flow;
 if(S.view==='subir')return 'subir:'+(F?.stage||'pick');
 if(S.view==='firma')return 'firma:'+(F?.done?'done':F?.signing?'signing':'form');
 return S.view}
let lastKey=null,lastSel=null;
function render(){
 const key=viewKey();const changed=key!==lastKey;lastKey=key;ANIM=changed&&!RM.matches;
 if(!S.cuenta){root.innerHTML=authHTML()}
 else{const fresh=C.cuentas.find(c=>c.id===S.cuenta.id);if(fresh)S.cuenta=fresh;
  const V={inicio:vInicio,subir:vSubir,oferta:vOferta,firma:vFirma,cobros:vCobros,avisos:vAvisos,cuenta:vCuenta,panel:vPanel}[S.view]||vInicio;
  const y=scrollY;root.innerHTML=shell(V());if(!changed)scrollTo(0,y)}
 ANIM=false;
 if(changed)$('.page, .auth .in')?.classList.add('enter');
 placeInds(true);
 if(changed)$$('[data-count]',root).forEach(countUp);
 const det=$('#detail');if(det&&!changed&&S.sel!==lastSel)det.classList.add('enter');
 if(S.view==='cobros'||!S.cuenta)lastSel=S.sel;
 $$('.otp input',root).forEach(paintOtp);
 const af=$('[autofocus]',root);if(af&&document.activeElement!==af)af.focus({preventScroll:true});
 paintTop();paintThemeColor();
 const fi=$('#xmlfile');if(fi){fi.onchange=async()=>{const f=fi.files[0];if(f)takeFile(f.name,f.size,await f.text())};const d=$('#drop');d.ondragover=e=>{e.preventDefault();d.classList.add('over')};d.ondragleave=()=>d.classList.remove('over');d.ondrop=async e=>{e.preventDefault();d.classList.remove('over');const f=e.dataTransfer.files[0];if(f)takeFile(f.name,f.size,await f.text())}}
 const vd=$('#v-date');if(vd)vd.oninput=()=>{S.flow.venc=vd.value;const p=$('#plazo');if(p&&vd.value)p.textContent=days(today(),vd.value)+' días';$$('.chips button').forEach(b=>b.classList.toggle('on',vd.value===addDays(today(),Number(b.dataset.d))))}}
let rq=0;function liveRender(){if(!S.cuenta||rq)return;rq=requestAnimationFrame(()=>{rq=0;if(['inicio','cobros','avisos','cuenta','panel'].includes(S.view)&&!$('.ov')&&!document.activeElement?.matches('input,select'))render()})}

/* ---------- ventana del contrato ---------- */
let lastFocus=null;
function openModal(title,html){closeModal(true);lastFocus=document.activeElement;const ov=document.createElement('div');ov.className='ov';ov.innerHTML=`<div class="box" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><div class="bh"><span>${esc(title)}</span><button data-act="close" aria-label="Cerrar">${ic('x')}</button></div><div class="doc">${html}</div></div>`;document.body.append(ov);document.documentElement.style.overflow='hidden';ov.querySelector('.box').focus({preventScroll:true})}
function closeModal(now){const ov=$('.ov:not(.out)');if(!ov)return;document.documentElement.style.overflow='';if(now){ov.remove();return}ov.classList.add('out');setTimeout(()=>ov.remove(),RM.matches?150:200);lastFocus?.focus?.({preventScroll:true})}

/* ---------- eventos ---------- */
async function onClick(e){
 if(e.target.classList?.contains('ov')){closeModal();return}
 const g=e.target.closest('[data-go]');if(g){e.preventDefault();const v=g.dataset.go;
  if(v==='subir'&&S.flow?.stage==='offer'){go('oferta');return}
  if(v==='subir'&&S.flow?.stage==='sign'&&!S.flow.done&&!S.flow.signing){go('firma');return}
  if(v==='subir'&&!(S.flow&&['pick','review'].includes(S.flow.stage)))S.flow=null;
  if(v===S.view&&v!=='subir'){scrollTo({top:0,behavior:RM.matches?'auto':'smooth'});return}
  go(v);return}
 const a=e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act;
 if(act==='tab'){if(S.auth.tab===a.dataset.t)return;S.auth={tab:a.dataset.t,step:'form',err:'',data:null};render()}
 else if(act==='eye'){const i=a.parentElement.querySelector('input');const show=i.type==='password';i.type=show?'text':'password';a.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña')}
 else if(act==='demo'){busy(a,true);try{await ensureDemo();S.auth={tab:'login',step:'form',err:'',data:{ruc:DEMO.ruc,email:DEMO.email,pass:DEMO.pass}};render();toast('Datos de la cuenta de demostración listos. Pulsa Continuar.')}catch(err){busy(a,false);toast(SB?err.message:'No se pudo preparar la cuenta de demostración. Intenta otra vez.','warn',9000)}}
 else if(act==='resend'){const d=S.auth.data;sendCode('auth',d.cel?('celular ••'+d.cel.slice(-2)):'tu celular');S.auth.err='';render();toast('Enviamos un código nuevo.')}
 else if(act==='authback'){if(SB&&S.auth.step==='code'&&S.auth.data?.purpose==='login')SB.auth.signOut().catch(()=>{});S.auth={tab:S.auth.tab,step:'form',err:'',data:S.auth.data?{...S.auth.data,pass:''}:null};render()}
 else if(act==='logout')logout();
 else if(act==='sample'){const s=sampleXML();takeFile(s.name,s.xml.length,s.xml)}
 else if(act==='reset'){S.flow={stage:'pick'};render()}
 else if(act==='plazo'){S.flow.venc=addDays(today(),Number(a.dataset.d));S.flow.err='';render()}
 else if(act==='accept'){busy(a,true);await wait(450);const of=C.ofertas.find(o=>o.id===S.flow.oid);await put('ofertas',of.id,{...of,decision:'aceptada',decidido:new Date().toISOString()});await audit('Oferta aceptada',money(of.ant));S.flow={...S.flow,stage:'sign',terms:false,codeSent:false,err:''};go('firma')}
 else if(act==='reject'){const of=C.ofertas.find(o=>o.id===S.flow?.oid);if(of){await put('ofertas',of.id,{...of,decision:'rechazada',decidido:new Date().toISOString()});await audit('Oferta rechazada',money(of.ant))}S.flow=null;toast('Rechazaste la oferta. La factura queda libre para otra solicitud.');go('inicio')}
 else if(act==='recalc'){const fa=C.facturas.find(f=>f.id===S.flow.fid);const of=C.ofertas.find(o=>o.id===S.flow.oid);const n=calc(fa.total,fa.venc);await put('ofertas',of.id,{...of,...n,vence:new Date(Date.now()+P.vig*3600e3).toISOString(),creado:new Date().toISOString()});lastKey=null;render()}
 else if(act==='banco'){S.flow.banco=a.value}
 else if(act==='terms'){S.flow.terms=a.checked;render()}
 else if(act==='addbank'){S.flow.addBank=true;render()}
 else if(act==='addbankc'){S.addBankC=true;render()}
 else if(act==='signcode'){busy(a,true);await wait(450);sendCode('firma','celular ••'+S.cuenta.cel.slice(-2));S.flow.codeSent=true;S.flow.err='';render()}
 else if(act==='filter'){S.filter=a.dataset.f;render()}
 else if(act==='sel'){S.sel=S.sel===a.dataset.id?null:a.dataset.id;render();if(S.sel)$('#detail')?.scrollIntoView({behavior:RM.matches?'auto':'smooth',block:'nearest'})}
 else if(act==='open'){S.sel=a.dataset.id;S.filter='todas';lastSel=S.sel;go('cobros');$('#detail')?.scrollIntoView({block:'start'})}
 else if(act==='read'){const n=C.notificaciones.find(x=>x.id===a.dataset.id);if(n&&!n.leida){await put('notificaciones',n.id,{...n,leida:true});render()}}
 else if(act==='readall'){busy(a,true);for(const n of mine('notificaciones').filter(x=>!x.leida))await put('notificaciones',n.id,{...n,leida:true});render()}
 else if(act==='ptab'){S.ptab=a.dataset.t;render()}
 else if(act==='tema'){const t=a.dataset.t;if(t==='system')ldel('voc.tema');else lset('voc.tema',t);applyTheme();render()}
 else if(act==='wipe'){if(confirm('¿Borrar todas las cuentas, facturas y operaciones guardadas en este navegador? No se puede deshacer.'))wipe()}
 else if(act==='adv')await advance(a.dataset.id,a.dataset.to,a);
 else if(act==='contract'){const o=C.operaciones.find(x=>x.id===a.dataset.id);if(!o)return;const fa=C.facturas.find(f=>f.id===o.factura)||{numero:o.numero,clave:o.clave,emision:'',pagador:o.pagador,pagadorRuc:o.pagadorRuc,total:o.monto,venc:o.venc};const of=C.ofertas.find(f=>f.id===o.oferta)||{...o,pctAnt:P.ant,tasa:P.tasa,tarifa:P.tarifa};const cta=C.cuentas.find(c=>c.id===o.cuenta)||S.cuenta;
  openModal(o.contrato?.pdf||`contrato-${o.codigo}.pdf`,contratoHTML(cta,fa,of,{banco:o.banco,ult4:o.ult4},{id:o.firmaId,fecha:o.firmado}))}
 else if(act==='close')closeModal();
 else if(act==='resume'){const of=C.ofertas.find(o=>o.id===a.dataset.id);if(of){S.flow={stage:'offer',fid:of.factura,oid:of.id};go('oferta')}}
 else if(act==='xtoast')dismiss(a.closest('.toast'));
}
async function onSubmit(e){const f=e.target;const k=f.dataset.form;if(!k)return;e.preventDefault();const fd2=Object.fromEntries(new FormData(f));const btn=f.querySelector('[type=submit]');if(btn?.classList.contains('busy'))return;
 if(k==='login'){const ruc=(fd2.ruc||'').trim(),email=(fd2.email||'').trim().toLowerCase(),pass=fd2.pass||'';S.auth.data={ruc,email};
  if(Date.now()<S.lockUntil){S.auth.err='Demasiados intentos. Espera un minuto antes de volver a intentar.';return render()}
  if(!ruc||!email||!pass){S.auth.err='Completa el RUC, el correo y la contraseña.';return render()}
  busy(btn,true);
  if(SB){const r=await SB.auth.signInWithPassword({email,password:pass});
   if(r.error){if(/invalid/i.test(r.error.message)){S.tries++;if(S.tries>=5){S.lockUntil=Date.now()+60e3;S.tries=0}S.auth.err='El correo o la contraseña no son correctos.'}else S.auth.err=/confirm/i.test(r.error.message)?CONFIRM_MSG:cloudMsg(r.error);return render()}
   const e=await SB.from('empresas').select('*').eq('id',r.data.user.id).maybeSingle();
   if(e.error||!e.data||e.data.ruc!==ruc){await SB.auth.signOut();S.auth.err=e.error?cloudMsg(e.error):!e.data?'Esta cuenta no tiene una empresa registrada.':'El RUC no corresponde a esta cuenta.';return render()}
   const c=fromRow('cuentas',e.data);S.tries=0;S.auth={tab:'login',step:'code',err:'',data:{...c,purpose:'login'}};sendCode('auth','celular ••'+(c.cel||'').slice(-2));return render()}
  await wait(600);const c=C.cuentas.find(x=>x.ruc===ruc&&x.email===email);
  if(!c||(await hash(c.salt+pass))!==c.pass){S.tries++;if(S.tries>=5){S.lockUntil=Date.now()+60e3;S.tries=0}S.auth.err=c?'La contraseña no es correcta.':'No encontramos una cuenta con ese RUC y correo. ¿Quieres crear una?';return render()}
  S.tries=0;S.auth={tab:'login',step:'code',err:'',data:{...c,purpose:'login'}};sendCode('auth','celular ••'+c.cel.slice(-2));render()}
 else if(k==='registro'){const d={razon:(fd2.razon||'').trim(),ruc:(fd2.ruc||'').trim(),cel:(fd2.cel||'').trim(),email:(fd2.email||'').trim().toLowerCase(),banco:fd2.banco,cta:(fd2.cta||'').trim()};S.auth.data=d;
  const pw=fd2.pass||'';
  const er=!d.razon?'Escribe la razón social.':rucOk(d.ruc)||(!/^09\d{8}$/.test(d.cel)?'El celular tiene 10 dígitos y empieza con 09.':'')||(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)?'Revisa el correo electrónico.':'')||(pw.length<8||!/\d/.test(pw)||!/[a-zA-Z]/.test(pw)?'La contraseña necesita 8 caracteres o más, con letras y números.':'')||(pw!==fd2.pass2?'Las contraseñas no coinciden.':'')||(!/^\d{6,14}$/.test(d.cta)?'El número de cuenta tiene entre 6 y 14 dígitos.':'')||(!fd2.lopdp?'Debes aceptar los términos y el tratamiento de datos para continuar.':'')||(!SB&&C.cuentas.some(x=>x.ruc===d.ruc&&x.email===d.email)?'Ya existe una cuenta con ese RUC y correo. Inicia sesión.':'');
  if(er){S.auth.err=er;render();$('.auth .alert')?.scrollIntoView({block:'center',behavior:RM.matches?'auto':'smooth'});return}
  busy(btn,true);await wait(600);
  // En la nube la contraseña solo vive en memoria hasta crear el usuario en Supabase Auth, que guarda su hash.
  if(SB)S.auth={tab:'registro',step:'code',err:'',data:{...d,pass:pw,purpose:'registro'}};
  else{const salt=newId();S.auth={tab:'registro',step:'code',err:'',data:{...d,salt,pass:await hash(salt+pw),purpose:'registro'}}}
  sendCode('auth','celular ••'+d.cel.slice(-2));render()}
 else if(k==='code'){const er=checkCode('auth',fd2.code);if(er){S.auth.err=er;return render()}busy(btn,true);const d=S.auth.data;let c;
  try{
   if(d.purpose==='registro'){let id=newId();
    if(SB){const r=await SB.auth.signUp({email:d.email,password:d.pass});
     if(r.error||!r.data.session){const msg=r.error?(/already|registered|exists/i.test(r.error.message)?'Ya existe una cuenta con ese correo. Inicia sesión.':cloudMsg(r.error)):CONFIRM_MSG;S.auth={tab:'registro',step:'form',err:msg,data:{...d,pass:''}};return render()}
     id=r.data.user.id}
    const nc={razon:d.razon.toUpperCase(),ruc:d.ruc,email:d.email,cel:d.cel,cupo:50000,demo:false,creado:new Date().toISOString()};if(!SB){nc.salt=d.salt;nc.pass=d.pass}
    c=await put('cuentas',id,nc);S.cuenta=c;
    await put('bancos',newId(),{cuenta:id,banco:d.banco,tipo:'Corriente',ult4:d.cta.slice(-4),creado:new Date().toISOString()});await notify(id,'Bienvenido a VOC',`Tu cupo aprobado es ${money(50000)}. Sube tu primera factura para recibir una oferta.`);await audit('Registro de empresa',d.ruc)}
   else{if(SB)await cloudLoad();c=C.cuentas.find(x=>x.id===d.id);if(!c)throw new Error('No encontramos la empresa de esta cuenta.');S.cuenta=c;await audit('Inicio de sesión','Código verificado')}
   if(SB){if(d.purpose==='registro')await cloudLoad();S.cuenta=C.cuentas.find(x=>x.id===S.cuenta.id)||S.cuenta;S.equipo=await isStaff();cloudLive()}
  }
  catch(err){busy(btn,false);S.auth.err=SB?err.message:'No pudimos guardar tus datos. Intenta de nuevo.';return render()}
  saveSession();S.flow=null;S.auth={tab:'login',step:'form',err:'',data:null};await wait(250);go(safeView(hashView()),{replace:true})}
 else if(k==='venc'){const v=fd2.venc;const pl=v?days(today(),v):0;if(!v||pl<10||pl>120){S.flow.err='El plazo debe estar entre 10 y 120 días desde hoy.';return render()}S.flow.venc=v;S.flow.err='';runCheck()}
 else if(k==='sign'){const er=checkCode('firma',fd2.code);if(er){S.flow.err=er;return render()}S.flow.err='';S.flow.codeSent=false;doSign().catch(err=>{toast(err.message,'warn',8000);render()})}
 else if(k==='bank'){const num=(fd2.num||'').trim();if(!/^\d{6,14}$/.test(num)){toast('El número de cuenta tiene entre 6 y 14 dígitos.','warn');return}busy(btn,true);const id=newId();await put('bancos',id,{cuenta:S.cuenta.id,banco:fd2.banco,tipo:fd2.tipo||'Corriente',ult4:num.slice(-4),creado:new Date().toISOString()});await audit('Cuenta bancaria agregada',fd2.banco+' ••'+num.slice(-4));if(S.flow&&S.view==='firma'){S.flow.addBank=false;S.flow.banco=id}S.addBankC=false;render()}
}
// Si una escritura en la base falla, se avisa y la pantalla vuelve a un estado coherente.
const safe=fn=>async e=>{try{await fn(e)}catch(err){console.error(err);toast(err.message||'Algo salió mal. Intenta de nuevo.','warn',8000);render()}};
function onInput(e){const i=e.target;if(!i.matches?.('.otp input'))return;const v=i.value.replace(/\D/g,'').slice(0,6);if(v!==i.value)i.value=v;i.closest('.otp').classList.remove('shake');paintOtp(i);if(v.length===6)i.form?.requestSubmit()}

/* ---------- arranque ---------- */
function boot(){
 root=$('#root');
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 document.addEventListener('click',safe(onClick));
 document.addEventListener('submit',safe(onSubmit));
 document.addEventListener('input',onInput);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.ov'))closeModal();if(e.key==='Enter'&&e.target.matches('tr[data-act]'))e.target.click()});
 document.addEventListener('pointermove',e=>{if(!FINE.matches)return;const g=e.target.closest?.('.glow');if(!g)return;const r=g.getBoundingClientRect();g.style.setProperty('--gx',(e.clientX-r.left)+'px');g.style.setProperty('--gy',(e.clientY-r.top)+'px')},{passive:true});
 addEventListener('scroll',paintTop,{passive:true});
 let rz=0;addEventListener('resize',()=>{cancelAnimationFrame(rz);rz=requestAnimationFrame(()=>{placeInds(false);paintThemeColor()})});
 addEventListener('popstate',()=>{if(!S.cuenta)return;const v=safeView(hashView());if(v!==S.view){closeModal(true);S.view=v;render();scrollTo(0,0)}});
 addEventListener('storage',e=>{if(!SB&&e.key&&e.key.startsWith('voc.')&&e.key!=='voc.tema'){loadLocal();liveRender()}});
 matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',paintThemeColor);
 document.fonts?.ready.then(()=>placeInds(false));
 // etiquetas de columna para las tablas que se apilan como tarjetas en el móvil
 new MutationObserver(()=>{for(const c of $$('.stack td:not([data-l])')){let i=0,p=c;while((p=p.previousElementSibling))i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(root,{childList:true,subtree:true});
 applyTheme();
 start().catch(e=>{console.error(e);toast(e.message||'No se pudo iniciar la app.','warn',9000)}).finally(()=>{
  if(S.cuenta){S.view=safeView(hashView());history.replaceState(null,'','#/'+S.view)}
  render();const b=$('#boot');if(b){b.style.opacity='0';setTimeout(()=>b.remove(),400)}})
}
const SUPABASE_CDN='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
function loadScript(src,ms=10000){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=res;s.onerror=()=>rej(new Error('load'));document.head.append(s);setTimeout(()=>rej(new Error('timeout')),ms)})}
async function start(){
 const cfg=window.VOC_CONFIG||{};const url=(cfg.supabaseUrl||'').trim(),key=(cfg.supabaseKey||cfg.supabaseAnonKey||'').trim();
 if(url&&key){
  try{if(!window.supabase?.createClient)await loadScript('js/vendor/supabase.min.js').catch(()=>loadScript(SUPABASE_CDN));
   SB=window.supabase.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'voc.supabase'}})}
  catch(e){SB=null;toast('No se pudo cargar Supabase. La app funciona en modo local: los datos quedan solo en este navegador.','warn',9000)}}
 if(!SB){loadLocal();const s=readSession();if(s){const c=C.cuentas.find(x=>x.id===s.cuenta);if(c)S.cuenta=c}return}
 // La sesión de Supabase solo vale si también se completó el código de verificación (voc.sesion).
 const s=readSession();const {data}=await SB.auth.getSession();const ses=data?.session;
 if(ses&&s&&s.cuenta===ses.user.id){
  try{await cloudLoad();S.cuenta=C.cuentas.find(x=>x.id===s.cuenta)||null;if(S.cuenta){S.equipo=await isStaff();cloudLive()}}
  catch(e){toast(e.message,'warn',9000)}}
 if(!S.cuenta&&ses){ldel('voc.sesion');await SB.auth.signOut().catch(()=>{})}
 SB.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&S.cuenta){ldel('voc.sesion');cloudStop();clearCache();S.cuenta=null;S.equipo=false;S.flow=null;history.replaceState(null,'',location.pathname+location.search);render();toast('Tu sesión terminó. Vuelve a entrar.','warn')}})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
