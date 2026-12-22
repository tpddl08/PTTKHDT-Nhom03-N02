import { all, one, run, transaction, now } from './sqlite-query.repository.js';
export const attemptRepository = {
  call:(id:string)=>one('SELECT c.*,d.maDe,ct.thoiGianLamBai FROM CaThi c JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi ct ON ct.maCauTruc=d.maCauTruc WHERE c.maCaThi=?',id),
  active:(user:string,call:string)=>one('SELECT maBaiLam FROM BaiLam WHERE maNguoiDung=? AND maCaThi=? AND trangThai=?',user,call,'Đang làm'),
  activeForUser:(user:string)=>one<{maBaiLam:string}>('SELECT maBaiLam FROM BaiLam WHERE maNguoiDung=? AND trangThai=? ORDER BY thoiDiemBatDau DESC LIMIT 1',user,'Đang làm'),
  count:(user:string,call:string)=>one<{count:number}>('SELECT COUNT(*) AS count FROM BaiLam WHERE maNguoiDung=? AND maCaThi=?',user,call)?.count??0,
  create(id:string,user:string,call:string,exam:string){
    transaction(()=>{
      run('INSERT INTO BaiLam VALUES(?,?,NULL,?,?,?)',id,now(),'Đang làm',user,call);
      const picked=all<{maCauHoi:string}>('SELECT maCauHoi FROM ChiTietDeThi WHERE maDe=? ORDER BY RANDOM()',exam);
      picked.forEach((q,index)=>run('INSERT INTO ChiTietBaiLam(maBaiLam,thuTuCau,maCauHoi) VALUES(?,?,?)',id,index+1,q.maCauHoi));
    });
  },
  find:(id:string,user:string)=>one('SELECT b.*,c.tenKyThi,c.thoiGianKetThuc,ct.thoiGianLamBai FROM BaiLam b JOIN CaThi c ON c.maCaThi=b.maCaThi JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi ct ON ct.maCauTruc=d.maCauTruc WHERE b.maBaiLam=? AND b.maNguoiDung=?',id,user),
  questions:(id:string)=>all('SELECT x.thuTuCau,q.maCauHoi,q.noiDung,x.maPhuongAn FROM ChiTietBaiLam x JOIN CauHoi q ON q.maCauHoi=x.maCauHoi WHERE x.maBaiLam=? ORDER BY x.thuTuCau',id),
  choices:(question:string)=>all('SELECT maPhuongAn,noiDung FROM PhuongAn WHERE maCauHoi=?',question),
  answerContext:(id:string,user:string,order:number)=>one('SELECT b.trangThai,b.thoiDiemBatDau,c.thoiGianKetThuc,t.thoiGianLamBai,x.maCauHoi FROM BaiLam b JOIN CaThi c ON c.maCaThi=b.maCaThi JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi t ON t.maCauTruc=d.maCauTruc JOIN ChiTietBaiLam x ON x.maBaiLam=b.maBaiLam WHERE b.maBaiLam=? AND b.maNguoiDung=? AND x.thuTuCau=?',id,user,order),
  ownsChoice:(choice:string,question:string)=>one('SELECT maPhuongAn FROM PhuongAn WHERE maPhuongAn=? AND maCauHoi=?',choice,question),
  saveAnswer:(choice:string|null,attempt:string,order:number)=>run('UPDATE ChiTietBaiLam SET maPhuongAn=?,thoiDiemChon=? WHERE maBaiLam=? AND thuTuCau=?',choice,choice?now():null,attempt,order),
  submission:(id:string,user:string)=>one('SELECT b.*,c.thoiGianKetThuc,d.thangDiem,ct.thoiGianLamBai FROM BaiLam b JOIN CaThi c ON c.maCaThi=b.maCaThi JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi ct ON ct.maCauTruc=d.maCauTruc WHERE b.maBaiLam=? AND b.maNguoiDung=?',id,user),
  existingResult:(id:string)=>one('SELECT * FROM KetQuaThi WHERE maBaiLam=?',id),
  total:(id:string)=>one<{count:number}>('SELECT COUNT(*) AS count FROM ChiTietBaiLam WHERE maBaiLam=?',id)?.count??0,
  correct:(id:string)=>one<{count:number}>('SELECT COUNT(*) AS count FROM ChiTietBaiLam x JOIN PhuongAn p ON p.maPhuongAn=x.maPhuongAn AND p.maCauHoi=x.maCauHoi WHERE x.maBaiLam=? AND p.laDapAnDung=1',id)?.count??0,
  saveResult(id:string,user:string,score:number,correct:number,total:number,seconds:number){
    transaction(()=>{
      run('UPDATE BaiLam SET trangThai=?,thoiDiemNop=? WHERE maBaiLam=?','Đã nộp',now(),id);
      run('INSERT INTO KetQuaThi VALUES(?,?,?,?,?,?)',id,score,correct,total-correct,seconds,now());
      run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),`Nộp bài và chấm tự động ${id}`,user);
    });
    return one('SELECT * FROM KetQuaThi WHERE maBaiLam=?',id);
  },
  results:(user:string)=>all('SELECT k.*,b.thoiDiemNop,c.tenKyThi,c.maCaThi,m.tenMon FROM KetQuaThi k JOIN BaiLam b ON b.maBaiLam=k.maBaiLam JOIN CaThi c ON c.maCaThi=b.maCaThi JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi t ON t.maCauTruc=d.maCauTruc JOIN MonHoc m ON m.maMon=t.maMon WHERE b.maNguoiDung=? ORDER BY b.thoiDiemNop DESC',user),
  reviewPolicy:(attempt:string,user:string)=>one<any>(`SELECT b.maBaiLam,c.tenKyThi,m.maMon,m.maChinhSach,p.choPhepXemDapAn,p.thoiDiemCoTheXem,
    (SELECT COUNT(*) FROM CaThi c2 JOIN DeThi d2 ON d2.maDe=c2.maDe JOIN CauTrucBaiThi t2 ON t2.maCauTruc=d2.maCauTruc WHERE t2.maMon=m.maMon AND c2.thoiGianKetThuc>?) AS caChuaKetThuc
    FROM BaiLam b JOIN KetQuaThi k ON k.maBaiLam=b.maBaiLam JOIN CaThi c ON c.maCaThi=b.maCaThi JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi t ON t.maCauTruc=d.maCauTruc JOIN MonHoc m ON m.maMon=t.maMon JOIN ChinhSachCongBo p ON p.maChinhSach=m.maChinhSach WHERE b.maBaiLam=? AND b.maNguoiDung=?`,now(),attempt,user),
  reviewQuestions:(attempt:string)=>all<any>(`SELECT x.thuTuCau,q.maCauHoi,q.noiDung,x.maPhuongAn FROM ChiTietBaiLam x JOIN CauHoi q ON q.maCauHoi=x.maCauHoi WHERE x.maBaiLam=? ORDER BY x.thuTuCau`,attempt),
  reviewChoices:(question:string)=>all<any>('SELECT maPhuongAn,noiDung,laDapAnDung FROM PhuongAn WHERE maCauHoi=? ORDER BY maPhuongAn',question),
  expired:()=>all('SELECT b.maBaiLam,b.maNguoiDung,c.thoiGianKetThuc,t.thoiGianLamBai,b.thoiDiemBatDau FROM BaiLam b JOIN CaThi c ON c.maCaThi=b.maCaThi JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi t ON t.maCauTruc=d.maCauTruc WHERE b.trangThai=?','Đang làm')
};
