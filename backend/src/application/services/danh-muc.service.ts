import { newId, type Row } from '../../infrastructure/repositories/sqlite-query.repository.js';
import { catalogRepository } from '../../infrastructure/repositories/danh-muc.repository.js';
import { AppError } from '../app-error.js';

export function subjects(){return catalogRepository.subjects();}

export function createSubject(data:Row){const id=String(data.maMon??'').trim().toUpperCase(),name=String(data.tenMon??'').trim();if(!id||!name)throw new AppError('Vui lòng nhập mã môn và tên môn');catalogRepository.createSubject(id,name);return {maMon:id,tenMon:name};}
export function updateSubject(id:string,data:Row){const name=String(data.tenMon??'').trim();if(!name)throw new AppError('Vui lòng nhập tên môn');catalogRepository.updateSubject(id,name);return {maMon:id,tenMon:name};}
export function deleteSubject(id:string){try{catalogRepository.deleteSubject(id);return {deleted:true};}catch{throw new AppError('Không thể xóa môn học đang được sử dụng');}}

export function calls(){return catalogRepository.calls();}

export function createCall(data:Row,actor:string){
  const id=String(data.maCaThi??'').trim().toUpperCase(),name=String(data.tenKyThi??'').trim(),subject=String(data.maMon??'').trim();
  const opens=String(data.thoiGianMo??'').trim(),closes=String(data.thoiGianKetThuc??'').trim(),attempts=Number(data.soLuotLamToiDa||1),status=String(data.trangThai||'Chờ mở');
  if(!id||!name||!subject||!opens||!closes)throw new AppError('Vui lòng nhập đầy đủ mã ca thi, tên kỳ thi, môn học và khung giờ');
  if(closes<=opens)throw new AppError('Thời gian đóng phải sau thời gian mở');
  if(catalogRepository.callById(id))throw new AppError('Mã ca thi đã tồn tại');
  if(catalogRepository.hasOverlappingCall(subject,opens,closes))throw new AppError('Ca thi bị trùng khung giờ với ca thi khác trong cùng môn');
  const exam=catalogRepository.latestExamBySubject(subject);
  if(!exam)throw new AppError('Môn học chưa có đề thi nào để gắn vào ca thi');
  catalogRepository.createCall(id,name,opens,closes,attempts,status,exam.maDe,actor);
  return {maCaThi:id};
}

export function updateCall(id:string,data:Row,actor:string){
  const existing=catalogRepository.callById(id);
  if(!existing)throw new AppError('Không tìm thấy ca thi',404);
  const name=String(data.tenKyThi??existing.tenKyThi).trim(),subject=String(data.maMon??existing.maMon).trim();
  const opens=String(data.thoiGianMo??existing.thoiGianMo).trim(),closes=String(data.thoiGianKetThuc??existing.thoiGianKetThuc).trim();
  const attempts=Number(data.soLuotLamToiDa||existing.soLuotLamToiDa||1),status=String(data.trangThai||existing.trangThai||'Chờ mở');
  if(!name||!opens||!closes)throw new AppError('Vui lòng nhập đầy đủ thông tin ca thi');
  if(closes<=opens)throw new AppError('Thời gian đóng phải sau thời gian mở');
  if(catalogRepository.hasOverlappingCall(subject,opens,closes,id))throw new AppError('Ca thi bị trùng khung giờ với ca thi khác trong cùng môn');
  catalogRepository.updateCall(id,name,opens,closes,attempts,status,actor);
  return {maCaThi:id};
}

export function deleteCall(id:string,actor:string){
  const existing=catalogRepository.callById(id);
  if(!existing)throw new AppError('Không tìm thấy ca thi',404);
  try{catalogRepository.deleteCall(id,actor);return {deleted:true};}catch{throw new AppError('Không thể xóa ca thi đang có bài làm');}
}

export function structures(){return catalogRepository.structures();}

export function questions(){return catalogRepository.questions();}

export function saveQuestion(data:Row,actor:string){
  const body=String(data.noiDung??'').trim(),choices=Array.isArray(data.phuongAn)?data.phuongAn.map(String):[],correct=Number(data.dapAnDung);
  if(!body||choices.length<2||correct<0||correct>=choices.length)throw new AppError('Câu hỏi cần nội dung và ít nhất hai phương án');
  const id=newId('CH');catalogRepository.createQuestion(id,body,data.chuong||'Chương 1',data.mucDo||'Nhận biết',String(data.maMon??''),choices,correct,actor);return {maCauHoi:id};
}

export function createStructure(data:Row){
  const id=String(data.maCauTruc??'').trim().toUpperCase(),subject=String(data.maMon??''),total=Number(data.tongSoCau),minutes=Number(data.thoiGianLamBai),input=Array.isArray(data.phanBo)?data.phanBo:[];
  const rows=input.map((a:Row)=>({chuong:String(a.chuong??'').trim(),mucDo:String(a.mucDo??'').trim(),soCau:Number(a.soCau)})).filter((a:Row)=>a.chuong&&a.mucDo&&a.soCau>0);
  if(!id||!subject||total<1||minutes<1||!rows.length)throw new AppError('Vui lòng nhập mã, môn học, số câu, thời gian và phân bổ');
  if(rows.reduce((sum:number,a:Row)=>sum+a.soCau,0)!==total)throw new AppError('Tổng số câu phân bổ phải bằng tổng số câu của cấu trúc');
  if(new Set(rows.map((a:Row)=>`${a.chuong}\0${a.mucDo}`)).size!==rows.length)throw new AppError('Mỗi chương và mức độ chỉ được khai báo một lần');
  if(!catalogRepository.subjects().some((s:Row)=>s.maMon===subject))throw new AppError('Môn học không tồn tại');
  catalogRepository.createStructure(id,total,minutes,subject,rows);return {maCauTruc:id};
}
