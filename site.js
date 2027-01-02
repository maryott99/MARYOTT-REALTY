/* Connects the homepage to its listings, and draws every other screen.
   Addresses: #listing-ID  #saved  #my-listings  #contractors  #contact
              #privacy  #create  #create-property  #create-business */
(function(){
'use strict';
var C=window.MARYOTT_CONFIG,homeEl=document.getElementById('maryott-home'),screen=document.getElementById('screen'),
 view=document.getElementById('view'),links=document.getElementById('links'),menu=document.getElementById('menu'),
 title=document.title,homeY=0,showing='home',listings=null,
 langBtn=document.getElementById('lang'),ES=window.MARYOTT_ES,relabel=null,homeStale=false;

/* ---------- Helpers. Listing text is always added as text, never as HTML ---------- */
function el(tag,props){
 var e=document.createElement(tag);
 for(var k in props||{}){if(k==='text')e.textContent=props[k];else if(k==='class')e.className=props[k];else if(k.slice(0,2)==='on')e[k]=props[k];else if(props[k]!=null&&props[k]!==false)e.setAttribute(k,props[k]===true?'':props[k])}
 for(var i=2;i<arguments.length;i++)if(arguments[i]!=null)e.append(arguments[i]);
 return e}
function money(n){return '$'+(Number(n)||0).toLocaleString('en-US')}
function getSaved(){try{return JSON.parse(localStorage.getItem('mlex_saved'))||[]}catch(e){return[]}}
function setSaved(a){try{localStorage.setItem('mlex_saved',JSON.stringify(a));return true}catch(e){return false}}
/* Adds a listing's own Spanish, kept under "es", to the dictionary */
function learn(x){for(var k in x.es||{})if(x[k])ES[String(x[k]).trim()]=x.es[k]}
function load(){
 if(listings)return listings;
 listings=C.listingsUrl?fetch(C.listingsUrl).then(function(r){if(!r.ok)throw new Error('Listings returned '+r.status);return r.json()}).then(function(d){return Array.isArray(d)?d:d.listings}).catch(function(e){console.error(e);return window.MARYOTT_LISTINGS}):Promise.resolve(window.MARYOTT_LISTINGS);
 listings=listings.then(function(a){return a.filter(function(l){return l.status===undefined||l.status==='live'})}).then(function(a){a.forEach(function(l){learn(l)});return a});
 listings.catch(function(){listings=null});
 return listings}

/* ---------- Sending. With no address in site-config.js, forms open an email ---------- */
var LABEL={first_name:'First name',last_name:'Last name',email:'Email',phone:'Phone',interest:'Interested in',budget:'Budget',areas:'Preferred areas',zip_codes:'Preferred zip codes',email_consent:'Agreed to emails about new deals',contact_consent:'Agreed to calls or texts',kind:'Listing type',category:'Type',city:'City and state',title:'Headline',price:'Asking price ($)',address:'Street address (private)',beds:'Beds',baths:'Baths',sqft:'Sq ft',units:'Units',condition:'Condition',revenue:'Annual revenue ($)',cash_flow:'Annual cash flow ($)',established:'Year established',assets:'Equipment and assets included',details:'Description',trade:'Trade',start:'Preferred start',credentials:'Requested credentials',scope:'Project scope',message:'Message',listing:'Listing',link:'Listing link',topic:'Topic',location:'Location or listing link',language:'Visitor language'};
function count(type,listing){if(window.MaryottStats)window.MaryottStats.track(type,listing)}
function send(url,subject,d,form){
 var out={};for(var k in d)if(k!=='website')out[k]=d[k];
 if(d.website)return Promise.resolve('sent'); /* filled in by a robot */
 if(home.language()==='es')out.language='Spanish';
 if(url)return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({form:form},out))}).then(function(r){if(!r.ok)throw new Error('Form returned '+r.status);return 'sent'});
 var body=Object.keys(out).filter(function(k){return k!=='photo'&&k!=='id'&&out[k]!==''}).map(function(k){var v=out[k];return (LABEL[k]||k)+': '+(v===true?'Yes':v===false?'No':v)}).join('\n');
 location.href='mailto:'+C.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
 return Promise.resolve('email')}
