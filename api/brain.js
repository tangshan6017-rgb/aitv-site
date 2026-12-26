// Agent总部虚拟大模型中转 (Vercel serverless). T不用填地址/Key，助手维护。
// 依次试免注册真模型线路，一条挂自动换下一条；只传游戏对话，不传存档/Key。
const LINES=[
 {name:'FLM auto',url:'https://flm.stonech.at/v1/chat/completions',model:'auto'},
 {name:'APIsFreeLLM free-ai',url:'https://api.apisfreellm.com/v1/chat/completions',model:'free-ai'},
 {name:'Pollinations openai-fast',url:'https://text.pollinations.ai/openai',model:'openai-fast'}
];
async function tryLine(line,messages){
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),40000);
 try{
  const r=await fetch(line.url,{method:'POST',headers:{'Content-Type':'application/json'},signal:ctl.signal,
   body:JSON.stringify({model:line.model,messages,max_tokens:500,temperature:.85})});
  const txt=await r.text();
  if(!r.ok)throw new Error(line.name+'返回'+r.status);
  let j;try{j=JSON.parse(txt)}catch(e){if(txt.trim())return txt.trim();throw e}
  const c=j.choices&&j.choices[0]&&j.choices[0].message&&(j.choices[0].message.content||j.choices[0].message.reasoning_content);
  if(!c||!String(c).trim())throw new Error(line.name+'空回复');
  return String(c).trim();
 }finally{clearTimeout(timer)}
}
module.exports=async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','*');
 res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
 res.setHeader('Access-Control-Allow-Headers','Content-Type');
 if(req.method==='OPTIONS')return res.status(204).end();
 if(req.method==='GET')return res.status(200).json({ok:true,mode:'relay',lines:LINES.map(x=>x.name),note:'助手维护，T不用填地址'});
 if(req.method!=='POST')return res.status(405).json({error:'method not allowed'});
 try{
  const body=typeof req.body==='string'?JSON.parse(req.body):(req.body||{});
  let messages=Array.isArray(body.messages)?body.messages:[];
  messages=messages.slice(-30) // system+最近24条对话历史+当前句，不能截掉记忆.map(m=>({role:['system','user','assistant'].includes(m.role)?m.role:'user',content:String(m.content||'').slice(0,3000)})).filter(m=>m.content);
  if(!messages.length)return res.status(400).json({error:'没对话内容'});
  try{
   const win=await Promise.any(LINES.map(async line=>({text:await tryLine(line,messages),line:line.name})));
   return res.status(200).json({ok:true,text:win.text,line:win.line});
  }catch(e){
   const errors=(e&&e.errors?e.errors:[e]).map(x=>String(x&&x.message||x));
   return res.status(502).json({error:'真模型线路暂时都连不上',errors});
  }
 }catch(e){return res.status(500).json({error:String(e&&e.message||e)})}
};
