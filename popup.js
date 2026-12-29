// "We've Moved!" popup — shared across standalone gh-site pages.
// Only runs at top level so iframed embeds don't double-popup
// (the host Wix page's meridyan-custom.js popup covers those).
(function(){
  if(window!==window.top)return;
  var ov=document.createElement('div');
  ov.id='mvp-ov';
  ov.style.cssText='display:none;position:fixed;inset:0;background:rgba(6,10,14,.72);align-items:center;justify-content:center;padding:20px;z-index:999999;backdrop-filter:blur(3px)';
  ov.innerHTML='<div id="mvp-card" style="position:relative;max-width:480px;width:100%;background:#101820;border:1px solid rgba(208,237,255,.22);padding:44px 36px 36px;color:#fff;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5);font-family:Georgia,serif;box-sizing:border-box">'+
    '<button id="mvp-x" aria-label="Close" style="position:absolute;top:14px;right:16px;background:none;border:none;color:rgba(255,255,255,.6);font-size:22px;cursor:pointer;line-height:1;padding:4px">&#10005;</button>'+
    '<h2 style="font-size:clamp(26px,5vw,34px);font-weight:400;letter-spacing:.04em;margin:0 0 18px;color:#d0edff">We’ve Moved!</h2>'+
    '<p style="font-size:15px;line-height:1.75;margin:0 0 14px;color:rgba(255,255,255,.85)">As of February 1st, 2027, The Meridyan studio will be located at <a href="https://artdesignxchange.com" target="_blank" rel="noopener noreferrer" style="color:#d0edff;text-decoration:underline;text-underline-offset:3px">ADX</a> in Portland, OR!</p>'+
    '<p style="font-size:15px;line-height:1.75;margin:0 0 14px;color:rgba(255,255,255,.85)"><a href="https://www.google.com/maps/search/?api=1&query=417+SE+11th+Avenue+Portland+OR+97214" target="_blank" rel="noopener noreferrer" style="color:#d0edff;text-decoration:underline;text-underline-offset:3px">417 SE 11th Avenue<br>Portland, Oregon 97214</a></p>'+
    '<p style="font-size:13.5px;line-height:1.6;color:rgba(255,255,255,.6);border-top:1px solid rgba(208,237,255,.18);padding-top:16px;margin:10px 0 0">Groups up to (4) people are welcome to book classes in our studio. If you have (5) or more in your group, you will need to provide the venue and I will travel to you.</p>'+
    '<a href=\"https://www.themeridyan.com/create\" target=\"_top\" style=\"display:inline-block;margin-top:24px;background:#fff;color:#000;font-family:Georgia,serif;font-size:14px;letter-spacing:.08em;padding:14px 34px;border-radius:999px;text-decoration:none\">Explore Our Services</a>'+
    '</div>';
  var st=document.createElement('style');
  st.textContent='@media(max-width:560px){#mvp-ov{align-items:flex-end;padding:0!important}#mvp-card{border-radius:18px 18px 0 0;border-left:none;border-right:none;border-bottom:none;padding:38px 26px 30px!important}}';
  document.head.appendChild(st);
  document.body.appendChild(ov);
  setTimeout(function(){ov.style.display='flex';document.body.style.overflow='hidden'},700);
  function close(){ov.style.display='none';document.body.style.overflow='';}
  document.getElementById('mvp-x').addEventListener('click',close);
  ov.addEventListener('click',function(e){if(e.target===ov)close();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ov.style.display==='flex')close();});
})();
