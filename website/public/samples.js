// All values in the browser demo are fictional. There is no desktop bridge.
"use strict";
const Samples = (() => {
  const chats = [
    {name:"Widget redesign", project:"Codex QoL", seconds:754, percent:64, age:3},
    {name:"Fix authentication", project:"Portfolio", seconds:321, percent:32, age:8},
    {name:"API optimization", project:"Backend", seconds:128, percent:18, age:12},
    {name:"Landing page", project:"Portfolio", ended:-60, percent:45},
    {name:"Database migration", project:"Backend", ended:-240, percent:28}
  ];
  const paths = {
    arrow:"M4 12H20M14 6L20 12L14 18", external:"M6 18L19 5M7 5H19V17",
    menu:"M3 6H21M3 12H21M3 18H21", close:"M5 5L19 19M5 19L19 5",
    windows:"M1 4L10 2.8V11H1ZM11.5 2.6L23 1V11H11.5ZM1 12.5H10V21L1 19.7ZM11.5 12.5H23V23L11.5 21.3Z",
    download:"M12 2V15M6.5 10L12 15.5L17.5 10M4 16V19Q4 21 6 21H18Q20 21 20 19V16",
    reset:"M4 11A8.5 8.5 0 1 1 6 18M4 4V11H11", play:"M6 3.5L20 12L6 20.5Z", pause:"M8 4V20M16 4V20",
    down:"M5 9L12 16L19 9", up:"M5 15L12 8L19 15", check:"M3 12L9 18L21 5",
    timer:"M21 14A9 9 0 1 0 3 14A9 9 0 1 0 21 14M9 1H15M12 1V5M18 7L20 5M12 9V14H15",
    mission:"M22 12A10 10 0 1 0 2 12A10 10 0 1 0 22 12M12 6.6A5.4 5.4 0 1 0 17.4 12M12 12L19 5M12.6 12A.6.6 0 1 0 11.4 12A.6.6 0 1 0 12.6 12",
    settings:"M9 2H15L16 5L19 6L21 6L23 10L20 12V14L22 17L19 21L16 20L14 21L13 23H9L8 20L5 19L3 19L1 15L3 13V10L1 8L4 4L7 5Z M16 12A4 4 0 1 0 8 12A4 4 0 1 0 16 12",
    layers:"M1.5 7L12 2L22.5 7L12 12ZM1.5 12L12 17L22.5 12M1.5 17L12 22L22.5 17",
    shield:"M12 2Q17 5 21 5V11Q21 18 12 22Q3 18 3 11V5Q7 5 12 2Z",
    calendar:"M3 5H21V21H3ZM7 2V7M17 2V7M3 10H21M8 15H10M14 15H16",
    agents:"M13 7A4 4 0 1 0 5 7A4 4 0 1 0 13 7M1 21V19Q1 14 6 14H12Q17 14 17 19V21M17 4C23 3 23 12 17 11M19 14Q23 14 23 19V20",
    resize:"M6 20L20 6M13 20L20 13", move:"M1 12H23M5 8L1 12L5 16M19 8L23 12L19 16M12 1V23M8 5L12 1L16 5M8 19L12 23L16 19"
  };
  const icon = name => '<svg aria-hidden="true" class="i-'+name+'" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
  const pad = n => String(n).padStart(2, "0");
  const clock = n => pad(Math.floor(n/60))+":"+pad(n%60);
  const ago = s => s<60 ? "Just now" : Math.floor(s/60)+"m ago";
  function rows(second) {
    return chats.map((c,i) => {
      const end=i===2 && second>=11 ? 11 : c.ended;
      const done=end!==undefined;
      return {...c,done,time:done ? ago(second-end) : clock(c.seconds+second),activity:(c.age ?? 0)+second};
    });
  }
  function ring(n, print=false) {
    return '<span class="ring" role="meter" aria-label="Context used" aria-valuenow="'+n+'" aria-valuemin="0" aria-valuemax="100">'+
      '<svg aria-hidden="true" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="'+n+' 100"/></svg>'+(print ? '<b>'+n+'%</b>' : '')+'</span>';
  }
  function bar(n,label) {
    return '<span class="bar" role="meter" aria-label="'+label+'" aria-valuenow="'+n+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+n+'%"></span></span>';
  }
  const limit = (name,key,n) => '<span class="limit '+key+'">'+icon(key)+'<span>'+name+'</span><strong>'+n+'%</strong>'+bar(n,name+" remaining")+'</span>';
  const limits = () => '<span class="limits-sample">'+limit("5-hour","shield",78)+limit("Weekly","calendar",56)+'</span>';
  const agents = () => '<span class="agents-sample">'+icon('agents')+'<strong>3 agents</strong><span class="agent-dots"><i class="dot"></i><i class="dot"></i><i class="dot"></i></span></span>';
  const names={mission:"Mission Control",timer:"Task timer",context:"Context window",limits:"Usage limits",agents:"Subagents"};
  const presets={Mini:[200,44],Compact:[300,180],Expanded:[360,420],Wide:[620,280]};
  return { rows, icon, ring, bar, limit, limits, agents, clock, names, presets };
})();
