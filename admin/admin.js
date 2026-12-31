(function(){
'use strict';
var main=document.getElementById('main'),topbar=document.getElementById('top'),listings=[];
/* Text is always added as text, never as HTML */
function el(tag,props){var e=document.createElement(tag);for(var k in props||{}){if(k==='text')e.textContent=props[k];else if(k==='class')e.className=props[k];else if(k.slice(0,2)==='on')e[k]=props[k];else if(props[k]!=null&&props[k]!==false)e.setAttribute(k,props[k]===true?'':props[k])}
 for(var i=2;i<arguments.length;i++)if(arguments[i]!=null)e.append(arguments[i]);return e}
function api(action,data){return fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({action:action},data))}).then(function(r){return r.json().catch(function(){return {}}).then(function(d){
 if(r.ok)return d;if(r.status===401&&action!=='login')login(d.error);throw new Error(d.error||(r.status===413?'That photo is too large.':'Something went wrong. Please try again.'))})},function(){throw new Error('No connection. Please try again.')})}
function run(btn,st,p,ok){btn.disabled=true;st.className='status';st.textContent='Working…';p.then(function(d){st.textContent='';ok(d)}).catch(function(e){st.className='status bad';st.textContent=e.message}).then(function(){btn.disabled=false})}
function money(n){return '$'+(Number(n)||0).toLocaleString('en-US')}
function pass(label,name,auto){return el('label',{},label,el('input',{type:'password',name:name,autocomplete:auto,required:true,minlength:auto==='new-password'?12:null}))}
function user(){return el('input',{type:'text',name:'username',autocomplete:'username',value:'Maryott',hidden:true})}

function login(msg){topbar.hidden=true;var st=el('p',{class:'status bad',role:'status',text:msg||''}),b=el('button',{class:'btn main',text:'Sign in'});
 var f=el('form',{class:'box small'},el('h1',{text:'Sign in'}),user(),pass('Password','password','current-password'),el('div',{class:'acts'},b),st);
 f.onsubmit=function(e){e.preventDefault();run(b,st,api('login',{password:f.elements.password.value}),function(){show('Listings')})};
 main.replaceChildren(f);f.elements.password.focus()}
function setup(code){topbar.hidden=true;var st=el('p',{class:'status',role:'status'}),b=el('button',{class:'btn main',text:'Save password'});
 var f=el('form',{class:'box small'},el('h1',{text:'Choose your password'}),el('p',{class:'hint',text:'At least 12 characters. A few words together work well. Use one you do not use anywhere else.'}),user(),pass('New password','password','new-password'),pass('Type it again','again','new-password'),el('div',{class:'acts'},b),st);
 f.onsubmit=function(e){e.preventDefault();if(f.elements.password.value!==f.elements.again.value){st.className='status bad';st.textContent='The two passwords do not match.';return}
  run(b,st,api('setup',{code:code,password:f.elements.password.value}),function(){history.replaceState(null,'','/admin');show('Listings')})};
 main.replaceChildren(f)}

function show(tab){topbar.hidden=false;var nav=el('nav',{'aria-label':'Admin'}),body=el('div',{},el('p',{text:'Loading…'}));
 ['Listings','Visitors','Account'].forEach(function(t){nav.append(el('button',{type:'button',text:t,'aria-current':t===tab?'page':null,onclick:function(){show(t)}}))});
 main.replaceChildren(nav,body);scrollTo(0,0);
 var bad=function(e){body.replaceChildren(el('p',{class:'bad',text:e.message}))};
 if(tab==='Listings')api('list').then(function(d){listings=d.listings;list(body)}).catch(bad);
 else if(tab==='Visitors')Promise.all([api('stats'),api('list')]).then(function(r){listings=r[1].listings;visitors(body,r[0])}).catch(bad);
 else account(body)}