var OPENED='Your email app should now be open. If it isn’t, write to Maryottrealty@gmail.com or call 313-807-3133.',SENT='Thank you. Your message was sent to Maryott.',FAILED='That did not go through. Please try again or call 313-807-3133.';
function deliver(button,status,subject,d,name,done){
 button.disabled=true;
 send(C.formUrl,subject,d,name).then(function(how){if(name==='inquiry')count('inquiry',d.id);else count('message');status.textContent=how==='sent'?SENT:OPENED;if(how==='sent'&&done)done()})
 .catch(function(e){console.error(e);status.textContent=FAILED}).then(function(){button.disabled=false})}

/* fields: [name, label, options]. options: type (area, check, file...), required, half, options, hint, auto, placeholder */
function build(fields,button,onsend){
 var status=el('p',{class:'status',role:'status'}),b=el('button',{class:'cta',type:'submit',text:button}),f=el('form',{});
 f.append(el('label',{class:'hp','aria-hidden':'true'},'Website',el('input',{name:'website',tabindex:'-1',autocomplete:'off'})));
 fields.forEach(function(x){
  if(x.nodeType){f.append(x);return}
  var o=x[2]||{},i;
  if(o.type==='check'){f.append(el('label',{class:'check'},el('input',{type:'checkbox',name:x[0],required:o.required}),el('span',{text:x[1]})));return}
  if(o.options){i=el('select',{name:x[0]});o.options.forEach(function(v){i.append(el('option',{value:v,text:v}))})}
  else i=el(o.type==='area'?'textarea':'input',{name:x[0],type:o.type==='area'?null:o.type||'text',required:o.required,autocomplete:o.auto,placeholder:o.placeholder,accept:o.type==='file'?'image/jpeg,image/png,image/webp':null,min:o.type==='number'?0:null,step:o.type==='number'?'any':null});
  f.append(el('label',{class:o.half?'half':''},x[1],i))});
 f.append(b,status);
 f.onsubmit=function(e){e.preventDefault();var d={};new FormData(f).forEach(function(v,k){if(typeof v==='string')d[k]=v.trim()});
  [].forEach.call(f.querySelectorAll('[type=checkbox]'),function(c){d[c.name]=c.checked});onsend(d,f,b,status)};
 return f}
function mailNote(){return C.formUrl?null:el('p',{class:'hint',text:'Opens an email draft to Maryottrealty@gmail.com. Send it in your mail app to complete your request.'})}
function form(name,subject,fields){
 var n=mailNote();return build(fields.concat(n?[n]:[]),C.formUrl?'Send':'Prepare email',function(d,f,b,s){deliver(b,s,subject(d),d,name,function(){f.reset()})})}

/* ---------- Screens ---------- */
function setTitle(t){document.title=home.translate(t)+' | Maryott Realty';setTitle.now=t}
function page(heading,lede){var p=el('div',{class:'narrow'},el('a',{class:'back',href:'#marketplace',text:'← Marketplace'}),el('h1',{text:heading}),lede?el('p',{class:'lede',text:lede}):null);view.append(el('div',{class:'wrap page'},p));setTitle(heading);return p}
function box(){var b=el('div',{class:'box'});for(var i=0;i<arguments.length;i++)if(arguments[i])b.append(arguments[i]);return b}
function where(l){return el('p',{},l.city||'',l.category?' · ':'',l.category||'')}
function toggleSaved(id){var s=getSaved(),i=s.indexOf(id);if(i>-1)s.splice(i,1);else{s.push(id);count('save',id)}homeStale=true;return setSaved(s)}
function isSaved(id){return getSaved().indexOf(id)>-1}
function saveButton(id,off,on,status){
 var b=el('button',{class:'cta alt',type:'button',text:isSaved(id)?on:off,onclick:function(){
  var ok=toggleSaved(id);b.textContent=isSaved(id)?on:off;if(status)status.textContent=!ok?'This browser is not allowing listings to be saved.':isSaved(id)?'Saved on this device.':'Removed.'}});return b}
