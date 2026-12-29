const moneyArea = document.getElementById("money");
const flowersArea = document.getElementById("flowers");
const giftBox = document.getElementById("giftBox");
const giftContainer = document.getElementById("giftContainer");
const canvas = document.getElementById("fireworksCanvas");
const ctx = canvas.getContext("2d");

let giftOpened = false;
let audioContext = null;
let masterVolume = null;
let fireworksTimer = null;
let particles = [];

/* ABBA - START AT 00:44, PLAY ONCE */
const abbaAudio = new Audio("https://files.catbox.moe/m1nvio.mp4");
abbaAudio.preload = "auto";
abbaAudio.volume = 1.0;
abbaAudio.loop = false;
abbaAudio.load();

function playAbbaSong() {
  const startAt = 44;

  const playFromStartPoint = () => {
    if (!Number.isFinite(abbaAudio.duration) || abbaAudio.duration <= startAt) {
      console.log("ABBA audio is not long enough to start at 00:44.");
      return;
    }

    const startPlayback = () => {
      const playPromise = abbaAudio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(error => {
          console.log("ABBA playback error:", error);
        });
      }
    };

    if (Math.abs(abbaAudio.currentTime - startAt) < 0.05) {
      startPlayback();
      return;
    }

    const onSeeked = () => {
      abbaAudio.removeEventListener("seeked", onSeeked);
      startPlayback();
    };

    abbaAudio.addEventListener("seeked", onSeeked, { once: true });

    try {
      abbaAudio.currentTime = startAt;
      if (Math.abs(abbaAudio.currentTime - startAt) < 0.05) {
        abbaAudio.removeEventListener("seeked", onSeeked);
        startPlayback();
      }
    } catch (error) {
      abbaAudio.removeEventListener("seeked", onSeeked);
      console.log("ABBA seek error:", error);
    }
  };

  if (abbaAudio.readyState >= 1) {
    playFromStartPoint();
  } else {
    abbaAudio.addEventListener("loadedmetadata", playFromStartPoint, { once: true });
    abbaAudio.load();
  }
}

/* CREATE 56 GIFT NOTES */
function createDollarNotes() {
  moneyArea.innerHTML = "";

  for (let i = 0; i < 56; i++) {
    const note = document.createElement("div");
    note.className = "note";

    const column = i % 8;
    const row = Math.floor(i / 8);
    const pileX = (column - 3.5) * 18 + (row % 2) * 7;
    const pileY = -185 + row * 13 + (column % 2) * 4;
    const flightX = (column - 3.5) * 39 + (row % 2) * 15;

    note.style.setProperty("--pile-x", pileX + "px");
    note.style.setProperty("--pile-y", pileY + "px");
    note.style.setProperty("--flight-x", flightX + "px");
    note.style.setProperty("--flight-rotation", ((i * 17) % 50 - 25) + "deg");
    note.style.setProperty("--rotation", ((i * 13) % 22 - 11) + "deg");
    note.style.setProperty("--delay", (i * 0.035) + "s");

    note.innerHTML = `
      <div class="dollar-border outer-border"></div>
      <div class="dollar-border inner-border"></div>
      <div class="dollar-top">
        <span>UNITED STATES STYLE</span>
        <span>2027</span>
      </div>
      <span class="dollar-value left-value">$100</span>
      <span class="dollar-value right-value">$100</span>
      <div class="dollar-center">
        <span class="dollar-symbol">$</span>
        <span class="dollar-word">DOLLARS</span>
        <span class="dollar-subtitle">SPECIAL GIFT</span>
      </div>
      <span class="dollar-corner top-left">$</span>
      <span class="dollar-corner top-right">$</span>
      <span class="dollar-corner bottom-left">$</span>
      <span class="dollar-corner bottom-right">$</span>
      <div class="dollar-bottom">
        <span>GIFT EDITION</span>
        <span>NOT LEGAL TENDER</span>
      </div>
    `;

    moneyArea.appendChild(note);
  }
}

/* CREATE 30 FLOWERS AND GOLDEN GARLANDS */
function createFlowers() {
  flowersArea.innerHTML = "";

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 650 520");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.classList.add("garland-svg");

  const paths = [
    "M0 180 Q160 20 325 170 T650 150",
    "M0 290 Q160 130 325 280 T650 260",
    "M0 390 Q160 230 325 380 T650 360"
  ];

  paths.forEach(d => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("class", "garland-line");
    svg.appendChild(path);
  });

  flowersArea.appendChild(svg);

  for (let i = 0; i < 30; i++) {
    const flower = document.createElement("span");
    flower.className = "gold-flower";
    flower.textContent = i % 2 === 0 ? "✿" : "✦";
    flower.style.left = (5 + Math.random() * 90) + "%";
    flower.style.top = (12 + Math.random() * 78) + "%";
    flower.style.animationDelay = (Math.random() * 2) + "s";
    flowersArea.appendChild(flower);
  }
}

