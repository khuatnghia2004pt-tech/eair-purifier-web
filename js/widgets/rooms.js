// So sánh các phòng (mỗi phòng = 1 ESP32) trực tiếp từ Firebase: devices/<id>/live.
import {ref, onValue} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {db} from "../core/firebase.js";
import {esc, num} from "../core/utils.js";
import {DEVICE_LABELS} from "../core/rooms-config.js";

const ONLINE_MS = 30000;
const tiles = new Map();           // id -> {live, rx}
let root, current, pick;

export function render(el, ids, currentId, onPick) {
  root = el; current = currentId; pick = onPick;
  el.innerHTML = `<h3>🏠 CÁC PHÒNG <span class="pill off" id="rooms-state">Đang chờ dữ liệu</span></h3>
    <div class="room-grid" id="rooms-grid"></div>
    <div class="small muted-note">Bấm vào một phòng để xem chi tiết phòng đó. Trạng thái trực tuyến tính theo lần nhận dữ liệu gần nhất (30 giây).</div>`;
  ids.forEach(id => {
    tiles.set(id, {live: null, rx: 0});
    onValue(ref(db, `devices/${id}/live`), snap => { tiles.set(id, {live: snap.val(), rx: Date.now()}); draw(); },
            () => { tiles.set(id, {live: null, rx: 0, denied: true}); draw(); });
  });
  draw(); setInterval(draw, 3000);
}

function draw() {
  const grid = root?.querySelector("#rooms-grid"); if (!grid) return;
  let online = 0;
  grid.innerHTML = [...tiles].map(([id, t]) => {
    const l = t.live, on = !!l && Date.now() - t.rx < ONLINE_MS; if (on) online++;
    const pill = t.denied ? ["Không có quyền", "bad"] : !l ? ["Chờ dữ liệu", "off"] : on ? ["Trực tuyến", "ok"] : ["Ngoại tuyến", "bad"];
    return `<article class="room-tile${id === current ? " room-cur" : ""}" data-id="${esc(id)}" role="button" tabindex="0">
      <div class="room-head"><b>${esc(DEVICE_LABELS[id] || id)}</b><span class="pill ${pill[1]}">${pill[0]}</span></div>
      <div class="room-score">${num(l?.aqs, 0)}<small>/100 AQS</small></div>
      <div class="room-metrics"><span>PM2.5 <b>${num(l?.pm25, 1)}</b></span><span>CO₂ <b>${num(l?.co2, 0)}</b></span><span>Quạt <b>${num(l?.fanPct, 0)}%</b></span></div>
      <div class="small">${esc(id)} · ${num(l?.temp, 1)}°C · ${num(l?.hum, 0)}%</div></article>`;
  }).join("");
  const st = root.querySelector("#rooms-state"); st.textContent = `${online}/${tiles.size} phòng trực tuyến`; st.className = "pill " + (online ? "ok" : "off");
  grid.querySelectorAll(".room-tile").forEach(a => {
    const go = () => { if (a.dataset.id !== current) pick(a.dataset.id); };
    a.onclick = go; a.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
  });
}
