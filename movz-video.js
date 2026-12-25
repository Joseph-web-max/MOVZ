/* MOVZ authorized video source manager.
   Browser demo records are stored on this device. Use the SQL schema for shared,
   authenticated administration before enabling a public production catalogue. */
(function(){
  const KEY="movzSources";
  const safeUrl=(value)=>{
    try { const u=new URL(value); return ["https:","http:"].includes(u.protocol)?u:null; }
    catch { return null; }
  };
  const esc=(s)=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function all(){try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v:[]}catch{return[]}}
  function matches(id,title){return all().filter(s=>s.enabled!==false && s.rights && ((s.movieId && String(s.movieId)===String(id)) || (!s.movieId && String(s.title||"").trim().toLowerCase()===String(title||"").trim().toLowerCase())))}
  function render(id,title){
    const host=document.getElementById("movzVideoSources"); if(!host)return;
    const items=matches(id,title);
    if(!items.length){host.innerHTML='<div class="notice">No authorized video source is registered for this title yet. MOVZ will show playback options when an administrator adds a permitted source.</div>';return}
    host.innerHTML=items.map((s,i)=>{
      const kind=s.kind||"external", stream=s.url||"", download=s.downloadUrl||"";\n      const acts=Array.isArray(s.actions)?s.actions:(s.actions==="both"?["stream","download"]:[s.actions||"stream"]);
      const valid=safeUrl(stream), validDownload=safeUrl(download);
      let play="";
      if(acts.includes("stream") && valid){
        if(kind==="direct"){
          play='<video controls playsinline preload="metadata" style="width:100%;max-height:440px;border-radius:12px;background:#000" src="'+esc(valid.href)+'"></video>';
        } else if(kind==="youtube"){
          let idMatch=valid.hostname==="youtu.be"?valid.pathname.slice(1):valid.searchParams.get("v");
          if(valid.hostname.endsWith("youtube.com")||valid.hostname==="youtu.be"){
            if(idMatch)play='<div style="position:relative;padding-top:56.25%;margin-top:12px"><iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(idMatch)+'" title="Authorized YouTube video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:12px"></iframe></div>';
          }
        } else {
          play='<a class="button-link" target="_blank" rel="noopener noreferrer" href="'+esc(valid.href)+'">Open provider to watch ↗</a>';
        }
      }
      const dl=acts.includes("download")&&validDownload?'<a class="button-link secondary" href="'+esc(validDownload.href)+'" target="_blank" rel="noopener noreferrer">Download ('+esc(s.quality||"Available") +') ↗</a>':"";
      return '<div class="notice" style="margin-top:12px"><b>'+esc(s.provider||"Authorized source")+'</b> · '+esc(s.quality||"Quality varies")+'<div class="actions" style="margin:10px 0">'+(play?'<span>'+play+'</span>':"")+dl+'</div><small>Rights note: '+esc(s.rights)+'</small></div>';
    }).join("");
  }
  window.MOVZVideoSources={all,render};
})();