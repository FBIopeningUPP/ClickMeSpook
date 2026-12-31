const soulCountEl = document.getElementById("soul-count");
const soulRateEl = document.getElementById("soul-rate");
const pumpkinEl = document.getElementById("pumpkin");
const whisperEl = document.getElementById("whisper");
const shopListEl = document.getElementById("shop-list");
const resetEl = document.getElementById("reset");

const shopTitleEl = document.getElementById("shop-title");
const actLabelEl = document.getElementById("act-label");
const muteEl = document.getElementById("mute");
const ashBoxEl = document.getElementById("ash-box");
const ashInfoEl = document.getElementById("ash-info");
const ashBtnEl = document.getElementById("ash-btn");
const endingBtnEl = document.getElementById("ending-btn");
const endingScreenEl = document.getElementById("ending-screen");
const endingStateEl = document.getElementById("ending-stats");
const endingReplayEl = document.getElementById("ending-replay")
const heatFillEl = document.getElementById("heat-fill");
const heatTextEl = document.getElementById("heat-text");
const heatWrapEl = heatFillEl.parentElement.parentElement;
const baseTitle = document.title;

console.log("ClickMeSpook loaded");

const state = {
  souls: 0,
  totalSouls: 0,
  owned: {},
  clickPower: 1,
  perSecond: 0,
  embers: 0,
  loops: 0,
};

const LOOP_LINES = [
  "back again? you sell like ash",
  "it remmebers the fire",
  "burning it wont make it leave",
];

const shopButtons = {};
const shopRows = {};
const modeButtons = document.querySelectorAll(".mode-btn");
let buyMode = 1;

function ownedCount(up) {
  return state.owned[up.id] || 0;
}

