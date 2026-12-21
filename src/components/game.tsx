"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  ChevronLeft,
  Eye,
  FileText,
  Flag,
  LoaderCircle,
  MapPin,
  MessageSquare,
  Settings2,
  Share2,
  Skull,
  Download,
  VolumeX,
} from "lucide-react";
import type { Mark, PublicGame } from "@/lib/types";
import type { Action } from "@/lib/engine";
import { SoundButton, VoicePanel, useSound } from "./ambience";
import { useGameVoice } from "./use-game-voice";
import { Modal, Portrait, SafeImage, Seal, Typewriter } from "./ui";
import { saveTruthImage } from "./share";

const letters = ["A", "B", "C", "D"];
const labels = { true: "真规则", false: "假规则", conditional: "隐性条件" };
export function Game({ initial }: { initial: PublicGame }) {
  const [g, setGame] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drawer, setDrawer] = useState<"rules" | "log" | null>(null);
  const [settings, setSettings] = useState(false);
  const [narrated, setNarrated] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [pendingOption, setPendingOption] = useState<number | null>(null);
  const stateRef = useRef(g);
  stateRef.current = g;
  const working = useRef(false);
  const answering = useRef(false);
  const router = useRouter();
  const pathname = usePathname();
  const { play, reduced, toggleReduced, muted, toggle, stopSpeech, voiceEnabled, toggleVoice } = useSound();
  useEffect(() => () => stopSpeech(), [stopSpeech]);
  useEffect(() => {
    localStorage.setItem("rules-session", g.id);
  }, [g.id]);
  useEffect(() => {
    const suffix =
      g.phase === "death" ? "/death" : g.phase === "ended" ? "/ending" : "";
    const target = `/game/${g.id}${suffix}`;
    // All three URLs restore this same saved game. Keep its live audio director mounted.
    if (pathname !== target) window.history.replaceState(null, "", target);
  }, [g.id, g.phase, pathname]);
  useEffect(() => {
    setNarrated(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [g.round]);
  const act = useCallback(async (action: Action) => {
    if (working.current) return;
    if (action.type !== "mark") stopSpeech();
    working.current = true;
    setBusy(true);
    setError("");
    try {
      const current = stateRef.current;
      const response = await fetch(`/api/sessions/${current.id}`, {
        method: "POST",
        signal: AbortSignal.timeout(15000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...action, version: current.version }),
      });
      if (response.status === 409) {
        const refreshed = await fetch(`/api/sessions/${current.id}`, {signal:AbortSignal.timeout(15000)});
        if (!refreshed.ok) throw Error("存档恢复失败，请重试。");
        setGame(await refreshed.json());
        return;
      }
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "未能保存，请重试。");
      setGame(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "连接暂时中断，请重试。");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }, [stopSpeech]);
  const replayVoice = useGameVoice(g, act, busy || !!drawer || settings || !!error, narrated);
  async function share() {
    const text = `《规则怪谈 · ${g.title}》${g.won ? "我活着走完了十轮。" : `我的故事停在了第 ${g.round + 1} 轮。`}还有 ${g.alive.length} 名同行者存活。你会相信哪一条规则？`;
    try {
      if (navigator.share)
        await navigator.share({ title: "规则怪谈 · 生还档案", text });
      else {
        await navigator.clipboard.writeText(text);
        setFeedback("战绩已复制，可以粘贴分享。");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setFeedback("可以使用「保存真相长图」分享本次记录。");
    }
  }
  const answer = async (option: number) => {
    if (working.current || answering.current) return;
    answering.current = true;
    setPendingOption(option);
    setBusy(true);
    play("heart");
    try {
      await act({ type: "answer", option });
    } finally { answering.current = false; setPendingOption(null); setBusy(false); }
  };
  const inPlay = ["ai", "player", "reveal", "result"].includes(g.phase);
  return (
    <main
      className={`app-shell game-shell ${g.phase === "ended" ? "ending-shell" : ""}`}
    >
      <header className="game-header">
        <button
          className="icon-button"
          aria-label="返回档案室"
          onClick={() => router.push("/")}
        >
          <ChevronLeft size={20} />
        </button>
        <div>
          <span className="overline">
            {g.phase === "ended" ? "本次事件记录" : "校内异常事件"}
          </span>
          <strong>{g.title}</strong>
        </div>
        <div className="header-actions">
          <button
            className="icon-button"
            aria-label="体验设置"
            onClick={() => setSettings(true)}
          >
            <Settings2 size={17} />
          </button>
          <SoundButton />
        </div>
      </header>
      {g.phase !== "death" && <div className="game-voice"><VoicePanel onReplay={replayVoice}/></div>}
      {g.phase === "intro" && (
        <section className="intro-screen">
          <div className="chapter-cover">
            <SafeImage src={g.images.scene} alt="校园夜色" />
            <div className="cover-shade" />
            <span className="overline">一份未被销毁的学生守则</span>
            <h1>{g.subtitle}</h1>
          </div>
          <div className="game-padding">
            <div className="narration opening">
              <Typewriter text={g.intro} />
            </div>
            <div className="paper rules-preview">
              <div className="paper-title">
                <Seal small />
                <div>
                  <span>{g.title} · 内部传阅</span>
                  <h2>生存守则 · 残页</h2>
                </div>
              </div>
              <p className="paper-note">
                以下是你目前能够辨认的六条。请记住：文字不等于真相。
              </p>
              {g.revealed.map((r) => (
                <div key={r.id} className="preview-rule">
                  <span className="mono">{String(r.id).padStart(2, "0")}</span>
                  <p>{r.text}</p>
                </div>
              ))}
              <div className="missing-rules">另有四条规则，已被撕去。</div>
            </div>
            <button
              className="primary"
              onClick={() => act({ type: "continue" })}
              disabled={busy}
            >
              收好守则，寻找同行者
            </button>
            <p className="center muted small-text">
              进入后可随时在「规则手册」中查阅
            </p>
          </div>
        </section>
      )}
      {g.phase === "team" && (
        <section className="game-padding team-screen">
          <h1>
            至少现在，
            <br />
            你不是一个人。
          </h1>
          <p className="muted">
            他们会说出观察和推测。
            <br />
            听完讨论，独立选择。命运随后揭晓。
          </p>
          <div className="team-list">
            <div className="team-card player-card">
              <Portrait index={4} large name="你" />
              <div>
                <span className="character-tag">亲历者</span>
                <h2>
                  你<span>独立抉择</span>
                </h2>
                <p>没有特殊能力。只有观察、怀疑，和最后一次选择。</p>
              </div>
            </div>
            {g.characters.map((c, i) => (
              <div className="team-card" key={c.id}>
                <Portrait index={i} large name={c.name} />
                <div>
                  <span className="character-tag">{c.trait} · AI 同行者</span>
                  <h2>{c.name}</h2>
                  <p>{c.persona}</p>
                </div>
              </div>
            ))}
          </div>
          <button
            className="primary"
            disabled={busy}
            onClick={() => act({ type: "continue" })}
          >
            开始探索
          </button>
          <p className="center muted small-text">所有选择都会留下痕迹。</p>
        </section>
      )}
      {inPlay && (
        <>
          <div
            className="progress-track"
            aria-label={`第 ${g.round + 1} 轮，共 10 轮`}
          >
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                className={
                  i < g.round ? "complete" : i === g.round ? "current" : ""
                }
              />
            ))}
          </div>
          <div className="game-padding play-content">
            <div className="scene-heading">
              <span className="chapter-number mono">
                {String(Math.floor(g.round / 2) + 1).padStart(2, "0")}
                <small>/ 05</small>
              </span>
              <div>
                <span className="overline">第 {g.round + 1} 轮 / 共 10 轮</span>
                <h1>{g.scene.title}</h1>
              </div>
              <time className="mono">{g.scene.time}</time>
            </div>
            <div className="location">
              <MapPin size={13} />
              {g.scene.place}
            </div>
            <ol className="round-flow" aria-label="本轮流程">
              <li className={g.phase === "ai" ? "active" : "done"}>观察与讨论</li>
              <li className={g.phase === "player" ? "active" : g.playerChoice !== undefined ? "done" : ""}>锁定选择</li>
              <li className={["reveal","result"].includes(g.phase) ? "active" : ""}>命运揭晓</li>
            </ol>
            <div className="team-strip">
              <div className="you-avatar">
                <Portrait index={4} />
                <span>你</span>
              </div>
              {g.characters.map((c, i) => (
                <div
                  className={!g.alive.includes(c.id) ? "lost" : ""}
                  key={c.id}
                >
                  <Portrait
                    index={i}
                    dead={!g.alive.includes(c.id)}
                    name={c.name}
                  />
                  <span>{c.name}</span>
                </div>
              ))}
              <div className="alive-counter">
                <strong>
                  {g.alive.length + 1}
                  <small> / 5</small>
                </strong>
                <span>仍在同行</span>
              </div>
            </div>
            <section className="narration scene-narration">
              <span className="narration-label">
                <Eye size={13} />
                你所观察到的
              </span>
              <Typewriter
                key={g.round}
                text={g.current.narrative}
                onComplete={() => setNarrated(true)}
              />
            </section>
            <section className="activity" aria-label="队友动态">
              <div className="section-heading">
                <h2>
                  <MessageSquare size={15} />
                  {g.playerChoice === undefined ? "队友讨论" : "行动记录"}
                </h2>
                <span className="small-text muted">
                  {g.phase === "ai" ? "线索，不是答案" : g.phase === "player" ? "等待你的决定" : "选择已锁定"}
                </span>
              </div>
              <div className="activity-feed" aria-live="polite">
                {g.discussion.map((c) => {
                  const e = g.events.find(e => e.round === g.round + 1 && e.characterId === c.id);
                  return (
                    <div
                      key={c.id}
                      className={`event-bubble ${e && !e.survived ? "fatal" : ""}`}
                    >
                      <div className="event-top">
                        <strong>{c.name}</strong>
                        <span>
                          {!e ? (g.playerChoice === undefined ? "观察与推测" : "等待揭晓") : e.survived ? (
                            <>
                              <Check size={12} />
                              暂时安全
                            </>
                          ) : (
                            <>
                              <Skull size={12} />
                              已失联
                            </>
                          )}
                        </span>
                      </div>
                      <p className="event-dialogue">“{c.dialogue}”</p>
                      {e && <p className="event-action">
                        <span>{letters[e.option]}</span>
                        {e.action}
                      </p>}
                    </div>
                  );
                })}
                {g.phase === "ai" && narrated && g.nextAi && (
                  <div className="thinking">
                    <span className="thinking-dot" />
                    <p>
                      <strong>{g.nextAi.name}</strong>：“{g.nextAi.dialogue}”
                    </p>
                  </div>
                )}
                {g.phase === "reveal" && g.nextReveal && (
                  <div className="thinking"><span className="thinking-dot"/><p><strong>{g.nextReveal.name}</strong>的行动，正在揭晓。</p></div>
                )}
                {g.alive.length === 0 && (
                  <div className="alone-note">
                    已经没有同行者能与你讨论。
                    <br />
                    仔细观察周围，答案仍然留在现场。
                  </div>
                )}
                {!narrated && (
                  <p className="muted small-text">先看看周围发生了什么。</p>
                )}
              </div>
            </section>
            <section className="question-panel">
              <div className="question-label">
                <span>你的抉择</span>
                <span className="mono">
                  {String(g.round + 1).padStart(2, "0")} / 10
                </span>
              </div>
              <h2>{g.current.question}</h2>
              <div className="options">
                {g.current.options.map((text, i) => {
                  const picked =
                    g.events.find(
                      (e) =>
                        e.round === g.round + 1 && e.characterId === "player",
                    )?.option === i || g.playerChoice === i;
                  return (
                    <button
                      className={`option ${picked || pendingOption === i ? "selected" : ""}`}
                      key={i}
                      disabled={g.phase !== "player" || busy}
                      onClick={() => answer(i)}
                    >
                      <span className="option-letter">{letters[i]}</span>
                      <span>{text}</span>
                      {picked && <Check size={17} />}
                    </button>
                  );
                })}
              </div>
              {g.phase === "ai" && (
                <p className="question-hint">先听完讨论。每个人的选择与生死，都会在你提交后揭晓。</p>
              )}
              {g.phase === "player" && (
                <p className="question-hint">
                  {pendingOption !== null ? `正在锁定选择 ${letters[pendingOption]}…` : "点击选项即锁定，无法改票。先核对规则与现场线索。"}
                </p>
              )}
              {g.phase === "reveal" && <p className="choice-locked" role="status">你的选择 {letters[g.playerChoice!]} 已锁定。所有结果正在依次揭晓。</p>}
            </section>
            {g.phase === "result" && (
              <div className="safe-result" role="status">
                <span>
                  <Check size={15} />
                  你暂时安全了
                </span>
                <p>{g.current.evidence}</p>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => {
                    void act({ type: "continue" });
                  }}
                >
                  {g.round === 9
                    ? "推开校门，查看结局"
                    : g.round % 2 === 1
                      ? "前往下一个场景"
                      : "继续探索"}
                </button>
              </div>
            )}
          </div>
          <nav className="notebook-bar" aria-label="推理辅助">
            <button onClick={() => setDrawer("rules")}>
              <BookOpen size={20} />
              <span>
                规则手册<small>6 / 10 已知</small>
              </span>
            </button>
            <div />
            <button onClick={() => setDrawer("log")}>
              <FileText size={20} />
              <span>
                线索日志<small>{g.events.length} 条记录</small>
              </span>
              {g.events.some((e) => !e.survived) && (
                <span className="notification-dot" />
              )}
            </button>
          </nav>
        </>
      )}
      {g.phase === "death" && g.deathEvent && (
        <DeathScene
          g={g}
          busy={busy}
          error={error}
          onFinish={() => act({ type: "ack-death" })}
        />
      )}
      {g.phase === "ended" && (
        <section className="game-padding ending-content">
          <div className={`verdict ${g.won ? "survived" : "departed"}`}>
            <span className="overline">
              {g.won ? "事件结束 · 确认生还" : "事件结束 · 确认失联"}
            </span>
            <div className="verdict-symbol">
              {g.won ? <Flag size={31} strokeWidth={1} /> : <Seal />}
            </div>
            <h1>
              {g.won ? (
                <>
                  你活着
                  <br />
                  离开了这里。
                </>
              ) : (
                <>
                  你的故事，
                  <br />
                  留在了这里。
                </>
              )}
            </h1>
            <p>
              {g.won
                ? "天快亮了。这一次，别再回头。"
                : `第 ${g.round + 1} 轮 · ${g.scene.title}`}
            </p>
            <div className="verdict-stats">
              <div>
                <strong>
                  {g.won ? 10 : g.round}
                  <span> / 10</span>
                </strong>
                <small>生还轮次</small>
              </div>
              <div>
                <strong>
                  {
                    g.events.filter(
                      (e) => !e.survived && e.characterId !== "player",
                    ).length
                  }
                  <span> / 4</span>
                </strong>
                <small>失联同行者</small>
              </div>
              <div>
                <strong>
                  {g.revealed.length}
                  <span> / 10</span>
                </strong>
                <small>开场已知规则</small>
              </div>
            </div>
          </div>
          {g.won ? (
            <div className="ending-narrative">
              <Typewriter text={g.ending || ""} />
            </div>
          ) : (
            <div className="last-record">
              <span className="overline">最后的记录</span>
              <p>
                {
                  g.events.find(
                    (e) => e.characterId === "player" && !e.survived,
                  )?.deathText
                }
              </p>
            </div>
          )}
          <div className="truth-heading">
            <h2>规则真相墙</h2>
            <p>现在，你可以知道全部了。</p>
          </div>
          <div className="truth-wall">
            {g.truth?.map((r) => {
              const deaths = g.events.filter(
                (e) => !e.survived && e.ruleId === r.id,
              );
              const mark = g.marks[String(r.id)];
              return (
                <article key={r.id} className={`truth-card truth-${r.type}`}>
                  <div className="truth-card-head">
                    <span className="mono">
                      {String(r.id).padStart(2, "0")}
                    </span>
                    <span className="truth-badge">{labels[r.type]}</span>
                    <span className="original-visibility">
                      {g.revealed.some((v) => v.id === r.id)
                        ? "开场可见"
                        : "开场隐藏"}
                    </span>
                  </div>
                  <h3>{r.text}</h3>
                  <div className="truth-explanation">
                    <span>真正的含义</span>
                    <p>{r.hidden}</p>
                  </div>
                  {deaths.map((e) => (
                    <p key={e.id} className="death-link">
                      <Skull size={13} />第 {e.round} 轮 · {e.name} 因「
                      {e.action}」失联
                    </p>
                  ))}
                  {!deaths.length && (
                    <p className="no-death">本局未记录到违反此条的死亡事件</p>
                  )}
                  {mark && (
                    <div className="your-mark">
                      你当时标记为：
                      {mark === "unsure"
                        ? "存疑"
                        : mark === "true"
                          ? "真"
                          : "假"}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <div className="ending-actions">

            <div className="two-buttons">
              <button className="secondary" onClick={share}>
                <Share2 size={16} />
                分享战绩
              </button>
              <button
                className="secondary"
                onClick={async () => {
                  try {
                    await saveTruthImage(g);
                    setFeedback("真相长图已生成，请查看下载。");
                  } catch {
                    setFeedback("图片生成失败，请稍后再试。");
                  }
                }}
              >
                <Download size={16} />
                保存真相长图
              </button>
            </div>
            <button
              className="text-button centered"
              onClick={() => router.push("/")}
            >
              回到档案室
            </button>
            <p role="status" className="center muted small-text">
              {feedback}
            </p>
          </div>
        </section>
      )}
      {error && g.phase !== "death" && (
        <div className="game-error" role="alert">
          <p>{error}</p>
          <button className="secondary" onClick={() => setError("")}>
            重新尝试
          </button>
        </div>
      )}
      {drawer && (
        <Modal
          title="随身笔记"
          className="notebook-modal"
          onClose={() => setDrawer(null)}
        >
          <div className="notebook-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={drawer === "rules"}
              onClick={() => setDrawer("rules")}
            >
              <BookOpen size={16} />
              规则手册
            </button>
            <button
              role="tab"
              aria-selected={drawer === "log"}
              onClick={() => setDrawer("log")}
            >
              <FileText size={16} />
              线索日志
            </button>
          </div>
          <div className="notebook-body" role="tabpanel">
            {drawer === "rules" ? (
              <>
                <p className="notebook-hint">
                  这些标记只代表你的判断，系统不会告诉你是否正确。
                </p>
                {g.revealed.map((r) => (
                  <article className="notebook-rule" key={r.id}>
                    <div className="preview-rule">
                      <span className="mono">
                        {String(r.id).padStart(2, "0")}
                      </span>
                      <p>{r.text}</p>
                    </div>
                    <div className="mark-options">
                      {(["true", "false", "unsure"] as Mark[]).map((mark) => (
                        <button
                          key={mark}
                          aria-label={`规则 ${r.id} 标为${mark === "true" ? "真" : mark === "false" ? "假" : "存疑"}`}
                          aria-pressed={g.marks[String(r.id)] === mark}
                          disabled={busy}
                          onClick={() =>
                            act({ type: "mark", ruleId: r.id, mark })
                          }
                        >
                          <span>
                            {mark === "true"
                              ? "✓"
                              : mark === "false"
                                ? "×"
                                : "?"}
                          </span>
                          {mark === "true"
                            ? "真"
                            : mark === "false"
                              ? "假"
                              : "存疑"}
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
                <div className="missing-rules">
                  其余四条规则尚未找到。
                  <br />
                  观察环境，记录异常。
                </div>
              </>
            ) : (
              <>
                <p className="notebook-hint">
                  记录已自动保存。存活仅说明本次行为安全，不能证明整条规则为真。
                </p>
                {g.events.length === 0 ? (
                  <div className="empty-log">
                    <FileText size={30} />
                    <p>这里暂时很安静。</p>
                    <small>第一次选择之后，记录会开始。</small>
                  </div>
                ) : (
                  [...g.events].reverse().map((e) => (
                    <article
                      className={`log-entry ${e.survived ? "" : "fatal"}`}
                      key={e.id}
                    >
                      <div>
                        <span>
                          第 {e.round} 轮 · {e.name}
                        </span>
                        <time className="mono">
                          {new Date(e.at).toLocaleTimeString("zh-CN", {
                            hour12: false,
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>
                      <p>
                        选择 {letters[e.option]}：{e.action}
                      </p>
                      <strong>
                        {e.survived
                          ? "暂时安全。这个行为也许有意义。"
                          : "失联。此行为可能触犯了某条规则。"}
                      </strong>
                    </article>
                  ))
                )}
              </>
            )}
          </div>
        </Modal>
      )}
      {settings && (
        <Modal title="体验设置" onClose={() => setSettings(false)}>
          <div className="help-content">
            <button className="setting-row" onClick={toggle}>
              <span>
                全部声音<small>持续环境声、角色配音与抉择反馈</small>
              </span>
              <span>{muted ? "关闭" : "开启"}</span>
            </button>
            <button className="setting-row" onClick={toggleVoice}>
              <span>角色配音与旁白<small>关闭人声后，保留夜间环境音</small></span>
              <span>{voiceEnabled ? "开启" : "关闭"}</span>
            </button>
            <button className="setting-row" onClick={toggleReduced}>
              <span>
                减弱动态效果<small>关闭震屏与打字动画</small>
              </span>
              <span>{reduced ? "开启" : "关闭"}</span>
            </button>
            <p className="muted">
              所有进度自动保存。你可以随时回到档案室，之后继续这段旅程。
            </p>
            <button className="primary" onClick={() => setSettings(false)}>
              回到故事
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
function DeathScene({
  g,
  busy,
  error,
  onFinish,
}: {
  g: PublicGame;
  busy: boolean;
  error: string;
  onFinish: () => void;
}) {
  const { reduced } = useSound();
  const event = g.deathEvent!;
  return (
    <section
      className={`death-scene ${reduced ? "" : "shake"}`}
      aria-label={`${event.name}的死亡演出`}
    >
      <div className="death-art">
        <SafeImage
          src={g.images[event.characterId]}
          fallback="/art/disappearance.webp"
          alt="空荡走廊里的消失身影"
        />
        <div />
      </div>
      <div className="death-text">
        <span className="overline">失联记录 / 第 {event.round} 轮</span>
        <span className="death-line" />
        <h1>
          {event.characterId === "player"
            ? "你没有走出去。"
            : `${event.name}，失联。`}
        </h1>
        <p>{event.deathText}</p>
        <span className="death-verdict">
          选择 {letters[event.option]} · {event.action}
        </span>
        <VoicePanel/>
        <button className="secondary" disabled={busy} onClick={onFinish}>
          {busy ? <LoaderCircle size={16} className="spin" /> : null}
          {event.characterId === "player" ? "揭开规则真相" : "继续旅程"}
        </button>
        <small>演出结束后自动继续，也可立即跳过</small>
        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
