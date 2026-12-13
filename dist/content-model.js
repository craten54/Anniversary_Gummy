"use strict";
(()=>{
const value=(root,selector)=>root.querySelector(selector)?.textContent.trim()??"";
const attr=(root,selector,key)=>root.querySelector(selector)?.getAttribute(key)??"";
const list=(root,selector,read)=>[...root.querySelectorAll(selector)].map(read);
const element=(doc,tag,text)=>{
 const node=doc.createElement(tag);
 if(text!==undefined)node.textContent=text;
 return node;
};
const paragraphText=text=>text.split(/\n\s*\n/).map(part=>part.trim()).filter(Boolean);
const makeParagraphs=(doc,text)=>paragraphText(text).map(part=>element(doc,"p",part));

function readContent(doc){
 return {
  general:{
   title:doc.title,
   description:attr(doc,'meta[name="description"]',"content"),
   footer:value(doc,"footer .brand"),
   back:value(doc,'footer a[href="#atas"]:not(.brand)')
  },
  hero:{
   eyebrow:value(doc,".hero .eyebrow"),
   name:doc.querySelector("#hero-title").firstChild.textContent.trim(),
   emphasis:value(doc,"#hero-title em"),
   image:attr(doc,".hero-main","src"),
   imageAlt:attr(doc,".hero-main","alt"),
   leftImage:attr(doc,".stream-frame.side-left","data-asset")||"./images/stream-left.jpg",
   leftAlt:attr(doc,".stream-frame.side-left","aria-label"),
   leftLink:attr(doc,".stream-frame.side-left","href"),
   rightImage:attr(doc,".stream-frame.side-right","data-asset")||"./images/stream-right.jpg",
   rightAlt:attr(doc,".stream-frame.side-right","aria-label"),
   rightLink:attr(doc,".stream-frame.side-right","href")
  },
  bio:{
   heading:value(doc,"#bio-title"),label:value(doc,".story-panel .eyebrow"),
   text:value(doc,".story-panel > p:not(.eyebrow)"),timelineTitle:value(doc,".story-journey-title"),
   entries:list(doc,".story-panel ol li",row=>({name:value(row,"h3"),text:value(row,"p")}))
  },
  letters:{
   heading:value(doc,"#surat h2"),cover:value(doc,".sheet-cover h3"),open:value(doc,"#unlock-letters"),
   entries:list(doc,".sheet:not(.sheet-cover)",row=>({
    name:value(row,"h3"),
    text:list(row,"p",p=>p.querySelector("a")?"":p.textContent.trim()).filter(Boolean).join("\n\n"),
    url:attr(row,"a","href"), linkText:value(row,"a")
   }))
  },
  journey:{heading:value(doc,"#galeri h2"),text:value(doc,"#galeri > p"),entries:readPhotos(doc,"#journey-slides")},
  merch:{heading:value(doc,"#merch h2"),entries:readPhotos(doc,"#merch-slides")},
  covers:{
   heading:value(doc,"#musik h2"),channel:attr(doc,"#musik > p a","href"),channelText:value(doc,"#musik > p a"),
   entries:list(doc,".cover-trigger",row=>({name:value(row,"span"),video:row.dataset.video}))
  },
  gummies:{heading:value(doc,"#credit h2"),entries:JSON.parse(value(doc,"#profiles-data"))},
  videotron:{
   heading:attr(doc,"#videotron","aria-label")||"Videotron",
   text:value(doc,".videotron-screen p")||"Video videotron akan ditambahkan di sini.",
   video:attr(doc,".videotron-screen","data-video")
  },
  socials:{
   entries:list(doc,".site-footer nav a",a=>({name:a.getAttribute("aria-label"),url:a.getAttribute("href")??""}))
  },
  menu:{
   entries:list(doc,".site-menu nav a",a=>({target:a.getAttribute("href"),name:a.textContent.trim()}))
  }
 };
}

function readPhotos(doc,selector){
 return list(doc,selector+" figure",row=>({
  name:value(row,"figcaption"),image:attr(row,"img","src"),
  alt:attr(row,"img","alt"),detail:!!row.querySelector(".merch-detail"),
  storyboard:!!row.querySelector("[data-storyboard]")
 }));
}

function setText(doc,selector,text){
 doc.querySelector(selector).textContent=text;
}

function setLink(link,url){
 const item=link.closest("li");
 if(item)item.hidden=!url;
 if(url)link.setAttribute("href",url);
 else link.removeAttribute("href");
}

function makePhoto(doc,item){
 const figure=element(doc,"figure");
 const button=element(doc,"button");
 button.type="button";
 button.className=item.detail?"photo merch-detail":"photo";
 button.dataset.image=item.image;
 if(item.storyboard){
  button.classList.add("storyboard-photo");
  button.dataset.storyboard="true";
 }
 button.setAttribute("aria-label","Perbesar "+item.name);
 const image=element(doc,"img");
 image.src=item.image;
 image.alt=item.alt||item.name;
 image.loading="lazy";
 button.append(image);
 figure.append(button,element(doc,"figcaption",item.name));
 return figure;
}

function makeCover(doc,item){
 const column=element(doc,"div");
 column.className="col";
 const card=element(doc,"article");
 card.className="cover-card";
 const trigger=element(doc,"button");
 trigger.className="cover-trigger";
 trigger.type="button";
 trigger.dataset.video=item.video;
 trigger.setAttribute("aria-haspopup","dialog");
 const image=element(doc,"img");
 image.src="https://i.ytimg.com/vi/"+item.video+"/hqdefault.jpg";
 image.width=480;
 image.height=360;
 image.loading="lazy";
 image.alt="";
 trigger.append(image,element(doc,"span",item.name));
 const link=element(doc,"a","Tonton di YouTube");
 link.href="https://www.youtube.com/watch?v="+item.video;
 link.target="_blank";
 link.rel="noopener";
 card.append(trigger,link);
 column.append(card);
 return column;
}

function getVideoId(input){
 if(/^[A-Za-z0-9_-]{11}$/.test(input))return input;
 try{
  const url=new URL(input);
  const host=url.hostname.replace(/^(www\.|m\.)/,"");
  const parts=url.pathname.split("/").filter(Boolean);
  const id=host==="youtu.be"?parts[0]:host==="youtube.com"||host==="youtube-nocookie.com"?
   url.searchParams.get("v")||(["embed","live","shorts"].includes(parts[0])?parts[1]:""):"";
  return /^[A-Za-z0-9_-]{11}$/.test(id??"")?id:"";
 }catch{return ""}
}

function makeVideotron(doc,section){
 const screen=doc.querySelector(".videotron-screen");
 screen.replaceChildren();
 screen.dataset.video=section.video;
 if(!section.video){
  screen.append(element(doc,"p",section.text));
  return;
 }
 const id=getVideoId(section.video);
 if(id){
  const frame=element(doc,"iframe");
  frame.src="https://www.youtube-nocookie.com/embed/"+id;
  frame.title=section.heading;
  frame.loading="lazy";
  frame.referrerPolicy="strict-origin-when-cross-origin";
  frame.allowFullscreen=true;
  screen.append(frame);
 }else{
  const video=element(doc,"video");
  video.src=section.video;
  video.controls=true;
  video.playsInline=true;
  video.preload="metadata";
  video.setAttribute("aria-label",section.heading);
  screen.append(video);
 }
}

function applyContent(doc,data){
 const {general,hero,bio,letters,journey,merch,covers,gummies,videotron,socials,menu}=data;
 doc.title=general.title;
 doc.querySelector('meta[name="description"]').content=general.description;
 setText(doc,"footer .brand",general.footer);
 setText(doc,'footer a[href="#atas"]:not(.brand)',general.back);
 setText(doc,".hero .eyebrow",hero.eyebrow);
 doc.querySelector("#hero-title").replaceChildren(doc.createTextNode(hero.name+" "),element(doc,"em",hero.emphasis));
 const heroImage=doc.querySelector(".hero-main");
 heroImage.src=hero.image;
 heroImage.alt=hero.imageAlt;
 for(const side of ["left","right"]){
  const link=doc.querySelector(".stream-frame.side-"+side);
  link.setAttribute("href",hero[side+"Link"]);
  link.setAttribute("aria-label",hero[side+"Alt"]);
  const image=hero[side+"Image"];
  const defaultSprite="./images/stream-"+side+".jpg";
  if(image===defaultSprite){
   link.removeAttribute("style");
   link.removeAttribute("data-asset");
  }else{
   link.style.backgroundImage="url("+JSON.stringify(image)+")";
   link.style.backgroundSize="cover";
   link.style.backgroundPosition="center";
   link.dataset.asset=image;
  }
 }
 setText(doc,"#bio-title",bio.heading);
 setText(doc,".story-panel .eyebrow",bio.label);
 setText(doc,".story-panel > p:not(.eyebrow)",bio.text);
 setText(doc,".story-journey-title",bio.timelineTitle);
 const timeline=doc.querySelector(".story-panel ol");
 timeline.replaceChildren(...bio.entries.map(item=>{
  const row=element(doc,"li");
  row.append(element(doc,"h3",item.name),element(doc,"p",item.text));
  return row;
 }));
 setText(doc,"#surat h2",letters.heading);
 setText(doc,".sheet-cover h3",letters.cover);
 setText(doc,"#unlock-letters",letters.open);
 doc.querySelector("#unlock-letters").hidden=!letters.entries.length;
 const stack=doc.querySelector("#stack");
 stack.replaceChildren(stack.querySelector(".sheet-cover"),...letters.entries.map((item,index)=>{
  const sheet=element(doc,"article");
  sheet.className="sheet";
  sheet.dataset.layer=String(Math.min(index+1,3));
  sheet.inert=true;
  sheet.setAttribute("aria-hidden","true");
  sheet.append(element(doc,"h3",item.name),...makeParagraphs(doc,item.text));
  if(item.url){
   const paragraph=element(doc,"p");
   const link=element(doc,"a",item.linkText||"Buka tautan");
   link.href=item.url;
   link.target="_blank";
   link.rel="noopener";
   paragraph.append(link);
   sheet.append(paragraph);
  }
  return sheet;
 }));
 setText(doc,"#galeri h2",journey.heading);
 setText(doc,"#galeri > p",journey.text);
 setText(doc,"#merch h2",merch.heading);
 doc.querySelector("#journey-slides").replaceChildren(...journey.entries.map(item=>makePhoto(doc,item)));
 doc.querySelector("#merch-slides").replaceChildren(...merch.entries.map(item=>makePhoto(doc,item)));
 setText(doc,"#musik h2",covers.heading);
 const channel=doc.querySelector("#musik > p a");
 channel.href=covers.channel;
 channel.textContent=covers.channelText;
 doc.querySelector(".cover-grid").replaceChildren(...covers.entries.map(item=>makeCover(doc,item)));
 setText(doc,"#credit h2",gummies.heading);
 doc.querySelector("#profiles-data").textContent=JSON.stringify(gummies.entries,null,2).replaceAll("<","\\u003c");
 doc.querySelector("#videotron").setAttribute("aria-label",videotron.heading);
 makeVideotron(doc,videotron);
 for(const link of doc.querySelectorAll(".site-footer nav a")){
  const item=socials.entries.find(entry=>entry.name===link.getAttribute("aria-label"));
  setLink(link,item?.url??"");
 }
 for(const link of doc.querySelectorAll(".site-menu nav a")){
  const item=menu.entries.find(entry=>entry.target===link.getAttribute("href"));
  if(item)link.textContent=item.name;
 }
 return doc;
}

const text=(key,label,required=false)=>({key,label,required});
const long=(key,label)=>({key,label,type:"textarea"});
const url=(key,label,required=false)=>({key,label,type:"url",required});
const check=(key,label)=>({key,label,type:"checkbox"});
const photoFields=[text("name","Judul gambar",true),url("image","URL atau path gambar",true),text("alt","Deskripsi gambar")];
const schemas=[
 {key:"general",label:"Umum",fields:[text("title","Judul tab",true),long("description","Deskripsi situs"),text("footer","Nama di footer",true),text("back","Label kembali ke atas",true)]},
 {key:"hero",label:"Header",fields:[text("eyebrow","Label perayaan"),text("name","Nama depan",true),text("emphasis","Nama yang diberi penekanan"),url("image","Gambar tengah",true),text("imageAlt","Deskripsi gambar tengah"),url("leftImage","Gambar kiri",true),text("leftAlt","Deskripsi gambar kiri"),url("leftLink","Tautan gambar kiri",true),url("rightImage","Gambar kanan",true),text("rightAlt","Deskripsi gambar kanan"),url("rightLink","Tautan gambar kanan",true)]},
 {key:"bio",label:"Biodata",fields:[text("heading","Judul bagian",true),text("label","Nama profil"),long("text","Biodata"),text("timelineTitle","Judul riwayat",true)],collection:"Tonggak perjalanan",items:[text("name","Judul tonggak",true),long("text","Cerita")]},
 {key:"letters",label:"Pesan",fields:[text("heading","Judul bagian",true),text("cover","Judul sampul",true),text("open","Label tombol buka",true)],collection:"Surat",items:[text("name","Pengirim atau judul",true),long("text","Isi surat. Pisahkan paragraf dengan baris kosong."),url("url","Tautan lampiran"),text("linkText","Label lampiran")]},
 {key:"journey",label:"Perjalanan Gummy",fields:[text("heading","Judul bagian",true),long("text","Pengantar")],collection:"Gambar perjalanan",items:[...photoFields,check("storyboard","Gunakan bingkai pertama dari lembar cuplikan 3 × 3")]},
 {key:"merch",label:"Gummy Merch",fields:[text("heading","Judul bagian",true)],collection:"Dokumentasi",items:[...photoFields,check("detail","Gunakan tampilan detail diperbesar")]},
 {key:"covers",label:"Gummy Cover",fields:[text("heading","Judul bagian",true),url("channel","Tautan kanal",true),text("channelText","Label tautan kanal",true)],collection:"Video cover",items:[text("name","Judul video",true),{key:"video",label:"URL atau ID YouTube",type:"youtube",required:true}]},
 {key:"gummies",label:"Gummies",fields:[text("heading","Judul bagian",true)],collection:"Profil",items:[text("name","Nama profil",true),url("photo","URL atau path foto profil"),url("voice","URL atau path voice note"),check("sample","Tandai sebagai audio contoh")]},
 {key:"videotron",label:"Videotron",fields:[text("heading","Label untuk pembaca layar",true),long("text","Teks saat video belum tersedia"),url("video","URL YouTube atau URL/path file video")]},
 {key:"socials",label:"Media sosial",fields:[],items:[url("url","Tautan (kosongkan untuk menyembunyikan)")],fixed:true},
 {key:"menu",label:"Menu situs",fields:[],items:[text("name","Label menu",true)],fixed:true}
];

function validUrl(input){
 try{return !/[\u0000-\u0020\\]/.test(input)&&["http:","https:"].includes(new URL(input,"https://local.invalid/").protocol)}
 catch{return false}
}

function readField(model,definition){
 const value=model[definition.key];
 if(definition.type==="checkbox")return typeof value==="boolean"?value:false;
 if(typeof value!=="string")return "";
 return value.trim();
}

function invalid(definition,value){
 if(definition.required&&!value)return "Wajib diisi.";
 if(value&&definition.type==="url"&&!validUrl(value))return "Gunakan URL HTTP/HTTPS atau path aset tanpa spasi.";
 if(value&&definition.type==="youtube"&&!getVideoId(value))return "Masukkan URL YouTube atau ID video yang valid.";
 return "";
}

const fixedItems={
 menu:{key:"target",values:["#cerita","#surat","#galeri","#merch","#musik","#credit","#videotron"]},
 socials:{key:"name",values:["YouTube","X","TikTok"]}
};

function validateContent(input){
 if(!record(input))throw new Error("Konten tidak valid.");
 const result={};
 for(const schema of schemas){
  const section=input[schema.key];
  if(!record(section))throw new Error("Bagian "+schema.label+" tidak valid.");
  const clean=cleanFields(section,schema.fields);
  if(schema.items){
   if(!Array.isArray(section.entries)||section.entries.length>150)throw new Error("Jumlah item pada "+schema.label+" tidak valid.");
   const fixed=fixedItems[schema.key];
   const names=new Set();
   clean.entries=section.entries.map(item=>{
    if(!record(item))throw new Error("Item pada "+schema.label+" tidak valid.");
    const previousJourneyLabel=typeof item.name==="string"&&item.name.match(/^(Bulan \d+) · /);
    const entry=schema.key==="journey"&&previousJourneyLabel&&typeof item.moment==="string"&&item.moment.trim()
     ?{...item,name:previousJourneyLabel[1]+": "+item.moment.trim()}:item;
    const row=cleanFields(entry,schema.items);
    if(fixed){
     const name=item[fixed.key];
     if(!fixed.values.includes(name)||names.has(name))throw new Error("Item tetap tidak valid.");
     names.add(name);
     row[fixed.key]=name;
    }
    return row;
   });
   if(fixed&&names.size!==fixed.values.length)throw new Error("Item tetap belum lengkap.");
  }
  result[schema.key]=clean;
 }
 return result;
}

function record(value){
 return !!value&&typeof value==="object"&&!Array.isArray(value);
}

function cleanFields(input,definitions){
 const result={};
 for(const definition of definitions){
  const raw=input[definition.key];
  const isCheck=definition.type==="checkbox";
  if(raw!==undefined&&typeof raw!==(isCheck?"boolean":"string"))throw new Error(definition.label+" tidak valid.");
  let value=readField(input,definition);
  const limit=definition.type==="textarea"?12000:definition.type==="url"?2048:400;
  if(typeof value==="string"&&value.length>limit)throw new Error(definition.label+" terlalu panjang.");
  const problem=invalid(definition,value);
  if(problem)throw new Error(definition.label+". "+problem);
  if(definition.type==="youtube")value=getVideoId(value);
  result[definition.key]=value;
 }
 return result;
}

const model={readContent,applyContent,schemas,readField,invalid,getVideoId,validateContent,element};
if(typeof module==="object"&&module.exports)module.exports=model;
else window.GummyContent=model;
})();
