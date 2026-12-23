"use strict";
function trackEvent(name,params={}){
 if(typeof window.gtag==="function")window.gtag("event",name,params);
}
function startAlbum(){
const motion=matchMedia("(prefers-reduced-motion: reduce)");
for(const carousel of document.querySelectorAll("[data-carousel]")){
 const track=carousel.querySelector(".carousel-track");
 const previous=carousel.querySelector('[data-direction="prev"]');
 const next=carousel.querySelector('[data-direction="next"]');
 function move(direction){
  const first=track.firstElementChild;
  if(!first?.nextElementSibling)return;
  const step=first.nextElementSibling.offsetLeft-first.offsetLeft;
  track.scrollBy({left:direction*step,behavior:motion.matches?"instant":"smooth"});
 }
 function updateControls(){
  previous.disabled=track.scrollLeft<2;
  next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-2;
 }
 previous.onclick=()=>move(-1);
 next.onclick=()=>move(1);
 track.addEventListener("keydown",event=>{
  if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
  event.preventDefault();
  move(event.key==="ArrowRight"?1:-1);
 });
 track.addEventListener("scroll",updateControls,{passive:true});
 new ResizeObserver(updateControls).observe(track);
 updateControls();
 if(track.classList.contains("journey-track")){
  let drag=null;
  track.addEventListener("pointerdown",event=>{
   if(!event.isPrimary||(event.pointerType==="mouse"&&event.button!==0))return;
   drag={id:event.pointerId,type:event.pointerType,x:event.clientX,y:event.clientY,scrollLeft:track.scrollLeft,active:false};
  });
  track.addEventListener("pointermove",event=>{
   if(drag?.id!==event.pointerId||drag.type==="touch")return;
   const dx=event.clientX-drag.x;
   const dy=event.clientY-drag.y;
   if(!drag.active){
    if(Math.abs(dx)<6||Math.abs(dx)<=Math.abs(dy))return;
    drag.active=true;
    track.dataset.dragging="true";
    track.setPointerCapture?.(event.pointerId);
   }
   track.scrollLeft=drag.scrollLeft-dx;
  });
  function endDrag(event){
   if(drag?.id!==event.pointerId)return;
   const state=drag;
   drag=null;
   delete track.dataset.dragging;
   if(state.type==="touch"&&event.type==="pointerup"){
    const dx=event.clientX-state.x;
    const dy=event.clientY-state.y;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2&&Math.abs(track.scrollLeft-state.scrollLeft)<4){
     move(dx<0?1:-1);
    }
   }
  }
  track.addEventListener("pointerup",endDrag);
  track.addEventListener("pointercancel",endDrag);
 }
}

const viewer=document.querySelector("#viewer");
const large=document.querySelector("#large");
const caption=document.querySelector("#caption");
document.addEventListener("click",event=>{
 const photo=event.target.closest(".carousel-track [data-image], .bio-gallery [data-image]");
 if(!photo)return;
 const text=photo.querySelector("img").alt;
 large.closest(".viewer-image").classList.toggle("is-storyboard",photo.hasAttribute("data-storyboard"));
 large.src=photo.dataset.image;
 large.alt=text;
 caption.textContent=text;
 const section=photo.closest("section")?.id||"gallery";
 trackEvent("view_photo",{gallery_section:section,photo_title:text});
 viewer.showModal();
});

