"use strict";

const storageKey="kiyomi-gummy-content-draft-v2";
const previousStorageKey="kiyomi-gummy-content-draft-v1";
const editor=document.querySelector("#editor");
const fields=document.querySelector("#fields");
const sectionNav=document.querySelector("#sections");
const status=document.querySelector("#status");
const actionIds=["save","preview","download","reset"];
let source;
let draft;
let current=0;
let draftRevision=0;
let canPublish=false;
let publishPending=false;
const publishButton=document.querySelector("#publish");

const {readContent,applyContent,schemas,readField,invalid,getVideoId,validateContent,element}=window.GummyContent;
function renderDocument(data){
 return applyContent(source.cloneNode(true),data);
}

function addField(parent,model,definition){
 const label=element(document,"label");
 label.className="field";
 const input=element(document,definition.type==="textarea"?"textarea":"input");
 const fieldValue=readField(model,definition);
 if(definition.type==="checkbox"){
  input.type="checkbox";
  input.checked=fieldValue;
 }else{
  input.value=fieldValue;
  input.required=!!definition.required;
 }
 label.append(element(document,"span",definition.label),input);
 input.addEventListener("input",()=>{
  model[definition.key]=definition.type==="checkbox"?input.checked:input.value;
  input.setCustomValidity(invalid(definition,readField(model,definition)));
  status.textContent="Ada perubahan yang belum disimpan.";
  editor.dataset.dirty="true";
 });
 parent.append(label);
 return input;
}

function action(label,handler,disabled=false){
 const button=element(document,"button",label);
 button.type="button";
 button.disabled=disabled;
 button.addEventListener("click",handler);
 return button;
}

function markDirty(){
 editor.dataset.dirty="true";
 status.textContent="Ada perubahan yang belum disimpan.";
}

function renderEditor(openIndex=-1){
 fields.replaceChildren();
 const schema=schemas[current];
 const section=draft[schema.key];
 const panel=element(document,"section");
 panel.className="editor-panel";
 panel.append(element(document,"h2",schema.label));
 schema.fields.forEach(definition=>addField(panel,section,definition));
 if(schema.items){
  const collection=element(document,"div");
  collection.className="collection";
  if(schema.collection)collection.append(element(document,"h3",schema.collection));
  section.entries.forEach((item,index)=>{
   const row=element(document,"details");
   row.className="editor-item";
   row.open=schema.fixed||index===openIndex;
   const summary=element(document,"summary",item.name||"Item "+(index+1));
   row.append(summary);
   for(const definition of schema.items){
    const input=addField(row,item,definition);
    if(definition.key==="name")input.addEventListener("input",()=>summary.textContent=input.value||"Item "+(index+1));
   }
   if(!schema.fixed){
    const controls=element(document,"div");
    controls.className="item-actions";
    function move(offset){
     const next=index+offset;
     [section.entries[index],section.entries[next]]=[section.entries[next],section.entries[index]];
     markDirty();
     renderEditor(next);
    }
    controls.append(action("Naikkan",()=>move(-1),index===0),action("Turunkan",()=>move(1),index===section.entries.length-1),action("Hapus",()=>{
     if(!window.confirm("Hapus item ini dari draf?"))return;
     section.entries.splice(index,1);
     markDirty();
     renderEditor();
    }));
    row.append(controls);
   }
   collection.append(row);
  });
  if(!schema.fixed)collection.append(action("Tambah item",()=>{
   section.entries.push({});
   markDirty();
   renderEditor(section.entries.length-1);
   fields.querySelector(".editor-item[open] input")?.focus();
  }));
  panel.append(collection);
 }
 fields.append(panel);
 [...sectionNav.children].forEach((button,index)=>button.setAttribute("aria-current",String(index===current)));
}

function cleanedDraft(){
 const data=structuredClone(draft);
 for(const [index,schema] of schemas.entries()){
  const section=data[schema.key];
  const checkFields=(model,definitions)=>definitions.find(definition=>{
   let value=readField(model,definition);
   if(invalid(definition,value))return true;
   if(definition.type==="youtube")value=getVideoId(value);
   model[definition.key]=value;
   return false;
  });
  const invalidField=checkFields(section,schema.fields);
  const badRow=schema.items?section.entries.findIndex(item=>checkFields(item,schema.items)):-1;
  if(invalidField||badRow>=0){
   current=index;
   renderEditor(badRow);
   status.textContent="Periksa kolom wajib dan tautan di bagian "+schema.label+".";
   return null;
  }
 }
 try{return validateContent(data)}
 catch(error){status.textContent=error.message;return null}
}

function pageText(doc){
 return "<!doctype html>\n"+doc.documentElement.outerHTML+"\n";
}

function handle(id,handler){
 document.querySelector("#"+id).addEventListener("click",()=>{
  if(publishPending)return;
  const clean=cleanedDraft();
  if(clean)handler(clean);
 });
}