function fmt(n) {
  const num = Math.floor(n);
  if (num < 1000) return String(num);
  if (num < 1e6) return (num / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
  if (num < 1e9) return (num / 1e6).toFixed(1).replace(/\.0$/, "") + "m";
  return (num / 1e9).toFixed(2).replace(/\.?0+$/, "") + "b";
}

const SAVE_KEY = "clickmespook-save";

let resetting = false;

function save() {
    if (resetting) return;
    const data = {
        souls: state.souls,
        totalSouls: state.totalSouls,
        owned: state.owned,
      savedAt: Date.now(),
      embers: state.embers,
        loops: state.loops,
    };
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (err) {
        console.warn("could not save", err);
    }
}

function load() {
    let data;
    try {
        data = JSON.parse(localStorage.getItem(SAVE_KEY));
    } catch (err) {
        return 0;
    }
    if (!data) return 0;

    state.souls = data.souls || 0;
    state.totalSouls = data.totalSouls || 0;
    state.owned = data.owned || {};
    state.embers = data.embers || 0;
    state.loops = data.loops || 0;
    recalc();

  if (!data.savedAt || state.perSecond <= 0) return 0;

  const seconds = Math.min(Math.max((Date.now() - data.savedAt) / 1000, 0), 8 * 60 * 60)
  const earned = Math.floor(state.perSecond * seconds);
  state.souls += earned;
  state.totalSouls += earned;
  return earned;
}

function reset() {
    if (!confirm("Wipe everything and start over")) return;
    resetting = true;
    localStorage.removeItem(SAVE_KEY);
    location.reload();
}

function costFor(up, qty) {
    const start = ownedCount(up);
    let total = 0;
    for (let i = 0; i < qty; i++) {
        total += Math.floor(up.baseCost * Math.pow(1.15, start + i));
    }
    return total;
}

function maxAffordable(up) {
    const start = ownedCount(up);
    let qty = 0;
    let total = 0;
    while (qty < 500) {
        const next = Math.floor(up.baseCost * Math.pow(1.15, start + qty));
        if (total + next > state.souls) break;
        total += next;
        qty++;
    }
    return { qty, cost: total };
}

function getBuyPlan(up) {
    if (buyMode === "max") {
        const plan = maxAffordable(up);
        if (plan.qty === 0) return { qty: 1, cost: costFor(up, 1), canBuy: false };
        return { qty: plan.qty, cost: plan.cost, canBuy: true };
    }
    const cost = costFor(up, buyMode);
    return { qty: buyMode, cost, canBuy: state.souls >= cost };
}

function pendingEmbers() {
  if (state.totalSouls < 25000) return 0;
  return Math.floor(Math.sqrt(state.totalSouls / 25000));
}

function emberMult() {
  return 1 + state.embers * 0.2;
}

function recalc() {
    let click = 1;
    let auto = 0;
    for (const up of UPGRADES) {
        const total = up.amount * ownedCount(up);
        if (up.type === "click") {
            click += total;
        } else {
            auto += total;
        }
  }
  const mult = emberMult();
  state.clickPower = click * mult;
  state.perSecond = auto * mult;
}

function updateAshUI() {
  const gain = pendingEmbers();
  const show = state.embers > 0 || state.totalSouls >= 15000;
  ashBoxEl.hidden = !show;
  if (!show) return;

  const bonusPct = Math.round(state.embers * 20);
  ashInfoEl.textContent = "Embers: " + state.embers + " (" + bonusPct + "%)" + (gain > 0 ? " • +" + gain + " ready" : " • 25k for next")
  ashBtnEl.disabled = gain <= 0;
}

function riteOfAsh() {
  const gain = pendingEmbers();
  if (gain <= 0) return;
  if (!confirm("Burn this run for +" + gain + " Ember(s)? (+20% each forever)")) return;

  state.embers += gain;
  state.loops += 1;
  state.souls = 0;
  state.totalSouls = 0;
  state.owned = {}
  heat = 0;
  bitten = false;
  whisperStage = -1;
  currentAct = -1;
  holdWhisper = true
  whisperEl.textContent = LOOP_LINES[(state.loops - 1) % LOOP_LINES.length];

  playBite();
  recalc();
  save();
  updateHeatUI();
  render();
}

function buy(up) {
    const plan = getBuyPlan(up);
    if (!plan.canBuy) return;

    state.souls -= plan.cost;
    state.owned[up.id] = ownedCount(up) + plan.qty;
    playBuy();
    recalc();
    render();
    save();
}

function buildShop() {
    for (const up of UPGRADES) {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.className = "upgrade";
        btn.innerHTML =
            '<span class="up-top"><span class="up-name"></span><span class="up-cost"></span></span>' +
            '<span class="up-desc"></span>';
        btn.addEventListener("click", () => buy(up));

        li.appendChild(btn);
        shopListEl.appendChild(li);
        shopRows[up.id] = li;
        shopButtons[up.id] = btn;
    }

    for (const btn of modeButtons) {
        btn.addEventListener("click", () => {
            buyMode = btn.dataset.mode === "max" ? "max" : Number(btn.dataset.mode);
            for (const b of modeButtons) b.classList.toggle("active", b === btn);
            render();
        });
    }
}

let whisperStage = -1;
let holdWhisper = false;
let currentAct = -1;

function updateAct() {
  let idx = 0;
  for (let i = 0; i < ACTS.length; i++) {
    if (state.totalSouls >= ACTS[i].at) idx = i;
  }
  if (idx === currentAct) return;

  const firstRun = currentAct === -1;
  currentAct = idx;
  const act = ACTS[idx];
  document.body.dataset.act = String(act.id);
  actLabelEl.textContent = act.label;
  shopTitleEl.textContent = act.shopTitle;
  updateDrone(act.id);

  if (!firstRun) {
    actLabelEl.classList.add("act-flash");
    setTimeout(() => actLabelEl.classList.remove("act-flash"), 1400);
  }
}

function updateWhisper() {
  let stage = 0;
  for (let i = 0; i < WHISPERS.length; i++) {
    if (state.totalSouls >= WHISPERS[i].at) stage = i;
  }
  if (stage === whisperStage) return;

  whisperStage = stage;
  document.body.style.setProperty("--creep", stage / (WHISPERS.length - 1));

  if (!holdWhisper) {
    whisperEl.textContent = WHISPERS[stage].text;
  }
}

function render() {
  updateAct();
  updateWhisper();
  updateAshUI();
  endingBtnEl.hidden = state.totalSouls < 200000;
  soulCountEl.textContent = fmt(state.souls);
  soulRateEl.textContent = state.perSecond % 1 === 0 ? fmt(state.perSecond) : state.perSecond.toFixed(1);

  let shownMystery = false;
  for (const up of UPGRADES) {
    const li = shopRows[up.id];
    const btn = shopButtons[up.id];
    const owned = ownedCount(up);
    const unlocked = owned > 0 || up.baseCost <= 200 || state.totalSouls >= up.baseCost * 0.35;

    if (!unlocked) {
      if (shownMystery) {
        li.style.display = "none";
        continue;
      }
      shownMystery = true;
      li.style.display = "";
      btn.disabled = true;
      btn.classList.add("mystery");
      btn.querySelector(".up-name").textContent = "???";
      btn.querySelector(".up-cost").textContent = "";
      btn.querySelector(".up-desc").textContent = "Not yet.";
      continue;
    }

    li.style.display = "";
    btn.classList.remove("mystery");
    const plan = getBuyPlan(up);
    const costText = buyMode === "max" && plan.canBuy
      ? "x" + plan.qty + " · " + fmt(plan.cost)
      : fmt(plan.cost);
    btn.querySelector(".up-name").textContent = up.name + " (" + owned + ")";
    btn.querySelector(".up-cost").textContent = costText;
    btn.querySelector(".up-desc").textContent = up.desc;
    btn.disabled = !plan.canBuy;
  }
}


function showGain(event, amount, label) {
  const gain = document.createElement("span");
  gain.className = "gain";
  gain.textContent = label || "+" + fmt(amount);
  let x = event.clientX;
  let y = event.clientY;
  if (!x && !y) {
    const rect = pumpkinEl.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 3;
  }
  gain.style.left = x + "px";
  gain.style.top = y + "px";
  document.body.appendChild(gain);
  gain.addEventListener("animationend", () => gain.remove());
}

let blinking = false;
let blinkTimer = null;
let heat = 0;
let bitten = false;

function heatMult() {
  if (heat >= 65) return 2;
  if (heat >= 30) return 1.5;
  return 1
}

function updateHeatUI() {
  heatFillEl.style.width = heat + "%";
  const danger = heat >= 85 || bitten;
  heatWrapEl.classList.toggle("danger", danger);;
  pumpkinEl.classList.toggle("hot", !bitten && heat >= 85);

  if (bitten) {
    heatTextEl.textContent = "too fast";
  } else if (heat >= 85) {
    heatTextEl.textContent = "x2 • careful";
  } else if (heatMult() > 1) {
    heatTextEl.textContent = "x" + heatMult();
  } else {
    heatTextEl.textContent = "";
  }
}

function endBlink() {
  blinking = false;
  clearTimeout(blinkTimer);
  blinkTimer = null;
  if (!bitten) pumpkinEl.textContent = "🎃";
}

function startBlink() {
  if (blinking || bitten) return;
  blinking = true;
  pumpkinEl.textContent = "👁️";
  playBlink();
  blinkTimer = setTimeout(endBlink, 2500);
}

function scheduleBlink() {
  setTimeout(() => {
    if (state.totalSouls >= 600) startBlink();
    scheduleBlink();
  }, 25000 + Math.random() * 35000);
}

function biteBack(event) {
  if (blinking) endBlink();
  bitten = true;
  heat = 100;
  pumpkinEl.textContent = "💀";
  playBite();
  pumpkinEl.classList.add("bitten");

  const loss = Math.min(Math.floor(state.souls * 0.08), Math.max(25, Math.floor(state.perSecond * 4)));
  state.souls = Math.max(0, state.souls - loss);

  holdWhisper = true;
  whisperEl.textContent = "Slow down. It Bites";

  const gain = document.createElement("span");
  gain.className = "gain bad";
  gain.textContent = loss > 0 ? "-" + fmt(loss) : "!";
  gain.style.left = event.clientX + "px";
  gain.style.top = event.clientY + "px";
  document.body.appendChild(gain);
  gain.addEventListener("animationend", () => gain.remove());

  updateHeatUI();
  setTimeout(() => {
    bitten = false;
    heat = 0;
    pumpkinEl.textContent = "🎃";
    pumpkinEl.classList.remove("bitten");
    updateHeatUI();
  }, 2000);
}

pumpkinEl.addEventListener("click", (event) => {
  if (bitten) return;

  if (holdWhisper) {
    holdWhisper = false;
    whisperEl.textContent = WHISPERS[whisperStage].text;
  }

  const mult = heatMult();
  let amount = Math.floor(state.clickPower * mult)
  let label = mult > 1 ? "+" + fmt(amount) + " (x" + mult + ")" : null;
  if (blinking) {
    amount += Math.max(50, state.perSecond * 2);
    label = "+" + fmt(amount) + "!";
    endBlink();
  }

  state.souls += amount;
  state.totalSouls += amount;
  showGain(event, amount, label);
  ensureAudio();
  updateDrone(ACTS[Math.max(0, currentAct)].id);
  playClick(heat);

  heat = Math.min(100, heat + 8);
  if (heat >= 100) {
    biteBack(event);
  } else {
    updateHeatUI();
  }
  render();
});

setInterval(() => {
    const gain = state.perSecond / 10;
    state.souls += gain;
    state.totalSouls += gain;
  if (!bitten && heat > 0) {
    heat = Math.max(0, heat - 2.6);
    updateHeatUI();
    }
    render();
}, 100);

resetEl.addEventListener("click", reset);
ashBtnEl.addEventListener("click", riteOfAsh);

endingBtnEl.addEventListener("click", () => {
  endingStateEl.textContent = "Souls gathered: " + fmt(state.totalSouls) +
    " • Embers: " + state.embers +
    " • Loops: " + state.loops;
  endingScreenEl.hidden = false;
  playBuy();
})

endingReplayEl.addEventListener("click", () => {
  resetting = true;
  localStorage.removeItem(SAVE_KEY);
  location.reload();
})

muteEl.textContent = muted ? "Sound: Off" : "Sound: On";
muteEl.addEventListener("click", () => {
    const isMuted = toggleMute(ACTS[Math.max(0, currentAct)].id);
    muteEl.textContent = isMuted ? "Sound: Off" : "Sound: On";
});

setInterval(save, 5000);
window.addEventListener("beforeunload", save);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
  const act = ACTS[Math.max(0, currentAct)];
  document.title = document.hidden && act.id >= 2 ? act.awayTitle : baseTitle;
});

buildShop();
recalc();
const earned = load();
if (earned > 0) {
  holdWhisper = true;
  whisperEl.textContent = "While you were gone, " + fmt(earned) + " souls gathered.";
}
render();
scheduleBlink();
scheduleWisp();
scheduleStare();
scheduleCandleOut();

document.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.key === "m" || event.key === "M") {
    muteEl.click();
  } else if (event.code === "Space" && document.activeElement !== pumpkinEl) {
    event.preventDefault();
    if (staring) {
      endStare(true);
      return;
    }
    pumpkinEl.click();
  }
});
