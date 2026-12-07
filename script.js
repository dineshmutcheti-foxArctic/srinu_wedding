(() => {
  "use strict";

  // -------------------------------------------------------
  // Toast Helper
  // -------------------------------------------------------
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2400);
  }

  // -------------------------------------------------------
  // 1. Uploaded Wedding Song (0:20 to 0:35 loop)
  //    Starts ONLY after guest taps.
  // -------------------------------------------------------
  const SONG_START_SEC = 0.2;
  const SONG_END_SEC = 35;

  const weddingAudio = document.getElementById("wedding-audio");
  const musicToggleBtn = document.getElementById("music-toggle");
  const musicLabel = musicToggleBtn.querySelector(".music-label");
  let isMusicPlaying = false;

  function updateMusicUI(playing) {
    isMusicPlaying = playing;
    musicToggleBtn.classList.toggle("playing", playing);
    musicToggleBtn.setAttribute("aria-pressed", String(playing));
    musicLabel.textContent = playing ? "Music On" : "Music Off";
  }

  function startWeddingSong() {
    if (weddingAudio.currentTime < SONG_START_SEC || weddingAudio.currentTime >= SONG_END_SEC) {
      weddingAudio.currentTime = SONG_START_SEC;
    }
    weddingAudio
      .play()
      .then(() => {
        updateMusicUI(true);
      })
      .catch(() => {
        updateMusicUI(false);
      });
  }

  function pauseWeddingSong() {
    weddingAudio.pause();
    updateMusicUI(false);
  }

  weddingAudio.addEventListener("timeupdate", () => {
    if (isMusicPlaying && weddingAudio.currentTime >= SONG_END_SEC) {
      weddingAudio.currentTime = SONG_START_SEC;
    }
  });

  musicToggleBtn.addEventListener("click", () => {
    if (isMusicPlaying) {
      pauseWeddingSong();
    } else {
      startWeddingSong();
    }
  });

  // -------------------------------------------------------
  // 2. Temple Bell Chime (Web Audio API) & Petal Shower
  // -------------------------------------------------------
  let bellCtx = null;

  function playBellChime() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!bellCtx) {
      bellCtx = new AudioCtx();
    }
    if (bellCtx.state === "suspended") {
      bellCtx.resume();
    }

    const now = bellCtx.currentTime;
    const partials = [784, 1568, 2349];
    partials.forEach((freq, idx) => {
      const osc = bellCtx.createOscillator();
      const gain = bellCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.12 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4 - idx * 0.2);
      osc.connect(gain);
      gain.connect(bellCtx.destination);
      osc.start(now);
      osc.stop(now + 1.45);
    });
  }

  // Petal Shower Canvas
  const petalCanvas = document.getElementById("petal-canvas");
  const pCtx = petalCanvas.getContext("2d");
  const petals = [];
  let petalAnimId = null;

  function resizePetalCanvas() {
    petalCanvas.width = window.innerWidth;
    petalCanvas.height = window.innerHeight;
  }
  resizePetalCanvas();
  window.addEventListener("resize", resizePetalCanvas);

  function spawnPetals(count = 36) {
    const colors = ["#e58b1f", "#f6dc8c", "#d94e67", "#c8963e", "#f7a1b0"];
    for (let i = 0; i < count; i += 1) {
      petals.push({
        x: Math.random() * petalCanvas.width,
        y: -20 - Math.random() * 80,
        size: 6 + Math.random() * 7,
        speedY: 1.8 + Math.random() * 2.4,
        speedX: -1 + Math.random() * 2,
        angle: Math.random() * Math.PI * 2,
        spin: -0.05 + Math.random() * 0.1,
        color: colors[i % colors.length]
      });
    }
    if (!petalAnimId) {
      animatePetals();
    }
  }

  function animatePetals() {
    pCtx.clearRect(0, 0, petalCanvas.width, petalCanvas.height);
    for (let i = petals.length - 1; i >= 0; i -= 1) {
      const p = petals[i];
      p.y += p.speedY;
      p.x += p.speedX + Math.sin(p.y * 0.02) * 0.6;
      p.angle += p.spin;

      pCtx.save();
      pCtx.translate(p.x, p.y);
      pCtx.rotate(p.angle);
      pCtx.fillStyle = p.color;
      pCtx.beginPath();
      pCtx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.restore();

      if (p.y > petalCanvas.height + 30) {
        petals.splice(i, 1);
      }
    }

    if (petals.length > 0) {
      petalAnimId = window.requestAnimationFrame(animatePetals);
    } else {
      petalAnimId = null;
      pCtx.clearRect(0, 0, petalCanvas.width, petalCanvas.height);
    }
  }

  // -------------------------------------------------------
  // 3. Opening Screen, Bells & Diyas
  // -------------------------------------------------------
  const openingScreen = document.getElementById("opening-screen");
  const openInviteBtn = document.getElementById("open-invite-btn");
  document.body.classList.add("locked");

  document.querySelectorAll(".bell-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.classList.remove("ringing");
      void btn.offsetWidth;
      btn.classList.add("ringing");
      playBellChime();
    });
  });

  document.querySelectorAll(".interactive-diya").forEach((diya) => {
    diya.addEventListener("click", () => {
      const isLit = diya.classList.toggle("lit");
      showToast(isLit ? "Sacred diya lit!" : "Diya dimmed");
    });
  });

  openInviteBtn.addEventListener("click", () => {
    playBellChime();
    openingScreen.classList.add("is-opening");
    document.body.classList.remove("locked");
    startWeddingSong();
    spawnPetals(40);

    window.setTimeout(() => {
      openingScreen.classList.add("is-hidden");
      if (!hasScratched && !isRevealed) {
        setupScratchCanvas();
      }
    }, 900);
  });

  const ringBellAction = document.getElementById("ring-bell-action");
  if (ringBellAction) {
    ringBellAction.addEventListener("click", () => {
      playBellChime();
      showToast("Auspicious temple bell rung!");
    });
  }

  const showerPetalsBtn = document.getElementById("shower-petals-btn");
  if (showerPetalsBtn) {
    showerPetalsBtn.addEventListener("click", () => {
      spawnPetals(45);
      showToast("Showering blessings upon Srinivas & Likhita!");
    });
  }

  // -------------------------------------------------------
  // 4. Live Countdown to Sumuhurtham (10 Dec 2026, 8:35 PM IST)
  // -------------------------------------------------------
  const targetTime = new Date("2026-12-10T20:35:00+05:30").getTime();
  const daysEl = document.getElementById("cd-days");
  const hoursEl = document.getElementById("cd-hours");
  const minutesEl = document.getElementById("cd-minutes");
  const secondsEl = document.getElementById("cd-seconds");
  const statusEl = document.getElementById("countdown-status");

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function updateCountdown() {
    const diff = targetTime - Date.now();
    if (diff <= 0) {
      daysEl.textContent = "00";
      hoursEl.textContent = "00";
      minutesEl.textContent = "00";
      secondsEl.textContent = "00";
      statusEl.textContent = "The auspicious Sumuhurtham has arrived! Shubham Bhavatu!";
      return;
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    daysEl.textContent = pad2(days);
    hoursEl.textContent = pad2(hours);
    minutesEl.textContent = pad2(minutes);
    secondsEl.textContent = pad2(seconds);
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  // -------------------------------------------------------
  // 5. Interactive Ceremony & Venue Tabs
  // -------------------------------------------------------
  const eventTabs = document.querySelectorAll(".event-tab");
  const eventPanels = document.querySelectorAll(".event-panel");

  eventTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.event;
      eventTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });

      eventPanels.forEach((panel) => {
        const match = panel.id === `panel-${target}`;
        panel.hidden = !match;
        panel.classList.toggle("active", match);
      });
    });
  });

  const copyVenueBtn = document.getElementById("copy-venue-btn");
  if (copyVenueBtn) {
    copyVenueBtn.addEventListener("click", () => {
      const address = "Tangudu Residence, Khandava Village (10 Dec 2026)";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(address).then(() => {
          showToast("Venue address copied!");
        });
      } else {
        showToast("Venue: Khandava Village");
      }
    });
  }

  // -------------------------------------------------------
  // 6. Interactive Scratch-to-Reveal Card
  // -------------------------------------------------------
  const wrapper = document.getElementById("scratch-wrapper");
  const canvas = document.getElementById("scratch-canvas");
  const resetBtn = document.getElementById("reset-scratch-btn");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  let isDrawing = false;
  let isRevealed = false;
  let hasScratched = false;
  let lastPoint = null;
  let lastWrapperWidth = 0;

  function setupScratchCanvas() {
    if (!wrapper || !canvas || !ctx) return;
    const rect = wrapper.getBoundingClientRect();
    const width = Math.max(Math.round(rect.width), 280);
    const height = Math.max(Math.round(rect.height), 170);
    lastWrapperWidth = width;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.globalCompositeOperation = "source-over";
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#d4a03e");
    grad.addColorStop(0.5, "#f3d57a");
    grad.addColorStop(1, "#b47d24");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(94, 20, 20, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, width - 20, height - 20);

    ctx.fillStyle = "#4b1212";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 17px 'Cinzel', serif";
    ctx.fillText("✨ Scratch Here ✨", width / 2, height / 2 - 12);
    ctx.font = "italic 15px 'Cormorant Garamond', serif";
    ctx.fillText("Reveal a personal wedding blessing", width / 2, height / 2 + 14);

    canvas.classList.remove("revealed");
    if (resetBtn) {
      resetBtn.hidden = true;
    }
    isRevealed = false;
    hasScratched = false;
  }

  function getPointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function scratchLine(from, to) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 34;

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  function checkRevealProgress() {
    if (isRevealed) return;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparentCount = 0;
    const stride = 32;
    let sampled = 0;

    for (let i = 3; i < pixels.length; i += stride) {
      sampled += 1;
      if (pixels[i] < 128) {
        transparentCount += 1;
      }
    }

    if (sampled > 0 && transparentCount / sampled >= 0.42) {
      isRevealed = true;
      canvas.classList.add("revealed");
      if (resetBtn) {
        resetBtn.hidden = false;
      }
      spawnPetals(28);
      playBellChime();
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (isRevealed) return;
    e.preventDefault();
    isDrawing = true;
    hasScratched = true;
    if (canvas.setPointerCapture) {
      canvas.setPointerCapture(e.pointerId);
    }
    lastPoint = getPointerPos(e);
    scratchLine(lastPoint, lastPoint);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDrawing || isRevealed) return;
    e.preventDefault();
    const current = getPointerPos(e);
    scratchLine(lastPoint || current, current);
    lastPoint = current;
  });

  function endScratch() {
    if (!isDrawing) return;
    isDrawing = false;
    lastPoint = null;
    checkRevealProgress();
  }

  canvas.addEventListener("pointerup", endScratch);
  canvas.addEventListener("pointercancel", endScratch);

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      setupScratchCanvas();
    });
  }

  window.addEventListener("resize", () => {
    if (!isRevealed && wrapper) {
      const currentWidth = Math.round(wrapper.getBoundingClientRect().width);
      if (currentWidth > 0 && currentWidth !== lastWrapperWidth) {
        setupScratchCanvas();
      }
    }
  });

  window.addEventListener("load", () => {
    if (!hasScratched && !isRevealed) {
      setupScratchCanvas();
    }
  });

  setupScratchCanvas();

  // -------------------------------------------------------
  // 7. Interactive Guest Blessings Board
  // -------------------------------------------------------
  const STORAGE_KEY = "tangudu_wedding_blessings_v1";
  const blessingForm = document.querySelector(".blessing-form");
  const guestNameInput = document.getElementById("guest-name");
  const guestWishInput = document.getElementById("guest-wish");
  const blessingsList = document.getElementById("blessings-list");

  const defaultBlessings = [
    { name: "Tangudu Brothers", wish: "Heartfelt blessings for a joyful and blessed married life!" }
  ];

  function loadBlessings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return Array.isArray(saved) && saved.length > 0 ? saved : defaultBlessings;
    } catch {
      return defaultBlessings;
    }
  }

  function renderBlessings() {
    if (!blessingsList) return;
    const items = loadBlessings();
    blessingsList.innerHTML = "";
    items.slice(0, 8).forEach((item) => {
      const li = document.createElement("li");
      li.className = "blessing-item";
      const strong = document.createElement("strong");
      strong.textContent = `${item.name}: `;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(item.wish));
      blessingsList.appendChild(li);
    });
  }

  if (blessingForm && guestNameInput && guestWishInput && blessingsList) {
    document.querySelectorAll(".quick-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        guestWishInput.value = chip.dataset.wish || "";
        guestNameInput.focus();
      });
    });

    blessingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = guestNameInput.value.trim();
      const wish = guestWishInput.value.trim();
      if (!name || !wish) return;

      const current = loadBlessings();
      current.unshift({ name, wish });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(current.slice(0, 12)));
      } catch {
        // Ignore storage quota errors
      }

      renderBlessings();
      blessingForm.reset();
      spawnPetals(22);
      showToast("Thank you for your warm blessing!");
    });

    renderBlessings();
  }
})();
