"use strict";
const http=require("node:http");
const path=require("node:path");
const fs=require("node:fs");
const types={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",png:"image/png",svg:"image/svg+xml",woff2:"font/woff2",webp:"image/webp",jpg:"image/jpeg",txt:"text/plain; charset=utf-8"};
// Serve only the explicit static directory, including for a project subpath.
function serve(root=path.resolve(__dirname,"../public"), prefix="/cqol/") {
  return http.createServer((req,res)=>{
    const url=new URL(req.url,"http://127.0.0.1");
    if(url.pathname==="/" || url.pathname===prefix.slice(0,-1)) return res.writeHead(302,{Location:prefix}).end();
    const file=url.pathname.slice(prefix.length)||"index.html";
    const type=types[path.extname(file).slice(1)];
    if(!url.pathname.startsWith(prefix) || !/^(assets\/)?[a-zA-Z0-9.-]+$/.test(file) || !type)
      return res.writeHead(404).end();
    fs.readFile(path.join(root,file),(error,data)=>{
      if(error) return res.writeHead(404).end();
      res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
      res.end(data);
    });
  });
}
if(require.main===module) {
  const port=Number(process.argv[2]??8173);
  serve().listen(port,"127.0.0.1",()=>console.log("Local site at http://127.0.0.1:"+port+"/cqol/"));
}
module.exports=serve;
