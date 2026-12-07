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
    if(pc)return pc.offsetHeight;
    var sc=document.getElementById('SITE_CONTAINER');
    if(sc)return sc.offsetHeight;
    return document.body?document.body.scrollHeight:0;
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
    d.innerHTML='<iframe src="https://itsyoboyyyyyy.github.io/meridyan-scroll/nav.html?v=46" style="width:100%;height:100%;border:0;background:transparent" allow="autoplay"></iframe>';
    document.body.appendChild(d);

    var megaFrame=document.createElement('iframe');
    megaFrame.id='meridyan-mega-frame';
    megaFrame.style.cssText='display:none;position:fixed;top:120px;left:50%;transform:translateX(-50%);width:min(1040px,calc(100vw - 64px));height:600px;border:0;background:transparent;z-index:99999';
    megaFrame.src='https://itsyoboyyyyyy.github.io/meridyan-scroll/mega.html?v=12';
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
    var ELS=[['Wildamore','wildamore'],['Siren','siren'],['Ember','ember'],['Horizon','horizon'],['Summit','summit'],['Mirage','mirage'],['Halcyon','halcyon'],['Astoria','astoria']];
    var MENU=[
      {t:'Home',h:PAGES+'index.html'},
      {t:'Experiences',sub:[
        ['All Experiences','https://www.themeridyan.com/experiences'],
        ['Retreats','https://www.themeridyan.com/connect-retreats'],
        ['Contribute','https://www.themeridyan.com/contribute'],
        ['Create','https://www.themeridyan.com/create'],
        ['All Upcoming Events','https://www.themeridyan.com/upcoming-events']
      ]},
      {t:'The Eight Elements',sub:[['All Elements',PAGES+'elements.html']].concat(ELS.map(function(e){return [e[0],PAGES+'element.html?e='+e[1]];}))},
      {t:'Shop',h:'https://www.themeridyan.com/shop'},
      {t:'Our Story',h:PAGES+'our-story.html'},
      {t:'Contact',h:PAGES+'connect.html'},
      {t:'My Account',h:'https://www.themeridyan.com/account/my-account'},
      {t:'Cart',h:'https://www.themeridyan.com/cart-page'}
    ];
    function mlink(u,t,sub){
      return '<a href="'+u+'" target="_top" style="display:flex;align-items:center;min-height:50px;color:#f8fbff;text-decoration:none;font:400 '+(sub?15:20)+'px/1.2 Gotham,Arial,sans-serif;padding:8px 4px '+(sub?'0 4px 8px 30px':'')+';border-bottom:1px solid #d0edff1f">'+t+'</a>';
    }
    var menu=document.createElement('div');
    menu.id='meridyan-mobile-menu';
    menu.style.cssText='display:none;position:fixed;top:120px;left:0;right:0;bottom:0;z-index:9998;background:#0d1720f7;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);overflow-y:auto;padding:12px 24px 48px;font-family:Gotham,Arial,sans-serif';
    var html='<div style="text-align:center;padding:6px 0 12px"><span style="font:400 20px Georgia,\'Times New Roman\',serif;letter-spacing:.2em;text-transform:uppercase;color:#fff">THE MERIDYAN</span></div>';
    MENU.forEach(function(m,i){
      if(m.sub){
        html+='<div class="mdm-grp" data-i="'+i+'" style="display:flex;align-items:center;justify-content:space-between;min-height:50px;color:#d0edff;font:400 11px Gotham,Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase;padding:18px 4px 8px;cursor:pointer"><span>'+m.t+'</span><span class="mdm-caret" style="transition:transform .2s;font-size:14px;display:inline-block">▾</span></div>';
        html+='<div class="mdm-sub" data-i="'+i+'" style="display:none">'+m.sub.map(function(s){return mlink(s[1],s[0],true);}).join('')+'</div>';
      }else{
        html+=mlink(m.h,m.t,false);
      }
    });
    menu.innerHTML=html;
    document.body.appendChild(menu);
    menu.addEventListener('click',function(e){
      var g=e.target.closest('.mdm-grp');
      if(g){
        var sub=menu.querySelector('.mdm-sub[data-i="'+g.getAttribute('data-i')+'"]');
        var caret=g.querySelector('.mdm-caret');
        var open=sub.style.display==='block';
        sub.style.display=open?'none':'block';
        caret.style.transform=open?'':'rotate(180deg)';
      }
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
})();
