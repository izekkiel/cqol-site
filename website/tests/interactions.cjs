"use strict";
const run=require("./render.cjs");
const assert=require("node:assert/strict");
const path=require("node:path");
run(async({page,out,base,browser})=>{
  const find=s=>page.locator(s);
  const mc="#hero [data-kind=mission]";
  const state=async s=>find(s).getAttribute("data-mode");
  const box=async s=>find(s).boundingBox();
  const tap=async s=>find(s).click();
  const shot=async name=>page.screenshot({path:path.join(out,name+".png")});
  const drag=async (selector,dx,dy)=>{
    const a=await box(selector);
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
    await page.mouse.down();
    await page.mouse.move(a.x+a.width/2+dx,a.y+a.height/2+dy,{steps:14});
    await page.mouse.up();
  };
  const keys=async k=>page.keyboard.press(k);
  const within=async(selector,bounds)=>{
    const a=await box(selector), b=await box(bounds);
    assert(a.x>=b.x-1 && a.y>=b.y-1 && a.x+a.width<=b.x+b.width+1 && a.y+a.height<=b.y+b.height+1,"inside board "+selector);
  };
  async function checkLayout(label) {
    const W=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(W<=0,label+" overflow");
    const logo=await find(".topbar .brand img").evaluate(img=>({src:img.currentSrc,compact:innerWidth<=410}));
    assert(logo.src.endsWith(logo.compact?"/cqol-short.svg":"/cqol.svg"),label+" brand");
    const a=await box(".topbar .brand"), b=await box(".top-actions");
    assert(a.x+a.width+6<=b.x,label+" wordmark clearance");
    for(const kind of ["timer","context","mission"]) await within('#hero [data-kind="'+kind+'"]',"#hero");
    const boxes=await find("#hero .widget").evaluateAll(list=>list.map(el=>el.getBoundingClientRect().toJSON()));
    for(let i=0;i<boxes.length;i++) for(const b of boxes.slice(i+1)) {
      const a=boxes[i];
      assert(a.right<=b.left||a.left>=b.right||a.top>=b.bottom||a.bottom<=b.top,"overlap "+label);
    }
    assert.equal(await find("#hero .list").evaluate(x=>x.scrollHeight-x.clientHeight),0,label+" chat list");
  }
  await checkLayout("reference");
  assert.equal(await find(".ctas .button").count(),1);
  assert.equal(await find(".ctas [data-download]").innerText(),"Download for Windows");
  assert.equal(await state(mc),"Compact");
  await drag(mc+" .grip",70,55);
  assert.equal(await state(mc),"Compact");
  assert(Math.abs((await box(mc)).x-671)<2);
  await drag(mc+" .handle",33,140);
  assert.equal(await state(mc),"Expanded");
  await tap(mc+" .grip"); assert.equal(await state(mc),"Mini");
  await tap(mc+" .grip"); assert.equal(await state(mc),"Expanded");
  await tap(mc+" .tool"); assert(await find("#hero .adjust").isVisible());
  await tap("#hero [data-size=Wide]"); assert.equal(await state(mc),"Wide");
  await find(mc).focus();
  const before=await box(mc);
  await keys("ArrowLeft"); assert((await box(mc)).x<before.x);
  await keys("Shift+ArrowDown"); assert((await box(mc)).height>before.height);
  await drag(mc+" .grip",-900,-900); await within(mc,"#hero");
  await tap("#hero .reset");
  assert.equal(await state(mc),"Compact");
  for(const kind of ["timer","context"]) {
    const s="#hero [data-kind="+kind+"]",mode=await state(s);
    await tap(s+" .grip"); assert.notEqual(await state(s),mode);
    if(kind==="timer") assert((await find(s).innerText()).includes("Task tokens"));
    await tap(s+" .grip"); assert.equal(await state(s),mode);
    await drag(s+" .grip",-74,-40);
    await within(s,"#hero"); await tap("#hero .reset");
    const start=await box(s);
    await drag(s+" .handle",25,20);
    assert((await box(s)).width>start.width);
    await tap("#hero .reset");
  }
  console.log("PASS  Drag, resize, keyboard, click, restore, bounds and all three hero widgets");
  const live="#demo [data-kind=mission]";
  await tap("#try");
  assert.equal(await find("#play").innerText(),"Pause");
  await tap("#play");const time=await find("#demo .clock").innerText();
  await page.waitForTimeout(1100); assert.equal(await find("#demo .clock").innerText(),time);
  for(const m of ["Expanded","Mini","Compact","Wide"]){
    await find("#layout").selectOption(m); assert.equal(await state(live),m);
    if(m==="Mini") assert.match(await find(live).innerText(),/3 active\s+2 done/);
    else assert.equal(await find(live+" .chat").count(),5);
    await within(live,"#demo");
  }
  await shot("Playground");
  await tap("dialog [data-theme=pearl]");
  assert(await find("#demo.pearl").isVisible());
  await tap("dialog [data-panel=mission]"); assert.equal(await find(live).count(),0);
  await tap("dialog [data-panel=agents]");
  await tap("dialog [data-panel=limits]");
  assert.equal(await find("#demo .widget").count(),4);
  await tap("#reset");
  assert.equal(await find("#demo .widget").count(),3);
  await tap("#replay");
  await page.waitForFunction(()=>document.querySelector("#demo [data-mode=Wide]")&&document.querySelectorAll("#demo .state .i-check").length===3,null,{timeout:18500});
  await tap("#play");
  assert.match(await find("#demo .clock").innerText(),/04:(29|3\d)/);
  assert.match(await find(live).innerText(),/Just now/);
  await keys("Escape"); assert(!await find("#playground").isVisible());
  await page.waitForFunction(()=>document.activeElement===document.querySelector("#try"));
  console.log("PASS  Guided transitions, controls, 4 presets, theme, visibility, completion and focus return");
  await page.emulateMedia({reducedMotion:"reduce"});
  await tap("#try");assert.equal(await find("#play").innerText(),"Play");await keys("Escape");
  for(const key of ["context","limits","agents"]){
    await tap('[data-sample="'+key+'"]'); assert(await find('#demo [data-kind="'+key+'"]').isVisible());
    if(key==="context") assert((await find("#demo").innerText()).includes("64%"));
    await keys("Escape");
  }
  await tap("#themes [data-theme=pearl]"); assert(await find("#theme-preview.pearl").isVisible());
  await tap("#themes [data-theme=prism]"); assert.equal(await find("#theme-preview.pearl").count(),0);
  for(const summary of await find("summary").all()) {
    await summary.click();assert(await summary.evaluate(s=>s.parentNode.open));await summary.click();
  }
  for(const a of await find("a").all()) {
    const href=await a.getAttribute("href");
    assert(href && (href.startsWith("https://github.com/") || href==="https://izekiel.dev/" || await find(href).count()===1));
  }
  assert.equal(await find(".portfolio-back").getAttribute("href"),"https://izekiel.dev/");
  if(process.env.CQOL_TEST_PAGES==="1"){
    const repository="https://github.com/izekkiel/cqol-site";
    for(const link of await find("[data-github]").all())
      assert.equal(await link.getAttribute("href"),repository);
    assert.equal(await find("link[rel=canonical]").getAttribute("href"),"https://izekiel.dev/cqol/");
    if(process.env.HAS_WINDOWS_RELEASE==="true"){
      const assets=repository+"/releases/download/v0.2.9/";
      const links=await find("[data-download],#release-installer").all();
      assert.equal(links.length,3);
      for(const link of links) assert.equal(await link.getAttribute("href"),assets+"CodexQoL-Setup-x64.exe");
      const portable=await find(".portable-link,#release-zip").all();
      assert.equal(portable.length,2);
      for(const link of portable) assert.equal(await link.getAttribute("href"),assets+"CodexQoL-win-x64.zip");
      assert.equal(await find("#checksum").getAttribute("href"),assets+"Windows-SHA256SUMS.txt");
      assert.equal(await find("#release-source").getAttribute("href"),repository+"/releases/tag/v0.2.9");
      assert((await find("#release-copy").innerText()).includes("Unsigned preview"));
      await tap(".version-link");assert(page.url().endsWith("#download"));
    } else {
      assert.equal(await find("[data-download][href='#download']").count(),2);
      assert((await find("#release-copy").innerText()).includes("not available"));
      await tap(".ctas [data-download]");assert(page.url().endsWith("#download"));
    }
  } else {
    await tap(".ctas [data-download]");assert(page.url().endsWith("#download"));
    await tap("footer .repo");assert(page.url().endsWith("#download"));
  }
  await tap("footer .brand");
  const sizes=[280,320,360,390,430,560,660,661,720,768,820,851,940,961,990,1024,1100,1150,1220,1221,1260,1317,1440,1920,2560];
  for(const width of sizes){
    await page.setViewportSize({width,height:800});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await checkLayout(String(width));
  }
  console.log("PASS  Tiles, links, FAQ, reduced motion and "+sizes.length+" responsive layouts");
  const mobile=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:1});
  await mobile.goto(base);
  await mobile.emulateMedia({reducedMotion:"reduce"});
  await mobile.focus("#menu");
  await mobile.keyboard.press("Enter");
  assert.equal(await mobile.evaluate(()=>document.activeElement.hash),"#widgets");
  await mobile.keyboard.press("Tab");
  assert.equal(await mobile.evaluate(()=>document.activeElement.hash),"#themes");
  await mobile.keyboard.press("Escape");
  assert.equal(await mobile.evaluate(()=>document.activeElement.id),"menu");
  assert(!await mobile.isVisible("#navigation"));
  await mobile.tap("#menu"); await mobile.tap("#navigation a[href='#widgets']");
  assert(mobile.url().endsWith("#widgets"));
  assert(!await mobile.isVisible("#navigation"));
  await mobile.tap("[data-sample=agents]");
  await mobile.tap("dialog .close");
  await mobile.tap("footer .brand");
  await mobile.locator("#try").scrollIntoViewIfNeeded();
  await mobile.tap("#try");
  await mobile.selectOption("#layout","Wide");
  assert(await mobile.isVisible("#demo .wide-wrap"));
  await mobile.tap("dialog .close");
  const touch=await mobile.context().newCDPSession(mobile);
  await mobile.evaluate(()=>scrollTo(0,0));
  const send=(type,y)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints:y?[{x:160,y}]:[]});
  // Start on a non-draggable row. The timer header also supports intentional touch dragging.
  const row=await mobile.locator("#hero .list").boundingBox();
  const start=Math.round(row.y+22);
  await send("touchStart",start); for(let y=start-5;y>start-265;y-=25)await send("touchMove",y);await send("touchEnd");
  await mobile.waitForFunction(()=>scrollY>50);
  await mobile.close();
  console.log("PASS  Touch scroll, phone navigation and compact-screen playground");
}).then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});
