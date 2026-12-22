import { now } from '../../infrastructure/repositories/sqlite-query.repository.js';
import { updateScheduledCalls } from '../../infrastructure/repositories/ca-thi.repository.js';
import { attemptRepository } from '../../infrastructure/repositories/bai-thi.repository.js';
import { submitExam } from './lam-bai-thi.service.js';

export function refreshClock(){
  const current=now();updateScheduledCalls(current);
  for(const item of attemptRepository.expired()){
    const deadline=Math.min(new Date(item.thoiGianKetThuc).getTime(),new Date(item.thoiDiemBatDau).getTime()+item.thoiGianLamBai*60000);
    if(Date.now()>=deadline){try{submitExam(item.maBaiLam,item.maNguoiDung)}catch{}}
  }
}
