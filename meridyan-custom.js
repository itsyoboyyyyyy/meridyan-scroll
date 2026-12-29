(function(){
  var __ox=document.createElement('style');
  var __mob=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)||window.innerWidth<850;
  __ox.textContent=__mob?'html,body{overflow-x:clip!important}':'html{overflow-x:clip!important}';
  __ox.textContent+='html,body{background:#101820}';
  (document.head||document.documentElement).appendChild(__ox);

  var path=location.pathname.toLowerCase();
  var isHome=path==='/'||path===''||path.indexOf('home')!==-1;
  var isCheckout=path.indexOf('checkout')!==-1;
  var embedded=window.parent&&window.parent!==window;

  if(embedded){
    var __ec=document.createElement('style');
    __ec.textContent='#SITE_HEADER,#SITE_FOOTER{display:none!important}body.md-wixmob{padding-top:0!important}';
    (document.head||document.documentElement).appendChild(__ec);
  }
  var mobileUA=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  var isPhone=mobileUA||window.innerWidth<850;

  var wixMobVp=!!document.querySelector('meta#wixMobileViewport');
  if(wixMobVp)document.body&&document.body.classList.add('md-wixmob');

  var __mm=document.createElement('style');
  __mm.textContent='@media(max-width:850px){'+
    'body.md-wixmob{padding-top:74px!important}'+
    'body.md-wixmob #meridyan-sticky-nav{height:74px!important;background:transparent!important}'+
    'body.md-wixmob #meridyan-mobile-menu{top:74px!important}'+
    'body.md-wixmob #meridyan-mega-frame{top:74px!important}'+
    'body.md-wixmob #SITE_HEADER{display:none!important}'+
    '}';
  (document.head||document.documentElement).appendChild(__mm);

  if(!__mob){
    var __bs=document.createElement('style');
    __bs.textContent='body{overflow-y:visible!important;height:auto!important;min-height:100%}';
    (document.head||document.documentElement).appendChild(__bs);
  }

  if(!mobileUA&&window.innerWidth<500&&(window.screen.width||0)>1000){
    if(!sessionStorage.getItem('md-y')){sessionStorage.setItem('md-y','1');location.reload();}
  }

  var smallCanvas=window.innerWidth<500&&(window.screen.width||0)>700;
  // Homepage always needs the real device viewport on mobile — its Wix
  // 320px canvas scales everything ~1.2x (enlarged text, clipped copy).
  // Other wixMobileViewport pages keep Wix's canvas as before.
  var needVp=(isPhone||smallCanvas)&&(isHome||!wixMobVp);
  if(needVp){
    var VP='width=device-width,initial-scale=1,viewport-fit=cover';
    var vhide=document.createElement('style');
    vhide.id='meridyan-vp-hide';
    vhide.textContent='html{opacity:0;transition:opacity .25s ease}';
    (document.head||document.documentElement).appendChild(vhide);
    function revealVp(){
      if(vhide&&vhide.parentNode)vhide.textContent='html{opacity:1;transition:opacity .25s ease}';
    }
    function forceVp(){
      var vps=document.querySelectorAll('meta[name="viewport"]');
      for(var i=0;i<vps.length;i++){
        if(!isHome&&vps[i].id==='wixMobileViewport')continue;
        var c=vps[i].getAttribute('content')||'';
        if(c.indexOf('device-width')===-1||c.indexOf('viewport-fit')===-1)vps[i].setAttribute('content',VP);
      }
    }
    forceVp();
    window.addEventListener('load',function(){forceVp();setTimeout(revealVp,400);});
    window.addEventListener('resize',forceVp);
    setInterval(forceVp,1500);
    setTimeout(revealVp,2500);
  }

  if(isCheckout&&!embedded){
    var cs=document.createElement('style');
    cs.textContent='html{scrollbar-width:none}html::-webkit-scrollbar{display:none}';
    document.head.appendChild(cs);
  }

  function measure(){
    var pc=document.getElementById('PAGES_CONTAINER');
    if(pc&&pc.offsetHeight>0)return pc.offsetHeight;
    var h=0;
    var sc=document.getElementById('SITE_CONTAINER');
    if(sc)h=Math.max(h,sc.offsetHeight);
    if(document.body)h=Math.max(h,document.body.scrollHeight);
    return h||document.documentElement.scrollHeight;
  }
  function sendResize(){
    if(embedded)window.parent.postMessage({meridyanResize:measure()},'*');
  }
  sendResize();
  window.addEventListener('load',function(){sendResize();setTimeout(sendResize,1200);setTimeout(sendResize,3000);});
  if(window.ResizeObserver&&document.body){
    new ResizeObserver(sendResize).observe(document.body);
  }

  if(isHome){
    // Homepage is a full-frame iframe — the md-wixmob 74px top padding
    // pushes it down and leaves a colored gap. Zero it on home only.
    var hs=document.createElement('style');
    hs.textContent='body.md-wixmob{padding-top:0!important}';
    document.head.appendChild(hs);

    var s=document.createElement('style');
    s.textContent='html{scrollbar-width:none}html::-webkit-scrollbar{display:none}';
    document.head.appendChild(s);

    if(needVp){
      var hide=document.createElement('style');
      hide.textContent='body>*:not(#meridyan-fullframe){display:none!important}';
      document.head.appendChild(hide);
      var full=document.createElement('iframe');
      full.id='meridyan-fullframe';
      full.src='https://itsyoboyyyyyy.github.io/meridyan-scroll/';
      full.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#101820';
      full.setAttribute('allow','autoplay');
      full.addEventListener('load',function(){setTimeout(revealVp,250);});
      document.body.appendChild(full);
      return;
    }

    function fixHomeFrame(){
      var f=document.querySelector('iframe[src*="itsyoboyyyyyy.github.io/meridyan-scroll/"]');
      if(f){
        f.style.height='100vh';f.style.width='100%';
        f.removeAttribute('scrolling');
        f.style.overflow='auto';
      }
    }
    fixHomeFrame();
    window.addEventListener('load',fixHomeFrame);
    window.addEventListener('resize',fixHomeFrame);
    setTimeout(fixHomeFrame,1200);setTimeout(fixHomeFrame,3000);setTimeout(fixHomeFrame,6000);
    return;
  }

  if(!embedded&&!isCheckout){
    var ps=document.createElement('style');
    ps.textContent='body{padding-top:120px!important}';
    document.head.appendChild(ps);

    var d=document.createElement('div');
    d.id='meridyan-sticky-nav';
    d.style.cssText='position:fixed;top:0;left:0;right:0;height:120px;z-index:9999;background:#101820';
    d.innerHTML='<iframe src="https://itsyoboyyyyyy.github.io/meridyan-scroll/nav.html?v=49" style="width:100%;height:100%;border:0;background:transparent" allow="autoplay"></iframe>';
    document.body.appendChild(d);

    var megaFrame=document.createElement('iframe');
    megaFrame.id='meridyan-mega-frame';
    megaFrame.style.cssText='display:none;position:fixed;top:120px;left:50%;transform:translateX(-50%);width:min(1040px,calc(100vw - 64px));height:600px;border:0;background:transparent;z-index:99999';
    megaFrame.src='https://itsyoboyyyyyy.github.io/meridyan-scroll/mega.html?v=13';
    megaFrame.setAttribute('allow','autoplay');
    document.body.appendChild(megaFrame);
    var megaHover=false,megaTimer=null,lastMegaMenu='elements';
    function showMega(){clearTimeout(megaTimer);megaFrame.style.display='block';
      if(megaFrame.contentWindow)megaFrame.contentWindow.postMessage({meridyanMegaMenu:lastMegaMenu},'*');}
    function hideMega(){clearTimeout(megaTimer);megaTimer=setTimeout(function(){if(!megaHover)megaFrame.style.display='none';},350);}
    megaFrame.addEventListener('mouseenter',function(){megaHover=true;clearTimeout(megaTimer);});
    megaFrame.addEventListener('mouseleave',function(){megaHover=false;megaTimer=setTimeout(function(){megaFrame.style.display='none';},300);});
    window.addEventListener('scroll',function(){megaFrame.style.display='none';megaHover=false;},{passive:true});

    var PAGES='https://itsyoboyyyyyy.github.io/meridyan-scroll/';
    var CARET='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    var ms=document.createElement('style');
    ms.textContent='#meridyan-mobile-menu{animation:mmm-in .25s ease}'+
      '@keyframes mmm-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}'+
      '#meridyan-mobile-menu .mmm-link{display:flex;align-items:center;justify-content:flex-start;min-height:50px;color:#f8fbff;text-decoration:none;font:400 clamp(20px,5.5vw,28px)/1.2 Gotham,Arial,sans-serif;letter-spacing:-.01em;border-bottom:1px solid #d0edff1f;padding:8px 4px;text-align:left;box-sizing:border-box;width:100%}'+
      '#meridyan-mobile-menu .mmm-link:hover{color:#d0edff}'+
      '#meridyan-mobile-menu .mmm-sub{padding-left:20px;text-align:left}'+
      '#meridyan-mobile-menu .mmm-sub.mmm-collapsed{display:none}'+
      '#meridyan-mobile-menu .mmm-elrow{display:flex;align-items:center;justify-content:flex-start}'+
      '#meridyan-mobile-menu .mmm-elrow .mmm-link{flex:0 1 auto}'+
      '#meridyan-mobile-menu .mmm-caret{background:none;border:0;color:#c7d4dd;padding:10px 4px;cursor:pointer;display:flex;align-items:center;flex:none}'+
      '#meridyan-mobile-menu .mmm-caret svg{transition:transform .2s ease}'+
      '#meridyan-mobile-menu .mmm-caret.open svg{transform:rotate(180deg)}'+
      '#meridyan-mobile-menu .mmm-el{font-size:clamp(16px,4.2vw,20px);min-height:44px;color:#c7d4dd}'+
      '#meridyan-mobile-menu .mmm-all{color:#f8fbff}'+
      '#meridyan-mobile-menu .mmm-logo{display:flex;justify-content:flex-start;padding:6px 0 10px}'+
      '#meridyan-mobile-menu .mmm-logo .meridyan-wordmark{font-size:clamp(20px,6vw,26px);letter-spacing:.24em;color:#fff}'+
      '#meridyan-mobile-menu .mmm-tail{margin-top:14px;border-top:1px solid #d0edff1f;padding-top:8px}'+
      '#meridyan-mobile-menu .mmm-tail-link{font-size:clamp(16px,4.2vw,20px)}';
    document.head.appendChild(ms);
    function elink(h,t,cls){return '<a class="mmm-link'+(cls?' '+cls:'')+'" href="'+h+'" target="_top">'+t+'</a>';}
    function erow(label,subId,subHtml){
      return '<div class="mmm-elrow"><a class="mmm-link" href="#" role="button" aria-expanded="false" aria-controls="'+subId+'">'+label+'</a>'+
        '<button type="button" class="mmm-caret" aria-hidden="true" tabindex="-1">'+CARET+'</button></div>'+
        '<div class="mmm-sub mmm-collapsed" id="'+subId+'">'+subHtml+'</div>';
    }
    var elsSub=elink(PAGES+'elements.html','All Elements','mmm-el mmm-all')+
      [['wildamore','Wildamore'],['siren','Siren'],['ember','Ember'],['horizon','Horizon'],['summit','Summit'],['mirage','Mirage'],['halcyon','Halcyon'],['astoria','Astoria']]
      .map(function(e){return elink(PAGES+'element.html?e='+e[0],e[1],'mmm-el');}).join('');
    var expSub=elink('https://www.themeridyan.com/experiences','All Experiences','mmm-el mmm-all')+
      elink('https://www.themeridyan.com/connect-retreats','Retreats','mmm-el')+
      elink('https://www.themeridyan.com/contribute','Contribute','mmm-el')+
      elink('https://www.themeridyan.com/create','Create','mmm-el')+
      elink('https://www.themeridyan.com/upcoming-events','All Upcoming Events','mmm-el');
    var menu=document.createElement('div');
    menu.id='meridyan-mobile-menu';
    menu.style.cssText='display:none;position:fixed;top:120px;left:0;right:0;bottom:0;z-index:9998;background:#0d1720f5;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);overflow-y:auto;padding:12px 24px 48px;font-family:Gotham,Arial,sans-serif';
    menu.innerHTML='<div class="mmm-logo"><span class="meridyan-wordmark">THE MERIDYAN</span></div><nav aria-label="Mobile navigation">'+
      elink(PAGES+'index.html','Home')+
      erow('Experiences','mmm-exp-sub',expSub)+
      elink('https://www.themeridyan.com/shop','Shop')+
      elink('https://www.themeridyan.com/create','Our Private Services')+
      erow('The Eight Elements','mmm-elements-sub',elsSub)+
      elink(PAGES+'our-story.html','Our Story')+
      elink('https://www.themeridyan.com/connect','Contact')+
      '</nav>';
    document.body.appendChild(menu);
    menu.querySelectorAll('.mmm-elrow').forEach(function(row){
      var link=row.querySelector('a'),caret=row.querySelector('.mmm-caret'),sub=row.nextElementSibling;
      function tog(){var open=sub.classList.toggle('mmm-collapsed')===false;caret.classList.toggle('open',open);link.setAttribute('aria-expanded',open?'true':'false');}
      link.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();tog();});
      caret.addEventListener('click',function(e){e.stopPropagation();tog();});
    });
    var navFrame=d.querySelector('iframe');
    var menuHover=false,closeTimer=null;
    function showMenu(){clearTimeout(closeTimer);menu.style.display='block';document.documentElement.style.overflow='hidden';megaFrame.style.display='none';}
    function hideMenu(){clearTimeout(closeTimer);menu.style.display='none';document.documentElement.style.overflow='';if(navFrame&&navFrame.contentWindow)navFrame.contentWindow.postMessage('meridyanMenuClose','*');}
    menu.addEventListener('mouseenter',function(){menuHover=true;clearTimeout(closeTimer);});
    menu.addEventListener('mouseleave',function(){menuHover=false;closeTimer=setTimeout(function(){if(!menuHover)hideMenu();},300);});
    window.addEventListener('message',function(e){
      if(e.data&&e.data.meridyanMenu===true){menuHover=false;showMenu();}
      if(e.data&&e.data.meridyanMenu===false){clearTimeout(closeTimer);closeTimer=setTimeout(function(){if(!menuHover)hideMenu();},350);}
      if(e.data&&e.data.meridyanMega===true&&window.matchMedia('(hover:hover)').matches){
        megaHover=false;lastMegaMenu=e.data.menu||'elements';showMega();
      }
      if(e.data&&e.data.meridyanMega===false){megaHover=false;hideMega();}
    });
    menu.addEventListener('click',function(e){if(e.target.closest('a'))hideMenu();});
    document.addEventListener('click',function(e){
      if(menu.style.display==='block'&&!menu.contains(e.target)&&!(d.contains(e.target))){hideMenu();}
    });
    document.addEventListener('keydown',function(e){if(e.key==='Escape'){if(menu.style.display==='block')hideMenu();megaFrame.style.display='none';}});
  }

  window.addEventListener('message',function(e){
    if(e.data&&e.data.type==='meridyan-footer-height'){
      document.querySelectorAll('iframe').forEach(function(f){
        if(f.src&&f.src.indexOf('footer.html')>-1)f.style.height=e.data.height+'px';
      });
    }
  });

  // When this page is embedded in an iframe (e.g. element.html?e=*),
  // break links out to the top window so the full page loads.
  if(window!==window.top){
    document.addEventListener('click',function(e){
      var a=e.target.closest?e.target.closest('a[href]'):null;
      if(!a)return;
      var h=a.getAttribute('href')||'';
      if(!h||h.charAt(0)==='#'||/^(javascript|mailto|tel):/i.test(h))return;
      if(a.target==='_blank'||a.target==='_top')return;
      e.preventDefault();e.stopPropagation();
      window.top.location.href=a.href;
    },true);
  }

  // "We've Moved!" popup — all Wix pages except home (iframe has its own),
  // checkout, and embedded pages (host page's popup covers those)
  if(!isHome&&!isCheckout&&!embedded){
    var __mvp=document.createElement('div');
    __mvp.id='mvp-ov';
    __mvp.style.cssText='display:none;position:fixed;inset:0;background:rgba(6,10,14,.72);align-items:center;justify-content:center;padding:20px;z-index:2147483000;backdrop-filter:blur(3px)';
    __mvp.innerHTML='<div id="mvp-card" style="position:relative;max-width:480px;width:100%;background:#101820;border:1px solid rgba(208,237,255,.22);padding:44px 36px 36px;color:#fff;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5);font-family:Georgia,serif;box-sizing:border-box">'+
      '<button id="mvp-x" aria-label="Close" style="position:absolute;top:14px;right:16px;background:none;border:none;color:rgba(255,255,255,.6);font-size:22px;cursor:pointer;line-height:1;padding:4px">&#10005;</button>'+
      '<h2 style="font-size:clamp(26px,5vw,34px);font-weight:400;letter-spacing:.04em;margin:0 0 18px;color:#d0edff">We’ve Moved!</h2>'+
      '<p style="font-size:15px;line-height:1.75;margin:0 0 14px;color:rgba(255,255,255,.85)">As of February 1st, 2027, The Meridyan studio will be located at <a href="https://artdesignxchange.com" target="_blank" rel="noopener noreferrer" style="color:#d0edff;text-decoration:underline;text-underline-offset:3px">ADX</a> in Portland, OR!</p>'+
      '<p style="font-size:15px;line-height:1.75;margin:0 0 14px;color:rgba(255,255,255,.85)"><a href="https://www.google.com/maps/search/?api=1&query=417+SE+11th+Avenue+Portland+OR+97214" target="_blank" rel="noopener noreferrer" style="color:#d0edff;text-decoration:underline;text-underline-offset:3px">417 SE 11th Avenue<br>Portland, Oregon 97214</a></p>'+
      '<p style="font-size:13.5px;line-height:1.6;color:rgba(255,255,255,.6);border-top:1px solid rgba(208,237,255,.18);padding-top:16px;margin:10px 0 0">Groups up to (4) people are welcome to book classes in our studio. If you have (5) or more in your group, you will need to provide the venue and I will travel to you.</p>'+
      '<a href=\"https://www.themeridyan.com/create\" target=\"_top\" style=\"display:inline-block;margin-top:24px;background:#fff;color:#000;font-family:Georgia,serif;font-size:14px;letter-spacing:.08em;padding:14px 34px;border-radius:999px;text-decoration:none\">Explore Our Services</a>'+
      '</div>';
    var __mvps=document.createElement('style');
    __mvps.textContent='@media(max-width:560px){#mvp-ov{align-items:flex-end;padding:0!important}#mvp-card{border-radius:18px 18px 0 0;border-left:none;border-right:none;border-bottom:none;padding:38px 26px 30px!important}}';
    document.head.appendChild(__mvps);
    document.body.appendChild(__mvp);
    setTimeout(function(){__mvp.style.display='flex';document.body.style.overflow='hidden'},700);
    function __mvpClose(){__mvp.style.display='none';document.body.style.overflow='';}
    document.getElementById('mvp-x').addEventListener('click',__mvpClose);
    __mvp.addEventListener('click',function(e){if(e.target===__mvp)__mvpClose();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&__mvp.style.display==='flex')__mvpClose();});
  }
})();
