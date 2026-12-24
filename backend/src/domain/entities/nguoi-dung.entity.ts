export interface NguoiDung {
  maNguoiDung: string;
  hoTen: string;
  ngaySinh: string;
  trangThai: string;
  loaiNguoiDung: 'HocSinh' | 'GiaoVien' | 'QuanTriVien';
  maHS?: string | null;
  lop?: string | null;
  maGV?: string | null;
  boMon?: string | null;
}
