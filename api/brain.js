// Agent总部虚拟大模型中转 (Vercel serverless). T不用填地址/Key，助手维护。
// MegaSeek(deepseek-v4.1-flash, 每天1亿token)为首选线路：需在Vercel环境变量配 MEGASEEK_API_KEY 才启用
// (2026-12-26官网核实：新注册关闭中，拿到key填进环境变量即自动切换，不用改代码)。
// MegaSeek限速10 RPM/3并发且速度慢，故单独先试、不参与竞速；挂了再竞速免注册三线。只传游戏对话，不传存档。
const FALLBACK_LINES=[
 {name:'FLM auto',url:'https://flm.stonech.at/v1/chat/completions',model:'auto'},
 {name:'APIsFreeLLM free-ai',url:'https://api.apisfreellm.com/v1/chat/completions',model:'free-ai'},
 {name:'Pollinations openai-fast',url:'https://text.pollinations.ai/openai',model:'openai-fast'}
];
const MEGASEEK={name:'MegaSeek deepseek-v4.1-flash',url:'https://api.megaseek.dev/v1/chat/completions',model:'deepseek-v4.1-flash'};
function megaKey(){return String(process.env.MEGASEEK_API_KEY||'').trim()}
async function tryLine(line,messages,opts){
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),opts.timeout);
 try{
  const headers={'Content-Type':'application/json'};
  if(line.key)headers.Authorization='Bearer '+line.key;
  const r=await fetch(line.url,{method:'POST',headers,signal:ctl.signal,
   body:JSON.stringify({model:line.model,messages,max_tokens:opts.maxTokens,temperature:opts.temperature})});
  const txt=await r.text();
  if(!r.ok)throw new Error(line.name+'返回'+r.status);
  let j;try{j=JSON.parse(txt)}catch(e){if(txt.trim())return {text:txt.trim(),line:line.name};throw e}
  const c=j.choices&&j.choices[0]&&j.choices[0].message&&(j.choices[0].message.content||j.choices[0].message.reasoning_content);
  if(!c||!String(c).trim())throw new Error(line.name+'空回复');
  const out={text:String(c).trim(),line:line.name};
  const quota=r.headers&&typeof r.headers.get==='function'?r.headers.get('x-quota-remaining'):null;
  if(quota!=null&&quota!=='')out.quotaRemaining=Number(quota);
  return out;
 }finally{clearTimeout(timer)}
}
function cleanMessages(raw){
 if(!Array.isArray(raw))return [];
 // system+最近24条对话历史+当前句，不能截掉记忆；清洗角色/长度/空内容
 return raw.slice(-30)
  .map(m=>({role:['system','user','assistant'].includes(m&&m.role)?m.role:'user',
            content:String((m&&m.content)||'').slice(0,3000)}))
  .filter(m=>m.content.trim());
}
module.exports=async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','*');
 res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
 res.setHeader('Access-Control-Allow-Headers','Content-Type');
 if(req.method==='OPTIONS')return res.status(204).end();
 const megaOn=!!megaKey();
 if(req.method==='GET')return res.status(200).json({ok:true,mode:'relay',
  lines:(megaOn?[MEGASEEK.name]:[]).concat(FALLBACK_LINES.map(x=>x.name)),
  megaseek:{configured:megaOn,model:MEGASEEK.model,dailyTokens:'100M',limits:'10 RPM / 3并发',
   note:megaOn?'已启用为首选线路':'未配MEGASEEK_API_KEY（官网新注册关闭中），暂走免注册线路；key填入Vercel环境变量即自动启用'},
  note:'助手维护，T不用填地址'});
 if(req.method!=='POST')return res.status(405).json({error:'method not allowed'});
 try{
  const body=typeof req.body==='string'?JSON.parse(req.body):(req.body||{});
  const messages=cleanMessages(body.messages);
  if(!messages.length)return res.status(400).json({error:'没对话内容'});
  const world=body.task==='world';
  const opts={maxTokens:world?900:500,temperature:world?0.9:0.85,timeout:40000};
  const errors=[];
  if(megaOn){
   try{
    const win=await tryLine({...MEGASEEK,key:megaKey()},messages,{...opts,timeout:60000});
    return res.status(200).json({ok:true,text:win.text,line:win.line,
     ...(win.quotaRemaining!=null?{quotaRemaining:win.quotaRemaining}:{})});
   }catch(e){errors.push(String(e&&e.message||e))}
  }
  try{
   const win=await Promise.any(FALLBACK_LINES.map(line=>tryLine(line,messages,opts)));
   return res.status(200).json({ok:true,text:win.text,line:win.line});
  }catch(e){
   errors.push(...(e&&e.errors?e.errors:[e]).map(x=>String(x&&x.message||x)));
   return res.status(502).json({error:'真模型线路暂时都连不上',errors});
  }
 }catch(e){return res.status(500).json({error:String(e&&e.message||e)})}
};
module.exports._test={cleanMessages,MEGASEEK,FALLBACK_LINES};
