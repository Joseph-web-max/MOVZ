import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
function atPath(obj,path){return (path||"").split(".").filter(Boolean).reduce((v,k)=>v?.[k],obj);}
function safeHttp(s){try{const u=new URL(s),h=u.hostname.toLowerCase();const ip=/^(\d{1,3}\.){3}\d{1,3}$/.test(h)||h.startsWith("[");const local=h==="localhost"||h.endsWith(".localhost")||h.endsWith(".local")||h.endsWith(".internal");return ["https:","http:"].includes(u.protocol)&&!ip&&!local?u:null}catch{return null}}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"POST required"},405);
 const url=Deno.env.get("SUPABASE_URL")!;
 const secret= Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (()=>{try{return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default}catch{return ""}})();
 if(!secret)return json({error:"Server database secret is not configured"},500);
 const admin=createClient(url,secret);
 let body:any;try{body=await req.json()}catch{return json({error:"Invalid JSON"},400)}
 const action=body.action;
 if(["save","delete","list-admin","set-status","test"].includes(action)){
  const auth=req.headers.get("Authorization")||"";
  const token=auth.replace(/^Bearer\s+/i,"");
  if(!token)return json({error:"Sign in required"},401);
  const pub=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||(()=>{try{return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default}catch{return ""}})();
  const userClient=createClient(url,pub,{global:{headers:{Authorization:"Bearer "+token}}});
  const {data:{user},error}=await userClient.auth.getUser(token);
  if(error||!user||user.app_metadata?.role!=="admin")return json({error:"MOVZ administrator access required"},403);
 }
 if(action==="save"){
  const p=body.provider||{};
  // Accept URL-only submissions from older or cached generator pages; all new providers remain disabled and unverified.
  if(!p.name&&safeHttp(p.base_url))p.name=new URL(p.base_url).hostname;
  if(!p.rights_note)p.rights_note="Pending rights review — not yet verified.";
  if(!p.name||!safeHttp(p.base_url)||!p.rights_note)return json({error:"A valid HTTP(S) base URL is required"},400);
  if(p.mode==="api"&&(!p.endpoint_template||!p.video_url_path))return json({error:"API endpoint template and video URL JSON path are required"},400);
  const record={name:p.name,mode:p.mode==="api"?"api":"embed",base_url:p.base_url,endpoint_template:p.endpoint_template||null,auth_type:["none","header","query"].includes(p.auth_type)?p.auth_type:"none",auth_name:p.auth_name||null,api_key:p.api_key||null,response_path:p.response_path||null,video_url_path:p.video_url_path||null,embed_url_template:p.embed_url_template||null,rights_note:p.rights_note,rights_verified:false,enabled:false,updated_at:new Date().toISOString()};
  let q=body.id?admin.from("movz_source_providers").update(record).eq("id",body.id):admin.from("movz_source_providers").insert(record);
  const {error:e}=await q;if(e)return json({error:e.message},400);return json({ok:true,message:"Provider saved disabled and unverified. Verify rights before enabling."});
 }
 if(action==="set-status"){
  const {error}=await admin.from("movz_source_providers").update({enabled:!!body.enabled,rights_verified:!!body.rights_verified,updated_at:new Date().toISOString()}).eq("id",body.id);
  return error?json({error:error.message},400):json({ok:true});
 }
 if(action==="list-public"){
  const {data,error}=await admin.from("movz_source_providers").select("id,name,mode,base_url,embed_url_template").eq("enabled",true).eq("rights_verified",true);
  return error?json({error:error.message},400):json({providers:data});
 }
 if(action==="delete"){
  const {error}=await admin.from("movz_source_providers").delete().eq("id",body.id);return error?json({error:error.message},400):json({ok:true});
 }
 if(action==="list-admin"){
  const {data,error}=await admin.from("movz_source_providers").select("id,name,mode,base_url,endpoint_template,auth_type,auth_name,response_path,video_url_path,embed_url_template,rights_note,rights_verified,enabled,created_at").order("created_at",{ascending:false});
  return error?json({error:error.message},400):json({providers:data});
 }
 if(action==="resolve"){
  const {data:p,error}=await admin.from("movz_source_providers").select("*").eq("id",body.id).eq("enabled",true).eq("rights_verified",true).maybeSingle();
  if(error||!p)return json({error:"Provider not found, disabled, or rights not verified"},404);
  if(p.mode==="embed"){
   const imdb=String(body.imdb_id||"");const tmdb=String(body.tmdb_id||"");
   const embed=(p.embed_url_template||p.base_url).replaceAll("{imdb_id}",encodeURIComponent(imdb)).replaceAll("{tmdb_id}",encodeURIComponent(tmdb));
   return safeHttp(embed)?json({url:embed,mode:"embed",provider:p.name}):json({error:"Invalid embed URL"},400);
  }
  let endpoint=p.endpoint_template.replaceAll("{imdb_id}",encodeURIComponent(String(body.imdb_id||""))).replaceAll("{tmdb_id}",encodeURIComponent(String(body.tmdb_id||""))).replaceAll("{query}",encodeURIComponent(String(body.query||"")));
  let target=safeHttp(endpoint);if(!target)return json({error:"Invalid provider API endpoint"},400);
  const headers:Record<string,string>={"Accept":"application/json"};
  if(p.auth_type==="header"&&p.auth_name&&p.api_key)headers[p.auth_name]=p.api_key;
  if(p.auth_type==="query"&&p.auth_name&&p.api_key)target.searchParams.set(p.auth_name,p.api_key);
  try{
   const response=await fetch(target,{headers,signal:AbortSignal.timeout(12000)});
   if(!response.ok)return json({error:"Provider API returned HTTP "+response.status},502);
   const data=await response.json();
   const payload=p.response_path?atPath(data,p.response_path):data;
   const found=atPath(payload,p.video_url_path);
   const resultUrl=safeHttp(typeof found==="string"?found:"");
   if(!resultUrl)return json({error:"Could not find a valid video URL at the configured JSON path"},502);
   return json({url:resultUrl.toString(),mode:"direct",provider:p.name});
  }catch(e){return json({error:"Provider request failed: "+String(e?.message||e)},502)}
 }
 return json({error:"Unknown action"},400);
});