(function(){
"use strict";
const nodes=document.querySelectorAll(".country-node");
const overlay=document.getElementById("country-transition");
const title=document.getElementById("transition-title");
const flag=document.getElementById("transition-flag");
const soundBtn=document.getElementById("sound-toggle");
let audioContext=null,soundOn=false;
function tone(freq,duration,volume){
  if(!soundOn)return;
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext;
    if(!Ctx)return;
    audioContext=audioContext||new Ctx();
    if(audioContext.state==="suspended")audioContext.resume();
    const osc=audioContext.createOscillator(),gain=audioContext.createGain();
    osc.type="sine";osc.frequency.setValueAtTime(freq,audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq*1.45,audioContext.currentTime+duration);
    gain.gain.setValueAtTime(volume,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);
    osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+duration);
  }catch(e){}
}
soundBtn.addEventListener("click",()=>{soundOn=!soundOn;soundBtn.setAttribute("aria-pressed",String(soundOn));soundBtn.innerHTML=soundOn?"♫ <span>Sound on</span>":"♫ <span>Sound off</span>";if(soundOn){tone(523,.18,.035);setTimeout(()=>tone(659,.22,.03),130);}});
nodes.forEach((node,i)=>{
 node.addEventListener("mouseenter",()=>tone(420+i*28,.12,.012));
 node.addEventListener("focus",()=>tone(420+i*28,.12,.012));
 node.addEventListener("click",()=>{
  const code=node.dataset.country,country=window.PlankartaCountries.get(code);
  if(!country)return;
  window.PlankartaCountries.setSelected(code);\n  sessionStorage.setItem("plankarta_country_session", "1");
  nodes.forEach(n=>n.classList.toggle("selected",n===node));
  flag.textContent=country.flag;title.textContent="Welcome to PLANKARTA "+country.name;
  overlay.classList.add("active");overlay.setAttribute("aria-hidden","false");
  tone(392,.2,.04);setTimeout(()=>tone(523,.24,.04),170);setTimeout(()=>tone(659,.32,.035),360);
  setTimeout(()=>{window.location.href=code==="IN"?"index.html":"country-experience.html";},1650);
 });
});
const saved=window.PlankartaCountries.getSelected();
if(saved && window.location.pathname.endsWith("/country.html")) {
 // Keep the gateway visible when deliberately opened so visitors can change region.
}
})();