const stack=document.querySelector("#stack");
const sheets=[...stack.querySelectorAll(".sheet")];
const position=document.querySelector("#letter-position");
const letterControls=document.querySelector(".letter-controls");
const openLetters=document.querySelector("#unlock-letters");
let active=0;
let moving=false;
function placeSheets(){
 sheets.forEach((sheet,index)=>{
  const distance=(index-active+sheets.length)%sheets.length;
  const layer=Math.min(distance,3);
  sheet.dataset.layer=layer;
  sheet.inert=layer!==0;
  sheet.setAttribute("aria-hidden",String(layer!==0));
 });
 letterControls.hidden=active===0;
 position.value=active===0?"Sampul":`${active} dari ${sheets.length-1}`;
}
async function turnLetter(direction){
 if(sheets.length<2||moving||(active===0&&direction<0))return;
 moving=true;
 const outgoing=sheets[active];
 const nextIndex=(active+direction+sheets.length)%sheets.length;
 const incoming=sheets[nextIndex];
 if(outgoing.contains(document.activeElement)||nextIndex===0)stack.focus();
 if(motion.matches){
  active=nextIndex;
  placeSheets();
  incoming.scrollTop=0;
  moving=false;
  return;
 }
 const backTransform=incoming.dataset.layer==="1"?getComputedStyle(incoming).transform:"translate(-.75rem, 1rem) rotate(-3deg) scale(.96)";
 const exit=outgoing.animate([{transform:"none",opacity:1},{transform:`translateX(${direction*-20}%) rotate(${direction*-8}deg)`,opacity:0}],{duration:190,easing:"ease-in",fill:"forwards"});
 await exit.finished;
 active=nextIndex;
 placeSheets();
 incoming.scrollTop=0;
 exit.cancel();
 await incoming.animate([{transform:backTransform,opacity:.7},{transform:"none",opacity:1}],{duration:285,easing:"ease-out"}).finished;
 moving=false;
}
const coverSheet=sheets[0];
async function openEnvelope(){
 if(moving||active!==0)return;
 trackEvent("open_letter_stack");
 if(!motion.matches&&coverSheet){
  moving=true;
  coverSheet.classList.add("is-opening");
  await new Promise(resolve=>setTimeout(resolve,430));
  moving=false;
  await turnLetter(1);
  coverSheet.classList.remove("is-opening");
  return;
 }
 turnLetter(1);
}
openLetters.onclick=event=>{
 event.stopPropagation();
 openEnvelope();
};
coverSheet?.addEventListener("click",()=>{
 if(active===0)openEnvelope();
});
document.querySelector("#letter-prev").onclick=()=>{
 const nextIndex=(active-1+sheets.length)%sheets.length;
 trackEvent("view_letter",{direction:"prev",letter_index:nextIndex,letter_title:sheets[nextIndex]?.querySelector("h3")?.textContent||""});
 turnLetter(-1);
};
document.querySelector("#letter-next").onclick=()=>{
 const nextIndex=(active+1)%sheets.length;
 trackEvent("view_letter",{direction:"next",letter_index:nextIndex,letter_title:sheets[nextIndex]?.querySelector("h3")?.textContent||""});
 turnLetter(1);
};
stack.addEventListener("keydown",event=>{
 if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
 event.preventDefault();
 turnLetter(event.key==="ArrowRight"?1:-1);
});
let gesture;
stack.addEventListener("pointerdown",event=>{
 if(event.pointerType==="touch"&&event.isPrimary&&!event.target.closest("a"))gesture={id:event.pointerId,x:event.clientX,y:event.clientY};
});
stack.addEventListener("pointercancel",()=>{gesture=null});
stack.addEventListener("pointerup",event=>{
 if(gesture?.id!==event.pointerId)return;
 const dx=event.clientX-gesture.x;
 const dy=event.clientY-gesture.y;
 gesture=null;
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)turnLetter(dx<0?1:-1);
});
const profiles=JSON.parse(document.querySelector("#profiles-data").textContent);
const profileList=document.querySelector("#profiles");

function makeAvatar(profile){
 const avatar=document.createElement("span");
 avatar.className="profile-avatar";
 avatar.setAttribute("aria-hidden","true");
 const initials=profile.name.trim().split(/\s+/u).slice(0,2).map(word=>Array.from(word)[0]).join("").toUpperCase();
 if(profile.photo){
  const image=document.createElement("img");
  image.alt="";
  image.loading="lazy";
  image.src=profile.photo;
  image.addEventListener("error",()=>{avatar.textContent=initials},{once:true});
  avatar.append(image);
 }else{
  avatar.textContent=initials;
 }
 return avatar;
}

const loveContributors=new Set(["Aditya","Asep","Iori","Rina","Sora","Sore","Stan","Teatanic"]);

for(const profile of profiles){
 const item=document.createElement("figure");
 item.className="profile";
 if(loveContributors.has(profile.name)){
  item.classList.add("profile--love");
  const hearts=document.createElement("span");
  hearts.className="profile-hearts";
  hearts.setAttribute("aria-hidden","true");
  for(const emote of ["💕","💖","💗","💘"]){
   const heart=document.createElement("span");
   heart.className="profile-heart";
   heart.textContent=emote;
   hearts.append(heart);
  }
  item.append(hearts);
 }
 const name=document.createElement("figcaption");
 name.className="profile-name";
 name.textContent=profile.name;
 item.append(makeAvatar(profile),name);
 profileList.append(item);
}

