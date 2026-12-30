/* Visitor statistics: records visits and which listings are opened.
   Anonymous: no names, emails, cookies or IP addresses. A random number that lasts until
   the tab closes ties one visit together. Nothing is recorded until statsUrl is set in
   site-config.js, or if the visitor's browser sends a "do not track" signal. */
(function(){
'use strict';
var C=window.MARYOTT_CONFIG||{},memory={};
function get(k){try{return sessionStorage.getItem(k)}catch(e){return memory[k]||null}}
function put(k,v){memory[k]=v;try{sessionStorage.setItem(k,v)}catch(e){}}
function off(){try{if(localStorage.getItem('mlex_own_device'))return true}catch(e){}
 return navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'}
function source(){try{var h=new URL(document.referrer).hostname.replace(/^www\./,'');return h&&h!==location.hostname?h:''}catch(e){return ''}}
/* type: visit, view, save, inquiry, message or signup. listing: the listing id, if any */
function track(type,listing){
 if(!C.statsUrl&&!C.statsSink||!C.statsSink&&off())return;
 var visit=get('mlex_visit');
 if(!visit){visit=Math.random().toString(36).slice(2,12);put('mlex_visit',visit);put('mlex_source',source())}
 if(type==='visit'||type==='view'){ /* once per visit, so refreshing does not inflate the count */
  var k='mlex_'+type+'_'+(listing||'');if(get(k))return;put(k,'1')}
 var e={type:type,listing:listing?String(listing):'',visit:visit,source:get('mlex_source')||'',lang:document.documentElement.lang==='es'?'es':'en'};
 if(C.statsSink){C.statsSink(e);return}
 fetch(C.statsUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(e),keepalive:true}).catch(function(){})}
window.MaryottStats={track:track};
})();
