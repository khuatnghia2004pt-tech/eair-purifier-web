import {ref, get, set, remove} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {db, auth} from "./firebase.js";
import {store} from "./utils.js";
// Mỗi tài khoản chỉ thấy thiết bị đã GHÉP với mình: users/<uid>/devices/<id> = true  +  devices/<id>/members/<uid> = mã ghép.
// Quản trị viên xem được mọi thiết bị trong deviceList. Quyền thật sự do Database Rules quyết định.
const ID_RE = /^[a-z0-9_-]{3,32}$/;
export const validId = x => ID_RE.test(x);
export async function listDevices(uid, role) {
  try {
    const s = await get(ref(db, role === "admin" ? "deviceList" : `users/${uid}/devices`));
    return Object.keys(s.val() || {}).sort();
  } catch { return []; }
}
export const chosen = (uid, ids) => { const k = store.get("eair.dev." + uid, null); return ids.includes(k) ? k : (ids[0] || null); };
export const remember = (uid, id) => store.set("eair.dev." + uid, id);
// Các điều kiện mà Database Rules bắt buộc trước khi cho ghép; báo lỗi rõ thay vì để Firebase trả PERMISSION_DENIED chung chung.
export function claimBlocker(role, email = "", emailVerified = true) {
  if (role === "device") return "Bạn đang đăng nhập bằng TÀI KHOẢN THIẾT BỊ (role = device, chính là DEVICE_EMAIL trong secrets.h của ESP32). Tài khoản này không được phép ghép. Hãy đăng xuất và đăng nhập bằng một Gmail khác (role = user), hoặc đổi ESP32 sang một tài khoản thiết bị riêng.";
  if (role === "admin") return "";
  if (role !== "user") return `Vai trò tài khoản không hợp lệ (role = ${String(role)}). Quản trị viên cần đặt role = "user".`;
  if (!/@gmail\.com$/i.test(email || "")) return "Chỉ tài khoản @gmail.com mới được ghép thiết bị.";
  if (!emailVerified) return "Gmail chưa được xác minh. Mở hộp thư để xác minh rồi đăng nhập lại.";
  return "";
}
export async function claim(uid, role, rawId, rawCode, acc = {}) {
  const id = String(rawId || "").trim().toLowerCase(), code = String(rawCode || "").trim();
  const blocker = claimBlocker(role, acc.email, acc.emailVerified !== false);
  if (blocker) throw new Error(blocker);
  if (!validId(id)) throw new Error("ID thiết bị không hợp lệ (chữ thường, số, - hoặc _, dài 3–32 ký tự).");
  if (role === "admin" && !code) {
    // Quản trị viên có thể đăng ký ID trước; rules giới hạn thao tác này cho admin.
    await set(ref(db, `deviceList/${id}`), true);
    return id;
  }
  if (!/^[0-9]{8}$/.test(code)) throw new Error("Mã ghép gồm 8 chữ số, hiện trên màn hình TFT của thiết bị.");
  // Làm mới ID token để Rules thấy email_verified mới nhất (khi vừa xác minh Gmail ở tab khác).
  try { await auth.currentUser?.getIdToken(true); } catch {}
  const memberRef = ref(db, `devices/${id}/members/${uid}`);
  try { await set(memberRef, code); }
  catch (e) {
    throw new Error("Sai ID hoặc mã ghép (mã có thể đã đổi — đợi TFT hiện mã mới rồi nhập lại). Nếu chắc chắn đúng: kiểm tra Database Rules đã Publish và tài khoản thiết bị có deviceId = \"" + id + "\".");
  }
  try { await set(ref(db, `users/${uid}/devices/${id}`), true); }
  catch (e) {
    // Nếu bước ghi danh sách tài khoản thất bại, thu hồi membership vừa tạo để không bị ghép dở.
    try { await remove(memberRef); } catch {}
    throw new Error("Đã khớp mã nhưng không lưu được vào hồ sơ tài khoản (" + (e.code || e.message) + "). Kiểm tra Database Rules nhánh users/$uid/devices.");
  }
  return id;
}
