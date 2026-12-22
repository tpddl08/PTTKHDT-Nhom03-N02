import { run } from './sqlite-query.repository.js';
export function updateScheduledCalls(at:string){run("UPDATE CaThi SET trangThai=CASE WHEN ? < thoiGianMo THEN 'Chờ mở' WHEN ? >= thoiGianKetThuc THEN 'Đã kết thúc' ELSE 'Đang mở' END",at,at)}
