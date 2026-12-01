/* Laboratorio de actor, CineIA Studio. Prototipo.
   Captura de rostro con MediaPipe Face Landmarker (en el navegador), tomas por línea,
   repetir segmento, comparar y exportar. Sin servidor. */
(function(){
'use strict';
var CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
var MODELO='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
var $=function(i){return document.getElementById(i)};
var S={detector:null,stream:null,fuente:null,lineas:[],sel:0,tomas:[],grab:null,elegidas:{},nextId:1};

function est(t){$('estado').textContent=t||''}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* ---------- detector ---------- */
function cargarDetector(){
  if(S.detector) return Promise.resolve(S.detector);
  if(window.LAB_DETECTOR_PRUEBA){S.detector=window.LAB_DETECTOR_PRUEBA;return Promise.resolve(S.detector)}
  $('cargaModelo').textContent='Cargando el modelo de rostro (unos 4 MB, una sola vez)...';
  return import(CDN+'/vision_bundle.mjs').then(function(m){
    return m.FilesetResolver.forVisionTasks(CDN+'/wasm').then(function(v){
      return m.FaceLandmarker.createFromOptions(v,{
        baseOptions:{modelAssetPath:MODELO,delegate:'GPU'},
        runningMode:'VIDEO',numFaces:1,
        outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true});
    });
  }).then(function(d){
    S.detector={detectar:function(v,t){return d.detectForVideo(v,t)}};
    $('cargaModelo').textContent='Modelo listo.';
    return S.detector;
  }).catch(function(e){
    $('cargaModelo').textContent='';
    throw new Error('No se pudo cargar MediaPipe desde internet ('+(e&&e.message||e)+'). Revise la conexión y vuelva a intentar.');
  });
}

/* ---------- cámara y clip ---------- */
function encenderCamara(){
  est('Pidiendo permiso de cámara...');
  return navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:'user'},audio:false}).then(function(s){
    S.stream=s;var v=$('video');v.srcObject=s;v.classList.add('espejo');$('malla').classList.add('espejo');
    return v.play();
  }).then(function(){S.fuente='camara';return cargarDetector()}).then(function(){
    $('bGrabar').disabled=false;$('bCam').textContent='Cámara encendida';est('Cámara lista. Elija una línea y grabe una toma.');vivo();
  }).catch(function(e){est('No se pudo usar la cámara: '+(e.message||e)+'. Puede cargar un clip de video en su lugar.')});
}
function cargarClip(f){
  if(!f) return;
  if(S.stream){S.stream.getTracks().forEach(function(t){t.stop()});S.stream=null}
  var v=$('video');v.srcObject=null;v.src=URL.createObjectURL(f);v.muted=true;v.controls=false;
  v.classList.remove('espejo');$('malla').classList.remove('espejo');
  v.onloadedmetadata=function(){
    S.fuente='clip';est('Clip cargado ('+v.duration.toFixed(1)+' s). Use «Grabar» para extraer su gesto como imitación.');
    $('bGrabar').disabled=false;
    cargarDetector().catch(function(e){est(e.message);$('bGrabar').disabled=true});
  };
}

/* ---------- vista en vivo ---------- */
var vivoOn=false;
function vivo(){
  if(vivoOn) return;vivoOn=true;
  var v=$('video'),c=$('malla'),g=c.getContext('2d');
  (function paso(){
    if(!S.detector||S.grab||v.paused||v.readyState<2){requestAnimationFrame(paso);return}
    try{pintar(g,c,v,S.detector.detectar(v,performance.now()))}catch(e){}
    requestAnimationFrame(paso);
  })();
}
function pintar(g,c,v,r){
  c.width=v.videoWidth||640;c.height=v.videoHeight||480;g.clearRect(0,0,c.width,c.height);
  if(!r||!r.faceLandmarks||!r.faceLandmarks[0]) return;
  g.fillStyle='rgba(242,217,138,.8)';
  r.faceLandmarks[0].forEach(function(p,i){if(i%4===0)g.fillRect(p.x*c.width-1,p.y*c.height-1,2,2)});
}

