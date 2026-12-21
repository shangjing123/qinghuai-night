import test from "node:test";
import assert from "node:assert/strict";
import { builtin } from "../src/lib/builtin";
import {
  GameError,
  newState,
  publicGame,
  roundsOf,
  transition,
} from "../src/lib/engine";
import { dungeonSchema, type State } from "../src/lib/types";

function reachPlayer(s: State) {
  let count = 0;
  while (s.phase === "ai" || s.phase === "death") {
    s = transition(builtin, s, {
      type: s.phase === "death" ? "ack-death" : "ai",
    });
    assert.ok(++count < 20);
  }
  return s;
}
function settle(s: State) {
  let count = 0;
  while (s.phase === "reveal" || s.phase === "death") {
    if (s.phase === "death" && s.events.at(-1)?.characterId === "player") break;
    s = transition(builtin,s,{type:s.phase === "death" ? "ack-death" : "reveal"});
    assert.ok(++count < 15);
  }
  return s;
}
test("内置副本含 10 条自洽结构、5 个场景与完整预置台词", () => {
  assert.ok(dungeonSchema.safeParse(builtin).success);
  assert.deepEqual(
    builtin.rules.reduce((out, r) => ({ ...out, [r.type]: out[r.type] + 1 }), {
      true: 0,
      false: 0,
      conditional: 0,
    }),
    { true: 4, false: 3, conditional: 3 },
  );
  assert.equal(new Set(roundsOf(builtin).map((r) => r.ruleId)).size, 10);
});
test("500 个随机种子均能完整通关，至少两名 AI 在不同场景触犯不同规则死亡", () => {
  for (let seed = 0; seed < 500; seed++) {
    let s = newState(builtin, seed);
    assert.equal(new Set(s.revealed).size, 6);
    s = transition(builtin, transition(builtin, s, { type: "continue" }), {
      type: "continue",
    });
    for (const [i, r] of roundsOf(builtin).entries()) {
      s = reachPlayer(s);
      assert.equal(s.phase, "player");
      assert.equal(s.events.filter(e => e.round === i + 1).length,0);
      const before = structuredClone(s);
      s = transition(builtin, s, { type: "answer", option: r.correct });
      assert.equal(before.phase, "player");
      assert.equal(s.phase, "reveal");
      assert.deepEqual(s.alive,before.alive);
      s = settle(JSON.parse(JSON.stringify(s)));
      assert.equal(s.phase, "result");
      assert.equal(s.round, i);
      // Simulate saving/reloading at every round; every piece of state is serializable.
      s = JSON.parse(JSON.stringify(s));
      s = transition(builtin, s, { type: "continue" });
    }
    assert.equal(s.phase, "ended");
    assert.equal(s.won, true);
    const deaths = s.events.filter((e) => !e.survived);
    assert.ok(deaths.length >= 2);
    assert.ok(
      new Set(deaths.map((e) => Math.floor((e.round - 1) / 2))).size >= 2,
    );
    assert.ok(new Set(deaths.map((e) => e.ruleId)).size >= 2);
    for (const e of deaths)
      assert.equal(
        s.events.filter(
          (later) =>
            later.characterId === e.characterId && later.round > e.round,
        ).length,
        0,
      );
    assert.equal(publicGame("id", 1, "d", builtin, s).truth?.length, 10);
  }
});
test("游戏中不泄露正确答案、规则类型、AI 计划或未来叙事", () => {
  const state = newState(builtin, 1);
  const publicState = publicGame("id", 0, "d", builtin, state);
  assert.equal(publicState.revealed.length, 6);
  assert.equal(publicState.truth, undefined);
  assert.equal(publicState.ending, undefined);
  const text = JSON.stringify(publicState);
  assert.equal(text.includes('"correct"'), false);
  assert.equal(text.includes('"plan"'), false);
  assert.equal(text.includes('"hidden"'), false);
  assert.equal(text.includes('"deathLines"'), false);
});
test("玩家不能抢答、重复改票或提前揭晓；错答在统一执行后结束旅程", () => {
  let s = newState(builtin, 28);
  assert.throws(
    () => transition(builtin, s, { type: "answer", option: 2 }),
    GameError,
  );
  s = transition(builtin, transition(builtin, s, { type: "continue" }), {
    type: "continue",
  });
  assert.throws(
    () => transition(builtin, s, { type: "answer", option: 2 }),
    GameError,
  );
  s = reachPlayer(s);
  assert.throws(() => transition(builtin,s,{type:"reveal"}),GameError);
  const wrong = (roundsOf(builtin)[0].correct + 1) % 4;
  s = transition(builtin, s, { type: "answer", option: wrong });
  assert.equal(s.phase,"reveal");
  assert.equal(s.lockedOption,wrong);
  assert.throws(() => transition(builtin,s,{type:"answer",option:2}),GameError);
  const restored = JSON.parse(JSON.stringify(s));
  assert.equal(publicGame("id",1,"d",builtin,restored).playerChoice,wrong);
  s = settle(restored);
  assert.equal(s.phase, "death");
  assert.equal(s.events.at(-1)?.characterId, "player");
  assert.throws(() => transition(builtin, s, { type: "continue" }), GameError);
  s = transition(builtin, s, { type: "ack-death" });
  assert.equal(s.phase, "ended");
  assert.equal(s.won, false);
  assert.throws(
    () => transition(builtin, s, { type: "answer", option: 2 }),
    GameError,
  );
});
test("手册笔记可保存且不会暴露隐藏规则；非法选项无副作用", () => {
  const s = newState(builtin, 32);
  const marked = transition(builtin, s, {
    type: "mark",
    ruleId: s.revealed[0],
    mark: "false",
  });
  assert.equal(marked.marks[String(s.revealed[0])], "false");
  assert.equal(s.marks[String(s.revealed[0])], undefined);
  const hidden = builtin.rules.find((r) => !s.revealed.includes(r.id))!;
  assert.throws(
    () =>
      transition(builtin, s, { type: "mark", ruleId: hidden.id, mark: "true" }),
    GameError,
  );
  let playing = reachPlayer(
    transition(builtin, transition(builtin, s, { type: "continue" }), {
      type: "continue",
    }),
  );
  for (const option of [-1, 4, 1.3, NaN])
    assert.throws(
      () => transition(builtin, playing, { type: "answer", option }),
      GameError,
    );
});
test("全员失联之后仍然能继续玩家回合", () => {
  let s = newState(builtin, 3);
  s = transition(builtin, transition(builtin, s, { type: "continue" }), {
    type: "continue",
  });
  s.alive = [];
  s = transition(builtin, s, { type: "ai" });
  assert.equal(s.phase, "player");
  s = transition(builtin, s, { type: "answer", option: 2 });
  s = settle(s);
  assert.equal(s.phase, "result");
});