function card(l){var u='#listing-'+encodeURIComponent(l.id);
 return el('article',{class:'card item'},l.photo?el('a',{href:u,'aria-label':l.title},el('img',{src:l.photo,alt:'',loading:'lazy'})):null,el('div',{class:'tx'},el('p',{class:'kind',text:l.kind==='Business'?'Business for sale':'Off-market'}),el('h3',{},el('a',{href:u,text:l.title})),where(l),el('div',{class:'met',text:money(l.price)}),el('div',{class:'acts'},el('a',{class:'cta',href:u,text:'View listing'}),saveButton(l.id,'Save','Saved ✓'))))}
/* The listing itself, used by the details screen and by the preview */
function article(l){
 var facts=el('dl',{class:'facts'});Object.keys(l.facts||{}).forEach(function(k){if(l.facts[k]!=='')facts.append(el('div',{},el('dt',{text:k}),el('dd',{text:l.facts[k]})))});
 return el('article',{class:'box'},l.photo?el('img',{class:'photo',src:l.photo,alt:'Photo: '+l.title}):null,el('p',{class:'kind',text:l.kind==='Business'?'Business for sale':'Off-market property'}),el('h2',{class:'title',text:l.title}),el('p',{class:'price',text:money(l.price)}),where(l),facts.children.length?facts:null,el('p',{class:'body',text:l.details||''}))}

/* A request on a listing. It is saved on this site, and the listing principal is emailed */
function leadBox(l){
 var b=box(el('h2',{text:'Request details on this listing'}),build([['want','What would you like to do?',{options:['Get the financials','Request a showing','Ask a question','Discuss an offer']}],['name','Your name',{required:true,half:true,auto:'name'}],['email','Your email',{type:'email',required:true,half:true,auto:'email'}],['phone','Phone (optional)',{type:'tel',half:true,auto:'tel'}],['buyer','You are (optional)',{half:true,options:['Select one','Investor','Owner-operator','Agent or broker','Other']}],['when','When are you looking to buy? (optional)',{options:['Select one','Just looking','Within 3 months','3 to 6 months','More than 6 months']}],['message','Message (optional)',{type:'area'}],['share','Share these details with the listing principal and Maryott Realty so they can reply.',{type:'check',required:true}],['callOk','They may also call or text me.',{type:'check'}]],'Send request',function(d,f,btn,status){
  btn.disabled=true;
  fetch(C.leadUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({},d,{listing:l.id,lang:home.language(),source:(function(){try{return sessionStorage.getItem('mlex_source')||''}catch(e){return ''}})()}))}).then(function(r){
   if(r.ok){count('inquiry',l.id);f.reset();status.textContent='Thank you. Your request was sent.';return}
   return r.json().catch(function(){return {}}).then(function(x){status.textContent=r.status<500&&x.error?x.error:FAILED})
  }).catch(function(e){console.error(e);status.textContent=FAILED}).then(function(){btn.disabled=false})}));b.id='lead';return b}

function listing(id){return load().then(function(a){
 var l=a.filter(function(x){return String(x.id)===id})[0];
 if(!l){page('This listing is no longer available','It may have been sold or taken down.').append(el('div',{class:'acts'},el('a',{class:'cta',href:'#marketplace',text:'See current listings'})));return}
 var status=el('p',{class:'status',role:'status'}),p=page('Listing details');setTitle(l.title);count('view',l.id);
 var notes={};try{notes=JSON.parse(localStorage.getItem('mlex_notes'))||{}}catch(e){}
 var note=el('textarea',{oninput:function(){notes[l.id]=note.value;try{localStorage.setItem('mlex_notes',JSON.stringify(notes))}catch(e){}}});note.value=notes[l.id]||'';
 var copy=el('button',{class:'cta alt',type:'button',text:'Copy public link',onclick:function(){
  var u=location.href;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){status.textContent='Link copied.'},function(){status.replaceChildren('Copy this link:',' ',u)})}});
 var n=mailNote();
 p.append(article(l),el('div',{class:'acts'},el('button',{class:'cta',type:'button',text:'Request details',onclick:function(){var t=document.getElementById('lead');t.scrollIntoView({behavior:'smooth'});t.querySelector('select').focus({preventScroll:true})}}),saveButton(l.id,'Save listing','Remove from saved',status),copy),status,
  el('label',{class:'notes'},'Private notes on this device',note),
  leadBox(l))})}

