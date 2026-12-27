// Tên phòng hiển thị trên web cho từng ID thiết bị. Sửa tại đây khi thêm phòng/thiết bị mới.
export const DEVICE_LABELS = {eair01: "Phòng A", eair02: "Phòng B"};
export const deviceLabel = id => DEVICE_LABELS[id] ? `${DEVICE_LABELS[id]} (${id})` : id;
