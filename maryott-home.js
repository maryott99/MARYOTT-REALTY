/* ============================================================================
   MARYOTT REALTY HOMEPAGE   maryott-home.js
   Replaces the look of the homepage only. It holds no listings: it reads the ones
   the site already has and opens the description screen the site already has.

   *** DO NOT TOUCH THE LISTINGS OR THE MAP ***
   - Do not delete, edit, re-enter or re-import any listing, photo, price or description.
   - Do not change the listings database, the listing IDs, or how the map gets its
     listings and locations.
   - Do not change "View listing" or the listing description screen. The new cards and
     map pins must open that same screen.
   - The new homepage shows the map from Maryott's approved design, fed by the same
     listings. HIDE the current homepage listings and map sections; do not delete
     their code, so they can be switched back on.
   - Before and after: the same live listings, each with its photo, a map pin, and a
     working link to its description. If any of that would change, stop and ask
     Maryott first.

   ROBERT, HOW TO ADD IT
   1. Upload maryott-home-assets.js and paste this file as maryott-home.js, in the
      site's public folder. Load both, in that order:
        <script src="/maryott-home-assets.js"></script>
        <script src="/maryott-home.js"></script>
   2. On the home view only, hide the current header, homepage sections and footer,
      add <div id="maryott-home"></div>, and call mount as below. Connect each line
      to the function the site already uses. The names on the right are placeholders.

        var home = MaryottHome.mount(document.getElementById('maryott-home'), {
          // the live listings array you already load (or a Promise of it)
          getListings: function(){ return listings; },
          // SAME action as today's "View listing" button
          openListing: function(id){ viewListing(id); },
          // the address of a listing's current photo
          photoUrl: function(listing){ return photoSrc(listing); },
          // the menu and button actions you already have. page is one of: 'saved',
          // 'my-listings', 'contractors', 'contact', 'privacy', 'create',
          // 'create-property', 'create-business'
          go: function(page){ showPage(page); },
          // your existing "Sign up for latest deals" save. Return a Promise that
          // rejects if it fails. Check your current field names against the form.
          submitSignup: function(data){ return saveSignup(data); },
          // OPTIONAL: your existing Save. Without both, the cards show no Save button
          isSaved: function(id){ return isSaved(id); },
          toggleSaved: function(id){ toggleSaved(id); },
          // OPTIONAL: Spanish for listing text, and a call when the language changes
          dictionary: {},
          onLanguage: function(lang){ setSiteLanguage(lang); }, // 'en' or 'es'
          // OPTIONAL: the address "Copy public link" makes, so links can be shared
          // and opened in a new tab
          listingUrl: function(id){ return publicLink(id); }
        });

   3. home.refresh() after listings change. home.destroy() when leaving the home view.
      React: call mount in useEffect(..., []) and return home.destroy.

   PLEASE KEEP AS IS: listings database and photos, listing description screen, admin
   page, Claude connector, search data, saved listings, forms, /api routes.

   GOOD TO KNOW
   - Styles are isolated in a shadow root, so they cannot change any other screen.
   - Listing fields read: id, kind, category, city, title, price, status. If status is
     present, only "live" shows.
   - Pins sit at city level, never a street address. New cities outside CITY below
     still show in the list; add a line to CITY, or send lat/lng already blurred on
     the server.
   - Hero wording, phone and email are fixed in HTML below. The admin/connector text
     edits will not change them unless you wire them up.
   - The Spanish button translates this homepage. Pass dictionary:{English:Spanish} to
     translate listing titles and categories, and onLanguage to switch your other screens.
   - "Explore My Portfolio" scrolls to the listings until there is a portfolio page.
   - submitSignup may return a text message to show instead of "You are signed up."
   - Test on a preview deployment and get Maryott's OK before going live.
   ========================================================================== */
