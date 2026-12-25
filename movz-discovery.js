/* MOVZ source discovery: returns review candidates only; never authorizes playback. */
(function(){
 const cfg=window.MOVZ_CONFIG||{};
 const base=(cfg.SUPABASE_URL||"").replace(/\/$/,"");
 const key=cfg.SUPABASE_PUBLISHABLE_KEY||"";
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function search(title,tmdbId,imdbId){
  const host=document.getElementById("movzDiscovery");if(!host)return;
  host.innerHTML='<div class="notice">Searching Archive, Wikimedia Commons and YouTube for possible authorized sources…</div>';
  try{
   const r=await fetch(base+"/functions/v1/movz-source-discovery",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({title,tmdb_id:String(tmdbId||""),imdb_id:String(imdbId||"")})});
   const data=await r.json();if(!r.ok)throw new Error(data.error||"Discovery request failed");
   const groups=data.sources||{};
   const labels=[["archive","Internet Archive"],["commons","Wikimedia Commons"],["youtube","YouTube"]];
   let html="";
   for(const [id,label] of labels){
    const rows=groups[id]||[];
    html+='<div class="notice"><b>'+label+'</b><div style="margin-top:8px">';
    if(!rows.length)html+='<small>No candidates found.</small>';
    for(const item of rows){
     const url=item.url||"#";
     html+='<div style="padding:8px 0;border-top:1px solid #ffffff18"><b>'+esc(item.title||"Untitled")+'</b><br><small>'+esc(item.detail||"")+'</small><br><a class="button-link secondary" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">Review original source ↗</a> <span class="tag">Not approved for playback</span></div>';
    }
    html+='</div></div>';
   }
   host.innerHTML=html||'<div class="notice">No candidates found.</div>';
  }catch(e){host.innerHTML='<div class="notice">Source discovery is unavailable: '+esc(e.message)+'</div>';}
 }
 window.MOVZDiscovery={search};
})();