/* SOUND EFFECTS */
async function prepareAudio() {
  if (!audioContext) {
    const AudioClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioClass) return false;

    audioContext = new AudioClass();
    masterVolume = audioContext.createGain();
    masterVolume.gain.value = 0.48;
    masterVolume.connect(audioContext.destination);
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  return true;
}

function playTone(frequency, duration, volume, type = "sine", delay = 0) {
  if (!audioContext || !masterVolume) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const start = audioContext.currentTime + delay;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.001, volume),
    start + 0.025
  );
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

  oscillator.connect(gain);
  gain.connect(masterVolume);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

function playNoise(duration, volume, filterFrequency = 1800) {
  if (!audioContext || !masterVolume) return;

  const sampleRate = audioContext.sampleRate;
  const buffer = audioContext.createBuffer(
    1,
    Math.floor(sampleRate * duration),
    sampleRate
  );

  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();

  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.value = filterFrequency;

  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    audioContext.currentTime + duration
  );

  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterVolume);

  source.start();
  source.stop(audioContext.currentTime + duration);
}

function playOpeningSound() {
  playTone(330, 0.25, 0.25, "triangle");
  playTone(440, 0.35, 0.22, "triangle", 0.12);
  playTone(660, 0.5, 0.20, "sine", 0.28);
  playNoise(0.45, 0.12, 1200);
}

function playFireworkSound() {
  playNoise(0.9, 0.24, 2200);
  playTone(110, 0.55, 0.15, "sawtooth");
  playTone(220, 0.35, 0.12, "triangle", 0.08);
}

function playCelebrationSound() {
  playNoise(1.8, 0.11, 3500);
  playTone(523, 0.4, 0.12, "sine");
  playTone(659, 0.4, 0.12, "sine", 0.15);
  playTone(784, 0.6, 0.12, "sine", 0.3);
  playTone(988, 0.7, 0.10, "sine", 0.5);
}

/* FIREWORKS */
function resizeCanvas() {
  const rect = giftContainer.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function launchFirework() {
  const rect = giftContainer.getBoundingClientRect();
  const x = Math.random() * rect.width;
  const y = 50 + Math.random() * (rect.height * 0.48);

  const colors = ["#ffd76a", "#ff9f43", "#ffffff", "#fff5e7", "#8be9fd"];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const count = 55 + Math.floor(Math.random() * 30);

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const speed = 1.2 + Math.random() * 3.8;

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 65 + Math.random() * 25,
      maxLife: 90,
      color,
      size: 1.5 + Math.random() * 2.2
    });
  }

  playFireworkSound();
}

function animateFireworks() {
  const rect = giftContainer.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);

  particles = particles.filter(p => p.life > 0);

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.025;
    p.vx *= 0.992;
    p.vy *= 0.992;
    p.life--;

    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
  requestAnimationFrame(animateFireworks);
}

function startFireworks() {
  launchFirework();

  let count = 0;
  const openingTimer = setInterval(() => {
    launchFirework();
    count++;

    if (count >= 10) {
      clearInterval(openingTimer);
    }
  }, 850);

  fireworksTimer = setInterval(() => {
    launchFirework();
  }, 2400);

  animateFireworks();
}

/* OPEN THE GIFT */
window.openGift = function() {
  if (giftOpened) return;

  giftOpened = true;

  // Open the box immediately. Do not wait for audio to initialize.
  giftContainer.classList.add("open");
  giftBox.classList.add("open");

  const tapText = document.getElementById("tapText");
  if (tapText) {
    tapText.textContent = "YOUR SPECIAL SURPRISE!";
  }

  // Start the music from 00:44, once, without looping.
  playAbbaSong();

  // Sound effects initialize separately so they cannot block the box animation.
  prepareAudio()
    .then(() => {
      playOpeningSound();
    })
    .catch(error => {
      console.log("Sound effects initialization error:", error);
    });

  // Fireworks and celebration remain scheduled even if sound initialization fails.
  setTimeout(() => {
    startFireworks();
    if (audioContext && audioContext.state === "running") {
      playCelebrationSound();
    }
  }, 650);

  setTimeout(() => {
    if (audioContext && audioContext.state === "running") {
      playCelebrationSound();
    }
  }, 3200);
};

/* KEYBOARD ACTIVATION */
giftBox.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openGift();
  }
});

/* BUILD DECORATIONS */
createDollarNotes();
createFlowers();
