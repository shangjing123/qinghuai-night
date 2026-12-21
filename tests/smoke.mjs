import assert from "node:assert/strict";
const base=process.argv[2] || "http://127.0.0.1:3427";
let cookie="";
async function call(route,data) {
  const r=await fetch(base+route,{
    method:data?"POST":"GET",headers:{"Content-Type":"application/json",Origin:base,Cookie:cookie},
    body:data?JSON.stringify(data):undefined,
  });
  assert.ok(r.ok,route+" HTTP "+r.status);
  cookie=r.headers.get("set-cookie")?.split(";")[0] || cookie;
  return r.json();
}
const catalog=await call("/api/dungeons");
assert.equal(catalog.dungeons.length,1);
assert.equal(catalog.canGenerate,false);
assert.equal((await fetch(base+"/api/dungeons",{method:"POST"})).status,405);
const request={dungeonId:catalog.dungeons[0].id};
let game=await call("/api/sessions",request);
for(let i=0;i<10;i++){
  assert.equal(game.phase,"choose");
  assert.equal(game.round,i);
  assert.equal(game.log.length,i);
  assert.ok(!Object.hasOwn(game.scene,"safe"));
  const url="/api/sessions/"+game.id;
  game=await call(url,{type:"answer",option:0,version:game.version});
  assert.equal(game.phase,"result");
  game=await call(url,{type:"continue",version:game.version});
}
assert.ok(game.ending);
assert.equal(game.log.filter(x=>x.truth).length,10);
assert.deepEqual(await call("/api/sessions",request),game);
const next=await call("/api/sessions/"+game.id,{type:"new-run",version:game.version});
assert.equal(next.phase,"choose");
assert.equal(next.run,2);
assert.equal(next.collected,1);
assert.equal(next.ink,0);
assert.deepEqual(await call("/api/sessions"),next);
console.log("十幕、结局收藏、新周目和新存档续接通过");
