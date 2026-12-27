import test from "node:test";
import assert from "node:assert/strict";
import { firstNight, nightView, stepNight, type NightState } from "../src/lib/night";
import { sceneFilms, clueFilms, filmIndex, watchedFilms, type Film } from "../src/lib/night-films";
import { beats } from "../src/lib/night-script";

test("26,244 条路线覆盖全部 60 个镜头，选择之前不泄露结果", () => {
  const seen = new Set<Film>();
  let paths = 0;
  function visit(state: NightState) {
    const n = state.choices.length;
    const view = nightView("film", n*2, state);
    const films = sceneFilms(view);
    films.forEach(id=>seen.add(id));
    if (state.phase === "ended") {
      const missing = view.team.filter(t=>t.lost).length;
      const ending = view.collection.find(entry=>entry.runs.length)!.code;
      const expected = {
        together:"E1", missing:missing===2?"E2b":"E2a",
        echo:missing===4?"E3c":missing===3?"E3b":"E3a",
        replaced:missing===4?"E4b":"E4a",
      };
      assert.deepEqual(films,[expected[ending]]);
      paths++;
      return;
    }
    const act = String(n+1).padStart(2,"0");
    assert.equal(films[0],act+"-IN");
    assert.ok(films.slice(1).every(id=>id.startsWith(act+"-M")));
    if (view.scene.evidence) {
      const clues = clueFilms(view,!!view.scene.recording,true);
      assert.equal(clues.at(-1),act+"-X");
      assert.equal(clues.includes("07-M"),n===6 && state.choices[0]===1);
      clues.forEach(id=>seen.add(id));
    }
    for (let option=0;option<view.scene.options.length;option++) {
      const result=stepNight(state,{type:"answer",option});
      const locked=nightView("film",n*2+1,result);
      const branch=sceneFilms(locked);
      assert.equal(branch[0], act+"-"+"ABC"[option]);
      assert.deepEqual(branch.slice(1), n===3||n===7?[act+"-T"]:[]);
      assert.deepEqual(clueFilms(locked,true,true),[]);
      branch.forEach(id=>seen.add(id));
      visit(stepNight(result,{type:"continue"}));
    }
  }
  visit(firstNight());
  assert.equal(paths,26244);
  assert.equal(seen.size,60);
  assert.deepEqual([...seen].sort(),Object.keys(filmIndex).sort());
  assert.equal(Object.values(filmIndex).reduce((a,b)=>a+b,0),320);
});

test("不为旧版选择虚构影片，新周目只按本周目的行动选择结局", () => {
  assert.deepEqual(sceneFilms(nightView("old",1,{phase:"result",choices:[0]})),[]);
  assert.deepEqual(clueFilms(nightView("old",12,{phase:"choose",choices:[1,0,2,1,0,2]}),true,false),[]);
  const safe=beats.map(b=>b.safe);
  const alone=beats.map(b=>b.loss?(b.safe+1)%b.choices.length:b.safe);
  const view=nightView("new",42,{phase:"ended",choices:alone,legacyThrough:0,records:[safe]});
  assert.deepEqual(sceneFilms(view),["E3c"]);
  assert.deepEqual(sceneFilms(nightView("new",64,{phase:"ended",choices:safe,legacyThrough:0,records:[alone]})),["E1"]);
});

test("跨两个剪辑版本升级时只继承没有变化的片段", () => {
  const seen = (version: string) => [...watchedFilms({
    getItem: key => key === "qh-cg-seen-" + version ?
      JSON.stringify(["04-A", "01-B", "02-X", "04-A", null, "bad-id"]) : null,
  })];
  assert.deepEqual(seen("v2"), ["02-X"]);
  assert.deepEqual(seen("v3"), ["04-A", "02-X"]);
  assert.deepEqual(seen("v4"), ["04-A", "01-B", "02-X"]);
});
