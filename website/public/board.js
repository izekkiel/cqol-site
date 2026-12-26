"use strict";
// A board owns its panels, their local geometry and the shared sample clock.
// Both the landing page and the dialog use these DOM controls.
class WidgetBoard {
  constructor(host,actions) {
    this.el=host;
    this.actions=actions;
    this.hero=host.id==="hero";
    this.widgets=new Map();
    this.second=0;
    this.layer=1;
    this.resetControl=host.querySelector(".reset");
    this.resetControl?.addEventListener("click",()=>{ this.reset(); this.widgets.get("mission").node.focus({preventScroll:true}); });
    this.observer=new ResizeObserver(()=>{
      if (!this.width || !this.widgets.size) return;
      if (!this.dirty && !this.actions.playing?.()) this.arrange();
      else for(const w of this.widgets.values()) this.place(w);
      this.positionTools();
    });
    this.observer.observe(host);
    host.addEventListener("keydown",e=>this.key(e));
    host.addEventListener("pointerdown",e=>this.start(e));
    host.addEventListener("focusin",e=>{
      const w=this.widget(e.target);
      if (w) this.raise(w);
    });
    document.addEventListener("pointerdown",e=>{
      if (this.menu && !this.menu.contains(e.target) && !e.target.closest(".tool,.handle")) this.closeTools(false);
    },true);
  }
  get width(){ return this.el.clientWidth; }
  get height(){ return this.el.clientHeight-(this.hero ? 42 : 0); }
  widget(target){ return this.widgets.get(target.closest(".widget")?.dataset.kind); }
  reset(selection) {
    this.closeTools(false);
    for(const w of this.widgets.values()) w.node.remove();
    this.widgets.clear();
    this.layer=1;
    this.second=0;
    this.selected=selection;
    this.context=selection==="context" ? 64 : 42;
    this.dirty=false;
    if(this.hero) this.resetControl.hidden=true;
    for(const id of selection ? [selection] : ["mission","timer","context"]) this.add(id);
    this.arrange();
    this.actions.change?.();
  }
  add(id) {
    const node=document.createElement("div");
    node.className="widget";
    node.tabIndex=0;
    node.setAttribute("role","group");
    node.setAttribute("aria-label",Samples.names[id]+" sample widget");
    node.setAttribute("aria-describedby","key-help");
    node.dataset.kind=id;
    const w={ id,node,x:0,y:0,mode:id==="mission"?"Compact":id==="timer"?"Pill":"Card" };
    node.addEventListener("click",e=>{
      if (w.suppress && e.detail) { w.suppress=false; return; }
      if(e.target.closest(".grip")) this.toggle(w);
      else if(e.target.closest(".tool,.handle")) this.tools(w);
    });
    this.widgets.set(id,w);
    this.el.append(node);
    return w;
  }
  arrange() {
    this.closeTools(false);
    const W=this.width,H=this.height;
    if (!W || !H) return;
    const small=this.hero ? window.innerWidth<=660 : W<646;
    const hero=this.hero;
    const phone=this.hero && small;
    const desktop=hero && window.innerWidth>960;
    const mw=hero ? Math.min(335, small ? W-4 : Math.floor((W-16)*.515)) : 300;
    const cw=hero ? Math.min(315,small ? W-4 : W-mw-15) : 300;
    const top=desktop ? 148 : hero ? 56 : 55;
    const gap=desktop ? Math.min(24,W-mw-cw) : 16;
    const mx=desktop ? Math.max(0,W-mw-cw-gap) : Math.max(0,Math.min(52,(W-mw-cw-38)/2));
    const right=hero ? W-cw-(desktop ? 0 : mx) : W-320;
    const center=(n)=>Math.round((W-n)/2);
    const defaults={
      mission:small ? [center(mw),phone?67:66,mw,phone?271:180] : [mx,top,mw,hero?(mw<292?235:271):180],
      timer:small ? [center(133),6,133,50] : [right-(desktop?3:0),top-43,133,50],
      context:small ? [center(cw),phone?358:265,cw,149] : [right,top+(hero?118:84),cw,149],
      limits:[center(314),Math.floor((H-181)/2),314,181],
      agents:[center(301),Math.floor((H-119)/2),301,119]
    };
    for(const w of this.widgets.values()) {
      const values=defaults[w.id];
      if (this.selected && this.widgets.size===1) {
        values[0]=center(values[2]); values[1]=(H-values[3])/2;
      }
      [w.x,w.y,w.w,w.h]=values;
      w.feature=hero;
      this.render(w);
      this.place(w);
    }
  }
  mark() {
    this.dirty=true;
    if(this.hero) this.resetControl.hidden=false;
    this.actions.handle?.();
  }
  raise(w) { w.node.style.zIndex=++this.layer; }
  place(w) {
    const W=this.width,H=this.height;
    if(!W || !H) return;
    const width=Math.min(W,w.w),height=Math.min(H,w.h);
    w.x=Math.round(Math.max(0,Math.min(w.x,W-width)));
    w.y=Math.round(Math.max(0,Math.min(w.y,H-height)));
    Object.assign(w.node.style,{width:width+"px",height:height+"px",transform:"translate("+w.x+"px,"+w.y+"px)"});
  }
  show(id) {
    this.mark();
    this.closeTools(false);
    const current=this.widgets.get(id);
    if(current) {
      current.node.remove();
      this.widgets.delete(id);
    } else {
      const w=this.add(id);
      [w.w,w.h]=({mission:[300,180],context:[300,149],timer:[133,50],limits:[314,181],agents:[301,119]})[id];
      this.render(w);
      this.freeSpace(w);
      this.raise(w);
    }
    this.actions.change?.();
  }
  freeSpace(w) {
    let best=Infinity;
    for(let y=14;y<this.height;y+=22) for(let x=14;x<this.width;x+=24) {
      const l=Math.min(x,this.width-w.w), t=Math.min(y,this.height-w.h);
      let cost=0;
      for(const o of this.widgets.values()) if(o!==w) {
        cost+=Math.max(0,Math.min(l+w.w,o.x+o.w)-Math.max(l,o.x)+10)*Math.max(0,Math.min(t+w.h,o.y+o.h)-Math.max(t,o.y)+10);
      }
      if(cost<best) { w.x=l; w.y=t; best=cost; }
    }
    this.place(w);
  }
  preset(mode,automatic=false) {
    const w=this.widgets.get("mission");
    if (!w) return;
    if (!automatic) this.mark();
    if (mode==="Mini" && w.mode!=="Mini") w.previous=[w.mode,w.w,w.h,w.feature];
    w.mode=mode; w.feature=false;
    [w.w,w.h]=Samples.presets[mode];
    this.render(w); this.place(w); this.raise(w);
    this.actions.change?.();
  }
  toggle(w) {
    this.mark();
    if(w.id==="mission") {
      if (w.mode==="Mini") [w.mode,w.w,w.h,w.feature]=w.previous??["Compact",300,180,false];
      else { w.previous=[w.mode,w.w,w.h,w.feature]; w.mode="Mini"; w.w=200; w.h=44; w.feature=false; }
    } else if (w.mode==="Pill") {
      const def={timer:[277,211],agents:[301,119],limits:[314,181],context:[315,149]};
      [w.w,w.h,w.feature]=w.previous??def[w.id]; w.mode="Card";
    } else {
      w.previous=[w.w,w.h,w.feature];
      w.mode="Pill"; w.w=w.id==="timer"?133:190; w.h=50;
    }
    this.render(w); this.place(w); this.raise(w);
    w.node.querySelector(".grip").focus({preventScroll:true});
    this.actions.change?.();
  }
  resize(w,width,height) {
    const min={mission:[200,44],timer:[114,45],context:[168,45],limits:[158,45],agents:[146,45]};
    const last=w.mode;
    const original=[w.mode,w.w,w.h,w.feature];
    w.w=Math.max(min[w.id][0],Math.min(this.width,Math.round(width)));
    w.h=Math.max(min[w.id][1],Math.min(this.height,Math.round(height)));
    w.feature=false;
    if(w.id==="mission") {
      w.mode=w.w>=(last==="Wide"?545:569) && w.h>=(last==="Wide"?165:185) ? "Wide" :
        w.w>=(last==="Expanded"?299:315) && w.h>=(last==="Expanded"?280:304) ? "Expanded" :
        w.w>=(last==="Mini"?254:238) && w.h>=(last==="Mini"?118:102) ? "Compact" : "Mini";
      if(w.mode==="Mini") {
        if(last!==w.mode) w.previous=this.gesture?.initial??original;
        w.w=Math.min(290,w.w); w.h=Math.min(w.h,72);
      }
    } else {
      w.mode=w.h<104 || w.w<219 ? "Pill":"Card";
      if(w.mode==="Pill") w.h=Math.min(w.h,75);
      else { w.w=Math.max(234,w.w); w.h=Math.max(w.h,w.id==="timer"?194:w.id==="limits"?164:w.id==="agents"?105:126); }
    }
    if(last!==w.mode || original[3]) { this.render(w); this.actions.change?.(); }
    this.place(w);
  }
  refresh(second) {
    if(second===this.second) return;
    const transition=(second>=11)!==(this.second>=11);
    this.second=second;
    const rows=Samples.rows(second);
    for(const w of this.widgets.values()) {
      if (w.id==="mission" && transition) this.render(w);
      else if (w.id==="mission") {
        w.node.querySelectorAll("[data-time]").forEach(n=>n.textContent=rows[n.dataset.time].time);
        w.node.querySelectorAll("[data-age]").forEach(n=>n.textContent="Last activity "+rows[n.dataset.age].activity+"s ago");
      } else if (w.id==="timer") w.node.querySelector(".clock").textContent=Samples.clock(258+second);
    }
  }
  render(w) {
    const {icon,ring,bar,names}=Samples;
    const mini=w.mode==="Mini" || w.mode==="Pill";
    const name=names[w.id];
    const rows=Samples.rows(this.second);
    const active=rows.filter(r=>!r.done).length;
    const clock='<span class="clock">'+Samples.clock(258+this.second)+'</span>';
    const gear=["Wide","Expanded"].includes(w.mode);
    let title="",body="";
    const heading=(glyph,text)=>icon(glyph)+'<b>'+text+'</b>';
    if(w.id==="mission") {
      if(mini) title='<span class="dot"></span>'+active+' active '+icon("check")+(rows.length-active)+' done';
      else {
        title=heading("mission",name);
        const detailed=w.mode==="Expanded",wide=w.mode==="Wide";
        const labels=["Chat","Project","Status","Time","Context"].map(x=>'<span role="columnheader">'+x+'</span>').join("");
        if(wide) body='<div class="wide-wrap" role="table" aria-label="Conversations" tabindex="0"><div class="line labels" role="row">'+labels+'</div>';
        else body='<div class="list" tabindex="0" role="group" aria-label="Conversation list">';
        rows.forEach((r,i)=>{
          const mark=r.done?icon("check"):'<span class="dot"></span>';
          const time='<span class="stamp" data-time="'+i+'">'+r.time+'</span>';
          const meter='<span class="measurement">'+ring(r.percent)+r.percent+'%</span>';
          const chat='<span class="chat" title="'+r.name+'">'+r.name+'</span>';
          const project='<span class="project" title="'+r.project+'">'+r.project+'</span>';
          if(wide) {
            const cells=[chat,project,'<span class="state">'+mark+(r.done?"Finished":"Active")+'</span>',time,meter];
            body+='<div class="line" role="row">'+cells.map(x=>'<span role="cell">'+x+'</span>').join("")+'</div>';
          } else {
            if(detailed && (i===0||i===active)) body+='<div class="group-label">'+(i===0?"Active &ensp; "+active:"Finished &ensp; "+(rows.length-active))+'</div>';
            const more=detailed&&!r.done;
            const detail=more ? project+meter+'<span class="age" data-age="'+i+'">Last activity '+r.activity+'s ago</span>' : "";
            body+='<div class="chat-row'+(more?" full":"")+(i===active?" split":"")+'">'+mark+chat+time+detail+'</div>';
          }
        });
        body+="</div>";
      }
    } else if(w.id==="timer") {
      title=heading("timer",mini?clock:name);
      if(!mini) body='<div class="task-body">'+clock+'<span>Status <b>Running</b></span><span>Started <b>10:12 AM</b></span><span>Task tokens <b>128k</b></span></div>';
    } else if(w.id==="context") {
      const n=this.context;
      title=ring(n)+'<b>'+(mini?"Context":name)+'</b><b class="percentage">'+n+'%</b>';
      if(!mini) {
        const value=n===64?"164k":"108k";
        body='<div class="context-body"><strong>'+icon("layers")+value+' / 256k</strong>'+bar(n,"Context used")+'</div>';
      }
    } else {
      title=heading(w.id==="limits"?"shield":"agents",mini && w.id==="agents"?"3 agents":name);
      if(!mini) body=w.id==="limits"?Samples.limits():Samples.agents();
    }
    const chevron=w.id==="mission" || (mini && w.id!=="timer");
    const glyph=chevron?icon(!mini && !w.feature?"up":"down"):"";
    const header='<button class="grip" aria-label="'+(mini?"Expand ":"Collapse ")+name+'" aria-expanded="'+!mini+'">'+title+glyph+'</button>';
    const tool=gear ? '<button class="tool" aria-label="Mission Control settings">'+icon("settings")+'</button>' : "";
    const handle='<button class="handle" aria-label="Move or resize '+name+'" title="Drag to resize or click for controls">'+icon("resize")+'</button>';
    const focus=w.node.contains(document.activeElement) && document.activeElement!==w.node;
    w.node.dataset.mode=w.mode;
    w.node.classList.toggle("feature",Boolean(w.feature));
    w.node.innerHTML='<div class="widget-head">'+header+tool+'</div>'+body+handle;
    if(focus) w.node.querySelector(".grip").focus({preventScroll:true});
  }
  closeTools(restore=true) {
    if (!this.menu) return false;
    this.menu.remove();
    this.menu=null;
    if (restore) this.trigger?.focus({preventScroll:true});
    this.trigger=null;
    return true;
  }
  tools(w) {
    if(this.trigger===w.node) { this.closeTools(); return; }
    this.closeTools(false);
    this.actions.handle?.();
    this.trigger=w.node;
    const menu=this.menu=document.createElement("div");
    menu.className="adjust";
    menu.setAttribute("role","group");
    menu.setAttribute("aria-label",Samples.names[w.id]+" controls");
    menu.style.zIndex=this.layer+5;
    const presets=w.id==="mission" ? Object.keys(Samples.presets).map(m=>'<button data-size="'+m+'">'+m+'</button>').join(""):"";
    menu.innerHTML='<strong>'+Samples.names[w.id]+'</strong><button data-close aria-label="Close controls">'+Samples.icon("close")+'</button>'+
      '<div><button data-move="-1,0" aria-label="Move left">←</button><button data-move="0,-1" aria-label="Move up">↑</button>'+
      '<button data-move="0,1" aria-label="Move down">↓</button><button data-move="1,0" aria-label="Move right">→</button></div>'+
      '<div><button data-step="-1">Smaller</button><button data-step="1">Larger</button></div>'+
      (presets?'<div class="sizes">'+presets+'</div>':"")+(this.hero?'<button data-open>Open playground</button>':"");
    this.el.append(menu);
    this.positionTools();
    menu.querySelector("button").focus({preventScroll:true});
    menu.addEventListener("focusout",e=>{ if(e.relatedTarget && !menu.contains(e.relatedTarget)) this.closeTools(false); });
    menu.addEventListener("click",e=>{
      const button=e.target.closest("button");
      if(!button) return;
      const d=button.dataset;
      if("close" in d) return this.closeTools();
      if("open" in d || (this.hero && d.size==="Wide" && this.width<580)) {
        this.closeTools(); this.actions.open(d.size); return;
      }
      this.mark();
      if(d.size) { this.preset(d.size); this.closeTools(); return; }
      if(d.move) { const [x,y]=d.move.split(",").map(Number); w.x+=x*25; w.y+=y*25; this.place(w); }
      if(d.step) this.resize(w,w.w+48*Number(d.step),w.h+64*Number(d.step));
    });
  }
  positionTools() {
    if (!this.menu) return;
    const w=this.widget(this.trigger),m=this.menu;
    m.style.left=Math.max(0,Math.min(w.x+w.w-m.offsetWidth,this.width-m.offsetWidth))+"px";
    m.style.top=Math.max(0,Math.min(w.y+5,this.height-m.offsetHeight))+"px";
  }
  key(e) {
    if(e.key==="Escape" && (this.gesture||this.menu)) {
      e.preventDefault(); e.stopPropagation();
      this.gesture?.stop(true);
      this.closeTools();
      return;
    }
    const w=this.widget(e.target);
    if (!w || e.target.closest(".list,.wide-wrap") || e.altKey || e.ctrlKey || e.metaKey) return;
    if(e.target===w.node && (e.key==="Enter" || e.key===" ")) { e.preventDefault(); this.toggle(w); return; }
    const d=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key];
    if(!d) return;
    e.preventDefault(); this.mark(); this.raise(w);
    if(e.shiftKey) this.resize(w,w.w+d[0]*20,w.h+d[1]*20);
    else { w.x+=d[0]*10; w.y+=d[1]*10; this.place(w); }
  }
  start(e) {
    const w=this.widget(e.target);
    if(!w || e.button!==0 || !e.isPrimary || this.gesture) return;
    this.raise(w);
    const source=e.target.closest(".grip,.handle");
    if(!source) return;
    const resize=source.classList.contains("handle");
    const origin={x:w.x,y:w.y,width:w.w,height:w.h,mode:w.mode,feature:w.feature,previous:w.previous};
    let moved=false;
    w.suppress=false;
    // Capture on the widget only after a drag has started so a click on the
    // header still reaches the button. The outer widget survives layout changes.
    const move=ev=>{
      if(ev.pointerId!==e.pointerId) return;
      const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY;
      if(!moved && Math.hypot(dx,dy)<5) return;
      if(!moved) {
        w.node.setPointerCapture(e.pointerId);
        this.mark(); w.node.classList.add("moving"); moved=true;
      }
      if(resize) this.resize(w,origin.width+dx,origin.height+dy);
      else { w.x=origin.x+dx; w.y=origin.y+dy; this.place(w); }
    };
    const end=ev=>{ if(ev.pointerId===e.pointerId) stop(ev.type==="pointercancel"); };
    const stop=cancel=>{
      window.removeEventListener("pointermove",move);
      window.removeEventListener("pointerup",end);
      window.removeEventListener("pointercancel",end);
      window.removeEventListener("blur",stop);
      if(w.node.hasPointerCapture(e.pointerId)) w.node.releasePointerCapture(e.pointerId);
      this.gesture=null;
      w.node.classList.remove("moving");
      w.suppress=moved;
      if(cancel && moved) {
        Object.assign(w,{x:origin.x,y:origin.y,w:origin.width,h:origin.height,mode:origin.mode,feature:origin.feature,previous:origin.previous});
        this.render(w); this.place(w); this.actions.change?.();
      }
    };
    this.gesture={stop,initial:[origin.mode,origin.width,origin.height,origin.feature]};
    window.addEventListener("pointermove",move);
    window.addEventListener("pointerup",end);
    window.addEventListener("pointercancel",end);
    window.addEventListener("blur",stop);
  }
}