const coverDialog=document.querySelector("#cover-video");
const coverTitle=document.querySelector("#cover-title");
const coverPlayer=document.querySelector("#cover-player");
const coverYouTube=document.querySelector("#cover-youtube");
for(const button of document.querySelectorAll("[data-video]")){
 button.addEventListener("click",()=>{
  const id=button.dataset.video;
  const title=button.querySelector("span").textContent;
  coverTitle.textContent=title;
  coverYouTube.href="https://www.youtube.com/watch?v="+id;
  trackEvent("play_cover_video",{video_id:id,video_title:title});
  coverDialog.showModal();
  const frame=document.createElement("iframe");
  frame.title=title;
  frame.referrerPolicy="strict-origin-when-cross-origin";
  frame.allow="encrypted-media; picture-in-picture; fullscreen";
  frame.allowFullscreen=true;
  frame.src="https://www.youtube-nocookie.com/embed/"+id;
  coverPlayer.replaceChildren(frame);
 });
}
coverDialog.addEventListener("close",()=>{
 if(!coverDialog.open)coverPlayer.replaceChildren();
});

const videotronVideo=document.querySelector("#videotron-video");
const videotronMute=document.querySelector("#videotron-mute");
if(videotronVideo&&videotronMute){
 videotronMute.addEventListener("click",()=>{
  videotronVideo.muted=!videotronVideo.muted;
  const unmuted=!videotronVideo.muted;
  videotronMute.textContent=unmuted?"Mute":"Unmute";
  videotronMute.setAttribute("aria-pressed",String(unmuted));
  videotronMute.setAttribute("aria-label",unmuted?"Bisukan suara videotron":"Aktifkan suara videotron");
 });
}

document.querySelector(".skip-link").addEventListener("click",()=>{
 document.querySelector("#konten").focus({preventScroll:true});
});
const siteMenu=document.querySelector("#site-menu");
const menuSummary=siteMenu.querySelector("summary");
siteMenu.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&siteMenu.open){
  siteMenu.open=false;
  menuSummary.focus();
 }
});
siteMenu.addEventListener("focusout",event=>{
 if(event.relatedTarget&&!siteMenu.contains(event.relatedTarget))siteMenu.open=false;
});
document.addEventListener("click",event=>{
 if(siteMenu.open&&!siteMenu.contains(event.target))siteMenu.open=false;
});
for(const link of siteMenu.querySelectorAll("a")){
 link.addEventListener("click",()=>{
  siteMenu.open=false;
  trackEvent("click_nav",{target_section:link.hash||link.getAttribute("href")});
  const target=document.querySelector(link.hash);
  if(target){
   target.tabIndex=-1;
   target.focus({preventScroll:true});
  }
 });
}

const candyField=document.querySelector("#candy-field");
const candyShapes=["lollipop","wrapped","gummy","jelly","mint"];
const candyColors=["#f37a98","#a587c8","#efad64","#df7490","#79b4ad"];
function syncCandy(){
 if(motion.matches){
  candyField.replaceChildren();
  return;
 }
 if(candyField.childElementCount)return;
 for(let index=0;index<14;index++){
  const candy=document.createElement("i");
  candy.className="candy candy--"+candyShapes[index%candyShapes.length];
  candy.style.setProperty("--candy-color",candyColors[index%candyColors.length]);
  candy.style.setProperty("--left",((index*37+8)%100)+"%");
  candy.style.setProperty("--width",(17+(index*5)%13)+"px");
  candy.style.setProperty("--duration",(12+(index*7)%11)+"s");
  candy.style.setProperty("--delay",-(index*1.7)+"s");
  candy.style.setProperty("--drift",((index%2===0?1:-1)*(28+(index*13)%86))+"px");
  candy.style.setProperty("--tilt",((index*29)%100-50)+"deg");
  candyField.append(candy);
 }
}
motion.addEventListener("change",syncCandy);
syncCandy();

}
startAlbum();
