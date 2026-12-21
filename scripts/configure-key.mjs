import {execFileSync} from "node:child_process";
import {readFileSync, writeFileSync, existsSync, renameSync, unlinkSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve, dirname} from "node:path";
import {randomUUID} from "node:crypto";
import {parseEnv} from "node:util";

const root=dirname(dirname(fileURLToPath(import.meta.url)));
export function saveMiniMaxKey(file,value){
  const key=value.trim();
  if(!key) return false;
  if(!/^[A-Za-z0-9._~+\/=-]{8,4096}$/.test(key))throw new Error("Invalid key format");
  const original=existsSync(file)?readFileSync(file,"utf8"):"";
  const variable=/^[ \t]*(?:export\s+)?MINIMAX_API_KEY\s*=.*$/gm;
  const assignment='MINIMAX_API_KEY="'+key+'"';
  const content=variable.test(original)?original.replace(variable,assignment):
    original+(original&&!original.endsWith("\n")?"\n":"")+assignment+"\n";
  if(parseEnv(content).MINIMAX_API_KEY!==key)throw new Error("Invalid configuration");
  const tmp=resolve(dirname(file),".env.tmp-"+randomUUID());
  try{
    writeFileSync(tmp,content,{mode:0o600,flag:"wx"});
    renameSync(tmp,file);
  } finally {if(existsSync(tmp))unlinkSync(tmp)}
  return true;
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.platform!=="darwin"){
    console.log("请在项目根目录的 .env.local 中填写 MINIMAX_API_KEY。");
  }else{
    try{
      const result=execFileSync("/usr/bin/osascript",["-e",`
        try
          set response to display dialog "输入 MiniMax API Key。仅保存在本机 .env.local，留空会保留原值。游戏无需密钥，保存不会调用模型。" default answer "" with hidden answer buttons {"取消", "保存"} default button "保存" cancel button "取消" with title "青槐中学 · 制作配置"
          return text returned of response
        on error number -128
          return ""
        end try`],{encoding:"utf8",stdio:["ignore","pipe","ignore"]});
      const saved=saveMiniMaxKey(resolve(root,".env.local"),result);
      console.log(saved?"已保存到本机 .env.local。":"已保留原设置。");
    }catch{
      console.error("未保存。请检查密钥格式或直接编辑 .env.local。");
      process.exitCode=1;
    }
  }
}
