import { all, one, run, now, localDateTime, passwordHash } from '../repositories/sqlite-query.repository.js';

function seed() {
  if ((one<{ count: number }>('SELECT COUNT(*) AS count FROM NguoiDung')?.count ?? 0) > 0) return;
  const today = new Date();
  const future = localDateTime(new Date(today.getTime() + 2 * 86400000));
  run('INSERT INTO ChinhSachCongBo VALUES(?,?,?)', 'CS01', 0, future);
  run('INSERT INTO ChinhSachCongBo VALUES(?,?,?)', 'CS02', 1, now());
  const users = [
    ['admin','Quản trị viên','1990-01-01','QuanTriVien',null,null,null,null],
    ['gv001','Phạm Văn B','1985-05-10','GiaoVien',null,null,'GV001','Toán học'],
    ['hs001','Nguyễn Văn A','2008-03-15','HocSinh','HS001','12A1',null,null],
    ['hs002','Phạm Minh B','2008-09-04','HocSinh','HS002','12A1',null,null],
    ['hs003','Trần Thị C','2008-07-22','HocSinh','HS003','12A2',null,null]
  ];
  for (const [id,name,birth,role,student,group,teacher,subject] of users) {
    run('INSERT INTO NguoiDung VALUES(?,?,?,?,?,?,?,?,?,?)', id,name,birth,passwordHash('123456'),'Hoạt động',role,student,group,teacher,subject);
  }
  for (const [id,name,policy] of [['TOAN','Toán học','CS01'],['LY','Vật lý','CS02'],['HOA','Hóa học','CS01']]) run('INSERT INTO MonHoc VALUES(?,?,?)',id,name,policy);
  run('INSERT INTO CauTrucBaiThi VALUES(?,?,?,?)','CT01',8,30,'TOAN');
  run('INSERT INTO CauTrucBaiThi VALUES(?,?,?,?)','CT02',5,20,'LY');
  const allocations = [['CT01','Chương 1: Hàm số','Nhận biết',4],['CT01','Chương 2: Mũ - Logarit','Thông hiểu',4],['CT02','Chương 1: Cơ học','Nhận biết',5]];
  for (const values of allocations) run('INSERT INTO PhanBoCauHoi VALUES(?,?,?,?)',...values);
  const questions: Array<[string,string,string,string,string,string[],number]> = [
    ['CH001','Đạo hàm của hàm số y = x² là gì?','Chương 1: Hàm số','Nhận biết','TOAN',['2x','x','x²','2'],0],
    ['CH002','Nghiệm của phương trình x² = 9 là gì?','Chương 1: Hàm số','Nhận biết','TOAN',['3','±3','9','0'],1],
    ['CH003','Giá trị của log₁₀(100) bằng bao nhiêu?','Chương 2: Mũ - Logarit','Thông hiểu','TOAN',['1','2','10','100'],1],
    ['CH004','Nếu 2ˣ = 8 thì x bằng bao nhiêu?','Chương 2: Mũ - Logarit','Thông hiểu','TOAN',['2','3','4','8'],1],
    ['CH005','Đơn vị lực trong hệ SI là gì?','Chương 1: Cơ học','Nhận biết','LY',['Joule','Newton','Watt','Pascal'],1]
  ];
  questions.push(
    ['CH101','T\u00ednh đ\u1ea1o h\u00e0m c\u1ee7a y = x^3.','Ch\u01b0\u01a1ng 1: H\u00e0m s\u1ed1','Nh\u1eadn bi\u1ebft','TOAN',['3x^2','x^2','3x','x^3'],0],
    ['CH102','T\u00ednh đ\u1ea1o h\u00e0m c\u1ee7a y = sin(x).','Ch\u01b0\u01a1ng 1: H\u00e0m s\u1ed1','Nh\u1eadn bi\u1ebft','TOAN',['-sin(x)','cos(x)','tan(x)','1'],1],
    ['CH111','Gi\u00e1 tr\u1ecb c\u1ee7a log co s\u1ed1 2 c\u1ee7a 8 l\u00e0 bao nhi\u00eau?','Ch\u01b0\u01a1ng 2: M\u0169 - Logarit','Th\u00f4ng hi\u1ec3u','TOAN',['2','3','4','8'],1],
    ['CH112','N\u1ebfu 2^x = 16 th\u00ec x b\u1eb1ng bao nhi\u00eau?','Ch\u01b0\u01a1ng 2: M\u0169 - Logarit','Th\u00f4ng hi\u1ec3u','TOAN',['2','3','4','8'],2],
    ['CH006','V\u1eadt kh\u1ed1i l\u01b0\u1ee3ng 2 kg c\u00f3 gia t\u1ed1c 3 m/s^2. H\u1ee3p l\u1ef1c l\u00e0 bao nhi\u00eau?','Ch\u01b0\u01a1ng 1: C\u01a1 h\u1ecdc','Nh\u1eadn bi\u1ebft','LY',['5 N','6 N','1.5 N','9 N'],1],
    ['CH007','V\u1eadt chuy\u1ec3n đ\u1ed9ng v\u1edbi v\u1eadn t\u1ed1c 10 m/s trong 5 s. Qu\u00e3ng đ\u01b0\u1eddng l\u00e0 bao nhi\u00eau?','Ch\u01b0\u01a1ng 1: C\u01a1 h\u1ecdc','Nh\u1eadn bi\u1ebft','LY',['2 m','15 m','50 m','5 m'],2],
    ['CH008','Đ\u01a1n v\u1ecb c\u00f4ng trong h\u1ec7 SI l\u00e0 g\u00ec?','Ch\u01b0\u01a1ng 1: C\u01a1 h\u1ecdc','Nh\u1eadn bi\u1ebft','LY',['Newton','Joule','Watt','Pascal'],1],
    ['CH009','V\u1eadt r\u01a1i t\u1ef1 do t\u1eeb tr\u1ea1ng th\u00e1i ngh\u1ec9, l\u1ea5y g = 10 m/s^2. Sau 2 s v\u1eadn t\u1ed1c l\u00e0 bao nhi\u00eau?','Ch\u01b0\u01a1ng 1: C\u01a1 h\u1ecdc','Nh\u1eadn bi\u1ebft','LY',['5 m/s','10 m/s','20 m/s','40 m/s'],2],
  );
  for (const [qid,body,chapter,level,subject,choices,correct] of questions) {
    run('INSERT INTO CauHoi VALUES(?,?,?,?,?)',qid,body,chapter,level,subject);
    choices.forEach((choice,index)=>run('INSERT INTO PhuongAn VALUES(?,?,?,?)',`${qid}_A${index+1}`,choice,index===correct?1:0,qid));
  }
  run('INSERT INTO DeThi VALUES(?,?,?,?)','DE_MAU',localDateTime(today).slice(0,10),10,'CT01');
  for (const q of all<{ maCauHoi: string }>("SELECT maCauHoi FROM CauHoi WHERE maMon='TOAN' ORDER BY maCauHoi LIMIT 8")) run('INSERT INTO ChiTietDeThi VALUES(?,?)','DE_MAU',q.maCauHoi);
  run('INSERT INTO DeThi VALUES(?,?,?,?)','DE_LY',localDateTime(today).slice(0,10),10,'CT02');
  for (const q of all<{ maCauHoi: string }>("SELECT maCauHoi FROM CauHoi WHERE maMon='LY' ORDER BY maCauHoi LIMIT 5")) run('INSERT INTO ChiTietDeThi VALUES(?,?)','DE_LY',q.maCauHoi);
  const opens = localDateTime(new Date(today.getTime()-3600000));
  const closes = localDateTime(new Date(today.getTime()+7200000));
  run('INSERT INTO CaThi VALUES(?,?,?,?,?,?,?,?)','CA_MAU','Thi thử Toán - Ca 01',opens,closes,2,'Đang mở','DE_MAU','gv001');
  const physicsOpens = localDateTime(new Date(today.getTime()+86400000));
  const physicsCloses = localDateTime(new Date(today.getTime()+27*3600000));
  run('INSERT INTO CaThi VALUES(?,?,?,?,?,?,?,?)','CA_LY','Thi th\u1eed V\u1eadt l\u00fd - Ca s\u1eafp t\u1edbi',physicsOpens,physicsCloses,2,'Ch\u1edd m\u1edf','DE_LY','gv001');
  seedSubmittedAttempt('BL_MAU_001','hs002',6,2);
  seedSubmittedAttempt('BL_MAU_002','hs003',4,1);
  const activeStart = localDateTime(new Date(today.getTime()-5*60000));
  run('INSERT INTO BaiLam VALUES(?,?,NULL,?,?,?)','BL_DANG_LAM',activeStart,'Đang l\u00e0m','hs001','CA_MAU');
  const activeQuestions = all<{ maCauHoi: string }>("SELECT maCauHoi FROM ChiTietDeThi WHERE maDe='DE_MAU' ORDER BY maCauHoi");
  activeQuestions.forEach((question,index)=>run('INSERT INTO ChiTietBaiLam(maBaiLam,thuTuCau,maCauHoi) VALUES(?,?,?)','BL_DANG_LAM',index+1,question.maCauHoi));
  const reportStart = localDateTime(new Date(today.getTime()-2*86400000)).slice(0,10);
  run('INSERT INTO BaoCaoKetQua VALUES(?,?,?,?)','BC_MAU',localDateTime(today).slice(0,10),`${reportStart} - ${localDateTime(today).slice(0,10)}`,'gv001');
  run('INSERT INTO ChiTietBaoCao VALUES(?,?)','BC_MAU','BL_MAU_001');
  run('INSERT INTO ChiTietBaoCao VALUES(?,?)','BC_MAU','BL_MAU_002');
  run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)',now(),'Khởi tạo dữ liệu mẫu','admin');
}