handle("save",clean=>{
 try{
  localStorage.setItem(storageKey,JSON.stringify({revision:draftRevision,content:clean}));
  localStorage.removeItem(previousStorageKey);
  draft=clean;
  editor.dataset.dirty="false";
  status.textContent="Draf tersimpan di browser ini.";
 }catch{status.textContent="Draf gagal disimpan. Kamu masih bisa mengunduh hasil edit."}
});
handle("preview",clean=>{
 const doc=renderDocument(clean);
 doc.documentElement.setAttribute("data-content-preview","");
 const base=element(doc,"base");
 base.href=new URL("./",location.href).href;
 doc.head.prepend(base);
 document.querySelector("#preview-frame").srcdoc=pageText(doc);
 document.querySelector("#preview-section").hidden=false;
 document.querySelector("#preview-title").focus();
});
handle("download",clean=>{
 const file=new Blob([pageText(renderDocument(clean))],{type:"text/html;charset=utf-8"});
 const link=element(document,"a");
 const address=URL.createObjectURL(file);
 link.href=address;
 link.download="index.html";
 link.click();
 setTimeout(()=>URL.revokeObjectURL(address),1000);
 status.textContent="Ekspor siap. Unggah index.html ke folder dist untuk menerbitkannya.";
});

async function loadPublished(){
 try{
  const response=await fetch("./api/site-content",{cache:"no-store",signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw Error("Penyimpanan online sedang tidak tersedia.");
  const data=await response.json();
  return {revision:data.revision,content:data.content?validateContent(data.content):readContent(source),configured:data.configured};
 }catch{
  return {revision:0,content:readContent(source),configured:false};
 }
}

function setPublishAvailability(configured){
 canPublish=configured;
 publishButton.disabled=!configured;
}

handle("publish",async clean=>{
 if(!canPublish||!window.confirm("Terbitkan perubahan ini untuk semua pengunjung situs?"))return;
 publishPending=true;
 publishButton.disabled=true;
 fields.inert=sectionNav.inert=true;
 status.textContent="Menerbitkan perubahan…";
 try{
  const response=await fetch("./api/site-content",{
   method:"POST",
   headers:{"Content-Type":"application/json"},
   body:JSON.stringify({revision:draftRevision,content:clean}),
   signal:AbortSignal.timeout(8000)
  });
  if(response.status===401)throw Error("Muat ulang dashboard dan masuk lagi.");
  const result=await response.json();
  if(!response.ok)throw Error(result.error||"Perubahan belum terbit.");
  draftRevision=result.revision;
  draft=clean;
  editor.dataset.dirty="false";
  try{
   localStorage.removeItem(storageKey);
   localStorage.removeItem(previousStorageKey);
  }catch{}
  status.textContent="Perubahan terbit ke situs. Revisi "+draftRevision+".";
 }catch(error){
  status.textContent=error.name==="TimeoutError"?"Waktu tunggu habis. Periksa versi terbit sebelum mencoba lagi.":error.message;
 }finally{
  publishPending=false;
  fields.inert=sectionNav.inert=false;
  publishButton.disabled=!canPublish;
 }
});

document.querySelector("#reset").addEventListener("click",async()=>{
 if(publishPending||!window.confirm("Ganti draf di browser ini dengan konten terbit?"))return;
 const currentContent=await loadPublished();
 if(canPublish&&!currentContent.configured){
  status.textContent="Versi terbit tidak dapat dimuat. Draf tetap tersedia.";
  return;
 }
 try{localStorage.removeItem(storageKey);localStorage.removeItem(previousStorageKey)}catch{}
 draft=currentContent.content;
 draftRevision=currentContent.revision;
 setPublishAvailability(currentContent.configured);
 editor.dataset.dirty="false";
 renderEditor();
 status.textContent=canPublish?"Versi terbit dimuat kembali.":"Konten bawaan dimuat. Penyimpanan online belum tersedia.";
});
editor.addEventListener("submit",event=>event.preventDefault());
window.addEventListener("beforeunload",event=>{
 if(editor.dataset.dirty==="true"){event.preventDefault();event.returnValue=""}
});
async function start(){
 try{
  const response=await fetch("./",{cache:"no-cache"});
  if(!response.ok)throw Error("Konten tidak tersedia");
  source=new DOMParser().parseFromString(await response.text(),"text/html");
  const published=await loadPublished();
  draft=published.content;
  draftRevision=published.revision;
  setPublishAvailability(published.configured);
  let loadedDraft=false;
  try{
   const saved=localStorage.getItem(storageKey);
   const previous=localStorage.getItem(previousStorageKey);
   if(saved){
    const record=JSON.parse(saved);
    if(Number.isSafeInteger(record.revision)&&record.revision>=0){
     draft=validateContent(record.content);
     draftRevision=record.revision;
     loadedDraft=true;
    }
   }else if(previous){
    draft=validateContent(JSON.parse(previous));
    draftRevision=0;
    loadedDraft=true;
   }
  }catch{}
  for(const [index,schema] of schemas.entries()){
   sectionNav.append(action(schema.label,()=>{current=index;renderEditor()}));
  }
  renderEditor();
  for(const id of actionIds)document.querySelector("#"+id).disabled=false;
  status.textContent=loadedDraft?"Draf dari browser ini dimuat.":"Konten terbit dimuat.";
  if(!canPublish)status.textContent+=" Penyimpanan online belum tersedia. Kamu masih bisa menyimpan draf atau mengekspor HTML.";
  else if(loadedDraft&&draftRevision!==published.revision)status.textContent+=" Ada versi terbit yang lebih baru. Cadangkan draf sebelum memuatnya.";
 }catch{status.textContent="Konten tidak dapat dimuat. Muat ulang dashboard untuk mencoba lagi."}
}
start();
