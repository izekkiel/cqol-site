"use strict";
const {chromium}=require("playwright");
const path=require("node:path");
const fs=require("node:fs");
const serve=require("../tools/preview.cjs");
const out=path.resolve(__dirname,"../../artifacts/Website");
const options={headless:true, ...(process.env.CQOL_BROWSER ? {executablePath:process.env.CQOL_BROWSER}:{})};
async function withBrowser(run){
  const staged=process.env.CQOL_TEST_PAGES==="1";
  const prefix=staged?"/cqol-site/":"/cqol/";
  const server=serve(staged?path.resolve(__dirname,"../_site"):undefined,prefix);
  await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
  let browser;
  try{
    browser=await chromium.launch(options);
    const base="http://127.0.0.1:"+server.address().port+prefix;
    const page=await browser.newPage({viewport:{width:1317,height:1194}});
    const issues=[];
    page.on("console",e=>{ if(e.type()==="error") issues.push(e.text()); });
    page.on("pageerror",e=>issues.push(e.stack));
    page.on("response",r=>{if(!r.ok() && r.status()!==304) issues.push("HTTP "+r.status()+" "+r.url());});
    await page.route("**/*",route=>{
      if(route.request().url().startsWith(base)) return route.continue();
      issues.push("Unexpected request "+route.request().url());
      return route.abort();
    });
    page.setDefaultTimeout(4000);
    await page.goto(base);
    await page.evaluate(()=>document.fonts.ready);
    if(issues.length) throw Error(issues.join("\n"));
    fs.mkdirSync(out,{recursive:true});
    await run({page,base,out,browser});
    if(issues.length) throw Error(issues.join("\n"));
  } finally {
    server.closeAllConnections();
    server.close();
    if(browser) {
      // Some Windows headless processes exit before the close pipe resolves.
      await Promise.race([browser.close(),new Promise(ok=>setTimeout(ok,4500))]);
      if(browser.isConnected()) console.warn("Check the temporary test browser after pipe shutdown.");
    }
  }
}
if(require.main===module) withBrowser(async({page})=>{
  const sizes={Desktop:[1317,1194],Phone:[390,860],Tablet:[810,1080],Laptop:[1100,800],Small:[320,710],Wide:[1920,1080]};
  for (const [name,[width,height]] of Object.entries(sizes)){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await page.screenshot({path:path.join(out,name+".png"),fullPage:name==="Phone"});
    if(name==="Desktop") await page.screenshot({path:path.join(out,"Full.png"),fullPage:true});
    const metrics=await page.evaluate(()=>{
      const q=s=>document.querySelector(s);
      const b=s=>{const r=q(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round);};
      return {overflow:document.documentElement.scrollWidth-innerWidth, headline:b("h1"), buttons:b(".ctas"),
        panels:["mission","timer","context"].map(id=>b('#hero [data-kind="'+id+'"]')),tiles:b(".tiles"),
        scrolls:[...document.querySelectorAll("#hero .list")].map(t=>t.scrollHeight-t.clientHeight)};
    });
    console.log(name,JSON.stringify(metrics));
  }
}).then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});
module.exports=withBrowser;
