import Core from "https://cdn.jsdelivr.net/npm/smooothy@0.0.35/+esm";

(function () {
  "use strict";

  const cards = Array.from(document.querySelectorAll(".country-card"));
  const slides = Array.from(document.querySelectorAll(".country-slide"));
  const stage = document.getElementById("country-coverflow");
  const track = document.querySelector(".coverflow-track");
  const prev = document.getElementById("country-prev");
  const next = document.getElementById("country-next");
  const pagination = document.getElementById("country-pagination");
  const overlay = document.getElementById("country-transition");
  const title = document.getElementById("transition-title");
  const flag = document.getElementById("transition-flag");
  const soundBtn = document.getElementById("sound-toggle");

  if (!cards.length || !track || !window.PlankartaCountries) return;

  let activeIndex = Math.max(0, cards.findIndex(card => card.dataset.country === "IN"));
  let audioContext = null;
  let soundOn = false;
  let pointerStart = null;
  let dragged = false;
  let rafId = 0;
  let selecting = false;

  function tone(freq, duration, volume) {
    if (!soundOn) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioContext = audioContext || new Ctx();
      if (audioContext.state === "suspended") audioContext.resume();
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioContext.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, audioContext.currentTime + duration);
      gain.gain.setValueAtTime(volume, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.start();
      osc.stop(audioContext.currentTime + duration);
    } catch (error) {}
  }

  function renderDots() {
    pagination.innerHTML = "";
    cards.forEach((card, index) => {
      const country = window.PlankartaCountries.get(card.dataset.country);
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "coverflow-dot" + (index === activeIndex ? " active" : "");
      dot.setAttribute("aria-label", "Show " + country.name);
      dot.setAttribute("aria-current", index === activeIndex ? "true" : "false");
      dot.addEventListener("click", () => slider.goToIndex(index));
      pagination.appendChild(dot);
    });
  }

  function setActive(index, playTone) {
    activeIndex = (index + cards.length) % cards.length;
    cards.forEach((card, i) => {
      const active = i === activeIndex;
      card.classList.toggle("is-active", active);
      card.setAttribute("aria-current", active ? "true" : "false");
      card.tabIndex = active ? 0 : -1;
    });
    renderDots();
    if (playTone) tone(440 + activeIndex * 22, .1, .012);
  }

  function updateDepth() {
    if (selecting) return;
    const stageRect = stage.getBoundingClientRect();
    const center = stageRect.left + stageRect.width / 2;
    slides.forEach((slide, index) => {
      const card = cards[index];
      const rect = slide.getBoundingClientRect();
      let offset = (rect.left + rect.width / 2 - center) / Math.max(rect.width, 1);
      if (offset > cards.length / 2) offset -= cards.length;
      if (offset < -cards.length / 2) offset += cards.length;
      const distance = Math.abs(offset);
      const scale = Math.max(.76, 1 - Math.min(distance, 2.5) * .105);
      const opacity = Math.max(.16, 1 - Math.min(distance, 3) * .24);
      card.style.setProperty("--depth-rotate", (-offset * 27) + "deg");
      card.style.setProperty("--depth-scale", String(scale));
      card.style.setProperty("--depth-opacity", String(opacity));
      card.style.setProperty("--depth-brightness", String(Math.max(.58, 1 - distance * .14)));
      slide.style.zIndex = String(100 - Math.round(distance * 10));
      card.setAttribute("aria-hidden", distance > 2.1 ? "true" : "false");
    });
  }

  const slider = new Core(track, {
    infinite: true,
    snap: true,
    variableWidth: true,
    scrollInput: false,
    lerpFactor: .12,
    dragSensitivity: .005,
    snapStrength: .1,
    speedDecay: .88,
    setOffset: ({ wrapperWidth }) => wrapperWidth / 2,
    onSlideChange: current => setActive(current, true),
    onUpdate: updateDepth
  });

  function animate() {
    slider.update();
    rafId = requestAnimationFrame(animate);
  }

  setActive(activeIndex, false);
  slider.goToIndex(activeIndex);
  animate();

  prev.addEventListener("click", () => slider.goToPrev());
  next.addEventListener("click", () => slider.goToNext());

  stage.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      slider.goToPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      slider.goToNext();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(cards[activeIndex]);
    }
  });

  stage.addEventListener("pointerdown", event => {
    pointerStart = { x: event.clientX, y: event.clientY };
    dragged = false;
  }, { passive: true });

  stage.addEventListener("pointermove", event => {
    if (!pointerStart) return;
    if (Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 9) dragged = true;
  }, { passive: true });

  stage.addEventListener("pointerup", () => {
    if (dragged) setTimeout(() => { dragged = false; }, 100);
    pointerStart = null;
  }, { passive: true });

  stage.addEventListener("pointercancel", () => {
    pointerStart = null;
    dragged = false;
  }, { passive: true });

  cards.forEach(card => {
    card.addEventListener("click", event => {
      if (dragged) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const index = cards.indexOf(card);
      if (index !== activeIndex) {
        slider.goToIndex(index);
        return;
      }
      choose(card);
    });
  });

  function choose(card) {
    const code = card.dataset.country;
    const country = window.PlankartaCountries.get(code);
    if (!country || selecting) return;
    selecting = true;
    window.PlankartaCountries.setSelected(code);
    sessionStorage.setItem("plankarta_country_session", "1");
    cards.forEach(item => item.classList.toggle("selected", item === card));
    document.body.classList.add("is-selecting");
    flag.textContent = country.flag;
    title.textContent = "Welcome to PLANKARTA " + country.name;
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    tone(392, .2, .04);
    setTimeout(() => tone(523, .24, .04), 170);
    setTimeout(() => tone(659, .32, .035), 360);
    setTimeout(() => {
      window.location.href = code === "IN" ? "index.html" : "country-experience.html";
    }, 1650);
  }

  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.innerHTML = soundOn ? "♫ <span>Sound on</span>" : "♫ <span>Sound off</span>";
    if (soundOn) {
      tone(523, .18, .035);
      setTimeout(() => tone(659, .22, .03), 130);
    }
  });

  window.addEventListener("resize", updateDepth, { passive: true });
  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(rafId);
    slider.destroy();
  }, { once: true });
})();
