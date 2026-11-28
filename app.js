const $ = id => document.getElementById(id);
let adminToken = null;
const CHUNK_SIZE = 256 * 1024;
const MAX_FILE_SIZE = 8 * 1024 * 1024;

async function api(action, payload = {}) {
  const response = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload })
  });
  const result = await response.json();
  if (!response.ok || result.success === false) throw new Error(result.error || "Something went wrong.");
  return result;
}
function showModal(id){$(id).hidden=false}
function hideModal(id){$(id).hidden=true}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>hideModal(b.dataset.close)));
$("adminOpen").addEventListener("click",()=>adminToken?showModal("uploadModal"):showModal("loginModal"));
$("refreshBtn").addEventListener("click",loadGallery);
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();const btn=$("loginBtn"),msg=$("loginMessage");btn.disabled=true;btn.textContent="Signing in…";msg.textContent="";
  try{const r=await api("login",{password:$("password").value});adminToken=r.token;$("password").value="";hideModal("loginModal");showModal("uploadModal");}
  catch(err){msg.textContent=err.message;}
  finally{btn.disabled=false;btn.textContent="Login";}
});
$("logoutBtn").addEventListener("click",()=>{adminToken=null;hideModal("uploadModal")});
$("photoFile").addEventListener("change",()=>{
  const files=Array.from($("photoFile").files || []);
  $("fileLabel").textContent=files.length ? `${files.length} photos selected` : "Choose photos";
  $("selectedFiles").textContent=files.map(f=>f.name).join(" · ");
  $("uploadMessage").textContent="";
});
$("uploadForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const files=Array.from($("photoFile").files || []),msg=$("uploadMessage"),btn=$("uploadBtn");
  if(!files.length){msg.textContent="Please choose at least one photo.";return;}
  const allowed=["image/jpeg","image/png","image/gif","image/webp"];
  const invalid=files.find(f=>!allowed.includes(f.type));
  if(invalid){msg.textContent=`${invalid.name}: choose a JPG, PNG, GIF or WEBP image.`;return;}
  const tooLarge=files.find(f=>f.size>MAX_FILE_SIZE);
  if(tooLarge){msg.textContent=`${tooLarge.name}: image must be 8 MB or smaller.`;return;}

  btn.disabled=true;btn.textContent="Uploading photos…";msg.style.color="#c9b5ff";
  $("progressWrap").hidden=false;setProgress(0);
  let completed=0;
  try{
    for(let i=0;i<files.length;i++){
      const file=files[i];
      msg.textContent=`Uploading ${i+1} of ${files.length}: ${file.name}`;
      const started=await api("startUpload",{token:adminToken,fileName:file.name,mimeType:file.type,fileSize:file.size});
      let offset=0;
      while(offset<file.size){
        const end=Math.min(offset+CHUNK_SIZE,file.size);
        const base64=await blobToBase64(file.slice(offset,end));
        const result=await api("uploadChunk",{token:adminToken,uploadId:started.uploadId,offset,base64Data:base64});
        offset=end;
        const overall=((completed + offset/file.size)/files.length)*100;
        setProgress(Math.round(overall));
        if(result.complete)break;
      }
      completed++;
    }
    msg.style.color="#a8edc0";
    msg.textContent=`Successfully uploaded ${completed} ${completed===1?"photo":"photos"}!`;
    $("uploadForm").reset();$("fileLabel").textContent="Choose photos";$("selectedFiles").textContent="";
    await loadGallery();
  }catch(err){
    msg.style.color="#ffb3bc";
    msg.textContent=`Upload stopped after ${completed} of ${files.length} photos: ${err.message}`;
    await loadGallery();
  }finally{
    btn.disabled=false;btn.textContent="Upload photos";
  }
});
function setProgress(n){$("progressBar").style.width=n+"%";$("progressText").textContent=n+"%";}
function blobToBase64(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.onerror=reject;r.readAsDataURL(blob);});}
async function loadGallery(){
  const gallery=$("gallery");gallery.innerHTML='<div class="empty">Loading your moments…</div>';
  try{const r=await api("gallery");const photos=r.photos||[];$("photoCount").textContent=`${photos.length} ${photos.length===1?"photo":"photos"}`;
    if(!photos.length){gallery.innerHTML='<div class="empty">No moments yet. Check back soon ✦</div>';return;}
    gallery.innerHTML=photos.map(p=>`<article class="photo-card"><img loading="lazy" src="${escapeAttr(p.imageUrl)}" alt="${escapeAttr(p.name)}"><div class="photo-info"><span class="photo-name" title="${escapeAttr(p.name)}">${escapeHtml(p.name)}</span><a class="চুপচাপ Download" href="${escapeAttr(p.downloadUrl)}" target="_blank" rel="noopener">Download ↓</a></div></article>`).join("");
  }catch(err){$("photoCount").textContent="Could not load photos";gallery.innerHTML=`<div class="empty">${escapeHtml(err.message)}</div>`;}
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function escapeAttr(s){return escapeHtml(s);}
loadGallery();
