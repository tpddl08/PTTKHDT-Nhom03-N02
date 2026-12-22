import { newId, type Row } from '../../infrastructure/repositories/sqlite-query.repository.js';
import { attemptRepository } from '../../infrastructure/repositories/bai-thi.repository.js';
import { AppError } from '../app-error.js';

export function getAttempt(id:string,userId:string){
  const row=attemptRepository.find(id,userId);if(!row)throw new AppError('Không tìm thấy bài làm',404);
  const questions=attemptRepository.questions(id).map((q:Row)=>({...q,phuongAn:attemptRepository.choices(q.maCauHoi)}));
  return {...row,cauHoi:questions};
}

export function activeAttempt(userId:string){
  const active=attemptRepository.activeForUser(userId);
  return active?getAttempt(active.maBaiLam,userId):null;
}

export function joinExam(callId:string,userId:string){
  const call=attemptRepository.call(callId);if(!call)throw new AppError('Không tìm thấy ca thi');
  if(Date.now()<new Date(call.thoiGianMo).getTime())throw new AppError('Ca thi chưa mở');
  if(Date.now()>=new Date(call.thoiGianKetThuc).getTime())throw new AppError('Ca thi đã kết thúc');
  const active=attemptRepository.active(userId,callId);if(active)return getAttempt(active.maBaiLam,userId);
  if(attemptRepository.count(userId,callId)>=call.soLuotLamToiDa)throw new AppError('Bạn đã dùng hết số lượt làm bài');
  const id=newId('BL');attemptRepository.create(id,userId,callId,call.maDe);return getAttempt(id,userId);
}

export function saveAnswer(id:string,userId:string,data:Row){
  const order=Number(data.thuTuCau),row=attemptRepository.answerContext(id,userId,order);
  if(!row)throw new AppError('Câu hỏi không thuộc bài làm');
  const deadline=Math.min(new Date(row.thoiGianKetThuc).getTime(),new Date(row.thoiDiemBatDau).getTime()+row.thoiGianLamBai*60000);
  if(row.trangThai!=='Đang làm'||Date.now()>=deadline)throw new AppError('Bài thi đã khóa');
  const choice=data.maPhuongAn?String(data.maPhuongAn):null;
  if(choice&&!attemptRepository.ownsChoice(choice,row.maCauHoi))throw new AppError('Phương án không thuộc câu hỏi');
  attemptRepository.saveAnswer(choice,id,order);return {saved:true};
}

export function submitExam(id:string,userId:string){
  const row=attemptRepository.submission(id,userId);if(!row)throw new AppError('Không tìm thấy bài làm',404);
  const previous=attemptRepository.existingResult(id);if(previous)return previous;
  if(row.trangThai!=='Đang làm')throw new AppError('Bài thi đã nộp');
  const total=attemptRepository.total(id),correct=attemptRepository.correct(id),elapsed=Math.max(0,Math.floor((Date.now()-new Date(row.thoiDiemBatDau).getTime())/1000));
  const score=total?Math.round(row.thangDiem*correct/total*100)/100:0;
  return attemptRepository.saveResult(id,userId,score,correct,total,elapsed);
}

export function results(userId:string){return attemptRepository.results(userId);}

export function reviewAttempt(id:string,userId:string){
  const policy=attemptRepository.reviewPolicy(id,userId);
  if(!policy)throw new AppError('Không tìm thấy kết quả bài thi',404);
  const availableAt=new Date(policy.thoiDiemCoTheXem).getTime();
  const allowed=Number(policy.choPhepXemDapAn)===1&&Number(policy.caChuaKetThuc)===0&&Date.now()>=availableAt;
  if(!allowed){
    const message=Number(policy.choPhepXemDapAn)!==1?'Nhà trường chưa cho phép xem đáp án.':Number(policy.caChuaKetThuc)>0?'Chỉ có thể xem đáp án sau khi tất cả ca thi của môn học kết thúc.':`Đáp án có thể được xem từ ${new Date(policy.thoiDiemCoTheXem).toLocaleString('vi-VN')}.`;
    return {allowed:false,tenKyThi:policy.tenKyThi,message,thoiDiemCoTheXem:policy.thoiDiemCoTheXem};
  }
  const questions=attemptRepository.reviewQuestions(id).map((question:Row)=>({...question,phuongAn:attemptRepository.reviewChoices(question.maCauHoi),maPhuongAn:question.maPhuongAn}));
  return {allowed:true,tenKyThi:policy.tenKyThi,questions};
}