function list(body){body.replaceChildren(el('div',{class:'row'},el('h1',{text:'Listings'}),el('button',{class:'btn main',type:'button',text:'Add listing',onclick:function(){edit(body,null)}})));
 listings.forEach(function(l){var live=l.status==='live',st=el('p',{class:'status',role:'status'});
  var hide=el('button',{class:'btn',type:'button',text:live?'Hide':'Show on site',onclick:function(){run(hide,st,api('show',{id:l.id,live:!live}),function(d){listings=d.listings;list(body)})}});
  var del=el('button',{class:'btn red',type:'button',text:'Delete',onclick:function(){if(confirm('Delete "'+l.title+'"? This cannot be undone. To take it off the site for now, choose Hide instead.'))run(del,st,api('remove',{id:l.id}),function(d){listings=d.listings;list(body)})}});
  body.append(el('article',{class:'box item'},l.photo?el('img',{src:/^(\/|https:)/.test(l.photo)?l.photo:'/'+l.photo,alt:'',loading:'lazy'}):el('span'),
   el('div',{},el('span',{class:'tag'+(live?'':' off'),text:live?'Live':'Hidden'}),el('h2',{text:l.title}),el('p',{text:money(l.price)+' · '+l.city+' · '+l.category}),el('div',{class:'acts'},el('button',{class:'btn',type:'button',text:'Edit',onclick:function(){edit(body,l)}}),hide,del),st)))});
 if(!listings.length)body.append(el('p',{text:'No listings yet.'}))}

/* Shrinks the photo in the browser, which also drops the location a phone stores in it */
function shrink(file){return new Promise(function(ok,no){var u=URL.createObjectURL(file),i=new Image();i.onload=function(){var s=Math.min(1,1600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.85))};i.onerror=function(){URL.revokeObjectURL(u);no(new Error('That photo could not be opened. Try a JPG or PNG.'))};i.src=u})}
var FACTS={Property:['Units','Beds','Baths','Sq ft','Condition'],Business:['Annual revenue','Annual cash flow','Year established','Equipment and assets included']};
function edit(body,l){var isNew=!l;l=l||{kind:'Property',facts:{}};
 function input(label,name,val,o){return el('label',{},label,el(o&&o.area?'textarea':'input',Object.assign({name:name,value:o&&o.area?null:val,text:o&&o.area?val||'':undefined},o&&o.attrs)))}
 var kind=el('select',{name:'kind'},el('option',{value:'Property',text:'Property'}),el('option',{value:'Business',text:'Business for sale'}));kind.value=l.kind;
 var facts=el('div',{class:'two'}),st=el('p',{class:'status',role:'status'}),b=el('button',{class:'btn main',text:isNew?'Post listing':'Save changes'});
 function drawFacts(){facts.replaceChildren();FACTS[kind.value].forEach(function(k){facts.append(el('label',{},k+' (optional)',el('input',{'data-fact':k,value:(l.facts||{})[k]||''})))})}
 kind.onchange=drawFacts;drawFacts();
 var f=el('form',{class:'box'},el('div',{class:'two'},el('label',{},'Listing type',kind),input('Asking price ($)','price',l.price,{attrs:{type:'number',min:0,step:'any',required:true}})),
  input('Headline','title',l.title,{attrs:{required:true,maxlength:200}}),el('div',{class:'two'},input('Property type or industry','category',l.category,{attrs:{required:true,maxlength:100}}),input('City','city',l.city,{attrs:{required:true,maxlength:100}})),facts,
  input('Description','details',l.details,{area:true,attrs:{required:true,maxlength:10000}}),el('p',{class:'hint',text:'Everything here is public. Leave out street addresses.'}),
  el('label',{},isNew?'Cover photo':'New cover photo (leave empty to keep the current one)',el('input',{type:'file',name:'photo',accept:'image/*',required:isNew})),
  isNew?null:el('p',{class:'hint',text:'If you change the headline, type or description, the Spanish site shows that part in English.'}),
  el('div',{class:'acts'},b,el('button',{class:'btn',type:'button',text:'Cancel',onclick:function(){list(body)}})),st);
 f.onsubmit=function(e){e.preventDefault();var d={id:l.id,facts:{}},file=f.elements.photo.files[0];['kind','price','title','category','city','details'].forEach(function(k){d[k]=f.elements[k].value});
  [].forEach.call(facts.querySelectorAll('input'),function(i){d.facts[i.dataset.fact]=i.value});
  run(b,st,(file?shrink(file):Promise.resolve()).then(function(p){if(p)d.photo=p;return api('save',d)}),function(r){listings=r.listings;list(body);scrollTo(0,0)})};
 body.replaceChildren(el('div',{class:'row'},el('h1',{text:isNew?'Add listing':'Edit listing'})),f);scrollTo(0,0)}

