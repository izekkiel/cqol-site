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
  assert(html.includes('href="assets/cqol-icon.svg"') && html.includes('alt="Codex QoL"'));
  for(const name of ["cqol.svg","cqol-short.svg","cqol-icon.svg"]) {
    const image=fs.readFileSync(path.join(root,"assets",name),"utf8");
    assert(image.includes('fill-rule="evenodd"')&&!/<script|<image|<text|\shref=/i.test(image));
  }
  assert.equal((html.match(/data-github href="https:/g)||[]).length,3);
  const download="https://github.com/"+repo+"/releases/download/v0.2.5/";
  assert.equal(html.split('href="'+download+'CodexQoL-Setup-x64.exe"').length-1,released?3:0);
  assert.equal(html.split('href="'+download+'CodexQoL-win-x64.zip"').length-1,released?2:0);
  assert.equal(html.includes('href="'+download+'Windows-SHA256SUMS.txt"'),released);
  assert.equal(html.includes('href="https://github.com/'+repo+'/releases/tag/v0.2.5"'),released);
  assert.equal(html.includes("v0.2.5 · Unsigned installer"),released);
  assert(html.includes("Settings → Updates") && html.includes("asks before opening Setup"));
  assert(html.includes("Update checks send no chats or usage data."));
  assert(!html.includes("Mission Control is a development preview"));
  if(!released) assert(!html.includes("/releases/"));
  assert.equal((html.match(/data-download href="#download"/g)||[]).length,released?0:2);
  for (const match of html.matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g)) assert(fs.existsSync(path.join(root,match[1].split("?")[0])));
  assert(!fs.readdirSync(root,{recursive:true}).some(f=>/\.(cs|exe|zip|csproj|dll|json[l]?)$/i.test(f)));
  assert.throws(()=>build(repo,url,root,released));
}
console.log("PASS  Isolated subpath, release states, no-overwrite, origin guards and public file inventory");
