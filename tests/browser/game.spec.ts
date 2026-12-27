import { test, expect, type Page } from "@playwright/test";
import { beats, endings, CASE_ID } from "../../src/lib/night-script";
const shot=(page:Page,name:string)=>page.screenshot({path:"test-results/screenshots/"+name+".png",fullPage:true});
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem("rules-sound","off");
    localStorage.setItem("rules-reduced","true");

  });
});
for(const wrong of [false,true]){
  test(wrong?"连续十次错误仍到结局，刷新能续接":"十轮全对，通关存档可查看，长图可下载",async({page})=>{
    const errors:string[]=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto("/");
    await expect(page.getByRole("button",{name:"进入青槐中学"})).toBeVisible();
    if(!wrong) await shot(page,"cover");
    await page.getByRole("button",{name:"进入青槐中学"}).click();
    await page.waitForURL(/\/game\//);
    const url=page.url();
    for(const [i,b] of beats.entries()){
      await expect(page.locator("h1")).toHaveText(b.title);
      await expect(page.locator(".qh-actions button")).toHaveCount(b.choices.length);
      if(!wrong) await shot(page,"shot"+i);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      if(i===8){
        const count=wrong?2:5;
        await page.getByText("擦去镜雾",{exact:true}).click();
        const imprints=page.locator(".qh-impressions i");
        await expect(imprints).toHaveCount(count);
        await page.getByText("擦去水汽，读镜后的值班簿").click();
        await expect(imprints).toHaveCount(count+1);
        await expect(page.locator(".qh-paper")).toContainText("第五声");
        await page.getByText("让雾气重新漫上来").click();
        await expect(imprints).toHaveCount(count);
        await page.keyboard.press("Escape");
      }
      const answer=wrong?(b.safe+1)%b.choices.length:b.safe;
      await page.locator(".qh-actions button").nth(answer).click();
      await expect(page.locator(".qh-result h2")).toHaveText(wrong?b.bad:b.good);
      if(i===1){
        await page.reload();
        await expect(page.locator(".qh-result h2")).toHaveText(wrong?b.bad:b.good);
        if(wrong) await shot(page,"result");
      }
      await page.locator(".qh-result .qh-cta").click();
    }
    await expect(page.locator(".qh-finale h1")).toHaveText(wrong?endings.replaced.title:endings.together.title);
    if(!wrong) await shot(page,"ending");
    await page.getByText("查看十幕真相").click();
    await expect(page.locator(".qh-notes details")).toHaveCount(10);
    await page.getByRole("button",{name:"关闭面板"}).click();
    const download=page.waitForEvent("download");
    await page.getByText("保存结局长图").click();
    expect((await download).suggestedFilename()).toContain(".png");
    await page.getByLabel("返回封面").click();
    await page.getByText("查看我的结局").click();
    await expect(page).toHaveURL(url);
    await expect(page.locator(".qh-finale h1")).toBeVisible();
    expect(errors).toEqual([]);
  });
}
test("仅有固定副本，拒绝旧的生成请求和重复提交",async({request})=>{
  const catalog=await (await request.get("/api/dungeons")).json();
  expect(catalog.dungeons).toHaveLength(1);
  expect(catalog.canGenerate).toBeFalsy();
  expect((await request.post("/api/dungeons")).status()).toBe(405);
  const start=async()=> (await request.post("/api/sessions",{data:{dungeonId:CASE_ID}})).json();
  const g=await start();
  const play=()=>request.post("/api/sessions/"+g.id,{data:{version:0,type:"answer",option:1}});
  const both=await Promise.all([play(),play()]);
  expect(both.map(x=>x.status()).sort()).toEqual([200,409]);
  expect((await start()).version).toEqual(1);
  expect((await start()).id).toEqual(g.id);
});
test("窄屏静音玩家无需等待旁白",async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto("/");
  await page.getByText("进入青槐中学").click();
  await expect(page.locator(".qh-actions button").last()).toBeInViewport();
  await shot(page,"compact");
});