function saved(){return load().then(function(a){
 var mine=a.filter(function(l){return isSaved(l.id)}),w=el('div',{class:'wrap page'},el('a',{class:'back',href:'#marketplace',text:'← Marketplace'}),el('h1',{text:'Saved listings'}),el('p',{class:'lede',text:'Saved in this browser, on this device only.'}));
 setTitle('Saved listings');view.append(w);
 if(mine.length){var g=el('div',{class:'cards'});mine.forEach(function(l){g.append(card(l))});w.append(g)}
 else w.append(el('div',{class:'empty'},el('h2',{text:'Nothing saved yet'}),el('p',{text:'Choose Save on any listing to keep it here.'}),el('div',{class:'acts'},el('a',{class:'cta',href:'#marketplace',text:'Browse listings'}))))})}

function choose(){
 setTitle('Create listing');var g=el('div',{class:'cards'});
 [['create-property','Off-market properties',"Share a property with qualified investors while keeping the street address private until you're ready.",'List a property'],['create-business','Businesses for sale','Turn your asking price, financials and included assets into a polished, ready-to-post listing.','Advertise a business'],['contractors','Connecting Projects With Professionals',"Request a trusted local referral by trade, project scope and budget, drawn from Maryott's vetted network.",'Request a referral']].forEach(function(x){g.append(el('a',{class:'card',href:'#'+x[0]},el('div',{class:'tx'},el('h3',{text:x[1]}),el('p',{text:x[2]}),el('div',{class:'met',text:x[3]}))))});
 view.append(el('div',{class:'wrap page'},el('h1',{text:'What would you like to do?'}),g))}

var num={type:'number',half:true};
function create(kind){
 var biz=kind==='Business',p=page(biz?'Advertise your business':'List an off-market property'),strip=el('div',{class:'strip2'}),wrap=el('div',{}),shot=null,f;
 function headline(es){var v=function(n){return f.elements[n].value.trim()},c=v('city'),t=v('category');
  if(v('title'))return v('title');
  return biz?(es?'Negocio en venta'+(t?' ('+t+')':'')+' en '+(c||'su ciudad'):(t?t+' business':'Business')+' for sale in '+(c||'your city')):(es?(t||'Propiedad')+' en '+(c||'su ciudad'):(t||'Property')+' in '+(c||'your city'))}
 function show(){strip.textContent=headline(home.language()==='es')}
 var fields=[['category',biz?'Industry':'Property type',{required:true,half:true,placeholder:biz?'Restaurant':'Duplex'}],['city','City and state',{required:true,half:true,placeholder:'Detroit, MI'}],['price','Asking price ($)',{type:'number',required:true,half:true}],['title','Custom headline (optional)',{half:true,placeholder:'Generated from your details'}],strip]
 .concat(biz?[['revenue','Annual revenue ($) (optional)',num],['cash_flow','Annual cash flow ($) (optional)',num],['established','Year established (optional)',num],['assets','Equipment and assets included (optional)',{half:true}]]
  :[['address','Street address (private)',{auto:'off'}],['beds','Beds (optional)',num],['baths','Baths (optional)',num],['sqft','Sq ft (optional)',num],['units','Units (optional)',num],['condition','Condition (optional)',{half:true}]],
 [['details','Listing description',{type:'area',required:true,placeholder:'Condition, highlights and terms. Omit your contact information and exact address.'}],['photo','Cover photo (optional, JPG, PNG or WebP up to 10 MB)',{type:'file'}],['email','Seller email (private)',{type:'email',required:true,auto:'email'}],el('p',{class:'hint',text:'Maryott reviews every listing before it is posted. The ad and photo will be public. Your email and street address stay private.'})]);
 f=build(fields,'Preview listing',function(d,_,b,status){
  var file=f.elements.photo.files[0];status.textContent='';
  if(file&&(file.size>10485760||!/^image\/(jpeg|png|webp)$/.test(file.type))){status.textContent='Please choose a JPG, PNG or WebP photo up to 10 MB.';return}
  if(shot)URL.revokeObjectURL(shot);shot=file?URL.createObjectURL(file):null;
  d.title=headline(home.language()==='es');
  var facts=biz?{'Annual revenue':d.revenue&&money(d.revenue),'Annual cash flow':d.cash_flow&&money(d.cash_flow),'Year established':d.established,'Equipment and assets included':d.assets}:{Beds:d.beds,Baths:d.baths,'Sq ft':d.sqft,Units:d.units,Condition:d.condition};
  var st=el('p',{class:'status',role:'status'}),go=el('button',{class:'cta',type:'button',text:'Send to Maryott for review',onclick:function(){
    (file&&C.formUrl?new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=no;r.readAsDataURL(file)}):Promise.resolve('')).then(function(img){if(img)d.photo=img;deliver(go,st,'New listing: '+d.title,Object.assign({kind:kind},d),'listing')},function(){st.textContent=FAILED})}});
  var pre=el('div',{},el('h2',{class:'pre',text:'Preview'}),article({kind:kind,title:d.title,price:d.price,city:d.city,category:d.category,facts:facts,details:d.details,photo:shot}),
   file&&!C.formUrl?el('p',{text:'Please attach your cover photo to the email before you send it.'}):null,mailNote(),
   el('div',{class:'acts'},go,el('button',{class:'cta alt',type:'button',text:'Edit',onclick:function(){pre.remove();wrap.hidden=false;scrollTo(0,0)}})),st);
  wrap.hidden=true;p.append(pre);scrollTo(0,0)});
 f.addEventListener('input',show);show();relabel=show;wrap.append(box(f));p.append(wrap)}

