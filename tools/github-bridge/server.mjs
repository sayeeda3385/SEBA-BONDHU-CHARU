import http from 'node:http';
import { timingSafeEqual, randomUUID } from 'node:crypto';
const PORT=Number(process.env.PORT||10000), OWNER='sayeeda3385', REPO='SEBA-BONDHU-CHARU', BRANCH='preview/verified-foundation';
const hits=new Map();
function reply(res,status,data){res.writeHead(status,{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(data));}
function equal(a,b){const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y);}
async function body(req){let n=0,parts=[];for await(const p of req){n+=p.length;if(n>1100000)throw Error('Body too large');parts.push(p);}return JSON.parse(Buffer.concat(parts).toString());}
function validPath(p){if(typeof p!=='string'||p.length>240||p.startsWith('/')||p.includes('..')||p.includes('\\\\'))return false;const parts=p.split('/');if(parts.some(part=>part==='.git'||part==='.env'||part.startsWith('.env.')))return false;if(p.startsWith('.github/workflows/'))return false;return true;}
async function gh(url,token,opts={}){return fetch(url,{...opts,headers:{accept:'application/vnd.github+json',authorization:'Bearer '+token,'x-github-api-version':'2022-11-28','user-agent':'seba-bondhu-preview-bridge',...(opts.headers||{})}});}
http.createServer(async(req,res)=>{
 if(req.method==='GET'){const pathname=new URL(req.url,'http://localhost').pathname;const token=process.env.GITHUB_TOKEN;
  if(pathname==='/mobile-test'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});return res.end('<!doctype html><html lang="bn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SEBA Bridge Test</title><style>body{font:16px system-ui;max-width:520px;margin:32px auto;padding:0 18px;color:#173b2c}input,button{box-sizing:border-box;width:100%;padding:14px;margin:9px 0;border:1px solid #aac4b3;border-radius:10px;font-size:16px}button{background:#176b45;color:white;font-weight:700}#out{white-space:pre-wrap;padding:12px;background:#f0f6f2}</style><h2>SEBA BONDHU — Bridge Write Test</h2><p>Render-এর CHARU_SHARED_SECRET লিখুন। এটি ChatGPT-তে যাবে না; শুধু HTTPS-এর মাধ্যমে Bridge-এ পাঠানো হবে এবং ব্রাউজারে সংরক্ষণ করা হবে না।</p><input id="secret" type="password" autocomplete="off" placeholder="CHARU_SHARED_SECRET"><button id="go">GitHub Write Test চালান</button><p id="out">পরীক্ষার জন্য প্রস্তুত।</p><script>document.getElementById("go").onclick=async()=>{const s=document.getElementById("secret").value,o=document.getElementById("out"),b=document.getElementById("go");if(!s){o.textContent="Secret দিন।";return}b.disabled=true;o.textContent="পরীক্ষা চলছে…";try{const r=await fetch("/api/github/test-write",{method:"POST",headers:{authorization:"Bearer "+s}});const d=await r.json();o.textContent=r.ok?"সফল: GitHub-এ অস্থায়ী ফাইল তৈরি ও মুছে ফেলা হয়েছে।\
"+JSON.stringify(d,null,2):"ব্যর্থ: "+JSON.stringify(d,null,2)}catch(e){o.textContent="সংযোগ সমস্যা: "+e.message}finally{document.getElementById("secret").value="";b.disabled=false}}</script></html>');}
if(pathname==='/health'&&token){try{const check=await gh('https://api.github.com/repos/'+OWNER+'/'+REPO,token);if(check.ok){const repo=await check.json();return reply(res,200,{ok:true,service:'seba-bondhu-github-preview-bridge',branch:BRANCH,path:pathname,github:{reachable:true,repository:OWNER+'/'+REPO,push:repo.permissions?.push===true}});}return reply(res,200,{ok:true,service:'seba-bondhu-github-preview-bridge',branch:BRANCH,path:pathname,github:{reachable:false,status:check.status}});}catch{return reply(res,200,{ok:true,service:'seba-bondhu-github-preview-bridge',branch:BRANCH,path:pathname,github:{reachable:false}});}}return reply(res,200,{ok:true,service:'seba-bondhu-github-preview-bridge',branch:BRANCH,path:pathname,github:{configured:!!token}});}
 if(req.method!=='POST'||(req.url!=='/api/github/write'&&req.url!=='/api/github/test-write'))return reply(res,404,{error:'Not found'});
 const secret=process.env.CHARU_SHARED_SECRET,token=process.env.GITHUB_TOKEN;
 if(!secret||secret.length<32||!token)return reply(res,503,{error:'Bridge secrets are not configured'});
 const ip=req.socket.remoteAddress||'unknown',now=Date.now(),old=hits.get(ip);
 if(!old||now-old.start>60000)hits.set(ip,{start:now,count:1});else if(++old.count>20)return reply(res,429,{error:'Rate limit exceeded'});
 if(!equal(req.headers.authorization,'Bearer '+secret))return reply(res,401,{error:'Unauthorized'});
 try{
  if(req.url==='/api/github/test-write'){
   const path='.bridge-write-test-'+randomUUID()+'.txt';
   const url='https://api.github.com/repos/'+OWNER+'/'+REPO+'/contents/'+path;
   const created=await gh(url,token,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({message:'test: verify preview bridge write access',content:Buffer.from('Temporary bridge write test; safe to delete.').toString('base64'),branch:BRANCH})});
   const cd=await created.json().catch(()=>({}));
   if(!created.ok)return reply(res,502,{success:false,stage:'create',status:created.status,detail:cd.message||'GitHub write failed'});
   const sha=cd.content?.sha;
   if(!sha)return reply(res,502,{success:false,stage:'cleanup',created:true,detail:'Created file SHA missing; manual cleanup may be required',path});
   const deleted=await gh(url,token,{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({message:'test: clean up preview bridge write test',sha,branch:BRANCH})});
   const dd=await deleted.json().catch(()=>({}));
   if(!deleted.ok)return reply(res,502,{success:false,stage:'cleanup',created:true,cleaned:false,path,status:deleted.status,detail:dd.message||'Cleanup failed'});
   return reply(res,200,{success:true,repository:OWNER+'/'+REPO,branch:BRANCH,write:true,cleanup:true});
  }
  const {path,content,message}=await body(req);
  if(!validPath(path))return reply(res,400,{error:'Invalid file path'});
  if(typeof content!=='string'||content.length>900000)return reply(res,400,{error:'Content must be text under 900 KB'});
  if(typeof message!=='string'||!message.trim()||message.length>200)return reply(res,400,{error:'Commit message required'});
  const url='https://api.github.com/repos/'+OWNER+'/'+REPO+'/contents/'+path.split('/').map(encodeURIComponent).join('/');
  const oldFile=await gh(url+'?ref='+encodeURIComponent(BRANCH),token);let sha;
  if(oldFile.ok){const data=await oldFile.json();if(Array.isArray(data))return reply(res,400,{error:'Path is a directory'});sha=data.sha;}
  else if(oldFile.status!==404)return reply(res,502,{error:'GitHub read failed',status:oldFile.status});
  const result=await gh(url,token,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({message:message.trim(),content:Buffer.from(content).toString('base64'),branch:BRANCH,...(sha?{sha}:{})})});
  const data=await result.json().catch(()=>({}));
  if(!result.ok)return reply(res,502,{error:'GitHub write failed',status:result.status,detail:data.message||'Unknown error'});
  return reply(res,200,{success:true,repository:OWNER+'/'+REPO,branch:BRANCH,path,commit:data.commit?.sha||null,url:data.content?.html_url||null});
 }catch(e){return reply(res,400,{error:e.message||'Invalid request'});}
}).listen(PORT,'0.0.0.0',()=>console.log('SEBA Preview GitHub Bridge listening on '+PORT));
