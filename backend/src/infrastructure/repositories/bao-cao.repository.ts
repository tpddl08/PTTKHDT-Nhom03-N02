import { all, one } from './sqlite-query.repository.js';
export const reportRepository = {
  rows(callId:string,from:string,to:string){
    let sql='SELECT b.maBaiLam,n.maHS,n.hoTen,n.ngaySinh,b.thoiDiemNop,k.diem,k.soCauDung,k.soCauSai,c.tenKyThi,m.tenMon FROM KetQuaThi k JOIN BaiLam b ON b.maBaiLam=k.maBaiLam JOIN NguoiDung n ON n.maNguoiDung=b.maNguoiDung JOIN CaThi c ON c.maCaThi=b.maCaThi JOIN DeThi d ON d.maDe=c.maDe JOIN CauTrucBaiThi t ON t.maCauTruc=d.maCauTruc JOIN MonHoc m ON m.maMon=t.maMon';
    const filters:string[]=[],values:(string|number)[]=[];
    if(callId){filters.push('c.maCaThi=?');values.push(callId)}
    if(from){filters.push('date(b.thoiDiemNop)>=date(?)');values.push(from)}
    if(to){filters.push('date(b.thoiDiemNop)<=date(?)');values.push(to)}
    if(filters.length)sql+=' WHERE '+filters.join(' AND ');
    return all(sql+' ORDER BY n.hoTen',...values);
  },
  dashboard:()=>({users:one<{count:number}>('SELECT COUNT(*) AS count FROM NguoiDung')?.count??0,questions:one<{count:number}>('SELECT COUNT(*) AS count FROM CauHoi')?.count??0,calls:one<{count:number}>('SELECT COUNT(*) AS count FROM CaThi')?.count??0,attempts:one<{count:number}>('SELECT COUNT(*) AS count FROM BaiLam')?.count??0})
};