var SCREENS={
 listing:listing,saved:saved,create:choose,
 'create-property':function(){create('Property')},'create-business':function(){create('Business')},
 contact:function(){page('Talk with Maryott').append(box(el('p',{style:'margin:0'},'Maryott Tijerina · Michigan licensed real estate agent with Premier Realty Services LLC'),el('p',{style:'margin-top:4px'},el('a',{href:'tel:+13138073133',text:'313-807-3133'}),' · ',el('a',{href:'mailto:'+C.email,text:C.email})),
  form('contact',function(d){return 'Website inquiry: '+d.topic},[['topic','Topic',{options:['Selling / market analysis','Buying or investing','Development or property management','Report a listing','Partnerships','Other']}],['location','Location or listing link (optional)'],['message','Message',{type:'area',required:true}]])))},
 contractors:function(){page('Build With the Right Connections.').append(box(el('p',{style:'margin:0',text:'Access established industry professionals for residential, commercial and investment property projects. Select your service category and submit an email inquiry based on your project scope, location and budget.'}),
  form('contractor',function(d){return 'Contractor request: '+d.trade},[['trade','Trade',{options:['General contractor','Roofing','Plumbing','Electrical','HVAC','Painting','Flooring','Other']}],['city','Project city',{required:true}],['budget','Budget range (optional)'],['start','Preferred start (optional)'],['credentials','Requested credentials',{options:['License, insurance and recent references','Insurance and recent references','Recent investor project references']}],['scope','Project scope',{type:'area',required:true}]])))},
 'my-listings':function(){page('My listings','To change or remove a listing, tell Maryott which one is yours and what should change.').append(el('div',{class:'acts'},el('a',{class:'cta',href:'#create',text:'Create listing'})),
  box(form('my-listings',function(d){return 'Listing change: '+d.listing},[['listing','Your listing’s headline',{required:true}],['email','Your email',{type:'email',required:true,auto:'email'}],['message','What should change?',{type:'area',required:true}]])))},
 privacy:function(){var b=box();[
  'Listings and photos are public, including off-market summaries. Leave precise locations and contact details out of photos and public fields.',
  "When you request details on a listing, we save what you enter and send it to the listing principal and Maryott Realty so they can reply, along with your general area, type of device and the site you came from. We also keep it in Sierra Interactive, our customer management system. If you use a work email, we may look up your job title and company with Hunter.io, which receives your email address for this.",
  C.formUrl||C.signupUrl?'What you enter in a form is sent to Maryott Realty so we can reply to you.':"Other forms on this site open a message in your own email app. Nothing reaches Maryott until you press Send.",
  'Saved listings, private notes and your language choice are stored on this device. Clearing your browser data removes them.',
  'We count visits to this site with Vercel Web Analytics: pages viewed, the general area, the type of device and the site a visitor came from. It uses no cookies, and we do not see your name or email.',
  C.statsUrl?'We count visits, which listings are opened, saved or asked about, the general area, the type of device and the site a visitor came from. These records do not include your name, email or IP address.':null,
  "When you visit this site, we may look up the organization that owns your internet connection, such as an office network. IPGeolocation.io receives your IP address for this. We keep the organization’s name, general area, type of device, language, the site you came from and which listings were opened, not your IP address, and may share them with the listing principal. We may add company details from Hunter.io, such as industry and size. We skip this if your browser sends a Global Privacy Control or Do Not Track signal.",
  'To unsubscribe from deal emails or have your details deleted, email the address below.'].filter(Boolean).forEach(function(t){b.append(el('p',{text:t}))});
  b.append(el('p',{},el('a',{href:'mailto:'+C.email,text:C.email})));page('Privacy').append(b)}
};