/* ---------- captura de una toma ---------- */
function extraer(r){
  var bs={};
  if(r&&r.faceBlendshapes&&r.faceBlendshapes[0]) r.faceBlendshapes[0].categories.forEach(function(k){bs[k.categoryName]=Math.round(k.score*10000)/10000});
  var m=(r&&r.facialTransformationMatrixes&&r.facialTransformationMatrixes[0])?Array.prototype.slice.call(r.facialTransformationMatrixes[0].data||r.facialTransformationMatrixes[0]).map(function(x){return Math.round(x*1e5)/1e5}):null;
  return {bs:bs,m:m,cara:!!(r&&r.faceLandmarks&&r.faceLandmarks[0])};
}
function grabar(opciones){
  opciones=opciones||{};
  var v=$('video'),c=$('malla'),g=c.getContext('2d');
  if(!S.detector||!S.fuente) return;
  var frames=[],t0=null,perdidos=0,total=0,fin=false;
  var clip=S.fuente==='clip';
  var limite=opciones.duracion||0;
  S.grab={parar:function(){fin=true}};
  $('bGrabar').disabled=true;$('bSeg').disabled=true;$('bParar').disabled=false;
  est(clip?'Extrayendo el gesto del clip...':'Grabando. Diga la línea con naturalidad.');
  if(clip){v.currentTime=0;v.play()}
  function cerrar(){
    S.grab=null;$('bParar').disabled=true;$('bGrabar').disabled=false;
    if(clip)v.pause();
    var dur=frames.length?frames[frames.length-1].t:0;
    var res={frames:frames,duracion:dur,perdidos:perdidos,total:total};
    if(opciones.alTerminar) opciones.alTerminar(res);
    $('bSeg').disabled=!S.tomas.length;
  }
  function paso(){
    if(fin||(clip&&v.ended)){cerrar();return}
    if(v.readyState<2){requestAnimationFrame(paso);return}
    var ahora=performance.now();
    var tVideo=clip?v.currentTime:null;
    if(t0===null)t0=ahora;
    var t=clip?tVideo:(ahora-t0)/1000;
    if(limite&&t>=limite){fin=true;cerrar();return}
    var r;try{r=S.detector.detectar(v,ahora)}catch(e){r=null}
    var x=extraer(r);total++;
    if(!x.cara)perdidos++;
    frames.push({t:Math.round(t*1000)/1000,cara:x.cara,bs:x.bs,m:x.m});
    pintar(g,c,v,r);
    if(clip&&'requestVideoFrameCallback' in v) v.requestVideoFrameCallback(paso); else requestAnimationFrame(paso);
  }
  if(clip&&'requestVideoFrameCallback' in v) v.requestVideoFrameCallback(paso); else requestAnimationFrame(paso);
}

/* ---------- líneas ---------- */
function leerLineas(){
  S.lineas=$('texto').value.split(/\n+/).map(function(s){return s.trim()}).filter(Boolean);
  if(!S.lineas.length)S.lineas=['(sin texto)'];
  if(S.sel>=S.lineas.length)S.sel=0;
  pintarLineas();
}
function pintarLineas(){
  $('lineas').innerHTML=S.lineas.map(function(l,i){
    var n=S.tomas.filter(function(t){return t.linea===i}).length;
    return '<div class="linea'+(i===S.sel?' sel':'')+'" data-i="'+i+'" tabindex="0" role="button"><strong>'+(i+1)+'</strong><span>'+esc(l)+'</span><small class="aviso">'+n+' toma'+(n===1?'':'s')+'</small></div>';
  }).join('');
  Array.prototype.forEach.call($('lineas').querySelectorAll('.linea'),function(d){
    function a(){S.sel=+d.getAttribute('data-i');pintarLineas();pintarTomas()}
    d.onclick=a;d.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();a()}};
  });
}

