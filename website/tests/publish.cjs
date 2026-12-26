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
  assert.equal((html.match(/releases\/latest/g)||[]).length,released?2:0);
  assert.equal((html.match(/data-download href="#download"/g)||[]).length,released?0:2);
  for (const match of html.matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g)) assert(fs.existsSync(path.join(root,match[1].split("?")[0])));
  assert(!fs.readdirSync(root,{recursive:true}).some(f=>/\.(cs|exe|zip|csproj|dll|json[l]?)$/i.test(f)));
  assert.throws(()=>build(repo,url,root,released));
}
console.log("PASS  Isolated subpath, release states, no-overwrite, origin guards and public file inventory");
