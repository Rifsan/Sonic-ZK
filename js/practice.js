/* The game has its own simulated sessions. Never debit the workbench wallet. */
const el = id => document.getElementById(id);
const { DATA, AudioEngine: audio } = window.SonicZK;
const price = value => "Rp " + value.toLocaleString("id-ID");
const keyDirections = {arrowleft:"left",a:"left",arrowright:"right",d:"right",arrowup:"up",w:"up",arrowdown:"down",s:"down"};
const steps = {walk:1,tap:2,tapping:2,service:3,amount:3,payment:3,confirm:3,auth:4,verifying:4,collect:5,taking:5,done:5,cancel:0};
const labels = {up:"↑ Maju", left:"← Kiri", down:"↓ Mundur", right:"Kanan →"};
const missions = [
  "Tarik Rp 300.000. Dengarkan pilihan nominal sebelum mencubit.",
  "Bayar pesanan kopi senilai Rp 45.000 di Kopi Senja.",
  "Bayar belanja senilai Rp 128.500 di Segar Mart."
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
    if (lane) return "Jalur pemandu satu langkah di " + (lane > 0 ? "kiri." : "kanan.");
    return "Di jalur pemandu. Maju " + distance + " langkah ke terminal.";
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
    const bill = sc.payment ? sc.place + ". Tagihan " + price(sc.amount) + "." : "";
    const status = {
      walk:[route(), lane ? "Temukan jalur" : "Maju satu langkah"],
      tap:["Terminal terjangkau. Tekan Spasi untuk menempelkan ponsel.", "Tempel ponsel"],
      tapping:["Ponsel mendekati bantalan NFC.", "Membaca NFC…"],
      service:["Kiri tarik tunai, tengah cek saldo, kanan bayar atau transfer. Pilih arah, lalu Spasi.", "Konfirmasi layanan"],
      amount:["Kiri seratus ribu, tengah tiga ratus ribu, kanan lima ratus ribu. Pilih arah, lalu Spasi.", "Cubit untuk memilih"],
      payment:[bill + " Kiri untuk batal, kanan untuk bayar. Pilih arah, lalu Spasi.", "Konfirmasi pilihan"],
      confirm:["Pilihan diterima.", "Mengonfirmasi…"],
      auth:[(bill || "Tarik tunai Rp 300.000.") + " Tekan Spasi untuk menyentuh sensor ponsel.", "Verifikasi sidik jari"],
      verifying:["Memeriksa di ponsel. Tunggu hasil otorisasi.", "Memverifikasi…"],
      collect:["Penarikan disetujui. Tekan Spasi untuk mengambil uang dari slot.", "Ambil uang"],
      taking:["Tangan menjangkau slot uang.", "Mengambil uang…"],
      done:[(index ? "Pembayaran " + price(sc.amount) + " disetujui." : "Rp 300.000 sudah diambil.") +
        " " + completed.size + " dari 3 misi selesai.", completed.size === 3 ? "Main lagi" : "Misi berikutnya"],
      cancel:["Transaksi dibatalkan. Saldo latihan tetap utuh.", "Coba lagi"]
    }[phase];
    shell.dataset.phase = phase;
    el("mission-step").textContent = phase === "cancel" ? "Sesi ditutup" : "Langkah " + steps[phase] + " dari 5";
    el("mission-title").textContent = phase === "done" ? "Misi selesai" : ["ATM","Kopi Senja","Segar Mart"][index];
    el("mission-goal").textContent = goal;
    el("mission-count").textContent = completed.size + " / 3 misi";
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
      action.textContent = lane ? "Temukan jalur" : "Maju satu langkah";
      return hint(route());
    }
    if (!menu()) return;
    const next = (dir === "up" || dir === "down") ? "center" : dir;
    const choice = DATA.optionsFor(phase).find(o=>o.dir===next);
    if (!choice) return hint("Kiri untuk batal, kanan untuk bayar.");
    direction = next;
    stageView.focus(direction);
    for (const b of choices.children) b.setAttribute("aria-pressed",String(b.dataset.move===next));
    audio.playSpatialOption(choice,choice.dirLabel + ", " + choice.title + ". Tekan spasi untuk konfirmasi.");
    el("mission-hint").textContent = choice.title + " dipilih. " + (phase === "payment" ? price(scenario().amount) + ". " : "") + "Tekan Spasi untuk konfirmasi.";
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
      audio.playNfcLock("Sesi privat aktif.");
      return enter("tapping",2);
    }
    if (phase === "service") {
      if (selected().id === "balance") return hint("Saldo latihan Rp 1.250.000. Pilih kiri untuk tarik tunai.");
      if (selected().id !== "withdraw") return hint("Misi ini adalah tarik tunai. Pilih kiri.");
      return enter("amount",4,"left");
    }
    if (phase === "amount" || phase === "payment") {
      if (selected().id === "cancel") return cancel();
      if (phase === "amount" && selected().amount !== 300000) return hint("Nominal berbeda. Cari tiga ratus ribu di tengah.");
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
