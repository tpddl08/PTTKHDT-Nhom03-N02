import { userRepository } from '../../infrastructure/repositories/nguoi-dung.repository.js';
import { passwordHash, verifyPassword, type Row } from '../../infrastructure/repositories/sqlite-query.repository.js';
import { AppError } from '../app-error.js';
const publicUser=(row:Row)=>{const {matKhau:_password,...user}=row;return user;};

export function login(code:string,password:string){
  const user=userRepository.byCode(code);
  if(!user||!verifyPassword(password,String(user.matKhau)))throw new AppError('Mã người dùng hoặc mật khẩu không đúng',401);
  if(user.trangThai!=='Hoạt động')throw new AppError('Tài khoản đang bị khóa',403);
  return publicUser(user);
}

export function currentUser(uid:string){
  const user=userRepository.byId(uid);
  if(!user||user.trangThai!=='Hoạt động')throw new AppError('Vui lòng đăng nhập lại',401);
  return publicUser(user);
}

export function listUsers(query=''){return userRepository.search(query).map(publicUser);}

export function saveUser(data:Row,actor:string){
  const user={...data,maNguoiDung:String(data.maNguoiDung??'').trim(),hoTen:String(data.hoTen??'').trim(),loaiNguoiDung:String(data.loaiNguoiDung??''),ngaySinh:data.ngaySinh||'2000-01-01',trangThai:data.trangThai||'Hoạt động',maHS:data.loaiNguoiDung==='HocSinh'?data.maNguoiDung:null,maGV:data.loaiNguoiDung==='GiaoVien'?data.maNguoiDung:null};
  if(!user.maNguoiDung||!user.hoTen||!['HocSinh','GiaoVien','QuanTriVien'].includes(user.loaiNguoiDung))throw new AppError('Vui lòng nhập mã, họ tên và vai trò hợp lệ');
  return publicUser(userRepository.save(user,passwordHash(String(data.matKhau||'12345678')),actor));
}

export function toggleUser(id:string,actor:string){const result=userRepository.toggle(id,actor);if(!result)throw new AppError('Không tìm thấy tài khoản');return result;}
export function deleteUser(id:string,actor:string){
  if(!userRepository.byId(id))throw new AppError('Không tìm thấy tài khoản',404);
  if(userRepository.hasActiveAttempts(id))throw new AppError('Tài khoản đang có bài thi chưa hoàn thành. Vui lòng khóa tài khoản thay vì xóa');
  try{userRepository.remove(id,actor);return {deleted:true};}catch{throw new AppError('Không thể xóa tài khoản đã phát sinh dữ liệu. Vui lòng khóa tài khoản thay vì xóa');}
}
