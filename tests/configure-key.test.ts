import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync,statSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {parseEnv} from "node:util";
import {saveMiniMaxKey} from "../scripts/configure-key.mjs";
test("密钥只写到指定本机文件，取消保留原值，换行不会写入附加配置",()=>{
  const dir=mkdtempSync(join(tmpdir(),"qh-settings-"));
  const file=join(dir,".env.local");
  try{
    writeFileSync(file,'DATABASE_URL="file:demo.db"\nMINIMAX_API_KEY=""\n');
    assert.equal(saveMiniMaxKey(file,"   "),false);
    assert.equal(saveMiniMaxKey(file,"demo-value-1"),true);
    assert.equal(saveMiniMaxKey(file,"demo-value-2"),true);
    const before=readFileSync(file,"utf8");
    assert.equal(parseEnv(before).MINIMAX_API_KEY,"demo-value-2");
    assert.equal(parseEnv(before).DATABASE_URL,"file:demo.db");
    assert.equal(before.split("MINIMAX_API_KEY").length,2);
    if(process.platform!=="win32")assert.equal(statSync(file).mode&0o777,0o600);
    assert.throws(()=>saveMiniMaxKey(file,"wrong\nNEW_VAR=true"));
    assert.equal(readFileSync(file,"utf8"),before);
  } finally {rmSync(dir,{recursive:true,force:true})}
});
