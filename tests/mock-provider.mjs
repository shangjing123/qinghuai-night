import http from 'node:http';
import fs from 'node:fs';
let calls=0;
const server=http.createServer(async(req,res)=>{
  res.setHeader('Content-Type','application/json');
  if(req.url==='/health')return res.end(JSON.stringify({ok:true,calls}));
  if(req.url==='/v1/chat/completions'){
    calls++;for await(const _ of req){};
    const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/dungeon.json',import.meta.url),'utf8'));
    fixture.title='雾中校园 · 接口验证档案';
    return res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(fixture)}}]}));
  }
  res.statusCode=404;res.end('{}');
});
server.listen(3201,'127.0.0.1');
