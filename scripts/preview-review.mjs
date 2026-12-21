import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const file = new URL("../output/青槐中学-十幕审稿.html",import.meta.url);
// Only serve the rendered review, never the workspace, database or game server.
createServer(async(req,res)=>{
  if (req.url!=="/" || !["GET","HEAD"].includes(req.method)) { res.writeHead(404).end(); return; }
  try {
    const data=await readFile(file);
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Frame-Options":"SAMEORIGIN"});
    res.end(data);
  } catch { res.writeHead(503).end(); }
}).listen(3428,"127.0.0.1",()=>console.log("http://127.0.0.1:3428/"));
