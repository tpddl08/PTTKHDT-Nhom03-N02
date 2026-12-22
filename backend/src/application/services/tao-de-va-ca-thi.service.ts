import { localDateTime, newId, type Row } from '../../infrastructure/repositories/sqlite-query.repository.js';
import { catalogRepository } from '../../infrastructure/repositories/danh-muc.repository.js';
import { AppError } from '../app-error.js';

const dateValue=(value:string)=>localDateTime(new Date(value));
export function createExam(data:Row,actor:string){
  const structureId=String(data.maCauTruc??''),name=String(data.tenKyThi??'').trim();
  if(!structureId||!name||!data.thoiGianMo||!data.thoiGianKetThuc||new Date(data.thoiGianKetThuc)<=new Date(data.thoiGianMo))throw new AppError('Thông tin kỳ thi hoặc khung giờ chưa hợp lệ');
  const structure=catalogRepository.structure(structureId);if(!structure)throw new AppError('Không tìm thấy cấu trúc đề thi');
  const allocations=catalogRepository.allocations(structureId);
  if(allocations.reduce((sum:number,a:Row)=>sum+a.soCau,0)!==structure.tongSoCau)throw new AppError('Tổng phân bổ không khớp cấu trúc');
  const selected:string[]=[];
  for(const row of allocations){const found=catalogRepository.randomQuestions(structure.maMon,row.chuong,row.mucDo,row.soCau);if(found.length<row.soCau)throw new AppError(`Ngân hàng thiếu câu hỏi: ${row.chuong} / ${row.mucDo} (cần ${row.soCau}, có ${found.length})`);selected.push(...found.map((q:Row)=>q.maCauHoi));}
  const examId=newId('DE'),callId=newId('CA');
  const scale=Number(data.thangDiem)||10;
  catalogRepository.createExam(examId,callId,name,structureId,selected,dateValue(data.thoiGianMo),dateValue(data.thoiGianKetThuc),Number(data.soLuotLamToiDa)||1,actor,scale);
  return {maDe:examId,maCaThi:callId};
}
