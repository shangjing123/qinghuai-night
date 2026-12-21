import { test, expect } from "@playwright/test";
import { beats,afterLock } from "../../src/lib/night-script";
import { speechKey, type VoiceRole } from "../../src/lib/speech";
import manifest from "../../src/lib/night-voices.json";

test("Edge TTS 全流程：先讨论，玩家锁定后才朗读选择和揭晓生死", async ({page}) => {
  const errors: string[] = [], audioRequests = new Set<string>();
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", request => {
    if (request.url().includes("/audio/")) audioRequests.add(new URL(request.url()).pathname);
  });
  await page.addInitScript(() => {
    localStorage.setItem("rules-reduced","true");
    localStorage.setItem("qh-autoplay","on");
    localStorage.setItem("rules-voice","on");
    const NativeAudioContext = window.AudioContext;
    // Chrome's real silent sink renders the graph without depending on host audio hardware.
    // https://developer.chrome.com/blog/audiocontext-setsinkid
    window.AudioContext = class extends NativeAudioContext {
      constructor(options?: AudioContextOptions) {
        super({...options,sinkId:{type:"none"}} as AudioContextOptions);
      }
    };
    (window as any).__audio = {active:0,max:0,decoded:0,atSubmit:[],contexts:[]};
    const fetchOriginal = window.fetch.bind(window);
    window.fetch = (input,init) => {
      if (typeof init?.body === "string") {
        try {
          if (["answer","continue"].includes(JSON.parse(init.body).type)) {
            const state = (window as any).__audio;
            state.atSubmit.push(state.active);
          }
        } catch {}
      }
      return fetchOriginal(input,init);
    };
    const create = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () {
      if (!(window as any).__audio.contexts.includes(this)) (window as any).__audio.contexts.push(this);
      const source = create.call(this), start = source.start.bind(source);
      const disconnect = source.disconnect.bind(source);
      let counted = false;
      const stopped = () => {
        if (counted) { (window as any).__audio.active--; counted = false; }
      };
      // A disconnected source is silent even if its native ended event arrives later.
      source.disconnect = (() => { stopped(); disconnect(); }) as typeof source.disconnect;
      source.start = (...args: Parameters<typeof source.start>) => {
        if (!source.loop && source.buffer) {
          // Play actual packaged MP3 faster; preserve real decoding and onended.
          source.playbackRate.value = 8;
          const state = (window as any).__audio;
          counted = true;
          state.active++; state.decoded++; state.max = Math.max(state.max,state.active);
          const end = source.onended;
          source.onended = event => { stopped(); end?.call(source,event); };
        }
        start(...args);
      };
      return source;
    };
  });

  const heard=(text:string,voice:VoiceRole="narrator")=>audioRequests.has((manifest as Record<string,{url:string}>)[speechKey(voice,text)].url);
  await page.goto("/");
  await page.getByText("听入场广播",{exact:false}).click();
  await expect.poll(()=>audioRequests.has("/audio/welcome-a-edge-v1.mp3")).toBe(true);
  await page.getByText("进入青槐中学").click();
  await page.waitForURL(/\/game\//,{timeout:45000});
  await expect(page.locator(".qh-actions button").first()).toBeEnabled();
  const beat=beats[0],line=afterLock[0]!;
  await expect.poll(()=>heard(beat.choices[1]),{timeout:15000}).toBe(true);
  expect(heard(beat.rule)).toBe(true);
  for(const [voice,text] of beat.lines) expect(heard(text,voice)).toBe(true);
  expect(heard(line[1],line[0])).toBe(false);
  expect(heard(beat.good)).toBe(false);
  await page.locator(".qh-actions button").nth(1).click();
  await expect.poll(()=>heard(beat.good)).toBe(true);
  expect(heard(line[1],line[0])).toBe(true);
  await expect(page.locator("h1")).toHaveText(beats[1].title,{timeout:10000});
  expect(await page.evaluate(()=>(window as any).__audio.max)).toEqual(1);
  expect(errors).toEqual([]);
});
