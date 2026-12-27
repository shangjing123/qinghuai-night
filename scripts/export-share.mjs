import {readFileSync,writeFileSync,copyFileSync,mkdirSync,rmSync} from "node:fs";
import {createRequire} from "node:module";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL("..",import.meta.url)));
const require=createRequire(import.meta.url);
const esbuild=createRequire(require.resolve("tsx"))("esbuild");
const {beats,cast,hook,fullGate,passage}=require("../src/lib/night-script.ts");
const {filmIndex,filmRevision}=require("../src/lib/night-films.ts");
const movies=Object.keys(filmIndex);
const manifest=require("../src/lib/night-voices.json");
const pages=process.argv.includes("--pages");
const target=resolve(pages?"_site/play":"sites/qinghuai-id/dist");
if(pages){
  const out=resolve("_site");
  rmSync(out,{recursive:true,force:true});
  mkdirSync(out,{recursive:true});
  for(const file of ["index.html","intro.css","intro.js","seal.svg"]){
    copyFileSync("website/"+file,out+"/"+file);
  }
  mkdirSync(out+"/screens",{recursive:true});
  for(const file of ["1.png","2.png","3.png"])
    copyFileSync("website/screens/"+file,out+"/screens/"+file);
  copyFileSync("public/audio/welcome-a-edge-v1.json",out+"/cues.json");
  writeFileSync(out+"/.nojekyll","");
}
mkdirSync(target,{recursive:true});
for (const url of ["/icon.svg","/art/campus.webp","/art/window-print.png","/audio/welcome-a-edge-v1.mp3",
  ...movies.flatMap(id=>["/cg/"+id+".mp4","/cg/"+id+".vtt"]),
  ...Object.values(manifest).map(c=>c.url)]) {
  const to=target+url;
  mkdirSync(dirname(to),{recursive:true});
  copyFileSync("public"+url,to);
}
await esbuild.build({
  entryPoints:["scripts/share-client.jsx"], outfile:target+"/play.js",
  bundle:true, platform:"browser", minify:true, jsx:"automatic", legalComments:"inline",
  target:["es2022"], define:{"process.env.NODE_ENV":'"production"'},
  alias:{"@":resolve("src")},
  plugins:[{name:"independent-visitor",setup(build){
    if(pages)build.onLoad({filter:/night-films\.ts$/},({path})=>({
      contents:readFileSync(path,"utf8").replace('"/cg/"','"./cg/"'),loader:"ts"
    }));
    if(pages)build.onLoad({filter:/night-voices\.json$/},()=>({
      contents:JSON.stringify(Object.fromEntries(Object.entries(manifest).map(([key,v])=>[key,{...v,url:"."+v.url}]))),loader:"json"
    }));
    build.onLoad({filter:/\/components\/(home|night-game|ambience)\.tsx$/},({path})=>{
      let contents=readFileSync(path,"utf8")
        .replace('import { useRouter } from "next/navigation";','import { useRouter, localGame as fetch } from "../../scripts/share-client.jsx";')
        .replaceAll(/<ArrowRight [^>]*\/>/g,"")
        .replace('import legacyClips from "@/lib/speech-manifest.json";','const legacyClips = {};')
        .replace(/async function generateSpeech[\s\S]*?\n\}/,'async function generateSpeech() {throw Error("Voice track missing");}')
        .replace('{archive && <a','<a className="qh-reader" href="#text">阅读十幕剧情与选项</a>{archive && <a');
      if(pages)contents=contents.replace('"/audio/welcome-a-edge-v1.mp3"','"./audio/welcome-a-edge-v1.mp3"');
      return {contents,loader:"tsx"};
    });
  }}]
});
const cssPaths=[...readFileSync(".next/server/app/index.html","utf8").matchAll(/href="\/_next\/static\/css\/([^"]+\.css)"/g)];
if(!cssPaths.length) throw new Error("Build the local game first");
const css=cssPaths.map(([,file])=>readFileSync(".next/static/css/"+file,"utf8")).join("\n");
const relativeCss=pages?css.replace(/url\((["\']?)\/art\//g,"url($1./art/"):css;
writeFileSync(target+"/game.css",relativeCss+"\n"+readFileSync("scripts/share-extra.css","utf8"));
const esc=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const articles=beats.map((b,i)=>[
  '<article><div class="stamp">'+b.time+'　·　'+esc(b.place)+'</div>',
  '<h3>第'+('一二三四五六七八九十'[i])+'幕　'+esc(b.title)+'</h3>',
  '<p>'+esc(b.cue)+'</p><p class="notice">守则　'+esc(b.rule)+'</p>',
  ...(i===beats.length-1?fullGate:b.lines).map(([who,text])=>'<p><b>'+cast[who]+'</b>「'+esc(text)+'」</p>'),
  ...(i===beats.length-1?["<p>此处展示全员同行时的对白。实际对话随同行者变化。</p>"]:[]),
  '<h4>'+esc(b.question)+'</h4><ol type="A">'+b.choices.map(t=>'<li>'+esc(t)+'</li>').join("")+'</ol>',
  ...(i===3?['<p>'+passage.stairs+'</p><p><b>林念</b>「'+passage.lin+'」</p>']:i===7?['<p>'+passage.sleep+'</p>']:[]),
  '</article>'
].join("\n")).join("\n");
const html=[
  '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
  '<title>青槐中学 · 第六张学生证｜规则怪谈互动游戏</title><meta name="description" content="五个人，六张学生证。十幕校园怪谈互动游戏，四个结局。可直接阅读十幕台词、守则与选项。">',
  '<meta name="theme-color" content="#0a1114"><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/game.css?cut='+filmRevision+'"><script defer src="/play.js?cut='+filmRevision+'"></script></head>',
  '<body><div id="story"><header class="text-intro"><h1>青槐中学 · 第六张学生证</h1><p>'+hook+'</p><noscript><p>开启 JavaScript 可进行互动游戏，以下为可直接阅读的剧情。</p></noscript></header></div>',
  '<section id="text" aria-label="十幕剧情与选项"><a class="return" href="#story">返回封面</a>',
  '<h2>第六张学生证</h2><p>青槐中学 · 校园规则怪谈</p><p>从深夜到天亮，你和楚遥、陆川、林念、周既白一起寻找出口。听同伴讨论，辨别守则真假，每幕选择一次。锁定后才能看到后果。判断失误会留下墨痕，也可能与队友走散。即使选错也能走完十幕。通关后可重返 23:47，收集四种结局。</p>',
  '<p class="notice">点守则标记真伪，打开书本翻查旧记录。第二、五、七、八、九、十幕可以动手查验物证。标记会在通关后单独复盘。以下收录十幕剧情、对白和选项。安全行动与结局留在游戏中揭晓。</p>',
  articles,'<a class="return" href="#story">返回封面</a></section></body></html>'
].join("\n");
writeFileSync(target+"/index.html",pages?html.replace(/(href|src)="\//g,'$1="./'):html);
console.log("Written public package",beats.length,"scenes,",Object.keys(manifest).length+1,"audio clips,",movies.length,"films");
