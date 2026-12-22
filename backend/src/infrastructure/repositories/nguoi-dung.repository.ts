import { all, one, run, transaction, now, type Row } from './sqlite-query.repository.js';
export const userRepository = {
  byCode: (id:string) => one('SELECT * FROM NguoiDung WHERE maNguoiDung=?',id),
  byId: (id:string) => one('SELECT * FROM NguoiDung WHERE maNguoiDung=?',id),
  search: (query:string) => all('SELECT * FROM NguoiDung WHERE maNguoiDung LIKE ? OR hoTen LIKE ? ORDER BY loaiNguoiDung,hoTen',`%${query}%`,`%${query}%`),
  save(data:Row,hashedPassword:string,actor:string) {
    transaction(()=>{
      const exists=one('SELECT maNguoiDung FROM NguoiDung WHERE maNguoiDung=?',data.maNguoiDung);
      if(exists)run('UPDATE NguoiDung SET hoTen=?,ngaySinh=?,trangThai=?,loaiNguoiDung=?,lop=?,boMon=? WHERE maNguoiDung=?',data.hoTen,data.ngaySinh,data.trangThai,data.loaiNguoiDung,data.lop,data.boMon,data.maNguoiDung);
      else run('INSERT INTO NguoiDung VALUES(?,?,?,?,?,?,?,?,?,?)',data.maNguoiDung,data.hoTen,data.ngaySinh,hashedPassword,data.trangThai,data.loaiNguoiDung,data.maHS,data.lop,data.maGV,data.boMon);
      run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),'Cập nhật người dùng',actor);
    });
    return one('SELECT * FROM NguoiDung WHERE maNguoiDung=?',data.maNguoiDung)!;
  },
  toggle(id:string,actor:string) {
    const user=one('SELECT trangThai FROM NguoiDung WHERE maNguoiDung=?',id);
    if(!user)return undefined;
    const state=user.trangThai==='Hoạt động'?'Đã khóa':'Hoạt động';
    run('UPDATE NguoiDung SET trangThai=? WHERE maNguoiDung=?',state,id);
    run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),`${state} tài khoản ${id}`,actor);
    return {trangThai:state};
  },
  hasActiveAttempts: (id:string) => one("SELECT maBaiLam FROM BaiLam WHERE maNguoiDung=? AND trangThai='Đang làm'",id),
  remove(id:string,actor:string) {
    run('DELETE FROM NguoiDung WHERE maNguoiDung=?',id);
    run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),`Xóa tài khoản ${id}`,actor);
  }
};