/* ---------- Homepage, and Spanish shared by every screen ---------- */
function go(p){location.hash=p}
function language(l){
 langBtn.textContent=l==='es'?'English':'Español';document.documentElement.lang=l;
 if(!home)return; /* still starting: called again just below */
 home.translateTree(screen);if(relabel)relabel();
 document.title=setTitle.now&&showing!=='home'?home.translate(setTitle.now)+' | Maryott Realty':title}
var home=window.MaryottHome.mount(homeEl,{
 getListings:load,
 openListing:function(id){go('listing-'+encodeURIComponent(id))},
 listingUrl:function(id){return '#listing-'+encodeURIComponent(id)},
 photoUrl:function(l){return l.photo},
 isSaved:isSaved,toggleSaved:toggleSaved,dictionary:ES,onLanguage:language,
 go:go,
 submitSignup:function(d){return send(C.signupUrl,'Sign me up for the latest deals',d,'signup').then(function(how){count('signup');if(how==='email')return 'Your email app should now be open with your details filled in. You are not signed up until you press Send there.'})}
});
language(home.language());
langBtn.onclick=function(){home.setLanguage(home.language()==='es'?'en':'es')};
new MutationObserver(function(ms){if(home.language()==='es')ms.forEach(function(m){m.addedNodes.forEach(function(n){home.translateTree(n)})})}).observe(screen,{subtree:true,childList:true});

/* ---------- Which screen to show ---------- */
var turn=0;
function route(){
 if(location.hash==='#admin'){location.replace(C.adminUrl);return}
 var h=location.hash.slice(1),one=h.indexOf('listing-')===0,name=one?'listing':h,id='',mine=++turn;
 if(one)try{id=decodeURIComponent(h.slice(8))}catch(e){}
 links.classList.remove('open');menu.setAttribute('aria-expanded','false');
 var f=Object.prototype.hasOwnProperty.call(SCREENS,name)&&SCREENS[name];
 if(showing==='home'&&f)homeY=lastY;
 homeEl.hidden=!!f;screen.hidden=!f;
 if(!f){
  view.replaceChildren();document.title=title;showing='home';relabel=null;if(homeStale){homeStale=false;home.refresh()}
  if(name==='marketplace'){homeEl.shadowRoot.querySelector('.sec').scrollIntoView();try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
  else scrollTo(0,homeY);
  return}
 showing=name;view.replaceChildren();scrollTo(0,0);
 relabel=null;[].forEach.call(links.children,function(a){if(a.getAttribute('href')==='#'+name)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 Promise.resolve(f(id)).catch(function(e){console.error(e);if(mine===turn)page('This page could not load','Please refresh, or call 313-807-3133.')}).then(function(){if(mine===turn)view.focus({preventScroll:true})})}
var lastY=0;addEventListener('scroll',function(){if(showing==='home'&&!homeEl.hidden)lastY=scrollY},{passive:true});
menu.onclick=function(){menu.setAttribute('aria-expanded',links.classList.toggle('open'))};
document.querySelector('#screen .logo').onclick=function(){homeY=0};
addEventListener('hashchange',route);
if('scrollRestoration' in history)history.scrollRestoration='manual';
if(location.hash)route();
count('visit');
window.MaryottSite={screens:SCREENS,route:route,listings:load,title:setTitle,refresh:function(){listings=null;return home.refresh()}};
})();