/* ---------- tomas ---------- */
function nuevaToma(linea,res){
  var t={id:S.nextId++,linea:linea,texto:S.lineas[linea]||'',fuente:S.fuente,duracion:res.duracion,
    fps:res.duracion?Math.round(res.frames.length/res.duracion*10)/10:0,perdidos:res.perdidos,frames:res.frames,fecha:new Date().toISOString()};
  S.tomas.push(t);
  var previas=S.tomas.filter(function(x){return x.linea===linea&&x.id!==t.id});
  if(!previas.length)S.elegidas[linea]=t.id;
  pintarLineas();pintarTomas();llenarComparar();botones();
  est('Toma '+t.id+' guardada: '+t.duracion.toFixed(1)+' s, '+t.frames.length+' cuadros'+(t.perdidos?', '+t.perdidos+' sin rostro':'')+'.');
}
function pintarTomas(){
  var l=S.tomas.filter(function(t){return t.linea===S.sel});
  $('tomas').innerHTML=l.length?l.map(function(t){
    var el=S.elegidas[S.sel]===t.id;
    return '<div class="toma'+(el?' elegida':'')+'">Toma '+t.id+' · '+t.duracion.toFixed(1)+' s · '+(t.fuente==='clip'?'imitación de clip':'cámara')+
      ' <button data-e="'+t.id+'"'+(el?' disabled':'')+'>'+(el?'Elegida':'Elegir')+'</button> <button data-b="'+t.id+'" class="rojo">Quitar</button></div>';
  }).join(''):'<p class="aviso">Aún no hay tomas de esta línea.</p>';
  Array.prototype.forEach.call($('tomas').querySelectorAll('[data-e]'),function(b){b.onclick=function(){S.elegidas[S.sel]=+b.getAttribute('data-e');pintarTomas();botones()}});
  Array.prototype.forEach.call($('tomas').querySelectorAll('[data-b]'),function(b){b.onclick=function(){
    var id=+b.getAttribute('data-b');S.tomas=S.tomas.filter(function(t){return t.id!==id});
    if(S.elegidas[S.sel]===id){var o=S.tomas.filter(function(t){return t.linea===S.sel})[0];if(o)S.elegidas[S.sel]=o.id;else delete S.elegidas[S.sel]}
    pintarLineas();pintarTomas();llenarComparar();botones();}});
}
function tomaElegida(){var id=S.elegidas[S.sel];return S.tomas.filter(function(t){return t.id===id})[0]}
function botones(){
  var h=!!tomaElegida();
  $('bExpToma').disabled=!h;$('bExpCsv').disabled=!h;$('bExpTodo').disabled=!Object.keys(S.elegidas).length;
  $('bSeg').disabled=!h||!S.detector||!S.fuente||!!S.grab;
}

/* repetir un segmento: graba un trozo nuevo y lo injerta en la toma elegida */
function rehacerSegmento(){
  var t=tomaElegida();if(!t)return;
  var a=parseFloat($('segA').value)||0,b=parseFloat($('segB').value)||0;
  if(b<=a){est('El final del segmento debe ser mayor que el inicio.');return}
  grabar({duracion:b-a,alTerminar:function(res){
    var nuevos=res.frames.map(function(f){return {t:Math.round((f.t+a)*1000)/1000,cara:f.cara,bs:f.bs,m:f.m}});
    var fuera=t.frames.filter(function(f){return f.t<a||f.t>b});
    t.frames=fuera.concat(nuevos).sort(function(p,q){return p.t-q.t});
    t.duracion=t.frames.length?t.frames[t.frames.length-1].t:0;
    t.rehechos=(t.rehechos||[]).concat([{desde:a,hasta:b}]);
    pintarTomas();llenarComparar();botones();
    est('Segmento de '+a+' a '+b+' s rehecho en la toma '+t.id+'.');
  }});
}

