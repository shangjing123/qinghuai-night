import { test, expect } from "@playwright/test";

test.use({ reducedMotion:"no-preference", viewport:{ width:320, height:640 } });
test.beforeEach(async ({page}) => {
  await page.addInitScript(() => localStorage.setItem("rules-sound", "off"));
});

test("动画隔离数字键和跳过手势，重播不写档，查验动画结束仍留在物证", async ({page}) => {
  // Watching the first cut must not suppress the remastered clips.
  await page.addInitScript(() => localStorage.setItem("qh-cg-seen-v1", '["01-IN","01-A"]'));
  await page.goto("/");
  await page.getByText("进入青槐中学").click();
  const video = page.locator(".qh-cinema video");
  await expect(video).toHaveAttribute("src","/cg/01-IN.mp4?cut=v3");
  await expect(video.locator("track")).toHaveAttribute("src","/cg/01-IN.vtt?cut=v3");
  await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(0);
  await page.getByLabel("暂停播放").click();
  await expect(video).toHaveJSProperty("paused",true);
  await page.keyboard.press("1");
  await expect(page.locator(".qh-game")).toHaveAttribute("data-phase","choose");
  await page.getByLabel("继续播放").click();
  await page.keyboard.press("Space");
  await expect(video).toHaveCount(0);
  await page.getByText("重看入场").click();
  await expect(video).toHaveAttribute("src","/cg/01-IN.mp4?cut=v3");
  await expect(page.getByText("跳过",{exact:true})).toBeInViewport();
  await page.getByText("跳过",{exact:true}).click();
  await page.keyboard.press("1");
  await expect(video).toHaveAttribute("src","/cg/01-A.mp4?cut=v3");
  await page.keyboard.press("Space");
  await expect(page.locator(".qh-result")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(video).toHaveAttribute("src","/cg/02-IN.mp4?cut=v3");
  await page.keyboard.press("Escape");
  await page.locator(".qh-open-probe").click();
  await page.locator(".qh-probe-key").click();
  await expect(video).toHaveAttribute("src","/cg/02-X.mp4?cut=v3");
  await page.keyboard.press("Escape");
  await expect(page.locator(".qh-discovery")).toBeVisible();
  await page.locator(".qh-probe .qh-cta").click();
  await page.reload();
  await expect(page.locator(".qh-actions")).toBeVisible();
  await expect(video).toHaveCount(0);
  await expect(page.locator(".qh-open-probe")).toHaveText("已查验");
});

test("视频不可用时仍能推进，错误不记为已观看", async ({page}) => {
  await page.route(/\/cg\/[^/]+\.mp4(?:\?.*)?$/,route=>route.abort());
  await page.goto("/");
  await page.getByText("进入青槐中学").click();
  await page.locator(".qh-actions button").last().click();
  await expect(page.locator(".qh-cinema")).toHaveCount(0);
  await expect(page.locator(".qh-result")).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem("qh-cg-seen-v3"))).toBeNull();
});

test("旧版存档只重播改过的镜头，跳过后仍能正常续玩", async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem("qh-cg-seen-v2", JSON.stringify(["01-IN", "01-B", "02-IN", "02-B"]));
  });
  await page.goto("/");
  await page.getByText("进入青槐中学").click();
  const video = page.locator(".qh-cinema video");
  await page.locator(".qh-actions button").last().click();
  await expect(page.locator(".qh-result")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.locator(".qh-actions")).toBeVisible();
  await page.locator(".qh-actions button").last().click();
  await expect(video).toHaveAttribute("src", "/cg/02-B.mp4?cut=v3");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(".qh-result")).toBeVisible();
  const watched = await page.evaluate(() => JSON.parse(localStorage.getItem("qh-cg-seen-v3")!));
  expect(watched).toEqual(["01-IN", "01-B", "02-IN", "02-B"]);
  await page.reload();
  await expect(page.locator(".qh-result")).toBeVisible();
  await expect(video).toHaveCount(0);
});