test("标记、跨幕取证、键盘、手动停留和走散残影", async ({page})=>{
  await page.goto("/");
  await page.getByText("进入青槐中学").click();
  await page.waitForURL(/\/game\//);
  await page.getByLabel("播放设置").click();
  await expect(page.locator(".setting-row").last()).toContainText("关");
  await page.keyboard.press("1");
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:/守则.*标记/}).click();
  await page.getByText("存疑",{exact:true}).click();
  await page.reload();
  await expect(page.getByRole("button",{name:/守则.*存疑/})).toBeVisible();
  await page.keyboard.press("3");
  await expect(page.locator(".qh-actions")).toBeVisible();
  await page.keyboard.press("1");
  await expect(page.locator(".qh-result")).toBeVisible();
  await page.keyboard.press("Space");
  await page.getByText("透光验封条").click();
  await page.getByText("从背面照亮封条").click();
  await expect(page.locator(".qh-discovery")).toContainText("室内无人");
  await shot(page,"seal");
  await page.keyboard.press("Escape");
  await page.getByLabel("同行与记录").click();
  await expect(page.locator(".qh-notes summary")).toContainText("存疑");
  await page.getByText("笔记沾了墨",{exact:false}).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("2");
  await expect(page.locator(".qh-result")).toContainText("陆川走散");
  await page.keyboard.press("Space");
  await expect(page.locator(".qh-echoes .portrait")).toHaveCount(1);
  await expect(page.locator(".qh-game")).toHaveAttribute("data-ink","2");
  await shot(page,"lost");
});
test("结局与封面均可开启下一周目，收藏保留，跳过已读配音和跨幕查验正常",async({page})=>{
  await page.setViewportSize({width:360,height:700});
  await page.goto("/");
  await page.getByText("进入青槐中学").click();
  await page.waitForURL(/\/game\//);
  for(let r=0;r<2;r++){
    for(const [n,b] of beats.entries()){
      await expect(page.locator("h1")).toHaveText(b.title);
      if(n===6 && !r){
        await page.getByText("比对声纹").click();
        await page.getByText("录音代答",{exact:true}).click();
        await page.getByText("室友代答",{exact:true}).click();
        await expect(page.locator(".qh-discovery")).toContainText("自己的声音");
        await page.keyboard.press("Escape");
      }
      if(n===9 && !r){
        await expect(page.locator(".qh-talk")).toContainText("五碗豆浆");
        await page.getByText("翻看证件").click();
        await page.getByText("翻到 23:47 的留影").click();
        await expect(page.locator(".qh-discovery")).toContainText("照片栏");
        await page.keyboard.press("Escape");
      }
      await page.keyboard.press(String(1+(r&&n===0?0:b.safe)));
      await expect(page.locator(".qh-result")).toBeVisible();
      await page.keyboard.press("Space");
    }
    await expect(page.locator(".qh-finale")).toBeVisible();
    await expect(page.locator(".qh-collection b")).toHaveText((r+1)+" / 4");
    await page.locator(".qh-collection").click();
    await expect(page.locator(".qh-gallery .found")).toHaveCount(r+1);
    if(!r)await shot(page,"gallery");
    await page.keyboard.press("Escape");
    if(r){
      await page.getByLabel("返回封面").click();
      await expect(page.locator(".qh-home")).toBeVisible();
      await expect(page.locator(".qh-collection b")).toHaveText("2 / 4");
      await shot(page,"replay-cover");
    }
    await page.locator(".qh-replay").click();
    await expect(page.locator(".qh-game")).toHaveAttribute("data-run",String(r+2));
    await expect(page.locator(".qh-game")).toHaveAttribute("data-ink","0");
    await expect(page.locator("h1")).toHaveText(beats[0].title);
    if(!r)await page.getByLabel("跳过已读配音").click();
    await expect(page.getByLabel("跳过已读配音")).toHaveAttribute("aria-pressed","true");
  }
});
