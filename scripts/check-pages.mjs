import assert from "node:assert/strict";
import {readFileSync,statSync,readdirSync} from "node:fs";
import {resolve} from "node:path";

const root=resolve("_site");
const read=file=>readFileSync(resolve(root,file),"utf8");
const expected=new Set([".nojekyll","index.html","intro.css","intro.js","seal.svg","cues.json",
  "screens/1.png","screens/2.png","screens/3.png","play/index.html","play/game.css","play/play.js",
  "play/icon.svg","play/art/campus.webp","play/art/window-print.png","play/audio/welcome-a-edge-v1.mp3"]);
const game=read("play/play.js");
const clips=Object.values(JSON.parse(readFileSync("src/lib/night-voices.json","utf8")));
for(const clip of clips){
  expected.add("play"+clip.url);
  assert.ok(game.includes("."+clip.url),clip.url+" is not relative to the game");
}
const movies=Object.keys(JSON.parse(readFileSync("src/lib/night-films.json","utf8")));
assert.equal(movies.length,60);
assert.ok(game.includes("./cg/"));
for(const id of movies){
  const base="play/cg/"+id;
  expected.add(base+".mp4");
  expected.add(base+".vtt");
  const video=readFileSync(resolve(root,base+".mp4"));
  assert.ok(video.length>20000 && video.toString("ascii",4,8)==="ftyp",base);
  assert.match(read(base+".vtt"),/^WEBVTT[\s\S]+-->/);
}
for(const path of expected){
  if(path!==".nojekyll")assert.ok(statSync(resolve(root,path)).size>0,path);
}
for(const file of readdirSync(root,{recursive:true})){
  if(statSync(resolve(root,file)).isFile())assert.ok(expected.has(file.replaceAll("\\","/")),"Unexpected published file: "+file);
}
for(const path of ["index.html","intro.css","intro.js","play/index.html","play/game.css","play/play.js"]){
  const file=read(path);
  assert.doesNotMatch(file,/MINIMAX_API_KEY|LLM_API_KEY|IMAGE_API_KEY|\.env\.local|\/Users\//);
  assert.doesNotMatch(file,/(?:src=|href=|url\()["']?\/(?:play|art|audio|game|icon|screens)/);
}
assert.ok(game.includes("./audio/welcome-a-edge-v1.mp3"));
assert.ok(read("play/game.css").includes("./art/campus.webp"));
assert.equal((read("play/index.html").match(/<article>/g)||[]).length,10);
assert.equal((read("play/index.html").match(/<li>/g)||[]).length,28);
assert.ok(read("index.html").includes('href="./play/"'));
console.log("Public bundle checked: 10 acts, 28 choices, "+(clips.length+1)+" audio clips, "+movies.length+" captioned films.");