function seedSubmittedAttempt(id:string,userId:string,targetCorrect:number,daysAgo:number){
  const started = new Date(Date.now()-daysAgo*86400000-30*60000);
  const submitted = new Date(started.getTime()+20*60000);
  const startAt = localDateTime(started), submittedAt = localDateTime(submitted);
  run('INSERT INTO BaiLam VALUES(?,?,?,?,?,?)',id,startAt,submittedAt,'\u0110\u00e3 n\u1ed9p',userId,'CA_MAU');
  const questions = all<{maCauHoi:string}>("SELECT maCauHoi FROM ChiTietDeThi WHERE maDe='DE_MAU' ORDER BY maCauHoi");
  let correct = 0;
  questions.forEach((question,index)=>{
    const choices = all<{maPhuongAn:string;laDapAnDung:number}>('SELECT maPhuongAn,laDapAnDung FROM PhuongAn WHERE maCauHoi=? ORDER BY maPhuongAn',question.maCauHoi);
    const right = choices.find(choice=>choice.laDapAnDung===1);
    const wrong = choices.find(choice=>choice.laDapAnDung===0);
    const selected = index<targetCorrect ? right : wrong;
    if(selected?.laDapAnDung===1) correct++;
    run('INSERT INTO ChiTietBaiLam VALUES(?,?,?,?,?)',id,index+1,submittedAt,question.maCauHoi,selected?.maPhuongAn??null);
  });
  const total=questions.length,score=total?Math.round(correct/total*1000)/100:0;
  run('INSERT INTO KetQuaThi VALUES(?,?,?,?,?,?)',id,score,correct,total-correct,20*60,submittedAt);
}

seed();