test("讨论不暴露任何队友选项或当轮生死，直到玩家答案已经持久化锁定", () => {
  let s = transition(builtin,transition(builtin,newState(builtin,22),{type:"continue"}),{type:"continue"});
  const originalAlive = [...s.alive];
  for (let i=0;i<4;i++) {
    const view = publicGame("id",i,"d",builtin,s);
    assert.ok(view.nextAi);
    assert.deepEqual(Object.keys(view.nextAi).sort(),["dialogue","id","name"]);
    assert.equal(view.nextReveal,undefined);
    assert.equal(view.current.evidence,undefined);
    assert.equal(view.deathEvent,undefined);
    assert.equal(view.events.length,0);
    assert.deepEqual(view.alive,originalAlive);
    assert.throws(() => transition(builtin,s,{type:"reveal"}),GameError);
    s = transition(builtin,s,{type:"ai"});
  }
  const before = publicGame("id",4,"d",builtin,s);
  assert.equal(before.discussion.length,4);
  assert.equal(before.nextReveal,undefined);
  assert.equal(before.events.length,0);
  s = transition(builtin,s,{type:"answer",option:2});
  assert.ok(publicGame("id",5,"d",builtin,s).nextReveal);
  for (const option of [0,1,2,3]) assert.throws(() => transition(builtin,s,{type:"answer",option}),GameError);
});

test("旧存档保留已发生事件，新一轮切换到讨论与统一揭晓", () => {
  let s = reachPlayer(transition(builtin,transition(builtin,newState(builtin,5),{type:"continue"}),{type:"continue"}));
  s = settle(transition(builtin,s,{type:"answer",option:2}));
  const events = structuredClone(s.events), alive = [...s.alive];
  delete s.discussed; delete s.lockedOption;
  s = transition(builtin,s,{type:"continue"});
  assert.deepEqual(s.events,events);
  assert.deepEqual(s.alive,alive);
  assert.deepEqual(s.discussed,[]);
  s = reachPlayer(s);
  assert.equal(s.events.filter(e=>e.round === 2).length,0);
});
