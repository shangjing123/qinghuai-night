/* Original procedural canvas artwork. No existing image is edited. */
const fs = require("node:fs");
const path = require("node:path");
const home = require("node:os").homedir();
const runtime =
  process.env.DESIGN_NODE_MODULES ||
  path.join(home,".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules");
const { createCanvas, GlobalFonts } = require(
  path.join(runtime, "@napi-rs/canvas"),
);
const fonts =
  process.env.CANVAS_FONTS ||
  path.join(home,".codex/skills/canvas-design/canvas-fonts");
GlobalFonts.registerFromPath(
  path.join(fonts, "InstrumentSerif-Regular.ttf"),
  "Instrument Serif",
);
GlobalFonts.registerFromPath(
  path.join(fonts, "IBMPlexMono-Regular.ttf"),
  "IBM Plex Mono",
);
const W = 1200,
  H = 1800,
  canvas = createCanvas(W, H),
  c = canvas.getContext("2d");
let seed = 194704;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
c.fillStyle = "#101117";
c.fillRect(0, 0, W, H);
// A measured wall of ten observation windows. Four have been erased.
const erasures = new Set([2, 4, 7, 9]);
const left = 140,
  top = 290,
  ww = 152,
  wh = 360,
  gap = 40;
for (let row = 0; row < 2; row++)
  for (let col = 0; col < 5; col++) {
    const i = row * 5 + col,
      x = left + col * (ww + gap),
      y = top + row * 440;
    c.strokeStyle = "#575862";
    c.lineWidth = 1;
    c.strokeRect(x, y, ww, wh);
    c.strokeStyle = "#22242c";
    c.strokeRect(x + 8, y + 8, ww - 16, wh - 16);
    if (!erasures.has(i)) {
      const g = c.createLinearGradient(x, y, x, y + wh);
      g.addColorStop(0, "#5a5b64");
      g.addColorStop(0.48, "#252731");
      g.addColorStop(1, "#13151c");
      c.fillStyle = g;
      c.fillRect(x + 15, y + 15, ww - 30, wh - 30);
      c.strokeStyle = "#89878b";
      c.globalAlpha = 0.25;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + ww / 2, y + 13);
      c.lineTo(x + ww / 2, y + wh - 14);
      c.moveTo(x + 13, y + 124);
      c.lineTo(x + ww - 13, y + 124);
      c.stroke();
      c.globalAlpha = 1;
      for (let k = 0; k < 90; k++) {
        c.fillStyle = `rgba(218,214,207,${rand() * 0.14})`;
        const px = x + 15 + rand() * (ww - 30);
        c.fillRect(
          px,
          y + 20 + rand() * (wh - 40),
          rand() < 0.7 ? 1 : 2,
          2 + rand() * 7,
        );
      }
    } else {
      c.fillStyle = "#0c0d12";
      c.fillRect(x + 3, y + 3, ww - 6, wh - 6);
      c.strokeStyle = "#292b33";
      c.lineWidth = 0.8;
      for (let k = 0; k < 35; k++) {
        c.beginPath();
        c.moveTo(x + 12, y + 40 + k * 8);
        c.lineTo(x + ww - 12, y + 32 + k * 8);
        c.stroke();
      }
    }
    c.fillStyle = "#9e9ca0";
    c.font = '14px "IBM Plex Mono"';
    c.fillText(String(i + 1).padStart(2, "0"), x, y + wh + 26);
  }
// One anomaly: an open red slit, at the edge of a missing observation.
c.fillStyle = "#a83d3f";
c.fillRect(924, 799, 2, 226);
c.fillRect(917, 1025, 30, 2);
const glow = c.createLinearGradient(850, 0, 945, 0);
glow.addColorStop(0, "rgba(168,61,63,0)");
glow.addColorStop(1, "rgba(168,61,63,.15)");
c.fillStyle = glow;
c.fillRect(850, 799, 74, 226);
// Five registration traces. The interrupted traces imply absence without a body.
for (let i = 0; i < 5; i++) {
  const x = 177 + i * 192;
  c.strokeStyle = i === 1 || i === 3 ? "#a83d3f" : "#76757a";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x, 1255);
  c.lineTo(x, i === 1 || i === 3 ? 1353 : 1465);
  c.stroke();
  c.beginPath();
  c.arc(x, 1241, 7, 0, Math.PI * 2);
  c.stroke();
  if (i === 1 || i === 3) {
    c.beginPath();
    c.moveTo(x - 8, 1345);
    c.lineTo(x + 8, 1361);
    c.moveTo(x + 8, 1345);
    c.lineTo(x - 8, 1361);
    c.stroke();
  }
}
// Deliberate typography: title is a quiet label; the architecture is the subject.
c.fillStyle = "#e6e1d7";
c.font = '42px "Songti SC", serif';
c.fillText("规则怪谈", 140, 155);
c.fillStyle = "#9b999f";
c.font = '18px "IBM Plex Mono"';
c.textAlign = "right";
c.fillText("QH / 001", 1060, 150);
c.textAlign = "left";
c.font = 'italic 42px "Instrument Serif"';
c.fillStyle = "#ccc8bf";
c.fillText("An absence, recorded.", 140, 1579);
c.font = '24px "Songti SC", serif';
c.fillStyle = "#9e9b96";
c.fillText("六条可见，四条缺席。", 140, 1641);
c.font = '16px "IBM Plex Mono"';
c.fillStyle = "#76747c";
c.fillText("23:47", 140, 1711);
c.textAlign = "right";
c.fillText("QINGHUAI / UNRESOLVED", 1060, 1711);
// Fine paper grain, different from erased marks and architectural texture.
for (let i = 0; i < 95000; i++) {
  c.fillStyle = rand() > 0.5 ? "rgba(220,217,208,.024)" : "rgba(0,0,0,.038)";
  c.fillRect(Math.floor(rand() * W), Math.floor(rand() * H), 1, 1);
}
fs.mkdirSync("public/art", { recursive: true });
fs.writeFileSync(
  "public/art/qinghuai-dossier.png",
  canvas.toBuffer("image/png"),
);
console.log("Created public/art/qinghuai-dossier.png");
