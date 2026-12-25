const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const clean=s=>String(s||"").replace(/[\u0000-\u001f]/g," ").trim().slice(0,180);
async function getJson(url){const r=await fetch(url,{headers:{"Accept":"application/json"},signal:AbortSignal.timeout(10000)});if(!r.ok)throw new Error("Source returned HTTP "+r.status);return await r.json();}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"POST required"},405);
 let body:any;try{body=await req.json()}catch{return json({error:"Invalid JSON"},400)}
 const title=clean(body.title);if(!title)return json({error:"Movie title is required"},400);
 const q=encodeURIComponent(title);
 const sources:any={archive:[],commons:[],youtube:[]};
 const jobs=[
  (async()=>{try{
   const search=await getJson("https://archive.org/advancedsearch.php?q="+q+" AND mediatype:(movies)&fl[]=identifier,title&rows=5&page=1&output=json");
   for(const d of (search.response?.docs||[]).slice(0,5)){
    const meta=await getJson("https://archive.org/metadata/"+encodeURIComponent(d.identifier));
    const files=(meta.files||[]).filter((f:any)=>/\.mp4$/i.test(f.name||"")&&!f.name?.includes("__ia_thumb"));
    const file=files.find((f:any)=>f.source==="original")||files[0];
    sources.archive.push({title:clean(d.title||d.identifier),detail:file?"Video file candidate ("+(file.size||"size unknown")+" bytes). License/rights must be checked.":"Archive item; no MP4 candidate detected.",url:"https://archive.org/details/"+encodeURIComponent(d.identifier)});
   }
  }catch(e){sources.archive_error=String(e?.message||e)}})(),
  (async()=>{try{
   const u="https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch="+encodeURIComponent("filetype:video "+title)+"&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=320&format=json&origin=*";
   const d=await getJson(u);
   for(const p of Object.values(d.query?.pages||{}) as any[]){
    const info=p.imageinfo?.[0]||{},meta=info.extmetadata||{};
    sources.commons.push({title:clean(p.title),detail:"License: "+clean(meta.LicenseShortName?.value||meta.License?.value||"Not stated")+" · verify license terms and attribution.",url:info.descriptionurl||"https://commons.wikimedia.org/wiki/"+encodeURIComponent(p.title.replace(/ /g,"_"))});
   }
  }catch(e){sources.commons_error=String(e?.message||e)}})(),
  (async()=>{try{
   const apiKey=Deno.env.get("YOUTUBE_DATA_API_KEY");
   if(!apiKey){sources.youtube_status="YouTube search needs YOUTUBE_DATA_API_KEY in Supabase Edge Function secrets.";return;}
   const d=await getJson("https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=5&q="+q+"%20official%20movie%20trailer&key="+encodeURIComponent(apiKey));
   for(const x of d.items||[])sources.youtube.push({title:clean(x.snippet?.title),detail:"Channel: "+clean(x.snippet?.channelTitle)+" · verify uploader and usage rights.",url:"https://www.youtube.com/watch?v="+encodeURIComponent(x.id?.videoId||"")});
  }catch(e){sources.youtube_error=String(e?.message||e)}})()
 ];
 await Promise.all(jobs);
 return json({ok:true,notice:"Discovery results are candidates only. No result is approved for playback or download.",sources});
});