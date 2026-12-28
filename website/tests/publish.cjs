"use strict";
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
const build=require("../tools/build.cjs");
const scratch=path.resolve(__dirname,"../../.build");
fs.mkdirSync(scratch,{recursive:true});
const output=fs.mkdtempSync(path.join(scratch,"web-proof-"));
const repo="sample-owner/sample-site",url="https://sample-owner.github.io/sample-site/";
assert.throws(()=>build(repo,"https://different.example/",output));
for (const released of [true,false]) {
  const root=path.join(output,"site-"+released);
  build(repo,url,root,released);
  const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
  assert(html.includes('href="'+url+'"') && html.includes('content="'+url+'assets/social.png"'));
  assert(!html.includes("prism.png") && !html.includes("social.jpg"));
  assert(html.includes('href="/sample-site/assets/cqol-icon.svg"') && html.includes('alt="Codex QoL"'));
  for(const name of ["cqol.svg","cqol-short.svg","cqol-icon.svg"]) {
    const image=fs.readFileSync(path.join(root,"assets",name),"utf8");
    assert(image.includes('fill-rule="evenodd"')&&!/<script|<image|<text|\shref=/i.test(image));
  }
  assert.equal((html.match(/data-github href="https:/g)||[]).length,3);
  const download="https://github.com/"+repo+"/releases/download/v0.2.9/";
  assert.equal(html.split('href="'+download+'CodexQoL-Setup-x64.exe"').length-1,released?3:0);
  assert.equal(html.split('href="'+download+'CodexQoL-win-x64.zip"').length-1,released?2:0);
  assert.equal(html.includes('href="'+download+'Windows-SHA256SUMS.txt"'),released);
  assert.equal(html.includes('href="https://github.com/'+repo+'/releases/tag/v0.2.9"'),released);
  assert.equal(html.includes("v0.2.9 · Unsigned installer"),released);
  assert(html.includes("Settings → Updates") && html.includes("asks before opening Setup"));
  assert(html.includes("Update checks send no chats or usage data."));
  assert(html.includes("Snipping tool") && html.includes("Ctrl+V") && html.includes("choose <b>Exit</b>"));
  assert(!html.includes("Mission Control is a development preview"));
  if(!released) assert(!html.includes("/releases/"));
  assert.equal((html.match(/data-download href="#download"/g)||[]).length,released?0:2);
  for (const match of html.matchAll(/(?:src|href)="(?!https:|#)([^"]+)"/g)) {
    assert(match[1].startsWith("/sample-site/"),match[1]);
    assert(fs.existsSync(path.join(root,match[1].slice("/sample-site/".length).split("?")[0])));
  }
  assert(!fs.readdirSync(root,{recursive:true}).some(f=>/\.(cs|exe|zip|csproj|dll|json[l]?)$/i.test(f)));
  assert.throws(()=>build(repo,url,root,released));
}
// The portfolio proxies this Pages build. An unconditional meta refresh on
// the shared HTML would redirect the destination to itself.
const proxied=path.join(output,"proxied");
build("izekkiel/cqol-site","https://izekkiel.github.io/cqol-site/",proxied,true);
const page=fs.readFileSync(path.join(proxied,"index.html"),"utf8");
assert(page.includes('rel="canonical" href="https://izekiel.dev/cqol/"'));
assert.equal(page.match(/rel="canonical"/g).length,1);
assert(!/noindex|nofollow/i.test(page));
for (const tag of ["og:image","twitter:image"])
  assert(page.includes('"'+tag+'" content="https://izekiel.dev/cqol/assets/social.png"'));
const app=JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
assert.equal(app["@type"],"SoftwareApplication");
assert.equal(app.name,"Codex QoL");
assert.deepEqual(app.alternateName,["codexqol","CQoL"]);
assert.equal(app.operatingSystem,"Windows 11");
assert.equal(app.applicationCategory,"DeveloperApplication");
assert.equal(app.license,"https://opensource.org/licenses/MIT");
assert.equal(app.offers.price,0);
assert.equal(app.url,"https://izekiel.dev/cqol/");
assert(page.split("</head>")[1].includes("codexqol"));
const css=fs.readFileSync(path.join(proxied,"site.css"),"utf8");
for(const file of [...page.matchAll(/(?:href|src|srcset)="([^"]+)"/g)].flatMap(m=>m[1].split(", ").map(s=>s.split(" ")[0])).concat(
  [...css.matchAll(/url\(["']?([^"')]+)/g)].map(m=>m[1]))) {
  if(file.startsWith("https://")||file.startsWith("#"))continue;
  assert(file.startsWith("/cqol-site/"),file);
  assert(fs.existsSync(path.join(proxied,file.slice("/cqol-site/".length).split("?")[0])),file);
}
assert(page.includes('class="portfolio-back" href="https://izekiel.dev/"'));
assert(!/http-equiv=["']?refresh/i.test(page) && page.includes('id="download"'));
const script=new (require("node:vm").Script)(fs.readFileSync(path.join(proxied,"site.js"),"utf8"));
for(const [hostname,pathname,legacy] of [
  ["izekkiel.github.io","/cqol-site/",true],["izekkiel.github.io","/cqol-site/index.html",true],
  ["izekiel.dev","/cqol/",false],["izekkiel.github.io","/another-project/",false]
]) {
  let target;
  const context={location:{hostname,pathname,hash:"#download",replace:url=>target=url},
    document:{querySelectorAll(){throw Error("normal site initialization");}}};
  if(legacy) script.runInNewContext(context);
  else assert.throws(()=>script.runInNewContext(context),/normal site initialization/);
  assert.equal(target,legacy?"https://izekiel.dev/cqol/#download":undefined);
}
console.log("PASS  Isolated subpath, release states, no-overwrite, origin guards, portfolio and safe Pages redirect");
