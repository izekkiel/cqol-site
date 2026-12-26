"use strict";
(() => {
  // The portfolio serves the same site files. Only the former Pages address
  // should redirect, keeping links to sections such as #download intact.
  if(location.hostname==="izekkiel.github.io" &&
      ["/cqol-site","/cqol-site/","/cqol-site/index.html"].includes(location.pathname)) {
    location.replace("https://izekiel.dev/cqol/"+location.hash);
    return;
  }
  const find=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  all("[data-icon]").forEach(i=>i.outerHTML=Samples.icon(i.dataset.icon));
  const menu=find("#menu"),nav=find("#navigation");
  function menuState(open) {
    menu.setAttribute("aria-expanded",String(open));
    nav.classList.toggle("open",open);
  }
  menu.onclick=e=>{
    const opening=!nav.classList.contains("open");
    menuState(opening);
    if(opening && e.detail===0) nav.querySelector("a").focus();
  };
  document.addEventListener("focusin",e=>{
    if(nav.classList.contains("open") && !nav.contains(e.target) && !menu.contains(e.target)) menuState(false);
  });
  document.addEventListener("click",e=>{ if (!menu.contains(e.target)) menuState(false); });
  document.addEventListener("keydown",e=>{
    if (e.key==="Escape" && nav.classList.contains("open")) { menuState(false); menu.focus(); }
  });
  const dialog=find("#playground"),play=find("#play"),cue=find("#cue"),layout=find("#layout");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let playing=false, pausedByPage=false, frame=0, elapsed=0, previous=0, step=-1, origin, manual=false;
  const hero=new WidgetBoard(find("#hero"),{open:mode=>open(null,false,mode)});
  const demo=new WidgetBoard(find("#demo"),{handle:takeControl,change:sync,playing:()=>playing});
  hero.reset();
  find("#context-example").innerHTML=Samples.ring(64,true);
  find("#limits-example").innerHTML=Samples.limits();
  find("#agents-example").innerHTML=Samples.agents();
  const card=hero.widgets.get("context").node.cloneNode(true);
  card.removeAttribute("tabindex");
  card.removeAttribute("style");
  card.querySelector(".handle").remove();
  const grip=card.querySelector(".grip");
  grip.outerHTML='<span class="grip">'+grip.innerHTML+'</span>';
  find("#theme-preview").append(card);
  function theme(area,key) {
    const root=area===demo.el ? dialog : find("#themes");
    root.querySelectorAll("[data-theme]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.theme===key)));
    area.classList.toggle("pearl",key==="pearl");
  }
  all("[data-theme]").forEach(b=>b.onclick=()=>theme(b.closest("dialog")?demo.el:find("#theme-preview"),b.dataset.theme));
  const toggles=find(".toggles");
  for(const [key,name] of Object.entries(Samples.names)) {
    const b=document.createElement("button");
    b.dataset.panel=key;
    b.innerHTML='<span class="dot"></span>'+name;
    b.onclick=()=>demo.show(key);
    toggles.append(b);
  }
  function sync() {
    for(const b of toggles.children) b.setAttribute("aria-pressed",String(demo.widgets.has(b.dataset.panel)));
    const mc=demo.widgets.get("mission");
    layout.disabled=!mc;
    layout.value=mc?.mode??"Compact";
    if(!demo.widgets.size) cue.textContent="Choose a widget above to add it to the layout.";
  }
  layout.onchange=()=>demo.preset(layout.value);
  function updateButton() {
    play.innerHTML=Samples.icon(playing?"pause":"play")+(playing?"Pause":manual?"Play guide":elapsed>0&&elapsed<15000?"Resume":"Play");
  }
  function stop() {
    playing=false; pausedByPage=false;
    cancelAnimationFrame(frame);
    updateButton();
  }
  function takeControl() {
    stop();
    manual=true;
    cue.textContent="You’re in control. Move or resize any sample widget.";
    updateButton();
  }
  function reset(sample,guide=false) {
    stop(); step=-1; elapsed=0; manual=!guide;
    demo.reset(sample);
    cue.textContent=sample==="context"?"This separate chat uses 64% of its context. The first example uses 42%.":
      sample==="limits"?"Sample limits show how much of each window remains.":
      sample==="agents"?"Three sample subagents are working in parallel.":
      "Try dragging a header, or choose a Mission Control layout.";
    updateButton();
  }
  function open(sample,guide=false,mode=null) {
    origin=document.activeElement;
    dialog.showModal();
    dialog.scrollTop=0;
    theme(demo.el,find("#theme-preview").classList.contains("pearl")?"pearl":"prism");
    reset(sample,guide);
    if(mode) demo.preset(mode);
    if(guide && !reduced.matches) start();
    else if(guide) cue.textContent="Press Play for a step-by-step tour with motion reduced.";
  }
  function start() {
    if(manual || elapsed>=15000) reset(null,true);
    playing=true;
    previous=performance.now();
    updateButton();
    frame=requestAnimationFrame(advance);
  }
  function advance(now) {
    if(!playing || !dialog.open) return;
    elapsed+=Math.max(0,now-previous); previous=now;
    const sec=elapsed/1000;
    demo.refresh(Math.floor(sec));
    const mc=demo.widgets.get("mission");
    const W=demo.width, H=demo.height, compact=W<690;
    const chapter=sec<1.3?0:sec<3.7?1:sec<6.5?2:sec<9?3:sec<11?4:5;
    if(chapter!==step) {
      step=chapter;
      cue.textContent=[
        "Here are three floating widgets with fictional readings.",
        "Drag any widget by its header to move it.",
        "Resize from a corner to give the list more room.",
        "Expanded shows projects, activity and a context ring for each active chat.",
        "Wide lines up chats, projects and context in one table.",
        "API optimization just finished. Its timer changed to a completion time."
      ][step];
      if(step===1) {
        demo.raise(mc);
        mc.startX=mc.x; mc.startY=mc.y;
      }
      if(step===3 || step===4) {
        demo.preset(step===3?"Expanded":"Wide",true);
        mc.x=compact?(W-mc.w)/2:Math.min(44,(W-mc.w)/2);
        mc.y=(H-mc.h)/2;
        demo.place(mc);
      }
    }
    function ease(t) {
      const n=Math.min(1,Math.max(0,t));
      return reduced.matches ? 1 : n*n*(3-2*n);
    }
    if(step===1) {
      const p=ease((sec-1.3)/1.55);
      mc.x=mc.startX+(compact?-18:72)*p;
      mc.y=mc.startY+68*p;
      demo.place(mc);
    }
    if(step===2) {
      const p=ease((sec-3.7)/1.9);
      demo.resize(mc,Math.min(W,300+136*p),180+94*p);
    }
    if(sec>=15) {
      stop(); manual=true; updateButton();
      cue.textContent="The tour is complete. Try your own layout or replay the demo.";
    } else frame=requestAnimationFrame(advance);
  }
  play.onclick=()=>playing ? stop() : start();
  find("#replay").onclick=()=>{reset(null,true);start();};
  find("#reset").onclick=()=>reset(null);
  find("#try").onclick=()=>open(null,true);
  find("#explore").onclick=()=>open(null);
  all("[data-sample]").forEach(b=>b.onclick=()=>open(b.dataset.sample));
  dialog.querySelector(".close").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>{
    stop(); demo.gesture?.stop(true); demo.closeTools(false);
    if(origin?.isConnected) origin.focus({preventScroll:true});
  });
  dialog.addEventListener("cancel",e=>{ if(demo.closeTools()) e.preventDefault(); });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden && playing) { stop(); pausedByPage=true; }
    else if(!document.hidden && pausedByPage && dialog.open) { pausedByPage=false; start(); }
  });
})();