/* ---------- comparar ---------- */
function llenarComparar(){
  var o=S.tomas.map(function(t){return '<option value="'+t.id+'">Toma '+t.id+' (línea '+(t.linea+1)+')</option>'}).join('');
  var a=$('cmpA').value,b=$('cmpB').value;
  $('cmpA').innerHTML=o;$('cmpB').innerHTML=o;
  if(a)$('cmpA').value=a;
  if(b&&b!==$('cmpA').value)$('cmpB').value=b;else if(S.tomas.length>1){var o2=S.tomas.filter(function(t){return String(t.id)!==$('cmpA').value})[0];$('cmpB').value=o2.id}
  var nombres={};S.tomas.forEach(function(t){t.frames.forEach(function(f){Object.keys(f.bs).forEach(function(k){nombres[k]=1})})});
  var g=$('cmpGesto').value;
  $('cmpGesto').innerHTML=Object.keys(nombres).filter(function(k){return k!=='_neutral'}).sort().map(function(k){return '<option>'+k+'</option>'}).join('');
  if(g&&nombres[g])$('cmpGesto').value=g;else if(nombres.jawOpen)$('cmpGesto').value='jawOpen';
  graficar();
}
function porId(id){return S.tomas.filter(function(t){return t.id===+id})[0]}
function graficar(){
  var cv=$('grafica'),g=cv.getContext('2d'),W=cv.width,H=cv.height;
  g.clearRect(0,0,W,H);g.fillStyle='#0f1420';g.fillRect(0,0,W,H);
  var A=porId($('cmpA').value),B=porId($('cmpB').value),k=$('cmpGesto').value;
  if(!A||!B||!k){$('cmpTxt').textContent=S.tomas.length<2?'Grabe al menos dos tomas para compararlas.':'';return}
  var dur=Math.max(A.duracion,B.duracion)||1;
  function curva(T,col){
    g.strokeStyle=col;g.lineWidth=2;g.beginPath();var p=false;
    T.frames.forEach(function(f){var x=f.t/dur*(W-20)+10,y=H-10-((f.bs[k]||0)*(H-20));if(!p){g.moveTo(x,y);p=true}else g.lineTo(x,y)});
    g.stroke();
  }
  curva(A,'#f2d98a');curva(B,'#6fb7ff');
  var mA=media(A,k),mB=media(B,k),pA=pico(A,k),pB=pico(B,k);
  $('cmpTxt').textContent='Amarillo: toma '+A.id+' (media '+mA.toFixed(2)+', pico '+pA.toFixed(2)+'). Azul: toma '+B.id+' (media '+mB.toFixed(2)+', pico '+pB.toFixed(2)+'). Duración '+A.duracion.toFixed(1)+' s contra '+B.duracion.toFixed(1)+' s.';
}
function media(T,k){var s=0,n=0;T.frames.forEach(function(f){if(f.cara){s+=f.bs[k]||0;n++}});return n?s/n:0}
function pico(T,k){var m=0;T.frames.forEach(function(f){m=Math.max(m,f.bs[k]||0)});return m}

/* ---------- exportar ---------- */
function paquete(T){
  return {formato:'cineia-gesto-v1',origen:'MediaPipe Face Landmarker (52 blendshapes ARKit + matriz de cabeza)',
    linea:T.linea+1,texto:T.texto,fuente:T.fuente,duracion_s:T.duracion,cuadros_por_segundo:T.fps,
    cuadros_sin_rostro:T.perdidos,segmentos_rehechos:T.rehechos||[],
    nota_blender:'Cada cuadro trae t en segundos, bs con valores 0 a 1 por clave de forma y m con la matriz 4x4 de la cabeza (orden por columnas).',
    frames:T.frames};
}
function bajar(nombre,txt,tipo){
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:tipo||'application/json'}));
  a.download=nombre;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);
}
function expToma(){var t=tomaElegida();if(t)bajar('gesto-linea'+(t.linea+1)+'-toma'+t.id+'.json',JSON.stringify(paquete(t)))}
function expTodo(){
  var l=Object.keys(S.elegidas).sort(function(a,b){return a-b}).map(function(i){return paquete(porId(S.elegidas[i]))});
  bajar('gestos-elegidos.json',JSON.stringify({formato:'cineia-gestos-v1',tomas:l}));
}
function expCsv(){
  var t=tomaElegida();if(!t)return;
  var nombres={};t.frames.forEach(function(f){Object.keys(f.bs).forEach(function(k){nombres[k]=1})});
  var cols=Object.keys(nombres).sort();
  var filas=['t,'+cols.join(',')].concat(t.frames.map(function(f){return f.t+','+cols.map(function(k){return f.bs[k]===undefined?'':f.bs[k]}).join(',')}));
  bajar('gesto-linea'+(t.linea+1)+'-toma'+t.id+'.csv',filas.join('\n'),'text/csv');
}

/* ---------- eventos ---------- */
$('bCam').onclick=encenderCamara;
$('bClipBtn').onclick=function(){$('fClip').click()};
$('fClip').onchange=function(){cargarClip(this.files[0])};
$('texto').oninput=leerLineas;
$('bGrabar').onclick=function(){var l=S.sel;grabar({alTerminar:function(res){nuevaToma(l,res)}})};
$('bParar').onclick=function(){if(S.grab)S.grab.parar()};
$('bSeg').onclick=rehacerSegmento;
['cmpA','cmpB','cmpGesto'].forEach(function(i){$(i).onchange=graficar});
$('bExpToma').onclick=expToma;$('bExpTodo').onclick=expTodo;$('bExpCsv').onclick=expCsv;
leerLineas();pintarTomas();llenarComparar();
window.LAB={S:S,nuevaToma:nuevaToma,leerLineas:leerLineas,grabar:grabar,paquete:paquete};
})();
