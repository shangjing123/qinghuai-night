import type { NightView } from "./night";

export type Verdict = "存疑" | "可信" | "不可信";
export type Note = { verdict?:Verdict; beforeChoice?:boolean; finding?:string; heard?:boolean };
export type Notebook = Record<number,Note>;

// These annotations never feed back into the state machine. A lucky escape counts.
export function reviewRules(log:NightView["log"],notes:Notebook) {
  const rows=log.map((entry,i)=>{
    const note=notes[i];
    const marked=note?.verdict;
    const answer=entry.kind==="假"?"不可信":"可信";
    const status=!marked?"未标记":marked==="存疑"?"仍存疑":answer===marked?"判断正确":"判断有误";
    return {status,marked,answer,detected:status==="判断正确"&&answer==="不可信",early:note?.beforeChoice};
  });
  const marked=rows.filter(row=>row.marked).length;
  const correct=rows.filter(row=>row.status==="判断正确").length;
  const unsure=rows.filter(row=>row.status==="仍存疑").length;
  const exposed=rows.filter(row=>row.detected).length;
  const lucky=rows.findIndex((r,i)=>r.early&&r.status==="判断有误"&&!log[i].wrong);
  const first=rows.findIndex(row=>row.detected&&row.early);
  const comment=first===1?"第二幕开门前，你就识破了广播室的假守则。"
    :first>=0?"在「"+log[first].title+"」做选择前，你就识破了假守则。"
    :lucky>=0?"「"+log[lucky].title+"」里，你看错了守则，却走对了路。"
    :!marked?"这一路，你没有在守则上落笔。":unsure===marked?"你给每条标记都留了一个问号。":"展开下方的记录，看看哪一条改变了你的判断。";
  return {rows,marked,correct,unsure,exposed,mistakes:marked-correct-unsure,comment};
}
