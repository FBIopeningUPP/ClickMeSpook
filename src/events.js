const PALE_LINES = [
  "Someone else clicked before you.",
  "It keeps the quiet ones.",
  "Look behind the shop.",
  "You're lighter than the last one.",
  "Don't count the seconds.",
  "That wasn't a soul.",
];

function spawnWisp() {
  const actId = ACTS[Math.max(0, currentAct)].id;
  const isPale = actId >= 2 && Math.random() < 0.25;

  const wisp = document.createElement("button");
  wisp.className = isPale ? "wisp pale" : "wisp";
  wisp.setAttribute("aria-label", "Catch the wisp");

  const fromLeft = Math.random() < 0.5;
  const startX = fromLeft ? 4 : 92;
  const endX = fromLeft ? 92 : 4;
  const y = 16 + Math.random() * 68;

  wisp.style.left = startX + "vw";
  wisp.style.top = y + "vh";
  document.body.appendChild(wisp);

  let caught = false;
  const life = isPale ? 5000 : 6500;

  requestAnimationFrame(() => {
    wisp.style.left = endX + "vw";
    wisp.style.top = (y + (Math.random() * 14 - 7)) + "vh";
  });

  const timer = setTimeout(() => {
    if (!caught) {
      wisp.classList.add("fade");
      setTimeout(() => wisp.remove(), 500);
    }
  }, life);

  wisp.addEventListener("click", (event) => {
    if (caught) return;
    caught = true;
    clearTimeout(timer);

    let bonus = Math.max(40, Math.floor(state.perSecond * 6 + state.clickPower * 8));
    if (isPale) {
      bonus *= 2;
      holdWhisper = true;
      whisperEl.textContent = PALE_LINES[Math.floor(Math.random() * PALE_LINES.length)];
    }

    state.souls += bonus;
    state.totalSouls += bonus;
    showGain(event, bonus, "+" + fmt(bonus) + "!");
    playWisp(isPale);
    wisp.remove();
    render();
  });
}

function scheduleWisp() {
  const delay = 22000 + Math.random() * 20000;
  setTimeout(() => {
    if (state.totalSouls >= 50) spawnWisp();
    scheduleWisp();
  }, delay);
}

let staring = false;
let stareTimer = null;
let stareBeatTimer = null;

function endStare(caught) {
  if (!staring) return;
  staring = false;
  clearTimeout(stareTimer);
  clearInterval(stareBeatTimer);
  stareTimer = null;
  stareBeatTimer = null;
  document.body.classList.remove("staring");

  holdWhisper = true;
  if (caught) {
    const loss = Math.min(Math.floor(state.souls * 0.1), Math.max(40, Math.floor(state.perSecond * 5)));
    state.souls = Math.max(0, state.souls - loss);
    whisperEl.textContent = loss > 0 ? "I saw you. -" + fmt(loss) : "I saw you.";
    playBite();
  } else {
    const bonus = Math.max(120, Math.floor(state.perSecond * 10 + state.clickPower * 12));
    state.souls += bonus;
    state.totalSouls += bonus;
    whisperEl.textContent = "Good. It passed. +" + fmt(bonus);
    playWisp(true);
  }
  render();
}

function startStare() {
  if (staring || bitten) return;
  staring = true;
  document.body.classList.add("staring");
  holdWhisper = true;
  whisperEl.textContent = "Dont click";

  playStareBeat();
  stareBeatTimer = setInterval(playStareBeat, 900);
  stareTimer = setTimeout(() => endStare(false), 3500);
}

document.addEventListener("click", (event) => {
  if (!staring) return;
  if (event.target.id === "mute") return;
  endStare(true);
}, true);

function scheduleStare() {
  const delay = 40000 + Math.random() * 25000;
  setTimeout(() => {
    if (state.totalSouls >= 300) startStare();
    scheduleStare();
  }, delay);
}
