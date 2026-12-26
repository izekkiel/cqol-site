"use strict";
// Zero-dependency, allowlisted GitHub Pages build. No network or credentials.
// GitHub supplies the actual repository and the configured site URL.
const fs=require("node:fs");
const path=require("node:path");
const publicRoot=path.resolve(__dirname,"../public");
// Keep the ZIP, release notes and checksum on the same verified preview tag.
const version="0.2.3";
const publish=[
  "index.html","site.css","widgets.css","samples.js","board.js","site.js",
  "assets/alpine-704.webp","assets/alpine-1024.webp","assets/alpine-1728.webp",
  "assets/cqol.svg","assets/cqol-short.svg","assets/cqol-icon.svg",
  "assets/montserrat.woff2","assets/Montserrat-OFL.txt",
  "assets/github.svg","assets/Octicons-MIT.txt","assets/social.png","assets/LICENSE.txt"
];
function build(repo,site,output,hasRelease=false) {
  if (!/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9._-]+$/i.test(repo||"") || repo.endsWith("/..") || repo.endsWith("/."))
    throw Error("Expected the confirmed GitHub owner and repository");
  const [owner,project]=repo.split("/");
  const domain=owner.toLowerCase()+".github.io";
  const expected="https://"+domain+"/"+(project.toLowerCase()===domain?"":project+"/");
  if (!site || site.replace(/\/+$/,"")+"/"!==expected) throw Error("Review the configured Pages URL. Only the repository's default GitHub Pages URL is supported.");
  const source="https://github.com/"+repo;
  const release=source+"/releases/tag/v"+version;
  const assets=source+"/releases/download/v"+version+"/";
  const windows=assets+"CodexQoL-win-x64.zip";
  const data=publish.map(file=>{
    const sourcePath=path.join(publicRoot,file);
    if(!fs.lstatSync(sourcePath).isFile() || fs.realpathSync(sourcePath)!==path.join(fs.realpathSync(publicRoot),file))
      throw Error("Invalid source asset");
    let bytes=fs.readFileSync(sourcePath);
    if(file==="index.html") {
      let html=bytes.toString("utf8")
        .replace("<!-- Canonical and social image URLs are set by the verified Pages build. -->",[
          '<link rel="canonical" href="'+expected+'">',
          '<meta property="og:url" content="'+expected+'">',
          '<meta property="og:image" content="'+expected+'assets/social.png">',
          '<meta name="twitter:image" content="'+expected+'assets/social.png">',
          '<meta property="og:image:width" content="1280">',
          '<meta property="og:image:height" content="640">',
          '<meta property="og:image:alt" content="Codex QoL symbol and wordmark in white on black.">'
        ].join("\n  "))
        .replaceAll('data-github href="#download"','data-github href="'+source+'"')
        .replace("<!-- Verified project link -->",hasRelease?
          '<div class="release-links"><a id="release-zip" href="'+windows+'">Download ZIP</a>'+
          '<a id="release-source" href="'+release+'">Release notes</a>'+
          '<a id="checksum" href="'+assets+'SHA256SUMS.txt">SHA-256 checksum</a></div>':
          '<a id="release-source" href="'+source+'">View on GitHub</a>')
        .replace("This is a preview. A public Windows download and GitHub repository have yet to be confirmed.",
          hasRelease ? "Version "+version+" · Unsigned preview. Extract the entire ZIP, then open CodexQoL.exe." : "This is a preview. A public Windows download is not available on this site yet.");
      if(hasRelease) {
        html=html.replaceAll('data-download href="#download"','data-download href="'+windows+'" aria-describedby="release-copy"')
          .replace("<!-- Windows preview details -->",'<a class="version-link" href="#download">v'+version+' · Unsigned preview</a>');
        if(html.split('href="'+windows+'"').length!==4 || !html.includes(assets+"SHA256SUMS.txt"))
          throw Error("Missing the Windows ZIP or checksum");
      }
      if (!html.includes('href="'+expected+'"') || (html.match(/data-github href="https:/g)||[]).length!==3)
        throw Error("GitHub links did not build");
      bytes=Buffer.from(html);
    }
    if (!file.endsWith("woff2") && !/\.(jpg|webp|png)$/.test(file) &&
        /(?:[A-Z]:[\\/]Users[\\/]|\bgh[pousr]_[a-zA-Z0-9]{24,}|github_pat_|-----BEGIN [A-Z ]*PRIVATE KEY|localhost:|127\.0\.0\.1:)/i.test(bytes.toString("utf8")))
      throw Error("Unexpected private or test content in "+file);
    return {file,bytes};
  });
  fs.mkdirSync(output);
  fs.mkdirSync(path.join(output,"assets"));
  for(const {file,bytes} of data) fs.writeFileSync(path.join(output,file),bytes,{flag:"wx"});
  console.log("Prepared "+data.length+" public assets for "+expected);
}
if (require.main===module)
  build(process.env.GITHUB_REPOSITORY,process.env.PAGES_URL,path.resolve(__dirname,"../_site"),process.env.HAS_WINDOWS_RELEASE==="true");
module.exports=build;