(function(){
'use strict';
var CSS=`
:host{all:initial;display:block;--card:#fff;--ink:#1c2a25;--muted:#56605b;--gold:#86652b;--line:#ded5c4;--sand:#f3ecdf}
*{box-sizing:border-box}
.mh{margin:0;background:var(--card);color:var(--ink);font:16px/1.6 Arial,Helvetica,sans-serif}
h2,h3{font-family:"MLEX Playfair","Playfair Display",Georgia,serif;font-weight:400;letter-spacing:-.025em;line-height:1.1;margin:0}
em{color:var(--gold)}a{color:inherit}
.in{max-width:1200px;margin:0 auto;padding:0 40px}
.mr-create{font:700 15px Arial,Helvetica,sans-serif;border:1px solid var(--ink);background:var(--ink);color:#fff;padding:13px 24px;cursor:pointer;text-decoration:none;display:inline-block;text-align:center}
.mr-create:hover{background:#30443c}
.mr-eyebrow{display:flex;align-items:center;gap:16px;color:var(--gold);font-size:12px;font-weight:700;letter-spacing:.15em}
.mr-eyebrow::before{content:"";width:34px;height:1px;background:var(--gold)}
/* REALTOR (ivory) */
.mr-agent{background:var(--card)}
.mr-agent .in{padding-top:88px;padding-bottom:84px}
.mr-row{display:grid;grid-template-columns:1fr 1.1fr;gap:64px}
.mr-row+.mr-row{border-top:1px solid var(--line);margin-top:56px;padding-top:56px}
.mr-agent h2{font-size:clamp(36px,4.6vw,54px);margin-top:18px}.mr-agent h2 em,.mr-agent h3 em{display:block}
.mr-agent h3{font-size:32px;line-height:1.2;margin-top:14px}.mr-agent p{margin:18px 0 0}
.mr-label{color:var(--gold);font-size:12px;font-weight:700;letter-spacing:.15em}
.mr-checks{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:0 32px;align-content:center}
.mr-checks li{display:flex;gap:12px;padding:16px 0;border-bottom:1px solid var(--line);line-height:1.4}
.mr-checks svg{flex:none;width:16px;height:16px;margin-top:3px;fill:none;stroke:var(--gold);stroke-width:2}
.mr-end{border-top:1px solid var(--gold);margin-top:56px;padding-top:32px;text-align:center}
.mr-btns{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:22px}.mr-btns .mr-create{padding:18px 20px}
.mr-create.alt{background:none;color:var(--ink)}.mr-create.alt:hover{background:var(--sand)}
.mr-end p{font-size:14px;color:var(--muted)}
/* SERVICES (plum) — palette scoped to this section */
.svc{--plum:#2a1922;--card-line:rgba(226,208,186,.16);--gold:#c6a24e;--cream:#f4ece0;--cream-dim:#cdbcb1;
 background:var(--plum);color:var(--cream);padding:96px 0 104px}
.svc-top{display:grid;grid-template-columns:1.1fr 1fr;gap:48px;align-items:start;margin-bottom:60px}
.svc-top h2{font-size:clamp(40px,5vw,62px)}
.svc-intro{color:var(--cream-dim);font-size:19px;max-width:30em;margin:6px 0 0}
.svc-grid{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--card-line);border-bottom:0;border-right:0}
.svc-card{border-right:1px solid var(--card-line);border-bottom:1px solid var(--card-line);padding:48px 44px 56px}
.svc-ic{color:var(--gold);display:block;height:40px;margin-bottom:56px}.svc-ic svg{width:34px;height:34px;display:block}
.svc-card h3{font-size:30px;margin-bottom:18px}
.svc-card p{color:var(--cream-dim);font-size:16px;line-height:1.65;margin:0;max-width:24em}
.svc-num{color:var(--cream-dim);font-size:13px;font-weight:700;letter-spacing:.18em;margin-bottom:22px}
.svc-top .svc-lede{font-family:Arial,Helvetica,sans-serif;font-weight:800;letter-spacing:-.01em;line-height:1.07;font-size:clamp(34px,4.4vw,52px)}
.svc-lede .l1{display:block;color:var(--cream)}
.svc-lede .l2{display:block;color:var(--gold);font-style:italic}
:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
@media(max-width:860px){
 .in{padding:0 22px}
 .mr-row{grid-template-columns:1fr;gap:30px}.mr-row+.mr-row{margin-top:38px;padding-top:38px}
 .mr-agent .in{padding-top:54px;padding-bottom:54px}.mr-agent h3{font-size:27px}.mr-btns{grid-template-columns:1fr}
 .mr-end .mr-label{letter-spacing:.08em;font-size:11px}
 .svc{padding:58px 0 64px}.svc-top{grid-template-columns:1fr;gap:18px;margin-bottom:32px}.svc-intro{font-size:17px}
 .svc-grid{grid-template-columns:1fr;border-left:0;border-top:0}
 .svc-card{border-left:0;padding:34px 2px 40px}.svc-ic{margin-bottom:26px}
}
@media(max-width:460px){.mr-checks{grid-template-columns:1fr}.mr-checks li{padding:13px 0}}
/* MORTGAGE CALCULATOR (scoped) */
.mort{--msand:#ece0cf;--mcard:#fffdf8;--mpanel:#faf4ea;--mink:#2a1922;--mmuted:#6a584f;--mgold:#c6a24e;--mline:#ded0ba;--mplum:#431f2c;background:var(--msand);color:var(--mink);font:16px/1.6 Arial,Helvetica,sans-serif}
.mort .wrap{max-width:1120px;margin:0 auto;padding:76px 40px}
.mort h2{font-family:"MLEX Playfair","Playfair Display",Georgia,serif;font-weight:400;letter-spacing:-.02em;line-height:1.08;margin:0;font-size:clamp(34px,4.4vw,50px);color:var(--mink)}
.mort .sub{color:var(--mmuted);margin:14px 0 36px;max-width:40em}
.mort .calc{display:grid;grid-template-columns:1.15fr .85fr;gap:0;background:var(--mcard);border:1px solid var(--mline)}
.mort .col{padding:38px 40px}
.mort .col.cin{border-right:1px solid var(--mline)}
.mort .fld{margin-bottom:24px}
.mort .fld label{display:block;font-size:13px;font-weight:700;letter-spacing:.04em;color:#4a3b35;margin-bottom:8px}
.mort .ival{display:flex;align-items:center;gap:8px;border:1px solid var(--mline);background:#fff;padding:0 12px;height:48px}
.mort .ival span{color:var(--mmuted)}
.mort .ival input{border:0;outline:0;font:600 17px Arial,Helvetica,sans-serif;color:var(--mink);background:transparent;width:100%;min-width:0}
.mort .two{display:grid;grid-template-columns:1.4fr .9fr;gap:10px}
.mort input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:4px;border-radius:3px;background:var(--mline);margin-top:14px}
.mort input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:var(--mgold);border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.25);cursor:pointer}
.mort input[type=range]::-moz-range-thumb{width:18px;height:18px;border:3px solid #fff;border-radius:50%;background:var(--mgold);cursor:pointer}
.mort .terms{display:flex;gap:8px;flex-wrap:wrap}
.mort .terms button{flex:1;min-width:64px;border:1px solid var(--mline);background:#fff;color:var(--mink);font:700 14px Arial,Helvetica,sans-serif;padding:12px 6px;cursor:pointer}
.mort .terms button.on{background:var(--mplum);color:#f4ece0;border-color:var(--mplum)}
.mort .adv{margin-top:8px;border-top:1px solid var(--mline);padding-top:22px}
.mort .adv h3{font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--mgold);margin:0 0 16px}
.mort .grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.mort .col.cout{background:var(--mpanel)}
.mort .donut{display:block;margin:4px auto 10px;width:230px;height:230px}
.mort .center-amt{font-family:"MLEX Playfair","Playfair Display",Georgia,serif;font-size:34px;fill:var(--mink)}
.mort .center-lbl{fill:var(--mmuted);font:600 12px Arial;letter-spacing:.08em}
.mort .legend{list-style:none;margin:18px 0 0;padding:0}
.mort .legend li{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--mline);font-size:14.5px}
.mort .legend .sw{width:12px;height:12px;border-radius:3px;flex:none}
.mort .legend .nm{flex:1;color:#40332e}
.mort .legend .vl{font-weight:700}
.mort .extra{margin-top:16px;font-size:13px;color:var(--mmuted);display:flex;justify-content:space-between;gap:12px}
.mort .note{margin-top:22px;font-size:12px;color:var(--mmuted);line-height:1.5}
@media(max-width:820px){
 .mort .wrap{padding:52px 20px}
 .mort .calc{grid-template-columns:1fr}
 .mort .col{padding:28px 22px}.mort .col.cin{border-right:0;border-bottom:1px solid var(--mline)}
}
/* HERO (scoped to .top) */
.top{position:relative;--plum:#2a1922;--gold:#c6a24e;--cream:#f4ece0;--cream-dim:#d6c7bc;background:#2a1922;color:#f4ece0}
.top h1{font-family:"MLEX Playfair","Playfair Display",Georgia,serif;font-weight:400;letter-spacing:-.02em;line-height:1.04;margin:0}
.top a{color:inherit;text-decoration:none}
/* transparent header over the photo */
.hd{position:absolute;top:0;left:0;right:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:22px 56px;max-width:1320px;margin:0 auto}
.logo{display:flex;align-items:center;gap:15px}
.mark{flex:none;width:max-content;aspect-ratio:1;padding:0 .4em;border:1.5px solid var(--gold);color:var(--gold);display:grid;place-items:center;font:15px/1 "Libre Baskerville",Baskerville,Georgia,serif;letter-spacing:-.02em}
.nm{display:block;font:18px/1.3 "Libre Baskerville",Baskerville,Georgia,serif;letter-spacing:.16em;color:var(--cream)}
.tg{display:block;color:var(--gold);font-size:10px;letter-spacing:.14em}.mh[lang="es"] .tg{font-size:8.3px;letter-spacing:.06em}
.nav{display:flex;align-items:center;gap:24px;font-size:14px;color:var(--cream)}
.nav a:hover{color:var(--gold)}
.nav .btn{border:1px solid var(--gold);color:var(--gold);padding:10px 16px}.hd-right{display:flex;align-items:center;gap:18px}.langbtn{border:1px solid var(--gold);color:var(--gold);background:transparent;padding:8px 14px;font:600 12px/1 inherit;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s}.langbtn:hover{background:var(--gold);color:#2a1922}@media(max-width:860px){.hd-right{gap:0}}
.nav .btn:hover{background:var(--gold);color:var(--plum)}
/* hero */
.hero{position:relative;min-height:660px;display:flex;align-items:center;overflow:hidden}
.hero-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:60% center}
.hero::after{content:"";position:absolute;inset:0;background:
 linear-gradient(90deg,rgba(32,18,25,.94) 0%,rgba(32,18,25,.72) 38%,rgba(32,18,25,.15) 70%,rgba(32,18,25,0) 100%),
 linear-gradient(0deg,rgba(32,18,25,.85) 0%,rgba(32,18,25,0) 30%)}
.hero-in{position:relative;z-index:1;width:100%;max-width:1320px;margin:0 auto;padding:60px 56px}
.kick{display:flex;align-items:center;gap:16px;color:var(--gold);font-size:12px;font-weight:700;letter-spacing:.16em}
.kick::before{content:"";width:36px;height:1px;background:var(--gold)}
.hero h1{font-size:clamp(46px,7vw,82px);margin:22px 0 24px}
.lead{max-width:36em;color:#efe4d9;font-weight:700;margin:0 0 32px}.lead p{margin:0 0 14px;font-size:18px;line-height:1.55}.lead p:last-child{margin-bottom:0}
.search{display:flex;gap:8px;max-width:760px;padding:9px;background:rgba(24,14,19,.55);border:1px solid rgba(198,162,78,.5);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.search input,.search select{font:inherit;color:var(--cream);background:transparent;border:0;padding:12px 14px;min-width:0}
.search input{flex:1}.search input::placeholder{color:#b7a69c}
.search select{color:var(--cream)}.search option{background:#241620;color:var(--cream)}
.search button{font:700 15px Arial,Helvetica,sans-serif;border:0;background:var(--gold);color:#241620;padding:13px 26px;cursor:pointer}
.search button:hover{background:#d8b667}
.search button{white-space:nowrap}
.tags{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px 30px;max-width:1010px;margin:26px 2px 0}
.tags a{color:var(--gold);font-size:13.5px;font-weight:700;letter-spacing:.15em;text-decoration:none;white-space:nowrap;text-shadow:0 1px 8px rgba(18,9,13,.85)}
.tags a:hover{color:#dcb96a}
:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
@media(max-width:860px){
 .hd{padding:16px 20px;gap:12px}.nav{display:none}.nm{font-size:14px;letter-spacing:.12em}.mark{font-size:14px}.tg{font-size:9px}
 .hero{min-height:600px}
 .hero::after{background:linear-gradient(0deg,rgba(32,18,25,.92),rgba(32,18,25,.45) 55%,rgba(32,18,25,.55))}
 .hero-in{padding:112px 22px 44px}.lead p{font-size:15.5px}
 .search{flex-wrap:wrap}.search input{flex:1 0 100%}.search select{flex:1}
 .tags{flex-wrap:wrap;justify-content:flex-start;gap:12px 24px}.tags a{font-size:13px}
}
/* ===== MAP + LISTINGS + SIGNUP (ivory, from v9) ===== */
/* SERVICES + LISTINGS */
.sec{padding-top:72px}.sec h2{font-size:40px}
.mr-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:28px}
.mr-card{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-top:2px solid var(--gold);padding:28px;text-decoration:none}
.mr-card:hover{border-color:var(--gold)}
.mr-card svg{width:30px;fill:none;stroke:var(--gold);stroke-width:1.3;margin-bottom:22px}
.mr-card h3{font-size:25px}.mr-card p{color:var(--muted);margin:12px 0 22px}.mr-card strong{margin-top:auto;font-size:14px;color:var(--gold);text-decoration:underline;text-underline-offset:5px}
.mr-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-top:24px}
.mr-bar div{display:flex;gap:8px;flex-wrap:wrap}.mr-bar label{font-size:14px;font-weight:700}.mr-bar label input,.mr-bar label select{display:block;width:170px;margin-top:6px;font-weight:400}
.mr-bar button{padding:12px 18px}.mr-bar .off{background:none;color:var(--ink);border-color:var(--line)}
.mr-empty{margin:24px 0 80px;padding:52px 24px;text-align:center;background:var(--card);border:1px solid var(--line)}.mr-empty h3{font-size:27px}.mr-empty p{color:var(--muted);margin:12px 0 22px}
/* MAP */
.mr-mapbox{display:grid;grid-template-columns:1fr 1.25fr;gap:40px;align-items:center;background:var(--sand);border:1px solid var(--line);padding:44px}
.mr-mapbox h2{font-size:clamp(36px,4.6vw,54px)}.mr-mapbox h2 em{display:block}.mr-mapbox p{margin:18px 0 26px}
.mr-map{display:block;width:100%;max-width:560px;height:auto;margin:auto}
.mr-map .land{fill:#fff;stroke:var(--gold);stroke-width:1.6;stroke-linejoin:round}.mr-map .cty{fill:none;stroke:var(--line);stroke-width:.8}
.mr-map circle{fill:var(--gold);stroke:#fff;stroke-width:1.5}.mr-map circle.big{fill:var(--ink)}
.mr-map text{font:700 15px Arial,Helvetica,sans-serif;fill:var(--ink);paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}.mr-map text.big{font-size:18px}
.mr-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px}
.mr-top h2{font-size:clamp(34px,4.6vw,48px)}.mr-top p{margin:10px 0 0;color:var(--muted)}
#listing-map{height:520px;margin-top:28px;border-radius:26px;background:#f2efe9;z-index:0;font:inherit}
#listing-map .leaflet-top.leaflet-left{top:8px;left:8px}
#listing-map .leaflet-bar a{width:44px;height:44px;line-height:44px;font-size:26px;color:#111;text-decoration:none}
#listing-map .leaflet-control-attribution{font-size:11px}
.pin svg{display:block;width:36px;height:46px;filter:drop-shadow(0 1px 1px rgba(0,0,0,.25))}
.city{white-space:nowrap;font-size:13px;line-height:1;color:#333;text-shadow:0 0 2px #fff,0 0 3px #fff,0 0 4px #fff,0 0 4px #fff;pointer-events:none!important}
.city span{position:absolute;transform:translate(-50%,6px)}.city.up span{transform:translate(-50%,-19px)}.city::before{content:"";position:absolute;left:-3px;top:-3px;width:6px;height:6px;box-sizing:border-box;border:1px solid #555;border-radius:50%;background:#fff}
.city.big{font-size:16px}
.leaflet-popup-content{margin:16px 20px;font:14px/1.5 Arial,Helvetica,sans-serif;color:var(--ink)}.leaflet-popup-content strong{display:block;font-size:16px}.leaflet-popup-content small{color:var(--muted);font-size:12px}
.leaflet-container a.leaflet-popup-close-button{width:32px;height:32px;line-height:32px}
.mr-list{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin:24px 0 80px}
.mr-item{background:var(--card);border:1px solid var(--line);padding:22px}
.mr-none{grid-column:1/-1;padding:44px 24px;text-align:center;background:var(--card);border:1px solid var(--line)}.mr-none h3{font-size:27px}.mr-none p{margin:12px 0 22px;color:var(--muted)}
.mr-item .mr-photo{display:block;width:calc(100% + 44px);max-width:none;height:auto;aspect-ratio:2/1;object-fit:cover;margin:-22px -22px 20px;background:var(--sand)}
.mr-item h3{font-size:22px}.mr-item p{margin:8px 0 0;color:var(--muted);font-size:14px}.mr-item .pr{color:var(--ink);font-weight:700;font-size:19px}
.mr-item button{margin-top:14px;padding:8px 0;border:0;background:none;color:var(--gold);text-decoration:underline;text-underline-offset:5px}
@media(max-width:760px){.mr-list{grid-template-columns:1fr}#listing-map{height:400px}}
/* SIGNUP */
.mr-signup{background:var(--sand);border-top:1px solid var(--line)}
.mr-signup .in{padding-top:72px;padding-bottom:72px;display:grid;grid-template-columns:1fr 1.6fr;gap:56px}
.mr-signup h2{font-size:44px;margin-bottom:18px}.mr-signup h2 em{display:block}
.mr-signup form{display:grid;grid-template-columns:1fr 1fr;gap:18px;background:var(--card);border:1px solid var(--line);padding:34px}
.mr-signup label{font-size:14px;font-weight:700}.full{grid-column:1/-1}
.mr-signup label input,.mr-signup label select{display:block;width:100%;margin-top:6px;font-weight:400}
.mr-signup .check{display:flex;gap:10px;font-weight:400}.mr-signup .check input{width:18px;height:18px;margin:2px 0 0;flex:none;accent-color:var(--ink)}
.req{color:var(--gold)}.mr-submit{display:flex;align-items:center;gap:18px;font-size:13px;color:var(--muted)}
.mr-status{margin:0}.mr-status:empty{display:none}
.mr-footer{background:var(--card);border-top:1px solid var(--line);font-size:14px}.mr-footer .in{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px 24px;padding-top:28px;padding-bottom:28px}.mr-footer div div{display:flex;gap:18px}
@media(max-width:1060px){.mr-nav{display:none}.mr-menu{display:block}}
@media(max-width:760px){
.in{padding-left:22px;padding-right:22px}
.mr-header .in{padding:14px 18px;gap:12px}.mr-logo{gap:12px}.mr-mark{width:44px;height:44px;font-size:21px}.mr-name{font-size:14px;letter-spacing:.1em}.mr-tag{font-size:9px;letter-spacing:.1em}.mr-menu{padding:9px 11px;font-size:14px}
.mr-hero-img{position:static;display:block;width:100%;height:230px}
.mr-hero-text{padding-top:38px;padding-bottom:44px}.mr-eyebrow{font-size:11px;letter-spacing:.1em;gap:12px}
.mr-search{flex-wrap:wrap}.mr-search input{flex:1 0 100%}.mr-search select{flex:1}
.mr-cards,.mr-signup .in{grid-template-columns:1fr}.sec{padding-top:52px}.sec h2{font-size:34px}
.mr-signup .in{gap:28px;padding-top:48px;padding-bottom:48px}.mr-signup form{padding:22px}}
@media(max-width:760px){.mr-mapbox,.mr-agent .in{grid-template-columns:1fr;gap:30px}.mr-mapbox{padding:28px 20px}.mr-agent .in{padding-top:52px;padding-bottom:52px}.mr-map .minor{display:none}.mr-map text{font-size:21px}.mr-map text.big{font-size:24px}}
@media(max-width:460px){.mr-signup form{grid-template-columns:1fr}.mr-bar label input,.mr-bar label select{width:145px}}
/* Investor services re-skinned to maroon */
.svc3{background:#2a1922;color:#f4ece0;padding:76px 0 84px}
.svc3 h2{color:#f4ece0}
.svc3 .mr-cards{margin-top:30px}
.svc3 .mr-card{background:rgba(255,255,255,.02);border:1px solid rgba(226,208,186,.16);border-top:2px solid #c6a24e;color:#f4ece0}
.svc3 .mr-card:hover{border-color:#c6a24e}
.svc3 .mr-card svg{stroke:#c6a24e}
.svc3 .mr-card h3{color:#f4ece0}
.svc3 .mr-card p{color:#cdbcb1}
.svc3 .mr-card strong{color:#c6a24e}
/* Beyond Brokerage closing banner (photo background, text right) */
.beyond{background:#f4efe2}
.beyond-hero{position:relative;min-height:600px;overflow:hidden;background:#e9e1d0;display:flex;align-items:center}
.beyond-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:20% 24%}
.beyond-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(244,239,226,0) 38%,rgba(244,239,226,.74) 54%,#f4efe2 70%)}
.beyond-inner{position:relative;z-index:1;max-width:1200px;margin:0 auto;padding:44px 40px;width:100%;display:flex;justify-content:flex-end}
.beyond-text{width:46%;min-width:330px}
.beyond-eyebrow{margin-bottom:22px}
.be-brand{display:block;color:#9c7b2e;font:700 15px Arial,Helvetica,sans-serif;letter-spacing:.22em}
.be-sub{display:block;color:#22402f;font:700 12px Arial,Helvetica,sans-serif;letter-spacing:.16em;margin-top:9px}
.beyond-h{font-family:"MLEX Playfair","Playfair Display",Georgia,serif;font-weight:400;line-height:1;font-size:clamp(50px,6.4vw,86px);margin:0 0 22px}
.beyond-h span{display:block;color:#22402f}
.beyond-h em{display:block;color:#a8842f;font-style:italic}
.beyond p{max-width:30em;font-size:16.5px;line-height:1.62;color:#3a4a40;margin:0 0 28px}
.beyond-btn{display:inline-block;background:#1f3d2d;color:#f4efe2;font:700 15px Arial,Helvetica,sans-serif;padding:16px 34px;text-decoration:none}
.beyond-btn:hover{background:#2a5340}
.beyond-bar{border-top:1px solid #d8c7a0}
.be-barin{max-width:1200px;margin:0 auto;padding:24px 40px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px}
.be-logo strong{font-family:"MLEX Playfair","Playfair Display",Georgia,serif;font-weight:400;font-size:26px;letter-spacing:.14em;color:#22402f;display:block}
.be-logo span{color:#6a6350;font-size:11px;letter-spacing:.16em}
.be-contact{color:#4a4636;font-size:15px}
.be-contact a{color:#4a4636;text-decoration:none}.be-contact a:hover{color:#9c7b2e}
.be-contact i{color:#c6a24e;font-style:normal;margin:0 10px}
@media(max-width:820px){
 .beyond-hero{display:block;min-height:0}
 .beyond-bg{position:relative;height:340px;object-position:center 15%}
 .beyond-hero::after{display:none}
 .beyond-inner{justify-content:flex-start;padding:30px 22px}
 .beyond-text{width:100%;min-width:0}
 .be-barin{padding:22px;flex-direction:column;align-items:flex-start}
}
/* ===== PORTRAIT LAYOUT (phones and upright tablets) ===== */
@media(max-width:860px){
 .logo{gap:12px;min-width:0}
 .tags{display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between;gap:16px 20px}
 .svc3{padding:56px 0 60px}.svc3 h2{font-size:34px}
 .svc-grid{border-top:1px solid var(--card-line)}
 .svc-card{border-right:0;padding:32px 0 36px}.svc-card p{max-width:none}.svc-intro{max-width:none}
 .mr-list{grid-template-columns:1fr 1fr;margin-bottom:56px}
 .mr-bar label input,.mr-bar label select,.mr-signup label input:not([type=checkbox]),.mr-signup label select{height:48px;padding:0 12px;font:400 16px Arial,Helvetica,sans-serif;color:var(--ink);background-color:#fff;border:1px solid var(--line);border-radius:0}
 .mr-bar button{font:700 14px Arial,Helvetica,sans-serif;min-height:46px;border:1px solid var(--ink);border-radius:0;background:var(--ink);color:#fff}
 .mr-bar button.off{background:#fff;color:var(--ink);border-color:var(--line)}
 .mr-submit button{font:700 15px Arial,Helvetica,sans-serif;min-height:50px;padding:0 34px;border:0;border-radius:0;background:var(--ink);color:#fff}
 .mr-item button{min-height:44px;font-size:14px}
 .mort .legend .nm{font:inherit;letter-spacing:0}
 .beyond-bg{height:auto;aspect-ratio:4/3;max-height:640px;object-position:20% 15%}
 .beyond p{max-width:none}
}
@media(min-width:600px) and (max-width:860px){
 .svc-grid{grid-template-columns:1fr 1fr;column-gap:40px}
}
@media(max-width:599px){
 .hero h1{font-size:clamp(40px,12.4vw,52px)}
 .tags{grid-template-columns:1fr 1fr;justify-content:stretch}
 .mr-top .mr-create,.beyond-btn{width:100%;text-align:center}
 .mr-list{grid-template-columns:1fr}
 .mr-bar>div{width:100%}.mr-bar>div:first-child{display:grid;grid-template-columns:1fr 1fr;gap:12px}
 .mr-bar label input,.mr-bar label select{width:100%}.mr-bar button{flex:1;padding:12px 8px}
 .mr-submit{flex-direction:column;align-items:stretch;gap:12px}
 .mort .extra{flex-wrap:wrap}
 .be-contact a{display:block;padding:6px 0}.be-contact i{display:none}
}
@media(min-width:861px) and (max-width:1180px){
 .hd{padding:22px 32px;gap:18px}.hero-in{padding:104px 32px 60px}
 .nm{font-size:14px;letter-spacing:.1em;white-space:nowrap}.tg{font-size:9px;white-space:nowrap}.logo{gap:12px}
 .nav{gap:14px;font-size:13px}.nav a{white-space:nowrap}.nav .btn{padding:10px 12px}
}
@media(max-width:380px){
 .hd{padding:14px 16px}.logo{gap:10px}.mark{font-size:12px}.nm{font-size:12px;letter-spacing:.08em}.tg{font-size:8px;letter-spacing:.1em}
 .kick{gap:10px;font-size:11px;letter-spacing:.1em}
 .search button{flex:1 0 100%}
}
/* Leaflet 1.9.4 */
/* required styles */
.leaflet-pane,
.leaflet-tile,
.leaflet-marker-icon,
.leaflet-marker-shadow,
.leaflet-tile-container,
.leaflet-pane > svg,
.leaflet-pane > canvas,
.leaflet-zoom-box,
.leaflet-image-layer,
.leaflet-layer {
	position: absolute;
	left: 0;
	top: 0;
	}
.leaflet-container {
	overflow: hidden;
	}
.leaflet-tile,
.leaflet-marker-icon,
.leaflet-marker-shadow {
	-webkit-user-select: none;
	   -moz-user-select: none;
	        user-select: none;
	  -webkit-user-drag: none;
	}
/* Prevents IE11 from highlighting tiles in blue */
.leaflet-tile::selection {
	background: transparent;
}
/* Safari renders non-retina tile on retina better with this, but Chrome is worse */
.leaflet-safari .leaflet-tile {
	image-rendering: -webkit-optimize-contrast;
	}
/* hack that prevents hw layers "stretching" when loading new tiles */
.leaflet-safari .leaflet-tile-container {
	width: 1600px;
	height: 1600px;
	-webkit-transform-origin: 0 0;
	}
.leaflet-marker-icon,
.leaflet-marker-shadow {
	display: block;
	}
/* .leaflet-container svg: reset svg max-width decleration shipped in Joomla! (joomla.org) 3.x */
/* .leaflet-container img: map is broken in FF if you have max-width: 100% on tiles */
.leaflet-container .leaflet-overlay-pane svg {
	max-width: none !important;
	max-height: none !important;
	}
.leaflet-container .leaflet-marker-pane img,
.leaflet-container .leaflet-shadow-pane img,
.leaflet-container .leaflet-tile-pane img,
.leaflet-container img.leaflet-image-layer,
.leaflet-container .leaflet-tile {
	max-width: none !important;
	max-height: none !important;
	width: auto;
	padding: 0;
	}
.leaflet-container img.leaflet-tile {
	/* See: https://bugs.chromium.org/p/chromium/issues/detail?id=600120 */
	mix-blend-mode: plus-lighter;
}
.leaflet-container.leaflet-touch-zoom {
	-ms-touch-action: pan-x pan-y;
	touch-action: pan-x pan-y;
	}
.leaflet-container.leaflet-touch-drag {
	-ms-touch-action: pinch-zoom;
	/* Fallback for FF which doesn't support pinch-zoom */
	touch-action: none;
	touch-action: pinch-zoom;
}
.leaflet-container.leaflet-touch-drag.leaflet-touch-zoom {
	-ms-touch-action: none;
	touch-action: none;
}
.leaflet-container {
	-webkit-tap-highlight-color: transparent;
}
.leaflet-container a {
	-webkit-tap-highlight-color: rgba(51, 181, 229, 0.4);
}
.leaflet-tile {
	filter: inherit;
	visibility: hidden;
	}
.leaflet-tile-loaded {
	visibility: inherit;
	}
.leaflet-zoom-box {
	width: 0;
	height: 0;
	-moz-box-sizing: border-box;
	     box-sizing: border-box;
	z-index: 800;
	}
/* workaround for https://bugzilla.mozilla.org/show_bug.cgi?id=888319 */
.leaflet-overlay-pane svg {
	-moz-user-select: none;
	}
.leaflet-pane         { z-index: 400; }
.leaflet-tile-pane    { z-index: 200; }
.leaflet-overlay-pane { z-index: 400; }
.leaflet-shadow-pane  { z-index: 500; }
.leaflet-marker-pane  { z-index: 600; }
.leaflet-tooltip-pane   { z-index: 650; }
.leaflet-popup-pane   { z-index: 700; }
.leaflet-map-pane canvas { z-index: 100; }
.leaflet-map-pane svg    { z-index: 200; }
.leaflet-vml-shape {
	width: 1px;
	height: 1px;
	}
.lvml {
	behavior: url(#default#VML);
	display: inline-block;
	position: absolute;
	}
/* control positioning */
.leaflet-control {
	position: relative;
	z-index: 800;
	pointer-events: visiblePainted; /* IE 9-10 doesn't have auto */
	pointer-events: auto;
	}
.leaflet-top,
.leaflet-bottom {
	position: absolute;
	z-index: 1000;
	pointer-events: none;
	}
.leaflet-top {
	top: 0;
	}
.leaflet-right {
	right: 0;
	}
.leaflet-bottom {
	bottom: 0;
	}
.leaflet-left {
	left: 0;
	}
.leaflet-control {
	float: left;
	clear: both;
	}
.leaflet-right .leaflet-control {
	float: right;
	}
.leaflet-top .leaflet-control {
	margin-top: 10px;
	}
.leaflet-bottom .leaflet-control {
	margin-bottom: 10px;
	}
.leaflet-left .leaflet-control {
	margin-left: 10px;
	}
.leaflet-right .leaflet-control {
	margin-right: 10px;
	}
/* zoom and fade animations */
.leaflet-fade-anim .leaflet-popup {
	opacity: 0;
	-webkit-transition: opacity 0.2s linear;
	   -moz-transition: opacity 0.2s linear;
	        transition: opacity 0.2s linear;
	}
.leaflet-fade-anim .leaflet-map-pane .leaflet-popup {
	opacity: 1;
	}
.leaflet-zoom-animated {
	-webkit-transform-origin: 0 0;
	    -ms-transform-origin: 0 0;
	        transform-origin: 0 0;
	}
svg.leaflet-zoom-animated {
	will-change: transform;
}
.leaflet-zoom-anim .leaflet-zoom-animated {
	-webkit-transition: -webkit-transform 0.25s cubic-bezier(0,0,0.25,1);
	   -moz-transition:    -moz-transform 0.25s cubic-bezier(0,0,0.25,1);
	        transition:         transform 0.25s cubic-bezier(0,0,0.25,1);
	}
.leaflet-zoom-anim .leaflet-tile,
.leaflet-pan-anim .leaflet-tile {
	-webkit-transition: none;
	   -moz-transition: none;
	        transition: none;
	}
.leaflet-zoom-anim .leaflet-zoom-hide {
	visibility: hidden;
	}
/* cursors */
.leaflet-interactive {
	cursor: pointer;
	}
.leaflet-grab {
	cursor: -webkit-grab;
	cursor:    -moz-grab;
	cursor:         grab;
	}
.leaflet-crosshair,
.leaflet-crosshair .leaflet-interactive {
	cursor: crosshair;
	}
.leaflet-popup-pane,
.leaflet-control {
	cursor: auto;
	}
.leaflet-dragging .leaflet-grab,
.leaflet-dragging .leaflet-grab .leaflet-interactive,
.leaflet-dragging .leaflet-marker-draggable {
	cursor: move;
	cursor: -webkit-grabbing;
	cursor:    -moz-grabbing;
	cursor:         grabbing;
	}
/* marker & overlays interactivity */
.leaflet-marker-icon,
.leaflet-marker-shadow,
.leaflet-image-layer,
.leaflet-pane > svg path,
.leaflet-tile-container {
	pointer-events: none;
	}
.leaflet-marker-icon.leaflet-interactive,
.leaflet-image-layer.leaflet-interactive,
.leaflet-pane > svg path.leaflet-interactive,
svg.leaflet-image-layer.leaflet-interactive path {
	pointer-events: visiblePainted; /* IE 9-10 doesn't have auto */
	pointer-events: auto;
	}
/* visual tweaks */
.leaflet-container {
	background: #ddd;
	outline-offset: 1px;
	}
.leaflet-container a {
	color: #0078A8;
	}
.leaflet-zoom-box {
	border: 2px dotted #38f;
	background: rgba(255,255,255,0.5);
	}
/* general typography */
.leaflet-container {
	font-family: "Helvetica Neue", Arial, Helvetica, sans-serif;
	font-size: 12px;
	font-size: 0.75rem;
	line-height: 1.5;
	}
/* general toolbar styles */
.leaflet-bar {
	box-shadow: 0 1px 5px rgba(0,0,0,0.65);
	border-radius: 4px;
	}
.leaflet-bar a {
	background-color: #fff;
	border-bottom: 1px solid #ccc;
	width: 26px;
	height: 26px;
	line-height: 26px;
	display: block;
	text-align: center;
	text-decoration: none;
	color: black;
	}
.leaflet-bar a,
.leaflet-control-layers-toggle {
	background-position: 50% 50%;
	background-repeat: no-repeat;
	display: block;
	}
.leaflet-bar a:hover,
.leaflet-bar a:focus {
	background-color: #f4f4f4;
	}
.leaflet-bar a:first-child {
	border-top-left-radius: 4px;
	border-top-right-radius: 4px;
	}
.leaflet-bar a:last-child {
	border-bottom-left-radius: 4px;
	border-bottom-right-radius: 4px;
	border-bottom: none;
	}
.leaflet-bar a.leaflet-disabled {
	cursor: default;
	background-color: #f4f4f4;
	color: #bbb;
	}
.leaflet-touch .leaflet-bar a {
	width: 30px;
	height: 30px;
	line-height: 30px;
	}
.leaflet-touch .leaflet-bar a:first-child {
	border-top-left-radius: 2px;
	border-top-right-radius: 2px;
	}
.leaflet-touch .leaflet-bar a:last-child {
	border-bottom-left-radius: 2px;
	border-bottom-right-radius: 2px;
	}
/* zoom control */
.leaflet-control-zoom-in,
.leaflet-control-zoom-out {
	font: bold 18px 'Lucida Console', Monaco, monospace;
	text-indent: 1px;
	}
.leaflet-touch .leaflet-control-zoom-in, .leaflet-touch .leaflet-control-zoom-out  {
	font-size: 22px;
	}
/* layers control */
.leaflet-control-layers {
	box-shadow: 0 1px 5px rgba(0,0,0,0.4);
	background: #fff;
	border-radius: 5px;
	}
.leaflet-control-layers-toggle {
	background-image: none;
	width: 36px;
	height: 36px;
	}
.leaflet-retina .leaflet-control-layers-toggle {
	background-image: none;
	background-size: 26px 26px;
	}
.leaflet-touch .leaflet-control-layers-toggle {
	width: 44px;
	height: 44px;
	}
.leaflet-control-layers .leaflet-control-layers-list,
.leaflet-control-layers-expanded .leaflet-control-layers-toggle {
	display: none;
	}
.leaflet-control-layers-expanded .leaflet-control-layers-list {
	display: block;
	position: relative;
	}
.leaflet-control-layers-expanded {
	padding: 6px 10px 6px 6px;
	color: #333;
	background: #fff;
	}
.leaflet-control-layers-scrollbar {
	overflow-y: scroll;
	overflow-x: hidden;
	padding-right: 5px;
	}
.leaflet-control-layers-selector {
	margin-top: 2px;
	position: relative;
	top: 1px;
	}
.leaflet-control-layers label {
	display: block;
	font-size: 13px;
	font-size: 1.08333em;
	}
.leaflet-control-layers-separator {
	height: 0;
	border-top: 1px solid #ddd;
	margin: 5px -10px 5px -6px;
	}
/* Default icon URLs */
.leaflet-default-icon-path { /* used only in path-guessing heuristic, see L.Icon.Default */
	background-image: none;
	}
/* attribution and scale controls */
.leaflet-container .leaflet-control-attribution {
	background: #fff;
	background: rgba(255, 255, 255, 0.8);
	margin: 0;
	}
.leaflet-control-attribution,
.leaflet-control-scale-line {
	padding: 0 5px;
	color: #333;
	line-height: 1.4;
	}
.leaflet-control-attribution a {
	text-decoration: none;
	}
.leaflet-control-attribution a:hover,
.leaflet-control-attribution a:focus {
	text-decoration: underline;
	}
.leaflet-attribution-flag {
	display: inline !important;
	vertical-align: baseline !important;
	width: 1em;
	height: 0.6669em;
	}
.leaflet-left .leaflet-control-scale {
	margin-left: 5px;
	}
.leaflet-bottom .leaflet-control-scale {
	margin-bottom: 5px;
	}
.leaflet-control-scale-line {
	border: 2px solid #777;
	border-top: none;
	line-height: 1.1;
	padding: 2px 5px 1px;
	white-space: nowrap;
	-moz-box-sizing: border-box;
	     box-sizing: border-box;
	background: rgba(255, 255, 255, 0.8);
	text-shadow: 1px 1px #fff;
	}
.leaflet-control-scale-line:not(:first-child) {
	border-top: 2px solid #777;
	border-bottom: none;
	margin-top: -2px;
	}
.leaflet-control-scale-line:not(:first-child):not(:last-child) {
	border-bottom: 2px solid #777;
	}
.leaflet-touch .leaflet-control-attribution,
.leaflet-touch .leaflet-control-layers,
.leaflet-touch .leaflet-bar {
	box-shadow: none;
	}
.leaflet-touch .leaflet-control-layers,
.leaflet-touch .leaflet-bar {
	border: 2px solid rgba(0,0,0,0.2);
	background-clip: padding-box;
	}
/* popup */
.leaflet-popup {
	position: absolute;
	text-align: center;
	margin-bottom: 20px;
	}
.leaflet-popup-content-wrapper {
	padding: 1px;
	text-align: left;
	border-radius: 12px;
	}
.leaflet-popup-content {
	margin: 13px 24px 13px 20px;
	line-height: 1.3;
	font-size: 13px;
	font-size: 1.08333em;
	min-height: 1px;
	}
.leaflet-popup-content p {
	margin: 17px 0;
	margin: 1.3em 0;
	}
.leaflet-popup-tip-container {
	width: 40px;
	height: 20px;
	position: absolute;
	left: 50%;
	margin-top: -1px;
	margin-left: -20px;
	overflow: hidden;
	pointer-events: none;
	}
.leaflet-popup-tip {
	width: 17px;
	height: 17px;
	padding: 1px;
	margin: -10px auto 0;
	pointer-events: auto;
	-webkit-transform: rotate(45deg);
	   -moz-transform: rotate(45deg);
	    -ms-transform: rotate(45deg);
	        transform: rotate(45deg);
	}
.leaflet-popup-content-wrapper,
.leaflet-popup-tip {
	background: white;
	color: #333;
	box-shadow: 0 3px 14px rgba(0,0,0,0.4);
	}
.leaflet-container a.leaflet-popup-close-button {
	position: absolute;
	top: 0;
	right: 0;
	border: none;
	text-align: center;
	width: 24px;
	height: 24px;
	font: 16px/24px Tahoma, Verdana, sans-serif;
	color: #757575;
	text-decoration: none;
	background: transparent;
	}
.leaflet-container a.leaflet-popup-close-button:hover,
.leaflet-container a.leaflet-popup-close-button:focus {
	color: #585858;
	}
.leaflet-popup-scrolled {
	overflow: auto;
	}
.leaflet-oldie .leaflet-popup-content-wrapper {
	-ms-zoom: 1;
	}
.leaflet-oldie .leaflet-popup-tip {
	width: 24px;
	margin: 0 auto;
	-ms-filter: "progid:DXImageTransform.Microsoft.Matrix(M11=0.70710678, M12=0.70710678, M21=-0.70710678, M22=0.70710678)";
	filter: progid:DXImageTransform.Microsoft.Matrix(M11=0.70710678, M12=0.70710678, M21=-0.70710678, M22=0.70710678);
	}
.leaflet-oldie .leaflet-control-zoom,
.leaflet-oldie .leaflet-control-layers,
.leaflet-oldie .leaflet-popup-content-wrapper,
.leaflet-oldie .leaflet-popup-tip {
	border: 1px solid #999;
	}
/* div icon */
.leaflet-div-icon {
	background: #fff;
	border: 1px solid #666;
	}
/* Tooltip */
/* Base styles for the element that has a tooltip */
.leaflet-tooltip {
	position: absolute;
	padding: 6px;
	background-color: #fff;
	border: 1px solid #fff;
	border-radius: 3px;
	color: #222;
	white-space: nowrap;
	-webkit-user-select: none;
	-moz-user-select: none;
	-ms-user-select: none;
	user-select: none;
	pointer-events: none;
	box-shadow: 0 1px 3px rgba(0,0,0,0.4);
	}
.leaflet-tooltip.leaflet-interactive {
	cursor: pointer;
	pointer-events: auto;
	}
.leaflet-tooltip-top:before,
.leaflet-tooltip-bottom:before,
.leaflet-tooltip-left:before,
.leaflet-tooltip-right:before {
	position: absolute;
	pointer-events: none;
	border: 6px solid transparent;
	background: transparent;
	content: "";
	}
/* Directions */
.leaflet-tooltip-bottom {
	margin-top: 6px;
}
.leaflet-tooltip-top {
	margin-top: -6px;
}
.leaflet-tooltip-bottom:before,
.leaflet-tooltip-top:before {
	left: 50%;
	margin-left: -6px;
	}
.leaflet-tooltip-top:before {
	bottom: 0;
	margin-bottom: -12px;
	border-top-color: #fff;
	}
.leaflet-tooltip-bottom:before {
	top: 0;
	margin-top: -12px;
	margin-left: -6px;
	border-bottom-color: #fff;
	}
.leaflet-tooltip-left {
	margin-left: -6px;
}
.leaflet-tooltip-right {
	margin-left: 6px;
}
.leaflet-tooltip-left:before,
.leaflet-tooltip-right:before {
	top: 50%;
	margin-top: -6px;
	}
.leaflet-tooltip-left:before {
	right: 0;
	margin-right: -12px;
	border-left-color: #fff;
	}
.leaflet-tooltip-right:before {
	left: 0;
	margin-left: -12px;
	border-right-color: #fff;
	}
/* Printing */
@media print {
	/* Prevent printers from removing background-images of controls. */
	.leaflet-control {
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
		}
	}
/* Hero highlight line and all-caps headings below the hero */
.lead-hl{display:block;margin-top:10px;font-weight:900;font-size:1.4em;line-height:1.25;color:#e3c069}
section:not(.hero) h2,section:not(.hero) h3{text-transform:uppercase;letter-spacing:.01em}
.svc-card h3,.mr-card h3{font-size:23px;line-height:1.25}.mr-item h3{font-size:19px;line-height:1.3}
.mr-agent h2{font-size:clamp(30px,3.7vw,44px)}.mr-agent h3{font-size:clamp(23px,2.4vw,27px)}
.mr-signup h2{font-size:clamp(30px,3.2vw,38px)}.beyond-h{font-size:clamp(40px,5.2vw,70px)}
/* Links into the listing description screen */
.mr-item h3 a{color:inherit;text-decoration:none}.mr-item h3 a:hover{color:var(--gold)}
.mr-acts{display:flex;flex-wrap:wrap;gap:4px 22px;margin-top:14px}.mr-acts button{margin-top:0}
.mr-acts a{padding:8px 0;font-size:14px;font-weight:700;color:var(--gold);text-underline-offset:5px}
.leaflet-container .leaflet-popup-content a{display:inline-block;margin-top:8px;color:var(--gold);font-weight:700;text-underline-offset:4px}
.hp{position:absolute!important;left:-9999px}
/* Form controls and small fixes on wide screens (phones already had these) */
.mr-bar label input,.mr-bar label select,.mr-signup label input:not([type=checkbox]),.mr-signup label select{height:46px;padding:0 12px;font:400 16px Arial,Helvetica,sans-serif;color:var(--ink);background-color:#fff;border:1px solid var(--line);border-radius:0}
.mr-bar button{font:700 14px Arial,Helvetica,sans-serif;min-height:46px;border:1px solid var(--ink);border-radius:0;background:var(--ink);color:#fff;cursor:pointer}
.mr-bar button.off{background:#fff;color:var(--ink);border-color:var(--line)}
.mr-submit button{font:700 15px Arial,Helvetica,sans-serif;min-height:50px;padding:0 34px;border:0;border-radius:0;background:var(--ink);color:#fff;cursor:pointer}
.mr-item button{font:400 14px Arial,Helvetica,sans-serif;cursor:pointer}
.mort .legend .nm{font:inherit;letter-spacing:0}
@media(min-width:1181px){.hero-in{padding-top:118px}}
@media(min-width:821px){.beyond-bg{width:54%;object-position:50% 12%}.beyond-hero::after{background:linear-gradient(90deg,rgba(244,239,226,0) 36%,#f4efe2 53.5%)}}
/* Listing cards, built like the live site */
.mr-item{display:flex;flex-direction:column}
.mr-tagline{color:var(--gold);font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin-bottom:10px}
.mr-item .pr{margin-top:14px}
.mr-acts{gap:10px;align-items:center;margin-top:auto;padding-top:18px}
.mr-acts a.mr-view,.mr-acts button.mr-save{font:700 14px/1.3 Arial,Helvetica,sans-serif;min-height:44px;padding:12px 18px;text-decoration:none;border:1px solid var(--ink)}
.mr-acts a.mr-view{background:var(--ink);color:#fff}.mr-acts a.mr-view:hover{background:#30443c}
.mr-acts button.mr-save{background:#fff;color:var(--ink);border-color:var(--line)}.mr-acts button.mr-save:hover{border-color:var(--gold)}
.mr-acts button:last-child:not(.mr-save){flex:0 0 100%;text-align:left;margin:0;padding:4px 0}
@media(min-width:861px){.mh[lang=es] .tags{gap:14px 16px}.mh[lang=es] .tags a{font-size:12px;letter-spacing:.1em}}
/* Phone menu */
.menubtn{display:none}
@media(max-width:860px){
 .hd-right{flex-direction:column;align-items:stretch;gap:6px}.hd-right .langbtn{padding:7px 12px}
 .menubtn{display:block;text-align:center}
 .nav.open{display:flex;flex-direction:column;align-items:stretch;gap:0;position:absolute;top:100%;left:20px;right:20px;background:#2a1922;border:1px solid var(--gold);padding:8px 18px 18px;font-size:16px}
 .nav.open a{padding:12px 0;border-bottom:1px solid rgba(226,208,186,.16)}.nav.open .btn{margin-top:14px;text-align:center;border:1px solid var(--gold)}
}
`;

var HTML=`<div class="top">
<header class="hd">
<a class="logo" href="#" data-go="top"><span class="mark" aria-hidden="true">MLEX</span><span><span class="nm">MARYOTT LISTING EXCHANGE</span><span class="tg">NETWORK · REAL ESTATE · ADVISORY</span></span></a>
<div class="hd-right"><button id="langtoggle" class="langbtn" type="button" aria-label="Cambiar idioma / Switch language">Español</button><button id="menubtn" class="langbtn menubtn" type="button" aria-expanded="false" aria-controls="mainnav">Menu</button><nav id="mainnav" class="nav" aria-label="Main"><a href="#" data-go="listings">Marketplace</a><a href="#" data-go="saved">Saved</a><a href="#" data-go="my-listings">My listings</a><a href="#" data-go="contractors">Contractors</a><a href="#" data-go="contact">Contact</a><a class="btn" href="#" data-go="create">+ Create listing</a></nav></div>
</header>

<section class="hero">
<img class="hero-img" alt="" src="{{HERO}}">
<div class="hero-in">
<div class="kick">INVESTOR MARKETPLACE</div>
<h1>Find your next investment.</h1>
<div class="lead"><p>Discover real estate investments and business acquisition opportunities across multiple asset classes. <strong class="lead-hl">Explore off-market opportunities.</strong></p><p>Showcase your assets, establish valuable industry connections and gain access to exclusive developer pricing on construction materials, interior finishes and property improvement products.</p></div>
<div class="search">
<input type="search" aria-label="Search listings" placeholder="City, industry or property type">
<select aria-label="Asset type"><option>All assets</option><option>Properties</option><option>Businesses</option></select>
<button type="button">Explore marketplace</button>
</div>
<nav class="tags" aria-label="Browse the marketplace">
<a href="#" data-go="listings">DISCOVER</a><a href="#" data-go="listings">ACQUIRE</a><a href="#" data-go="create">LIST</a><a href="#" data-go="contact">CONNECT</a><a href="#" data-go="services">DEVELOP</a><a href="#" data-go="off-market">OFF-MARKET</a><a href="#" data-go="services">COMPLIANCE</a><a href="#" data-go="services">LEASING</a>
</nav>
</div>
</section>
</div>


<section class="svc3"><div class="in"><h2>Investor services</h2><div class="mr-cards">
<a class="mr-card" href="#" data-go="create-property"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7v9H3zM9.500 20v-6h5v6"/></svg><h3>Off-market properties</h3><p>Share a property with qualified investors while keeping the street address private until you're ready.</p><strong>List a property</strong></a>
<a class="mr-card" href="#" data-go="create-business"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9.500 20v-6h5v6"/></svg><h3>Businesses for sale</h3><p>Turn your asking price, financials and included assets into a polished, ready-to-post listing.</p><strong>Advertise a business</strong></a>
<a class="mr-card" href="#" data-go="contractors"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18v2H3zM5 18v-3a7 7 0 0114 0v3M10 8V5h4v3"/></svg><h3>Connecting Projects With Professionals</h3><p>Request a trusted local referral by trade, project scope and budget, drawn from Maryott's vetted network.</p><strong>Request a referral</strong></a>
</div></div></section>
<section class="in sec"><div class="mr-top"><div><h2>List your <em>off market here!</em></h2><p>Share it with investors. Your street address stays private.</p></div><a class="mr-create" href="#" data-go="create-property">List a property</a></div>
<div id="listing-map" role="region" aria-label="Map of Michigan listings"></div>
<div class="mr-bar"><div><label>Maximum price<input type="number" min="0" id="f-max" placeholder="Any price"></label><label>Sort by<select id="f-sort"><option>Newest</option><option>Price low to high</option><option>Price high to low</option></select></label></div><div><button type="button" data-k="">All</button><button type="button" class="off" data-k="Property">Properties</button><button type="button" class="off" data-k="Business">Businesses</button></div></div>
<div class="mr-list" id="listings"></div></section>

<section class="mort">
<div class="wrap">
<h2>Mortgage calculator</h2>
<p class="sub">Estimate your monthly payment. Adjust the numbers to see principal, interest, taxes, insurance and more update instantly.</p>

<div class="calc">
<div class="col cin">
 <div class="fld"><label for="price">Home price</label>
  <div class="ival"><span>$</span><input id="price" type="text" inputmode="numeric" value="300,000"></div>
  <input id="priceR" type="range" min="50000" max="2000000" step="5000" value="300000"></div>

 <div class="fld"><label>Down payment</label>
  <div class="two">
   <div class="ival"><span>$</span><input id="down" type="text" inputmode="numeric" value="60,000"></div>
   <div class="ival"><input id="downPct" type="text" inputmode="decimal" value="20"><span>%</span></div>
  </div>
  <input id="downR" type="range" min="0" max="60" step="1" value="20"></div>

 <div class="fld"><label>Loan term</label>
  <div class="terms" id="terms">
   <button data-t="30" class="on">30-year</button><button data-t="20">20-year</button><button data-t="15">15-year</button><button data-t="10">10-year</button>
  </div></div>

 <div class="fld"><label for="rate">Interest rate</label>
  <div class="ival"><input id="rate" type="text" inputmode="decimal" value="6.5"><span>%</span></div>
  <input id="rateR" type="range" min="0" max="12" step="0.05" value="6.5"></div>

 <div class="adv">
  <h3>Taxes &amp; fees</h3>
  <div class="grid2">
   <div class="fld" style="margin:0"><label for="tax">Property tax / yr</label><div class="ival"><span>$</span><input id="tax" type="text" inputmode="numeric" value="3,600"></div></div>
   <div class="fld" style="margin:0"><label for="ins">Home insurance / yr</label><div class="ival"><span>$</span><input id="ins" type="text" inputmode="numeric" value="1,200"></div></div>
   <div class="fld" style="margin:0"><label for="hoa">HOA dues / mo</label><div class="ival"><span>$</span><input id="hoa" type="text" inputmode="numeric" value="0"></div></div>
   <div class="fld" style="margin:0"><label for="pmi">PMI rate / yr</label><div class="ival"><input id="pmi" type="text" inputmode="decimal" value="0.5"><span>%</span></div></div>
  </div>
 </div>
</div>

<div class="col cout">
 <svg class="donut" viewBox="0 0 200 200" id="donut" role="img" aria-label="Payment breakdown">
  <g id="segs"></g>
  <text class="center-amt" id="cAmt" x="100" y="98" text-anchor="middle"></text>
  <text class="center-lbl" id="cLbl" x="100" y="118" text-anchor="middle">PER MONTH</text>
 </svg>
 <ul class="legend" id="legend"></ul>
 <div class="extra"><span>Loan amount: <strong id="loanAmt"></strong></span><span>Total interest: <strong id="totInt"></strong></span></div>
 <p class="note">Estimate only, for illustration. Actual rates, taxes, insurance and PMI vary by lender, location and credit. This is not a loan offer or financial advice.</p>
</div>
</div>
</div>
</section>
<section class="mr-agent"><div class="in">
<div class="mr-row">
<div><div class="mr-eyebrow">WORK WITH MARYOTT</div><h2>Looking for an <em>investor-friendly realtor?</em></h2></div>
<div><div class="mr-label">THE MARYOTT ADVANTAGE</div><h3>An Investor's Perspective. <em>A Developer's Approach.</em></h3>
<p>Investment real estate demands more than market knowledge. It requires an understanding of capital deployment, construction economics, operational performance and exit strategy.</p>
<p>As a Michigan-licensed real estate professional and developer, Maryott provides strategic real estate representation backed by hands-on experience in acquisitions, development, asset repositioning and property operations.</p></div>
</div>
<div class="mr-row">
<div><div class="mr-label">THE OPERATIONAL ADVANTAGE</div><h3>Built Independently. Structured for Growth.</h3>
<p>An integrated real estate platform combining brokerage, development coordination and property management through established operating systems, dedicated personnel and strategic industry relationships.</p></div>
<ul class="mr-checks"><li><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 9l4 4 8-10"/></svg>In-House Leasing Operations</li><li><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 9l4 4 8-10"/></svg>Development &amp; Project Oversight</li><li><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 9l4 4 8-10"/></svg>Established Contractor Network</li><li><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 9l4 4 8-10"/></svg>Property &amp; Project Management Infrastructure</li><li><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 9l4 4 8-10"/></svg>Housing Agency Relationships</li><li><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 9l4 4 8-10"/></svg>Strategic Acquisition &amp; Disposition</li></ul>
</div>
<div class="mr-end"><div class="mr-label">ACQUISITION · DEVELOPMENT · STABILIZATION · OPERATIONS</div>
<div class="mr-btns"><a class="mr-create" href="#" data-go="contact">Discuss Your Investment Strategy</a><a class="mr-create alt" href="#" data-go="portfolio">Explore My Portfolio</a></div>
<p>Or call <a href="tel:+13138073133">313-807-3133</a></p></div>
</div></section>

<section class="svc"><div class="in">
<div class="svc-top">
<div class="svc-head">
<div class="svc-num">THE MARYOTT ADVANTAGE</div>
<h2 class="svc-lede"><span class="l1">Opportunity is identified.</span><em class="l2">Value is engineered.</em></h2>
</div>
<p class="svc-intro">Asset performance is engineered through strategic acquisitions, disciplined capital deployment, intentional development and proactive asset management. From initial feasibility through stabilization and disposition, every phase is an opportunity to create, protect and maximize value.</p>
</div>
<div class="svc-grid"><article class="svc-card"><span class="svc-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" fill="none" stroke="currentColor" stroke-width="1.1"/></svg></span><h3>Acquisition strategy</h3><p>Off-market sourcing, underwriting and deal structuring.</p></article><article class="svc-card"><span class="svc-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 21V10.5L12 4l7.5 6.5V21" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg></span><h3>Development &amp; design</h3><p>Concept, layout, renovation scope and materials.</p></article><article class="svc-card"><span class="svc-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="1.6" height="14" fill="currentColor"/><rect x="7.5" y="5" width="1.6" height="14" fill="currentColor"/><rect x="11" y="5" width="1.6" height="14" fill="currentColor"/><rect x="14.5" y="5" width="1.6" height="14" fill="currentColor"/><rect x="18" y="5" width="1.6" height="14" fill="currentColor"/></svg></span><h3>Compliance &amp; project management</h3><p>Inspections, contractor coordination and scheduling.</p></article><article class="svc-card"><span class="svc-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.1"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.1"/></svg></span><h3>Leasing &amp; stabilization</h3><p>In-house marketing, housing-agency ties and tenant operations.</p></article><article class="svc-card"><span class="svc-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" fill="currentColor"/></svg></span><h3>Hospitality repositioning</h3><p>Business acquisitions, brand refresh and event strategy.</p></article><article class="svc-card"><span class="svc-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="16" height="1.6" fill="currentColor"/><rect x="4" y="9.5" width="16" height="1.6" fill="currentColor"/><rect x="4" y="13" width="16" height="1.6" fill="currentColor"/><rect x="4" y="16.5" width="16" height="1.6" fill="currentColor"/></svg></span><h3>Asset operations</h3><p>Property management, maintenance and resident relations.</p></article></div>
</div></section>

<section class="mr-signup" aria-labelledby="signup-title"><div class="in">
<div><h2 id="signup-title">Sign up for <em>latest deals</em></h2><p>Tell us what you're looking for and we'll email you when new off-market properties and businesses are posted.</p></div>
<form id="deal-signup">
<label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
<label>First name <span class="req" aria-hidden="true">*</span><input name="first_name" autocomplete="given-name" required></label>
<label>Last name <span class="req" aria-hidden="true">*</span><input name="last_name" autocomplete="family-name" required></label>
<label>Email <span class="req" aria-hidden="true">*</span><input type="email" name="email" autocomplete="email" required></label>
<label>Phone<input type="tel" name="phone" autocomplete="tel"></label>
<label>Interested in<select name="interest"><option>Properties and businesses</option><option>Properties</option><option>Businesses</option></select></label>
<label>Budget<select name="budget"><option value="">Select a range</option><option>Under $100,000</option><option>$100,000 to $250,000</option><option>$250,000 to $500,000</option><option>$500,000 to $1 million</option><option>Over $1 million</option></select></label>
<label class="full">Preferred cities or areas<input name="areas"></label>
<label class="full">Preferred zip codes (example: 48214, 48208, ...)<input name="zip_codes" autocomplete="off" pattern="\\s*[0-9]{5}([,\\s]+[0-9]{5})*[,\\s]*" title="Enter 5-digit zip codes separated by commas, such as 48214, 48208"></label>
<label class="check full"><input type="checkbox" name="email_consent" required><span>Email me about new deals. I can unsubscribe at any time. <span class="req" aria-hidden="true">*</span></span></label>
<label class="check full"><input type="checkbox" name="contact_consent"><span>Maryott may also call or text me about deals.</span></label>
<div class="full mr-submit"><button type="submit">Sign up</button><span>* Required</span></div>
<p class="mr-status full" role="status"></p>
</form>
</div></section>
<section class="beyond">
<div class="beyond-hero">
<img class="beyond-bg" src="{{PORTRAIT}}" alt="Maryott Tijerina">
<div class="beyond-inner"><div class="beyond-text">
<div class="beyond-eyebrow"><span class="be-brand">MARYOTT REALTY</span><span class="be-sub">COMMERCIAL REAL ESTATE ADVISOR &amp; DEVELOPER</span></div>
<h2 class="beyond-h"><span>Beyond</span><em>Brokerage.</em></h2>
<p>Operating at the intersection of commercial real estate, investment strategy, and development, Maryott Realty artfully combines analytical rigor, market intelligence, and integrated execution capabilities to identify opportunities, optimize asset performance, and create enduring value.</p>
<a class="beyond-btn" href="#" data-go="contact">Connect With Maryott</a>
</div></div>
</div>
<div class="beyond-bar"><div class="be-barin">
<div class="be-logo"><strong>MARYOTT REALTY</strong><span>REAL ESTATE · NETWORK · ADVISORY</span></div>
<div class="be-contact"><a href="tel:+13138073133">313-807-3133</a> <i>|</i> <a href="mailto:Maryottrealty@gmail.com">Maryottrealty@gmail.com</a> <i>|</i> <a href="https://maryottrealty.com">maryottrealty.com</a></div>
</div></div>
</section>
<footer class="mr-footer"><div class="in"><span>Maryott Tijerina · Michigan licensed real estate agent with Premier Realty Services LLC</span><div><a href="tel:+13138073133">313-807-3133</a><a href="#" data-go="contact">Contact</a><a href="#" data-go="privacy">Privacy</a></div></div></footer>`;

/* Pin positions already approved for the current listings (approximate) */
var PIN={'629677e9':[42.587,-82.92],'f8583aea':[42.421,-82.945],'8dc405dc':[42.66,-83.385],'b33336e2':[42.638,-83.291],'b810a61f':[42.294,-83.31],'44687f16':[42.784,-83.24],'60c2e8d0':[42.4,-83.135]};
/* City centers for listings added later */
var CITY={'DETROIT':[42.36,-83.08],'CLINTON TWP':[42.587,-82.92],'CLINTON TOWNSHIP':[42.587,-82.92],'MOUNT CLEMENS':[42.597,-82.878],'PONTIAC':[42.638,-83.291],'INKSTER':[42.294,-83.31],'LAKE ORION':[42.784,-83.24],'OAKLAND COUNTY':[42.66,-83.385],'WAYNE COUNTY':[42.28,-83.28],'MACOMB COUNTY':[42.67,-82.91],'WASHTENAW COUNTY':[42.25,-83.84],'GENESEE COUNTY':[43.02,-83.71],'WARREN':[42.49,-83.03],'STERLING HEIGHTS':[42.58,-83.03],'DEARBORN':[42.32,-83.18],'DEARBORN HEIGHTS':[42.34,-83.27],'LIVONIA':[42.37,-83.35],'WESTLAND':[42.32,-83.4],'CANTON':[42.31,-83.48],'TROY':[42.61,-83.15],'SOUTHFIELD':[42.47,-83.22],'FARMINGTON HILLS':[42.5,-83.38],'ROCHESTER HILLS':[42.66,-83.15],'AUBURN HILLS':[42.69,-83.23],'WATERFORD':[42.69,-83.41],'NOVI':[42.48,-83.48],'ROYAL OAK':[42.49,-83.14],'OAK PARK':[42.46,-83.18],'FERNDALE':[42.46,-83.13],'HAZEL PARK':[42.46,-83.1],'MADISON HEIGHTS':[42.49,-83.11],'BIRMINGHAM':[42.55,-83.21],'HAMTRAMCK':[42.39,-83.05],'HIGHLAND PARK':[42.4,-83.1],'HARPER WOODS':[42.43,-82.92],'EASTPOINTE':[42.47,-82.95],'ROSEVILLE':[42.5,-82.94],'ST CLAIR SHORES':[42.5,-82.9],'REDFORD':[42.39,-83.29],'TAYLOR':[42.24,-83.27],'ROMULUS':[42.22,-83.4],'LINCOLN PARK':[42.25,-83.18],'WYANDOTTE':[42.21,-83.16],'ECORSE':[42.24,-83.15],'RIVER ROUGE':[42.27,-83.13],'YPSILANTI':[42.24,-83.61],'ANN ARBOR':[42.28,-83.74],'MONROE':[41.92,-83.4],'PORT HURON':[42.97,-82.43],'FLINT':[43.01,-83.69],'LANSING':[42.73,-84.55],'JACKSON':[42.25,-84.4],'SAGINAW':[43.42,-83.95],'BAY CITY':[43.59,-83.89],'MIDLAND':[43.62,-84.25],'KALAMAZOO':[42.29,-85.59],'BATTLE CREEK':[42.32,-85.18],'GRAND RAPIDS':[42.96,-85.67],'MUSKEGON':[43.23,-86.25],'HOLLAND':[42.79,-86.11],'BENTON HARBOR':[42.12,-86.45],'TRAVERSE CITY':[44.76,-85.62]};

function mount(host,hooks){
 hooks=hooks||{};
 ['getListings','openListing','photoUrl','go','submitSignup'].forEach(function(k){if(typeof hooks[k]!=='function')throw new Error('MaryottHome.mount needs '+k)});
 var A=window.MaryottHomeAssets;
 if(!A)throw new Error('Load maryott-home-assets.js before maryott-home.js');
 var L=A.L,BASE=A.base;
 if(!document.getElementById('mlex-fonts')){var fs=document.createElement('style');fs.id='mlex-fonts';fs.textContent=A.fontCss;document.head.appendChild(fs)}
 var root=host.shadowRoot||host.attachShadow({mode:'open'});
 root.innerHTML='<style>'+CSS+'</style><div class="mh" lang="en">'+HTML.replace('{{HERO}}',A.hero).replace('{{PORTRAIT}}',A.portrait)+'</div>';
 var wrap=root.querySelector('.mh');

 /* ---------- Mortgage calculator ---------- */
 (function(){
var COL={pi:'#431f2c',tax:'#c6a24e',ins:'#8d6f52',hoa:'#d8b667',pmi:'#6e4a3a'};
var NAME={pi:'Principal & interest',tax:'Property tax',ins:'Home insurance',hoa:'HOA dues',pmi:'PMI'};
var loanTerm=30;
var E=function(id){return root.getElementById(id);};
var num=function(v){v=(''+v).replace(/[^0-9.]/g,'');return parseFloat(v)||0;};
var money=function(n){return '$'+Math.round(n).toLocaleString('en-US');};
var money2=function(n){return '$'+n.toLocaleString('en-US',{maximumFractionDigits:0});};
var commas=function(n){return Math.round(n).toLocaleString('en-US');};

function calc(){
 var price=num(E('price').value);
 var down=num(E('down').value);
 if(down>price)down=price;
 var term=loanTerm;
 var rate=num(E('rate').value);
 var tax=num(E('tax').value), ins=num(E('ins').value), hoa=num(E('hoa').value), pmiR=num(E('pmi').value);
 var loan=Math.max(0,price-down);
 var n=term*12, c=rate/1200;
 var pi = c>0 ? loan*c*Math.pow(1+c,n)/(Math.pow(1+c,n)-1) : (n? loan/n:0);
 var mtax=tax/12, mins=ins/12;
 var pmi = (price>0 && down/price < 0.2) ? loan*(pmiR/100)/12 : 0;
 var parts=[['pi',pi],['tax',mtax],['ins',mins],['hoa',hoa],['pmi',pmi]];
 var total=parts.reduce(function(s,p){return s+p[1];},0);

 // donut
 var R=78, C=2*Math.PI*R, off=0, segs='';
 parts.forEach(function(p){
  if(p[1]<=0) return;
  var frac= total>0 ? p[1]/total : 0, len=frac*C;
  segs+='<circle cx="100" cy="100" r="'+R+'" fill="none" stroke="'+COL[p[0]]+'" stroke-width="20" stroke-dasharray="'+len.toFixed(2)+' '+(C-len).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 100 100)"></circle>';
  off+=len;
 });
 if(total<=0) segs='<circle cx="100" cy="100" r="'+R+'" fill="none" stroke="#e5d8c4" stroke-width="20"></circle>';
 E('segs').innerHTML=segs;
 E('cAmt').textContent=money(total);

 // legend
 var leg='';
 parts.forEach(function(p){
  if(p[1]<=0 && (p[0]=='hoa'||p[0]=='pmi')) return;
  leg+='<li><span class="sw" style="background:'+COL[p[0]]+'"></span><span class="nm">'+NAME[p[0]]+'</span><span class="vl">'+money(p[1])+'</span></li>';
 });
 E('legend').innerHTML=leg;
 E('loanAmt').textContent=money(loan);
 E('totInt').textContent=money(pi*n-loan);
}

// sync helpers
function fmtField(id){var el=E(id);el.value=commas(num(el.value));}
function syncDownFromPct(){var price=num(E('price').value),pct=num(E('downPct').value);E('down').value=commas(price*pct/100);E('downR').value=Math.min(60,pct);}
function syncPctFromDown(){var price=num(E('price').value),d=num(E('down').value);var pct=price>0?d/price*100:0;E('downPct').value=(Math.round(pct*10)/10);E('downR').value=Math.min(60,pct);}

// events
E('priceR').addEventListener('input',function(){E('price').value=commas(this.value);syncDownFromPct();calc();});
E('price').addEventListener('input',function(){E('priceR').value=Math.min(2000000,Math.max(50000,num(this.value)));syncDownFromPct();calc();});
E('downR').addEventListener('input',function(){E('downPct').value=this.value;syncDownFromPct();calc();});
E('downPct').addEventListener('input',function(){syncDownFromPct();calc();});
E('down').addEventListener('input',function(){syncPctFromDown();calc();});
E('rateR').addEventListener('input',function(){E('rate').value=this.value;calc();});
E('rate').addEventListener('input',function(){E('rateR').value=Math.min(12,Math.max(0,num(this.value)));calc();});
['tax','ins','hoa','pmi'].forEach(function(id){E(id).addEventListener('input',calc);});
root.querySelectorAll('#terms button').forEach(function(btn){
 btn.addEventListener('click',function(){
  root.querySelectorAll('#terms button').forEach(function(b){b.classList.remove('on');});
  btn.classList.add('on');loanTerm=+btn.dataset.t;calc();
 });
});
// tidy formatting on blur
['price','down','tax','ins','hoa'].forEach(function(id){E(id).addEventListener('blur',function(){fmtField(id);});});
calc();

 })();

 /* ---------- Listings and map ---------- */
 var LISTINGS=[],loaded=false,loadFailed=false,kind='',query='';
 var $=function(id){return root.getElementById(id)};
 var list=$('listings'),max=$('f-max'),sort=$('f-sort');
 function cityKey(c){return String(c||'').toUpperCase().replace(/[.,]/g,' ').replace(/\s+/g,' ').trim().replace(/ (MI|MICHIGAN)$/,'')}
 function cityLabel(c){return cityKey(c).toLowerCase().replace(/(^|[\s-])[a-z]/g,function(m){return m.toUpperCase()})+', MI'}
 function normal(l){
  var id=String(l.id),p=typeof l.lat==='number'&&typeof l.lng==='number'?[l.lat,l.lng]:PIN[id.slice(0,8)];
  if(!p&&(p=CITY[cityKey(l.city)])){ /* nudge so two listings in one city do not stack */
   var h=0;for(var i=0;i<id.length;i++)h=(h*31+id.charCodeAt(i))%997;
   p=[p[0]+(h%31-15)/700,p[1]+(h%29-14)/500]}
  return{id:l.id,kind:l.kind,category:l.category||'',title:l.title||'',city:cityLabel(l.city),price:Number(l.price)||0,pos:p,raw:l,place:String(l.city||'')}}
 var small=innerWidth<760,map=L.map($('listing-map'),{preferCanvas:true,scrollWheelZoom:false,minZoom:5,maxZoom:11,zoomSnap:.5,maxBounds:[[39.5,-93],[49.5,-79]]}).setView(small?[43.35,-84.7]:[43.25,-84.75],small?6.5:7.5);
 map.attributionControl.setPrefix(false);map.attributionControl.addAttribution('Map: Natural Earth');
 var o={interactive:false},line=function(c,w){return L.polyline([],Object.assign({color:c,weight:w,smoothFactor:1},o))};
 var minor=line('#fff',1.4).setLatLngs(BASE.roads.c);line('#f7b8a0',1.2).setLatLngs(BASE.roads.b).addTo(map);
 var major=line('#e8829c',2.2).setLatLngs(BASE.roads.a).addTo(map);
 L.polygon(BASE.lakes,Object.assign({color:'#8fc3d2',weight:.8,fillColor:'#aad3df',fillOpacity:1},o)).addTo(map);
 line('#a294b5',1.6).setLatLngs(BASE.borders).addTo(map);
 var labels=L.layerGroup().addTo(map),pinLayer=L.layerGroup().addTo(map);
 function drawBase(){
  var z=map.getZoom();if(z>=8)minor.addTo(map).bringToBack();else minor.remove();
  major.setStyle({weight:z<7?1.5:z<9?2.2:3.5});
  labels.clearLayers();var used=[],b=map.getBounds().pad(.1),pins=shown().filter(function(l){return l.pos}).map(function(l){return map.latLngToLayerPoint(l.pos)});
  BASE.cities.forEach(function(c){
   if(!b.contains([c[1],c[2]]))return;
   var p=map.latLngToLayerPoint([c[1],c[2]]),big=c[0]==='Detroit',w=c[0].length*(big?9:7.2)/2+5,box=[p.x-w,p.y-4,p.x+w,p.y+(big?25:21)];
   if(used.some(function(u){return box[0]<u[2]&&box[2]>u[0]&&box[1]<u[3]&&box[3]>u[1]}))return;
   if(!big&&pins.some(function(q){return box[0]<q.x+16&&box[2]>q.x-16&&box[1]<q.y&&box[3]>q.y-44}))return;
   used.push(box);var s=document.createElement('span');s.textContent=c[0];
   L.marker([c[1],c[2]],{interactive:false,keyboard:false,icon:L.divIcon({className:'city'+(big?' big':''),html:s,iconSize:[0,0]})}).addTo(labels)})}
 map.on('zoomend moveend',drawBase);
 function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
 function money(n){return'$'+n.toLocaleString('en-US')}
 function plain(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
 function shown(){var m=+max.value||Infinity,a=LISTINGS.filter(function(l){return(!kind||l.kind===kind)&&l.price<=m&&(!query||plain([l.title,l.city,l.category,l.kind].map(function(x){return x+' '+(tr(x)||'')}).join(' ')).indexOf(query)>-1)});
  if(sort.selectedIndex)a.sort(function(p,q){return(p.price-q.price)*(sort.selectedIndex===1?1:-1)});return a}
 /* Every link to a description goes through here, into the site's own screen */
 function listingLink(l,content){
  var a=el('a'),u=hooks.listingUrl&&hooks.listingUrl(l.id);a.href=u||'#';a.append(content);
  a.addEventListener('click',function(e){if(u&&(e.metaKey||e.ctrlKey||e.shiftKey))return;e.preventDefault();hooks.openListing(l.id)});return a}
 var HOUSE='<svg viewBox="0 0 36 46" aria-hidden="true"><path d="M18 45C13 33 2 28 2 17a16 16 0 0 1 32 0c0 11-11 16-16 28z" fill="#6f6f6f"/><path d="M18 9l-9 8h2.500v7h5v-5h3v5h5v-7H27z" fill="#fff"/></svg>';
 function draw(){var a=shown();map.closePopup();pinLayer.clearLayers();list.textContent='';
  a.forEach(function(l){
   var m=null;if(l.pos){
    var p=el('div');p.append(el('strong','',l.title),el('div','',money(l.price)+' · '+l.city),el('small','','Approximate location'),el('br'),listingLink(l,'View listing'));
    m=L.marker(l.pos,{title:l.title,alt:l.title+', '+l.city+', '+money(l.price),icon:L.divIcon({className:'pin',html:HOUSE,iconSize:[36,46],iconAnchor:[18,45],popupAnchor:[0,-40]})}).bindPopup(p,small?{maxWidth:220,minWidth:180,autoPanPaddingTopLeft:[62,8]}:{}).addTo(pinLayer)}
   var c=el('article','mr-item'),src=hooks.photoUrl(l.raw);
   if(src){var im=el('img','mr-photo');im.loading='lazy';im.width=836;im.height=414;im.alt='Photo: '+l.title;im.src=src;c.append(listingLink(l,im))}
   var h=el('h3');h.append(listingLink(l,l.title));
   var w=el('p');w.append(document.createTextNode(l.place),document.createTextNode(l.category?' · ':''),document.createTextNode(l.category));
   c.append(el('div','mr-tagline',l.kind==='Business'?'Business for sale':'Off-market'),h,w,el('p','pr',money(l.price)));
   var acts=el('div','mr-acts');var view=listingLink(l,'View listing');view.className='mr-view';acts.append(view);
   if(hooks.toggleSaved){var sv=el('button','mr-save',hooks.isSaved(l.id)?'Saved ✓':'Save');sv.type='button';sv.onclick=function(){hooks.toggleSaved(l.id);var on=hooks.isSaved(l.id);sv.textContent=on?'Saved ✓':'Save';sv.setAttribute('aria-pressed',on)};sv.setAttribute('aria-pressed',hooks.isSaved(l.id));acts.append(sv)}
   if(m){var b=el('button','','Show on map');b.type='button';b.setAttribute('aria-label','Show '+l.title+' on map');
    b.onclick=function(){$('listing-map').scrollIntoView({block:'center'});map.setView(l.pos,10,{animate:false});m.openPopup()};acts.append(b)}
   c.append(acts);list.append(c)});
  if(!a.length&&(loaded||loadFailed)){var e=el('div','mr-none');
   if(loadFailed)e.append(el('h3','','Listings could not load'),el('p','','Please refresh the page or call 313-807-3133.'));
   else if(LISTINGS.length)e.append(el('h3','','No listings match'),el('p','','Try a higher price or another type.'));
   else e.append(el('h3','','No listings posted yet'));
   list.append(e)}
  drawBase()}
 function setKind(k){kind=k;root.querySelectorAll('[data-k]').forEach(function(b){var on=b.dataset.k===k;b.classList.toggle('off',!on);b.setAttribute('aria-pressed',on)})}
 root.querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){setKind(b.dataset.k);draw()}});
 setKind('');max.oninput=sort.onchange=draw;
 function refresh(){return Promise.resolve().then(hooks.getListings).then(function(d){
   LISTINGS=(d||[]).filter(function(l){return l.status===undefined||l.status==='live'}).map(normal);loaded=true;loadFailed=false;draw()
  }).catch(function(e){console.error('Maryott homepage listings:',e);loadFailed=true;draw()})}
 /* Options keep their English value, so sign-ups arrive the same in either language */
 root.querySelectorAll('option').forEach(function(o){if(!o.hasAttribute('value'))o.setAttribute('value',o.textContent)});
 var ro=new ResizeObserver(function(){map.invalidateSize({animate:false})});ro.observe($('listing-map'));

 /* ---------- Search, menu and buttons ---------- */
 function scrollTo(sel){root.querySelector(sel).scrollIntoView({behavior:'smooth',block:'start'})}
 var sBox=root.querySelector('.search input'),sType=root.querySelector('.search select');
 function search(){query=plain(sBox.value.trim());setKind(['','Property','Business'][sType.selectedIndex]);draw();scrollTo('.sec')}
 root.querySelector('.search button').onclick=search;
 sBox.addEventListener('keydown',function(e){if(e.key==='Enter')search()});
 var nav=$('mainnav'),mb=$('menubtn');
 function menu(open){nav.classList.toggle('open',open);mb.setAttribute('aria-expanded',open)}
 mb.onclick=function(){menu(!nav.classList.contains('open'))};
 wrap.addEventListener('click',function(e){
  var a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();menu(false);
  var g=a.dataset.go;
  if(g==='top')scrollTo('.top');
  else if(g==='listings'||g==='portfolio')scrollTo('.sec');
  else if(g==='off-market'){setKind('Property');draw();scrollTo('.sec')}
  else if(g==='services')scrollTo('.svc');
  else hooks.go(g)});

 /* ---------- Sign up ---------- */
 var form=$('deal-signup'),status=form.querySelector('.mr-status'),send=form.querySelector('button[type=submit]');
 form.addEventListener('submit',function(e){
  e.preventDefault();var d={};new FormData(form).forEach(function(v,k){d[k]=v});
  d.email_consent=form.elements.email_consent.checked;d.contact_consent=form.elements.contact_consent.checked;
  send.disabled=true;status.textContent='Sending…';
  Promise.resolve().then(function(){return hooks.submitSignup(d)}).then(function(m){status.textContent=typeof m==='string'?m:'Thank you. You are signed up.';if(typeof m!=='string')form.reset()})
   .catch(function(){status.textContent='That did not go through. Please try again or call 313-807-3133.'})
   .then(function(){send.disabled=false})});

 /* ---------- English / Español ---------- */
 var DICT={"NETWORK · REAL ESTATE · ADVISORY": "NETWORK · BIENES RAÍCES · ASESORÍA", "REAL ESTATE · NETWORK · ADVISORY": "BIENES RAÍCES · NETWORK · ASESORÍA", "Marketplace": "Mercado", "Saved": "Guardados", "My listings": "Mis anuncios", "Contractors": "Contratistas", "Contact": "Contacto", "+ Create listing": "+ Crear anuncio", "INVESTOR MARKETPLACE": "MERCADO DE INVERSIONISTAS", "Find your next investment.": "Encuentre su próxima inversión.", "Discover real estate investments and business acquisition opportunities across multiple asset classes.": "Descubra inversiones inmobiliarias y oportunidades de adquisición de negocios en múltiples clases de activos.", "Explore off-market opportunities.": "Explore oportunidades fuera del mercado.", "Showcase your assets, establish valuable industry connections and gain access to exclusive developer pricing on construction materials, interior finishes and property improvement products.": "Muestre sus activos, establezca valiosas conexiones en la industria y obtenga acceso a precios exclusivos de desarrollador en materiales de construcción, acabados interiores y productos para la mejora de propiedades.", "All assets": "Todos los activos", "Properties": "Propiedades", "Businesses": "Negocios", "Explore marketplace": "Explorar el mercado", "DISCOVER": "DESCUBRIR", "ACQUIRE": "ADQUIRIR", "LIST": "PUBLICAR", "CONNECT": "CONECTAR", "DEVELOP": "DESARROLLAR", "OFF-MARKET": "FUERA DEL MERCADO", "COMPLIANCE": "CUMPLIMIENTO", "LEASING": "ARRENDAMIENTO", "Investor services": "Servicios para inversionistas", "Off-market properties": "Propiedades fuera del mercado", "Share a property with qualified investors while keeping the street address private until you're ready.": "Comparta una propiedad con inversionistas calificados manteniendo privada la dirección hasta que usted esté listo.", "List a property": "Publicar una propiedad", "Businesses for sale": "Negocios en venta", "Turn your asking price, financials and included assets into a polished, ready-to-post listing.": "Convierta su precio de venta, finanzas y activos incluidos en un anuncio pulido y listo para publicar.", "Advertise a business": "Anunciar un negocio", "Connecting Projects With Professionals": "Conectamos proyectos con profesionales", "Request a trusted local referral by trade, project scope and budget, drawn from Maryott's vetted network.": "Solicite una referencia local de confianza por oficio, alcance del proyecto y presupuesto, de la red verificada de Maryott.", "Request a referral": "Solicitar una referencia", "WORK WITH MARYOTT": "TRABAJE CON MARYOTT", "Looking for an": "¿Busca un", "investor-friendly realtor?": "agente inmobiliario especializado en inversionistas?", "THE MARYOTT ADVANTAGE": "LA VENTAJA MARYOTT", "An Investor's Perspective.": "La perspectiva de un inversionista.", "A Developer's Approach.": "El enfoque de un desarrollador.", "Investment real estate demands more than market knowledge. It requires an understanding of capital deployment, construction economics, operational performance and exit strategy.": "La inversión inmobiliaria exige más que conocimiento del mercado. Requiere comprender el despliegue de capital, la economía de la construcción, el desempeño operativo y la estrategia de salida.", "As a Michigan-licensed real estate professional and developer, Maryott provides strategic real estate representation backed by hands-on experience in acquisitions, development, asset repositioning and property operations.": "Como profesional inmobiliaria y desarrolladora con licencia en Michigan, Maryott ofrece una representación inmobiliaria estratégica respaldada por experiencia práctica en adquisiciones, desarrollo, reposicionamiento de activos y operación de propiedades.", "THE OPERATIONAL ADVANTAGE": "LA VENTAJA OPERATIVA", "Built Independently. Structured for Growth.": "Construida de forma independiente. Estructurada para crecer.", "An integrated real estate platform combining brokerage, development coordination and property management through established operating systems, dedicated personnel and strategic industry relationships.": "Una plataforma inmobiliaria integrada que combina corretaje, coordinación de desarrollo y administración de propiedades mediante sistemas operativos establecidos, personal dedicado y relaciones estratégicas en la industria.", "In-House Leasing Operations": "Operaciones de arrendamiento internas", "Development & Project Oversight": "Supervisión de desarrollo y proyectos", "Established Contractor Network": "Red de contratistas establecida", "Property & Project Management Infrastructure": "Infraestructura de administración de propiedades y proyectos", "Housing Agency Relationships": "Relaciones con agencias de vivienda", "Strategic Acquisition & Disposition": "Adquisición y disposición estratégica", "ACQUISITION · DEVELOPMENT · STABILIZATION · OPERATIONS": "ADQUISICIÓN · DESARROLLO · ESTABILIZACIÓN · OPERACIONES", "Discuss Your Investment Strategy": "Converse sobre su estrategia de inversión", "Explore My Portfolio": "Explorar mi portafolio", "Or call": "O llame al", "Opportunity is identified.": "Se identifica la oportunidad.", "Value is engineered.": "Se construye el valor.", "Asset performance is engineered through strategic acquisitions, disciplined capital deployment, intentional development and proactive asset management. From initial feasibility through stabilization and disposition, every phase is an opportunity to create, protect and maximize value.": "El desempeño de los activos se logra mediante adquisiciones estratégicas, un despliegue disciplinado de capital, un desarrollo intencional y una administración proactiva de activos. Desde la viabilidad inicial hasta la estabilización y la venta, cada fase es una oportunidad para crear, proteger y maximizar el valor.", "Acquisition strategy": "Estrategia de adquisición", "Off-market sourcing, underwriting and deal structuring.": "Búsqueda fuera del mercado, análisis y estructuración de operaciones.", "Development & design": "Desarrollo y diseño", "Concept, layout, renovation scope and materials.": "Concepto, distribución, alcance de renovación y materiales.", "Compliance & project management": "Cumplimiento y gestión de proyectos", "Inspections, contractor coordination and scheduling.": "Inspecciones, coordinación de contratistas y programación.", "Leasing & stabilization": "Arrendamiento y estabilización", "In-house marketing, housing-agency ties and tenant operations.": "Marketing interno, agencias de vivienda y operaciones con inquilinos.", "Hospitality repositioning": "Reposicionamiento de hospitalidad", "Business acquisitions, brand refresh and event strategy.": "Adquisición de negocios, renovación de marca y estrategia de eventos.", "Asset operations": "Operaciones de activos", "Property management, maintenance and resident relations.": "Administración de propiedades, mantenimiento y relaciones con residentes.", "List your": "Publique su", "off market here!": "propiedad fuera del mercado aquí.", "Share it with investors. Your street address stays private.": "Compártala con inversionistas. Su dirección permanece privada.", "Maximum price": "Precio máximo", "Sort by": "Ordenar por", "Newest": "Más recientes", "Price low to high": "Precio de menor a mayor", "Price high to low": "Precio de mayor a menor", "All": "Todos", "Mortgage calculator": "Calculadora de hipoteca", "Estimate your monthly payment. Adjust the numbers to see principal, interest, taxes, insurance and more update instantly.": "Calcule su pago mensual. Ajuste los números para ver el capital, los intereses, los impuestos, el seguro y más actualizarse al instante.", "Home price": "Precio de la vivienda", "Down payment": "Enganche", "Loan term": "Plazo del préstamo", "30-year": "30 años", "20-year": "20 años", "15-year": "15 años", "10-year": "10 años", "Interest rate": "Tasa de interés", "Taxes & fees": "Impuestos y cargos", "Property tax / yr": "Impuesto predial / año", "Home insurance / yr": "Seguro de vivienda / año", "HOA dues / mo": "Cuotas de HOA / mes", "PMI rate / yr": "Tasa de PMI / año", "Loan amount:": "Monto del préstamo:", "Total interest:": "Interés total:", "Estimate only, for illustration. Actual rates, taxes, insurance and PMI vary by lender, location and credit. This is not a loan offer or financial advice.": "Solo una estimación, con fines ilustrativos. Las tasas, impuestos, seguros y PMI reales varían según el prestamista, la ubicación y el crédito. Esto no es una oferta de préstamo ni asesoría financiera.", "Sign up for": "Suscríbase a", "latest deals": "las últimas ofertas", "Tell us what you're looking for and we'll email you when new off-market properties and businesses are posted.": "Díganos qué está buscando y le enviaremos un correo cuando se publiquen nuevas propiedades y negocios fuera del mercado.", "First name": "Nombre", "Last name": "Apellido", "Email": "Correo electrónico", "Phone": "Teléfono", "Interested in": "Interesado en", "Properties and businesses": "Propiedades y negocios", "Budget": "Presupuesto", "Select a range": "Seleccione un rango", "Under $100,000": "Menos de $100,000", "$100,000 to $250,000": "$100,000 a $250,000", "$250,000 to $500,000": "$250,000 a $500,000", "$500,000 to $1 million": "$500,000 a $1 millón", "Over $1 million": "Más de $1 millón", "Preferred cities or areas": "Ciudades o áreas preferidas", "Preferred zip codes (example: 48214, 48208, ...)": "Códigos postales preferidos (ejemplo: 48214, 48208, ...)", "Email me about new deals. I can unsubscribe at any time.": "Envíenme correos sobre nuevas ofertas. Puedo cancelar la suscripción en cualquier momento.", "Maryott may also call or text me about deals.": "Maryott también puede llamarme o enviarme mensajes sobre ofertas.", "Sign up": "Suscribirse", "* Required": "* Obligatorio", "COMMERCIAL REAL ESTATE ADVISOR & DEVELOPER": "ASESORA Y DESARROLLADORA DE BIENES RAÍCES COMERCIALES", "Beyond": "Más allá del", "Brokerage.": "corretaje.", "Operating at the intersection of commercial real estate, investment strategy, and development, Maryott Realty artfully combines analytical rigor, market intelligence, and integrated execution capabilities to identify opportunities, optimize asset performance, and create enduring value.": "Operando en la intersección de los bienes raíces comerciales, la estrategia de inversión y el desarrollo, Maryott Realty combina con maestría rigor analítico, inteligencia de mercado y capacidades de ejecución integradas para identificar oportunidades, optimizar el desempeño de los activos y crear valor duradero.", "Connect With Maryott": "Conecte con Maryott", "Maryott Tijerina · Michigan licensed real estate agent with Premier Realty Services LLC": "Maryott Tijerina · Agente inmobiliaria con licencia en Michigan con Premier Realty Services LLC", "Privacy": "Privacidad", "REAL ESTATE · DEVELOPMENT · ADVISORY": "BIENES RAÍCES · DESARROLLO · ASESORÍA", "PER MONTH": "POR MES", "City, industry or property type": "Ciudad, industria o tipo de propiedad", "Any price": "Cualquier precio", "Asset type": "Tipo de activo", "Search listings": "Buscar anuncios", "Browse the marketplace": "Explorar el mercado", "Map of Michigan listings": "Mapa de anuncios en Michigan", "Payment breakdown": "Desglose del pago", "Principal & interest": "Capital e intereses", "Property tax": "Impuesto predial", "Home insurance": "Seguro de vivienda", "HOA dues": "Cuotas de HOA", "Show on map": "Ver en el mapa", "Approximate location": "Ubicación aproximada", "Exact location": "Ubicación exacta", "Property": "Propiedad", "Business": "Negocio", "View listing": "Ver anuncio", "Menu": "Menú", "Sending…": "Enviando…", "Thank you. You are signed up.": "Gracias. Su suscripción quedó registrada.", "That did not go through. Please try again or call 313-807-3133.": "No se pudo enviar. Inténtelo de nuevo o llame al 313-807-3133.", "No listings match": "Ningún anuncio coincide", "Try a higher price or another type.": "Pruebe con un precio más alto u otro tipo.", "Listings could not load": "No se pudieron cargar los anuncios", "Please refresh the page or call 313-807-3133.": "Actualice la página o llame al 313-807-3133.", "No listings posted yet": "Aún no hay anuncios publicados", "Your email app should now be open with your details filled in. You are not signed up until you press Send there.": "Su aplicación de correo debería abrirse con sus datos. Su suscripción no se completa hasta que presione Enviar allí."};
 /* hooks.dictionary: extra English-to-Spanish text, such as listing titles */
 function tr(k){var x=hooks.dictionary,m;if(DICT[k]!==undefined)return DICT[k];if(x&&Object.prototype.hasOwnProperty.call(x,k))return x[k];
  if(m=/^Photo: (.*)$/.exec(k))return'Foto: '+(tr(m[1])||m[1]);if(m=/^Show (.*) on map$/.exec(k))return'Ver '+(tr(m[1])||m[1])+' en el mapa'}
 var ATTR=['placeholder','aria-label','title','alt'];
 var lang='en', busy=false;
 function tText(node,toES){
  var raw=node.nodeValue; if(!raw) return; var key=raw.trim(); if(!key) return;
  if(toES){ var es=tr(key); if(es!==undefined&&es!==key){ node.__en=raw; node.nodeValue=raw.replace(key,function(){return es}); } }
  else { if(node.__en!==undefined){ node.nodeValue=node.__en; delete node.__en; } }
 }
 function walk(node,toES){
  if(node.nodeType===3){ tText(node,toES); return; }
  if(node.nodeType!==1) return;
  var tag=node.tagName;
  if(tag==='SCRIPT'||tag==='STYLE'||tag==='NOSCRIPT') return;
  if(node.id==='langtoggle') return;
  for(var i=0;i<ATTR.length;i++){ var a=ATTR[i]; if(node.hasAttribute(a)){
    var v=node.getAttribute(a), k=v.trim(), d='data-en-'+a;
    if(toES){ var es=tr(k); if(es!==undefined&&es!==k&&!node.hasAttribute(d)){ node.setAttribute(d,v); node.setAttribute(a,es); } }
    else { if(node.hasAttribute(d)){ node.setAttribute(a,node.getAttribute(d)); node.removeAttribute(d); } }
  }}
  var kids=node.childNodes; for(var j=0;j<kids.length;j++) walk(kids[j],toES);
 }
 function apply(l){
  busy=true;
  lang=l; draw();
  walk(wrap, l==='es');
  var b=root.getElementById('langtoggle'); if(b) b.textContent=(l==='es')?'English':'Español';
  wrap.setAttribute('lang', l);
  try{ localStorage.setItem('mlex_lang', l); }catch(e){}
  busy=false;
  if(hooks.onLanguage)hooks.onLanguage(l);
 }

 var mo=new MutationObserver(function(ms){if(lang!=='es')return;
  ms.forEach(function(m){if(m.type==='characterData')tText(m.target,true);else m.addedNodes.forEach(function(n){walk(n,true)})})});
 mo.observe(wrap,{subtree:true,childList:true,characterData:true});
 $('langtoggle').addEventListener('click',function(){apply(lang==='es'?'en':'es')});
 var saved;try{saved=localStorage.getItem('mlex_lang')}catch(e){}
 if(saved==='es')apply('es');

 refresh();
 return{refresh:refresh,setLanguage:apply,language:function(){return lang},translate:function(k){return lang==='es'&&tr(k)||k},translateTree:function(n){walk(n,lang==='es')},destroy:function(){mo.disconnect();ro.disconnect();map.remove();root.innerHTML=''}};
}
window.MaryottHome={mount:mount};
})();