function visitors(body,s){var days=Object.assign({},(s.last||{}).days,(s.month||{}).days),base=new Date(s.today+'T12:00:00Z');
 function day(back){var d=new Date(base);d.setUTCDate(d.getUTCDate()-back);return d.toISOString().slice(0,10)}
 function sum(n,type){for(var t=0,i=0;i<n;i++)t+=(days[day(i)]||{})[type]||0;return t}
 function num(v,label){return el('div',{class:'box'},el('b',{text:v.toLocaleString('en-US')}),label)}
 function table(h,o,name){var k=Object.keys(o||{}).sort(function(a,b){return o[b]-o[a]}).slice(0,10),t=el('table');k.forEach(function(x){t.append(el('tr',{},el('td',{text:name?name(x):x}),el('td',{text:o[x]})))});return el('div',{class:'box'},el('h2',{text:h}),k.length?t:el('p',{class:'hint',text:'Nothing yet.'}))}
 var max=1,i,NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');for(i=0;i<30;i++)max=Math.max(max,(days[day(i)]||{}).visit||0);
 svg.setAttribute('viewBox','0 0 300 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','img');svg.setAttribute('aria-label',sum(30,'visit')+' visits in the last 30 days');
 for(i=0;i<30;i++){var v=(days[day(29-i)]||{}).visit||0,r=document.createElementNS(NS,'rect'),t=document.createElementNS(NS,'title');r.setAttribute('x',i*10+1);r.setAttribute('width',8);r.setAttribute('height',v/max*100);r.setAttribute('y',100-v/max*100);t.textContent=day(29-i)+': '+v;r.append(t);svg.append(r)}
 var m=s.month||{},own=el('input',{type:'checkbox'});try{own.checked=!!localStorage.getItem('mlex_own_device')}catch(e){}
 own.onchange=function(){try{if(own.checked)localStorage.setItem('mlex_own_device','1');else localStorage.removeItem('mlex_own_device')}catch(e){}};
 body.replaceChildren(el('div',{class:'row'},el('h1',{text:'Visitors'})),
  s.paused?el('p',{class:'box',text:'Counting here is paused until next month to stay within the free plan. Vercel Analytics is still counting.'}):'',
  el('div',{class:'nums'},num(sum(1,'visit'),'visits today'),num(sum(7,'visit'),'last 7 days'),num(sum(30,'visit'),'last 30 days'),num(sum(30,'inquiry')+sum(30,'message')+sum(30,'signup'),'forms started, 30 days')),
  el('div',{class:'box'},el('h2',{text:'Visits per day, last 30 days'}),el('div',{class:'bars'},svg),el('p',{class:'hint',text:day(29)+' to '+day(0)+'. Busiest day: '+(sum(30,'visit')?max:0)+' visits.'})),
  table('Most opened listings this month',m.listings,function(id){var l=listings.filter(function(x){return x.id===id})[0];return l?l.title:'Deleted listing'}),
  el('div',{class:'two'},table('Where they came from this month',m.sources),table('Area this month',m.areas)),table('Device this month',m.devices),
  el('div',{class:'box'},el('label',{class:'check'},own,'Do not count my own visits from this device'),el('p',{class:'hint',text:'A visit is one browser tab, so someone who comes back later counts again. New visits show up in about a minute. Visitors whose browser asks not to be tracked are not counted.'})))}

function account(body){var st=el('p',{class:'status',role:'status'}),b=el('button',{class:'btn main',text:'Change password'});
 var f=el('form',{class:'box small'},el('h2',{text:'Change password'}),user(),pass('Current password','current','current-password'),pass('New password (at least 12 characters)','password','new-password'),pass('Type it again','again','new-password'),el('div',{class:'acts'},b),st);
 f.onsubmit=function(e){e.preventDefault();if(f.elements.password.value!==f.elements.again.value){st.className='status bad';st.textContent='The two new passwords do not match.';return}
  run(b,st,api('password',{current:f.elements.current.value,password:f.elements.password.value}),function(){f.reset();st.textContent='Password changed. Other devices are signed out.'})};
 body.replaceChildren(el('h1',{text:'Account'}),f)}

document.getElementById('out').onclick=function(){api('logout').then(function(){login()},function(e){alert(e.message)})};
function start(){var code=/^#setup=([\w-]+)$/.exec(location.hash);if(code){setup(code[1]);return}
 api('status').then(function(d){if(d.signedIn)show('Listings');else login(d.ready?'':'Open your setup link first to choose a password.')}).catch(function(e){main.replaceChildren(el('p',{class:'bad',text:e.message}))})}
addEventListener('hashchange',start);start();
})();
