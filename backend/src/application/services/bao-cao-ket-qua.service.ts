import { reportRepository } from '../../infrastructure/repositories/bao-cao.repository.js';
import { calls } from './danh-muc.service.js';
import type { Row } from '../../infrastructure/repositories/sqlite-query.repository.js';

export function report(callId='',from='',to=''){
  const rows=reportRepository.rows(callId,from,to),scores=rows.map((r:Row)=>Number(r.diem));
  return {rows,stats:{tongBai:rows.length,diemTrungBinh:scores.length?Math.round(scores.reduce((a:number,b:number)=>a+b,0)/scores.length*100)/100:0,caoNhat:Math.max(0,...scores)}};
}

export function dashboard(){return {...reportRepository.dashboard(),recentCalls:calls().slice(0,5)}}
