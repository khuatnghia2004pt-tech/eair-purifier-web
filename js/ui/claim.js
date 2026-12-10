import {$, esc} from "../core/utils.js";
import {claim, remember, claimBlocker} from "../core/devices.js";
// Hộp thoại ghép thiết bị (ID + mã 8 số hiện trên màn hình thiết bị).
// Nút ✕ ở góc: nếu tài khoản chưa có thiết bị (required) thì đóng = đăng xuất; nếu không thì chỉ đóng hộp thoại.
export function openClaim({uid, role, email = "", emailVerified = true, required = false, onDone, onLogout}) {
  const root = $("#modal-root");
  const blocker = claimBlocker(role, email, emailVerified);
  root.innerHTML = `<div class="modal" id="cl-bg"><div class="cal claim" role="dialog" aria-modal="true" aria-labelledby="cl-title">
    <button class="claim-x" id="cl-x" type="button" title="${required ? "Đóng và đăng xuất" : "Đóng"}" aria-label="${required ? "Đóng và đăng xuất" : "Đóng"}">✕</button>
    <h3 id="cl-title">🔗 Ghép thiết bị</h3>
    <p class="small">${required ? "Tài khoản này chưa có thiết bị nào. " : ""}Nhập <b>ID</b> và <b>mã ghép 8 số</b> hiện trên màn hình TFT, ô kết nối ở trang cuối (dạng <code>ID: eair01</code> · <code>MÃ: 12345678</code>). Mã sẽ đổi sau khi thiết bị ghi nhận tài khoản đã ghép.</p>${role === "admin" ? '<p class="small">Quản trị viên có thể nhập ID và để trống mã để đăng ký ID trong danh sách quản trị.</p>' : ''}
    ${email ? `<p class="small claim-acc">Đang đăng nhập: <b>${esc(email)}</b></p>` : ""}
    ${blocker ? `<div class="small claim-warn">⚠ ${blocker}</div>` : ""}
    <label class="claim-field">ID thiết bị<input id="cl-id" placeholder="eair01" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
    <label class="claim-field">Mã ghép<input id="cl-code" inputmode="numeric" maxlength="8" placeholder="8 chữ số" autocomplete="off"></label>
    <div class="small claim-err" id="cl-err"></div>
    <div class="claim-row"><button class="btn" id="cl-ok" type="button" ${blocker ? "disabled" : ""}>Ghép thiết bị</button><button class="btn sec" id="cl-out" type="button">Đăng xuất</button></div></div></div>`;
  const close = () => { root.innerHTML = ""; document.removeEventListener("keydown", onKey); };
  const logout = () => { if (confirm("Đóng ghép thiết bị và đăng xuất khỏi " + (email || "tài khoản") + "?")) { close(); onLogout?.(); } };
  const onKey = e => { if (e.key === "Escape") (required ? logout : close)(); };
  document.addEventListener("keydown", onKey);
  $("#cl-x").onclick = required ? logout : close;
  $("#cl-out").onclick = logout;
  if (!required) $("#cl-bg").onclick = e => { if (e.target.id === "cl-bg") close(); };
  const code = $("#cl-code");
  code.oninput = () => { code.value = code.value.replace(/\D/g, "").slice(0, 8); };
  $("#cl-id").oninput = e => { e.target.value = e.target.value.toLowerCase().replace(/\s/g, ""); };
  $("#cl-ok").onclick = async () => {
    const btn = $("#cl-ok"), err = $("#cl-err"); btn.disabled = true; btn.textContent = "Đang ghép…"; err.textContent = "";
    try { const id = await claim(uid, role, $("#cl-id").value, code.value, {email, emailVerified}); remember(uid, id); close(); onDone(id); }
    catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = "Ghép thiết bị"; }
  };
  setTimeout(() => $("#cl-id")?.focus(), 50);
}
