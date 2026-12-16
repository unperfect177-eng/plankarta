(function(){
"use strict";
const cards=Array.from(document.querySelectorAll(".country-card"));
const stage=document.getElementById("country-coverflow");
const prev=document.getElementById("country-prev");
const next=document.getElementById("country-next");
const pagination=document.getElementById("country-pagination");
const overlay=document.getElementById("country-transition");
const title=document.getElementById("transition-title");
const flag=document.getElementById("transition-flag");
const soundBtn=document.getElementById("sound-toggle");
let activeIndex=Math.max(0,cards.findIndex(card=>card.dataset.country==="IN"));
let audioContext=null,soundOn=false,dragStart=null,dragDelta=0;
function tone(freq,duration,volume){
 if(!soundOn)return;
 try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
 audioContext=audioContext||new Ctx();if(audioContext.state==="suspended")audioContext.resume();
 const osc=audioContext.createOscillator(),gain=audioContext.createGain();
 osc.type="sine";osc.frequency.setValueAtTime(freq,audioContext.currentTime);
 osc.frequency.exponentialRampToValueAtTime(freq*1.35,audioContext.currentTime+duration);
 gain.gain.setValueAtTime(volume,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);
 osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+duration);
 }catch(e){}
}
function render(){
 cards.forEach((card,index)=>{
  let offset=index-activeIndex;
  const half=cards.length/2;
  if(offset>half)offset-=cards.length;
  if(offset< -half)offset+=cards.length;
  card.style.setProperty("--offset",offset);
  const mobile=window.matchMedia("(max-width:760px)").matches;
  card.style.setProperty("--card-x",(offset*(mobile?125:190))+"px");
  card.style.setProperty("--card-rotation",(offset*(mobile?-20:-24))+"deg");
  const distance=Math.abs(offset);
  card.style.setProperty("--card-scale",String(1-Math.min(distance,3)*.105));
  card.style.setProperty("--card-opacity",String(1-Math.min(distance,3)*.19));
  card.style.setProperty("--card-brightness",String(1-Math.min(distance,3)*.13));
  card.style.setProperty("--card-z",String(20-distance*2));
  card.classList.toggle("is-active",offset===0);
  card.classList.toggle("is-hidden",Math.abs(offset)>3);
  card.setAttribute("aria-current",offset===0?"true":"false");
  card.tabIndex=offset===0?0:-1;
 });
 pagination.innerHTML="";
 cards.forEach((card,index)=>{
  const dot=document.createElement("button");dot.type="button";dot.className="coverflow-dot"+(index===activeIndex?" active":"");
  dot.setAttribute("aria-label","Show "+window.PlankartaCountries.get(card.dataset.country).name);
  dot.setAttribute("aria-current",index===activeIndex?"true":"false");
  dot.addEventListener("click",()=>goTo(index));pagination.appendChild(dot);
 });
}
function goTo(index){activeIndex=(index+cards.length)%cards.length;render();tone(440+activeIndex*22,.1,.012);}
function choose(card){
 const code=card.dataset.country,country=window.PlankartaCountries.get(code);if(!country)return;
 window.PlankartaCountries.setSelected(code);
 sessionStorage.setItem("plankarta_country_session","1");
 cards.forEach(item=>item.classList.toggle("selected",item===card));
 document.body.classList.add("is-selecting");
 flag.textContent=country.flag;title.textContent="Welcome to PLANKARTA "+country.name;
 overlay.classList.add("active");overlay.setAttribute("aria-hidden","false");
 tone(392,.2,.04);setTimeout(()=>tone(523,.24,.04),170);setTimeout(()=>tone(659,.32,.035),360);
 setTimeout(()=>{window.location.href=code==="IN"?"index.html":"country-experience.html";},1650);
}
cards.forEach((card,index)=>card.addEventListener("click",()=>{if(index!==activeIndex){goTo(index);return;}choose(card);}));
prev.addEventListener("click",()=>goTo(activeIndex-1));next.addEventListener("click",()=>goTo(activeIndex+1));
stage.addEventListener("keydown",event=>{if(event.key==="ArrowLeft"){event.preventDefault();goTo(activeIndex-1);}if(event.key==="ArrowRight"){event.preventDefault();goTo(activeIndex+1);}if(event.key==="Enter"||event.key===" "){event.preventDefault();choose(cards[activeIndex]);}});
stage.addEventListener("pointerdown",event=>{dragStart=event.clientX;dragDelta=0;stage.setPointerCapture(event.pointerId);});
stage.addEventListener("pointermove",event=>{if(dragStart!==null)dragDelta=event.clientX-dragStart;});
stage.addEventListener("pointerup",()=>{if(dragStart!==null&&Math.abs(dragDelta)>35)goTo(activeIndex+(dragDelta<0?1:-1));dragStart=null;dragDelta=0;});
stage.addEventListener("pointercancel",()=>{dragStart=null;dragDelta=0;});
soundBtn.addEventListener("click",()=>{soundOn=!soundOn;soundBtn.setAttribute("aria-pressed",String(soundOn));soundBtn.innerHTML=soundOn?"♫ <span>Sound on</span>":"♫ <span>Sound off</span>";if(soundOn){tone(523,.18,.035);setTimeout(()=>tone(659,.22,.03),130);}});
render();
window.addEventListener("resize",render,{passive:true});
})();