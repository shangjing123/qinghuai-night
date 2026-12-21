import type { PublicGame } from "@/lib/types";
const labels = { true: "真规则", false: "假规则", conditional: "隐性条件" };
export async function saveTruthImage(g: PublicGame) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("无法创建图片");
  const wrapped = (text: string, width: number, size = 25) => {
    ctx.font = `${size}px "PingFang SC", sans-serif`;
    const lines: string[] = [];
    let line = "";
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > width) {
        lines.push(line);
        line = ch;
      } else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  };
  const rules = (g.truth || []).map((r) => ({
    r,
    text: wrapped(r.text, 760),
    hidden: wrapped(r.hidden, 760, 23),
    deaths: g.events
      .filter((e) => e.ruleId === r.id && !e.survived)
      .map((e) => `第 ${e.round} 轮 · ${e.name} 未能离开`),
  }));
  const caption = wrapped(
    `${g.title} · ${g.won ? "10 轮生还" : `止步第 ${g.round + 1} 轮`}`,
    760,
    28,
  );
  const extraHeader = (caption.length - 1) * 40;
  canvas.height =
    440 +
    extraHeader +
    rules.reduce(
      (sum, r) =>
        sum +
        99 +
        r.text.length * 40 +
        r.hidden.length * 36 +
        r.deaths.length * 34,
      0,
    );
  ctx.fillStyle = "#0a0b10";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#34333d";
  ctx.strokeRect(30, 30, 840, canvas.height - 60);
  ctx.fillStyle = "#a9a6ae";
  ctx.font = "20px sans-serif";
  ctx.fillText("青槐异常事件档案室 / 本次事件记录", 70, 85);
  ctx.fillStyle = "#e7e5d9";
  ctx.font = "bold 64px serif";
  ctx.fillText(g.won ? "你活着离开了。" : "你的故事，留在了这里。", 70, 175);
  ctx.font = "28px sans-serif";
  caption.forEach((line, i) => ctx.fillText(line, 70, 235 + i * 40));
  ctx.fillStyle = "#c25e60";
  ctx.font = "24px serif";
  ctx.fillText("规则真相墙", 70, 308 + extraHeader);
  let y = 365 + extraHeader;
  for (const item of rules) {
    ctx.fillStyle = item.r.type === "false" ? "#d6877a" : "#b2b4c4";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(
      `${String(item.r.id).padStart(2, "0")}  /  ${labels[item.r.type]}`,
      70,
      y,
    );
    y += 43;
    ctx.fillStyle = "#e0dfd2";
    ctx.font = "25px sans-serif";
    for (const line of item.text) {
      ctx.fillText(line, 70, y);
      y += 40;
    }
    y += 12;
    ctx.fillStyle = "#b8b5b9";
    ctx.font = "23px sans-serif";
    for (const line of item.hidden) {
      ctx.fillText(line, 70, y);
      y += 36;
    }
    for (const death of item.deaths) {
      ctx.fillStyle = "#cb8174";
      ctx.font = "22px sans-serif";
      ctx.fillText(death, 70, y + 9);
      y += 34;
    }
    y += 44;
    ctx.strokeStyle = "#34333d";
    ctx.beginPath();
    ctx.moveTo(70, y - 40);
    ctx.lineTo(830, y - 40);
    ctx.stroke();
  }
  ctx.fillStyle = "#888591";
  ctx.font = "18px sans-serif";
  ctx.fillText("规则怪谈 · 遵守规则，但别相信每一条。", 70, y + 18);
  await downloadAsPng(canvas, "规则怪谈-"+g.title+"-"+(g.won?"生还":"失联")+"-真相墙.png");
}

export async function saveNightImage(game: import("@/lib/night").NightView) {
  if (!game.ending) return;
  const canvas = document.createElement("canvas");
  canvas.width = 900; canvas.height = 2660;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("无法保存");
  ctx.fillStyle = "#091114"; ctx.fillRect(0,0,900,2660);
  ctx.strokeStyle = "#365052"; ctx.strokeRect(28,28,844,2604);
  function line(text:string,y:number,size=25,color="#dddccc") {
    ctx!.fillStyle=color; ctx!.font=size+'px "Songti SC",serif';
    ctx!.fillText(text,70,y,760);
  }
  line("青槐中学    /    第六张学生证",93,24,"#c68a73");
  line(game.ending.title,193,66);
  const phrases=game.ending.text.match(/[^。！？]*[。！？]+|[^。！？]+$/g)??[];
  let row="",offset=0;
  for(const phrase of phrases){
    if((row+phrase).length>29){line(row,270+offset);offset+=39;row=""}
    row+=phrase;
  }
  line(row,270+offset);
  line("墨痕 "+game.ink+" 道    ·    "+game.team.map(t=>t.name+(t.lost?"（走散）":"")).join("   "),376+offset,22,"#b1b8ac");
  game.log.forEach((r,i)=>{
    const y = 558 + i*204;
    line(String(i+1).padStart(2,"0")+"    "+r.title+"   /   "+r.kind,y,28,r.wrong?"#d58b78":"#8bb6a8");
    line(r.rule,y+47);
    line("选择   "+r.choice,y+85,22,"#b1b8ac");
    line(r.result,y+121,22);
    line(r.truth || "",y+158,22,"#b1b8ac");
  });
  await downloadAsPng(canvas,"青槐中学-"+game.ending.title+".png");
}
async function downloadAsPng(canvas:HTMLCanvasElement,filename:string){
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error())), "image/png"),
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
