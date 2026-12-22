import { all, one, run, transaction, now, localDateTime, type Row } from './sqlite-query.repository.js';
export const catalogRepository = {
  subjects:()=>all('SELECT m.*,(SELECT COUNT(*) FROM CauHoi q WHERE q.maMon=m.maMon) AS soCauHoi FROM MonHoc m ORDER BY tenMon'),
  createSubject:(id:string,name:string)=>run('INSERT INTO MonHoc VALUES(?,?,?)',id,name,'CS01'),
  updateSubject:(id:string,name:string)=>run('UPDATE MonHoc SET tenMon=? WHERE maMon=?',name,id),
  deleteSubject:(id:string)=>run('DELETE FROM MonHoc WHERE maMon=?',id),
  calls:()=>all('SELECT c.*,m.maMon,m.tenMon,d.maCauTruc,ct.thoiGianLamBai,ct.tongSoCau FROM CaThi c JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi ct ON ct.maCauTruc=d.maCauTruc JOIN MonHoc m ON m.maMon=ct.maMon ORDER BY c.thoiGianMo DESC'),
  callById:(id:string)=>one('SELECT c.*,m.maMon,d.maCauTruc FROM CaThi c JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi ct ON ct.maCauTruc=d.maCauTruc JOIN MonHoc m ON m.maMon=ct.maMon WHERE c.maCaThi=?',id),
  hasOverlappingCall:(subject:string,opens:string,closes:string,excludeId='')=>one('SELECT c.maCaThi FROM CaThi c JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi ct ON ct.maCauTruc=d.maCauTruc WHERE ct.maMon=? AND c.maCaThi!=? AND c.thoiGianMo < ? AND c.thoiGianKetThuc > ?',subject,excludeId,closes,opens),
  latestExamBySubject:(subject:string)=>one<{maDe:string}>('SELECT d.maDe FROM DeThi d JOIN CauTrucBaiThi ct ON ct.maCauTruc=d.maCauTruc WHERE ct.maMon=? ORDER BY d.ngayTao DESC LIMIT 1',subject),
  createCall:(id:string,name:string,opens:string,closes:string,attempts:number,status:string,examId:string,actor:string)=>{
    run('INSERT INTO CaThi VALUES(?,?,?,?,?,?,?,?)',id,name,opens,closes,attempts,status,examId,actor);
    run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),`Thêm ca thi ${id}`,actor);
  },
  updateCall:(id:string,name:string,opens:string,closes:string,attempts:number,status:string,actor:string)=>{
    run('UPDATE CaThi SET tenKyThi=?,thoiGianMo=?,thoiGianKetThuc=?,soLuotLamToiDa=?,trangThai=? WHERE maCaThi=?',name,opens,closes,attempts,status,id);
    run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),`Cập nhật ca thi ${id}`,actor);
  },
  deleteCall:(id:string,actor:string)=>{
    run('DELETE FROM CaThi WHERE maCaThi=?',id);
    run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),`Xóa ca thi ${id}`,actor);
  },
  structures:()=>all('SELECT c.*,m.tenMon FROM CauTrucBaiThi c JOIN MonHoc m ON m.maMon=c.maMon ORDER BY c.maCauTruc').map((s:Row)=>({
    ...s,
    phanBo:all('SELECT p.*, (SELECT COUNT(*) FROM CauHoi q WHERE q.maMon=? AND q.chuong=p.chuong AND q.mucDo=p.mucDo) AS hienCo FROM PhanBoCauHoi p WHERE p.maCauTruc=?',s.maMon,s.maCauTruc)
  })),
  questions:()=>all('SELECT q.*,m.tenMon,(SELECT COUNT(*) FROM PhuongAn p WHERE p.maCauHoi=q.maCauHoi) AS soPhuongAn FROM CauHoi q JOIN MonHoc m ON m.maMon=q.maMon ORDER BY q.maCauHoi DESC'),
  createQuestion(id:string,body:string,chapter:string,level:string,subject:string,choices:string[],correct:number,actor:string){
    transaction(()=>{
      run('INSERT INTO CauHoi VALUES(?,?,?,?,?)',id,body,chapter,level,subject);
      choices.forEach((choice,index)=>run('INSERT INTO PhuongAn VALUES(?,?,?,?)',`${id}_A${index+1}`,choice,index===correct?1:0,id));
      run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),'Thêm câu hỏi',actor);
    });
  },
  createStructure(id:string,total:number,minutes:number,subject:string,rows:Row[]){
    transaction(()=>{run('INSERT INTO CauTrucBaiThi VALUES(?,?,?,?)',id,total,minutes,subject);for(const row of rows)run('INSERT INTO PhanBoCauHoi VALUES(?,?,?,?)',id,row.chuong,row.mucDo,row.soCau);});
  },
  structure:(id:string)=>one('SELECT * FROM CauTrucBaiThi WHERE maCauTruc=?',id),
  allocations:(id:string)=>all('SELECT * FROM PhanBoCauHoi WHERE maCauTruc=?',id),
  randomQuestions:(subject:string,chapter:string,level:string,count:number)=>all<{maCauHoi:string}>('SELECT maCauHoi FROM CauHoi WHERE maMon=? AND chuong=? AND mucDo=? ORDER BY RANDOM() LIMIT ?',subject,chapter,level,count),
  createExam(id:string,callId:string,name:string,structureId:string,selected:string[],opens:string,closes:string,attempts:number,actor:string,scale=10){
    transaction(()=>{
      run('INSERT INTO DeThi VALUES(?,?,?,?)',id,localDateTime().slice(0,10),scale,structureId);
      for(const questionId of selected)run('INSERT INTO ChiTietDeThi VALUES(?,?)',id,questionId);
      run('INSERT INTO CaThi VALUES(?,?,?,?,?,?,?,?)',callId,name,opens,closes,attempts,'Chờ mở',id,actor);
      run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),`Tạo đề và ca thi ${callId}`,actor);
    });
  }
};
