/* The game has its own simulated sessions. Never debit the workbench wallet. */
const el = id => document.getElementById(id);
const { DATA, AudioEngine: audio } = window.SonicZK;
const price = value => {
  const n = Number(value || 0);
  return "$" + n.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2
  });
};
const keyDirections = {arrowleft:"left",a:"left",arrowright:"right",d:"right",arrowup:"up",w:"up",arrowdown:"down",s:"down"};
const steps = {walk:1,tap:2,tapping:2,service:3,amount:3,payment:3,confirm:3,auth:4,verifying:4,collect:5,taking:5,done:5,cancel:0};
const labels = {up:"↑ Forward", left:"← Left", down:"↓ Back", right:"Right →"};
const missions = [
  "Withdraw $30. Listen to the amounts before pinching.",
  "Pay $4.50 for coffee at Kopi Senja.",
  "Pay $12.85 for groceries at Segar Mart."
];

export function initPractice(stageView) {
  const shell = el("scene-shell"), action = el("mission-action"), choices = el("mission-options");
  const buttons = [...document.querySelectorAll("[data-mission]")];
  const completed = new Set();
  let index = 0, phase = "", direction = "left", distance = 4, lane = 0;
  let goal = "";
  const scenario = () => DATA.SCENARIOS[index];
  const menu = () => ["service","amount","payment"].includes(phase);
  const busy = () => ["tapping","confirm","verifying","taking"].includes(phase);
  const selected = () => DATA.optionsFor(phase).find(o=>o.dir === direction);
  function route() {
    if (lane) return "The tactile path is one step to your " + (lane > 0 ? "left." : "right.");
    return "You are on the tactile path. Move forward " + distance +
      (distance === 1 ? " step" : " steps") + " to the terminal.";
  }
  function read() {
    const instructions = el("mission-hint").textContent;
    audio.guide(goal + " " + instructions + " " + action.textContent);
  }
  function hint(message) {
    el("mission-hint").textContent = message;
    audio.guide(message);
  }
  function draw(message) {
    const hadFocus = choices.contains(document.activeElement);
    const options = menu() ? DATA.optionsFor(phase) : [];
    const sc = scenario();
    const bill = sc.payment ? sc.place + ". Total " + price(sc.amount) + "." : "";
    const status = {
      walk:[route(), lane ? "Find the path" : "Step forward"],
      tap:["You are within reach. Press Space to tap your phone.", "Tap phone"],
      tapping:["Moving the phone toward the NFC pad.", "Reading NFC…"],
      service:["Left to withdraw cash, center to check your balance, right to pay or transfer. Choose a direction and press Space.", "Confirm service"],
      amount:["Left for $10, center for $30, right for $50. Choose a direction and press Space.", "Pinch to select"],
      payment:[bill + " Choose left to cancel or right to pay, then press Space.", "Confirm choice"],
      confirm:["Selection received.", "Confirming…"],
      auth:[(bill || "Withdraw $30.") + " Press Space to touch the phone sensor.", "Verify fingerprint"],
      verifying:["Checking on your phone. Wait for authorization.", "Verifying…"],
      collect:["Withdrawal approved. Press Space to collect the cash.", "Collect cash"],
      taking:["Reaching for the cash dispenser.", "Collecting cash…"],
      done:[(index ? "Payment of " + price(sc.amount) + " approved." : "You collected $30.") +
        " " + completed.size + " of 3 missions complete.", completed.size === 3 ? "Play again" : "Next mission"],
      cancel:["Transaction canceled. Your practice balance is unchanged.", "Try again"]
    }[phase];
    shell.dataset.phase = phase;
    el("mission-step").textContent = phase === "cancel" ? "Session closed" : "Step " + steps[phase] + " of 5";
    el("mission-title").textContent = phase === "done" ? "Mission complete" : ["ATM","Kopi Senja","Segar Mart"][index];
    el("mission-goal").textContent = goal;
    el("mission-count").textContent = completed.size + " / 3 missions";
    el("game-cancel").hidden = ["cancel","done","taking","collect"].includes(phase);
    action.textContent = status[1];
    action.disabled = busy();
    if (busy()) el("mission-hint").setAttribute("aria-live","off");
    else el("mission-hint").setAttribute("aria-live","polite");
    choices.dataset.walk = String(phase === "walk");
    choices.replaceChildren();
    const add = (move, title, sub) => {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.move = move;
      if (sub) {
        const d = document.createElement("small");
        d.textContent = sub;
        b.append(d);
        b.setAttribute("aria-pressed",String(move===direction));
      }
      b.append(title);
      choices.append(b);
    };
    if (phase === "walk") ["up","left","down","right"].forEach(move=>add(move,labels[move]));
    options.forEach(o=>add(o.dir,o.shortTitle||o.title,o.dirLabel));
    if (hadFocus) (choices.querySelector('[aria-pressed=true]') || action).focus({preventScroll:true});
    if (busy()) el("mission-hint").textContent = status[0];
    else hint(message || status[0]);
  }
  function enter(next, stage, dir = "left") {
    phase = next;
    direction = dir;
    stageView.pose(stage,phase,direction);
    draw();
  }
  function start(i) {
    index = i;
    audio.unlock();
    if (audio.getPerspective() === "bystander") document.querySelector('[data-perspective="user"]').click();
    goal = missions[i];
    lane = i === 1 ? -1 : 1;
    distance = 4;
    shell.classList.add("in-game");
    el("practice").hidden = false;
    el("watch-demo").setAttribute("aria-pressed","false");
    buttons.forEach((b,n)=>b.setAttribute("aria-pressed",String(n===i)));
    stageView.start(i,distance,lane);
    enter("walk",1);
    read();
    const layout = shell.querySelector(".practice-layout");
    if (layout.getBoundingClientRect().bottom > innerHeight) layout.scrollIntoView({block:"nearest"});
    action.focus({preventScroll:true});
  }
  function move(dir) {
    if (phase === "walk") {
      const before = [distance,lane];
      if (dir === "up" && lane !== 0) {
        audio.playBoundaryKnock(lane > 0 ? -.85 : .85);
        return hint(route());
      }
      if (dir === "up") distance--;
      if (dir === "down") distance = Math.min(4,distance+1);
      if (dir === "left") lane = Math.max(-1,lane-1);
      if (dir === "right") lane = Math.min(1,lane+1);
      if (before[0] === distance && before[1] === lane) audio.playBoundaryKnock(0);
      else audio.playPinchClick(lane > 0 ? -.9 : lane < 0 ? .9 : 0, 430 + (4-distance)*85);
      stageView.walk(distance,lane);
      if (!distance) return enter("tap",1);
      action.textContent = lane ? "Find the path" : "Step forward";
      return hint(route());
    }
    if (!menu()) return;
    const next = (dir === "up" || dir === "down") ? "center" : dir;
    const choice = DATA.optionsFor(phase).find(o=>o.dir===next);
    if (!choice) return hint("Choose left to cancel or right to pay.");
    direction = next;
    stageView.focus(direction);
    for (const b of choices.children) b.setAttribute("aria-pressed",String(b.dataset.move===next));
    audio.playSpatialOption(choice,choice.dirLabel + ", " + choice.title + ". Press Space to confirm.");
    el("mission-hint").textContent = choice.title + " selected. " + (phase === "payment" ? price(scenario().amount) + ". " : "") + "Press Space to confirm.";
  }
  function cancel() {
    if (!phase || ["taking","collect","done","cancel"].includes(phase)) return;
    audio.stopSpeech();
    enter("cancel",1);
  }
  function finish() {
    completed.add(index);
    buttons[index].classList.add("completed");
    enter("done",index ? 1 : 7);
  }
  function act() {
    if (busy()) return;
    audio.unlock();
    if (phase === "walk") return move(lane > 0 ? "left" : lane < 0 ? "right" : "up");
    if (phase === "tap") {
      audio.playNfcLock("Private session active.");
      return enter("tapping",2);
    }
    if (phase === "service") {
      if (selected().id === "balance") return hint("Your practice balance is $125. Choose left to withdraw cash.");
      if (selected().id !== "withdraw") return hint("This mission is a cash withdrawal. Choose left.");
      return enter("amount",4,"left");
    }
    if (phase === "amount" || phase === "payment") {
      if (selected().id === "cancel") return cancel();
      if (phase === "amount" && selected().amount !== 30) return hint("Try another amount. Choose $30 in the center.");
      audio.playPinchClick(selected().pan,620);
      return enter("confirm",4,direction);
    }
    if (phase === "auth") {
      audio.playFingerprintScan("capacitive");
      return enter("verifying",5);
    }
    if (phase === "collect") return enter("taking",6);
    if (phase === "cancel") return start(index);
    if (phase === "done") {
      const remaining = buttons.findIndex((_,n)=>!completed.has(n));
      start(remaining < 0 ? index : remaining);
    }
  }
  function clipEnd() {
    if (phase === "tapping") enter(index ? "payment" : "service",3);
    else if (phase === "confirm") enter("auth",5);
    else if (phase === "verifying") {
      audio.playZkVerified();
      if (index) finish();
      else enter("collect",6);
    } else if (phase === "taking") finish();
  }
  buttons.forEach((b,i)=>b.addEventListener("click",()=>start(i)));
  choices.addEventListener("click",e=>{
    const b = e.target.closest("button");
    if (b) move(b.dataset.move);
  });
  action.addEventListener("click",act);
  el("game-repeat").addEventListener("click",read);
  el("game-cancel").addEventListener("click",cancel);
  el("game-reset").addEventListener("click",()=>start(index));
  el("watch-demo").addEventListener("click",()=>{
    phase = "";
    audio.stopSpeech();
    shell.classList.remove("in-game");
    el("practice").hidden = true;
    buttons.forEach(b=>b.setAttribute("aria-pressed","false"));
    el("watch-demo").setAttribute("aria-pressed","true");
    stageView.demo();
  });
  document.addEventListener("keydown",e=>{
    if (!phase || !el("panel-demo3d").classList.contains("is-active") || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (keyDirections[k]) { e.preventDefault(); if(!e.repeat) move(keyDirections[k]); }
    else if (k === " ") { e.preventDefault(); if(!e.repeat) act(); }
    else if (k === "r") read();
    else if (k === "escape") cancel();
  });
  return {start,clipEnd};
}
