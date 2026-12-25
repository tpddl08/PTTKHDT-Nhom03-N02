import { all, one, run, now, localDateTime, passwordHash } from '../repositories/sqlite-query.repository.js';

function seed() {
  if ((one<{ count: number }>('SELECT COUNT(*) AS count FROM NguoiDung')?.count ?? 0) > 0) return;

  const today = new Date();
  const todayDate = localDateTime(today).slice(0, 10);
  const pastOpen = localDateTime(new Date(today.getTime() - 4 * 86400000));
  const pastClose = localDateTime(new Date(today.getTime() - 3 * 86400000));
  const openNow = localDateTime(new Date(today.getTime() - 3600000));
  const closeLater = localDateTime(new Date(today.getTime() + 3 * 3600000));
  const futureOpen = localDateTime(new Date(today.getTime() + 86400000));
  const futureClose = localDateTime(new Date(today.getTime() + 27 * 3600000));

  // 1. Người dùng (mật khẩu mặc định: 12345678) - đủ mọi vai trò & trạng thái
  const users: Array<[string, string, string, string, string, string | null, string | null, string | null, string | null]> = [
    ['admin', 'Quản trị viên hệ thống', '1990-01-01', 'Hoạt động', 'QuanTriVien', null, null, null, null],
    ['gv001', 'Nguyễn Minh Tuấn', '1985-05-10', 'Hoạt động', 'GiaoVien', null, null, 'GV001', 'Toán học'],
    ['gv002', 'Trần Thị Lan', '1987-08-22', 'Hoạt động', 'GiaoVien', null, null, 'GV002', 'Vật lý'],
    ['gv003', 'Lê Hoàng Nam', '1986-11-14', 'Hoạt động', 'GiaoVien', null, null, 'GV003', 'Hóa học'],
    ['gv004', 'Phạm Thu Hà', '1988-04-18', 'Hoạt động', 'GiaoVien', null, null, 'GV004', 'Tiếng Anh'],
    ['hs10-01', 'Phạm Gia Huy', '2010-02-11', 'Hoạt động', 'HocSinh', 'HS1001', '10A1', null, null],
    ['hs11-01', 'Võ Thị Mai', '2009-06-20', 'Hoạt động', 'HocSinh', 'HS1101', '11A1', null, null],
    ['hs001', 'Nguyễn Văn A', '2008-03-15', 'Hoạt động', 'HocSinh', 'HS1201', '12A1', null, null],
    ['hs002', 'Phạm Minh B', '2008-09-04', 'Hoạt động', 'HocSinh', 'HS1202', '12A1', null, null],
    ['hs003', 'Trần Thị C', '2008-07-22', 'Hoạt động', 'HocSinh', 'HS1203', '12A2', null, null],
    ['hs004', 'Đỗ Quốc Dũng', '2008-12-01', 'Bị khóa', 'HocSinh', 'HS1204', '12A2', null, null],
  ];
  for (const [id, name, birth, status, role, student, group, teacher, subject] of users) {
    run(
      'INSERT INTO NguoiDung VALUES(?,?,?,?,?,?,?,?,?,?)',
      id, name, birth, passwordHash('12345678'), status, role, student, group, teacher, subject
    );
  }

  // 2. Môn học (đúng theo RDM mới: maMon, tenMon)
  for (const [id, name] of [
    ['TOAN', 'Toán học'],
    ['LY', 'Vật lý'],
    ['HOA', 'Hóa học'],
    ['ANH', 'Tiếng Anh'],
  ]) {
    run('INSERT INTO MonHoc VALUES(?,?)', id, name);
  }

  // 4. Cấu trúc bài thi (mỗi đề 10 câu, chia rõ theo khối 10 / 11 / 12)
  const structures: Array<[string, number, number, string]> = [
    ['CT-K10-TOAN-GK', 10, 45, 'TOAN'],
    ['CT-K11-LY-GK', 10, 45, 'LY'],
    ['CT-K12-TOAN-HK1', 10, 60, 'TOAN'],
    ['CT-K12-LY-HK1', 10, 45, 'LY'],
    ['CT-K12-HOA-HK1', 10, 45, 'HOA'],
  ];
  for (const s of structures) run('INSERT INTO CauTrucBaiThi VALUES(?,?,?,?)', ...s);

  // 5. Phân bổ câu hỏi theo chương / mức độ
  const allocations: Array<[string, string, string, number]> = [
    ['CT-K10-TOAN-GK', 'K10 - Chương 1: Mệnh đề & Tập hợp', 'Nhận biết', 5],
    ['CT-K10-TOAN-GK', 'K10 - Chương 2: Bất phương trình', 'Thông hiểu', 5],
    ['CT-K11-LY-GK', 'K11 - Chương 1: Dao động điều hòa', 'Nhận biết', 5],
    ['CT-K11-LY-GK', 'K11 - Chương 2: Sóng cơ', 'Thông hiểu', 5],
    ['CT-K12-TOAN-HK1', 'K12 - Chương 1: Hàm số', 'Nhận biết', 5],
    ['CT-K12-TOAN-HK1', 'K12 - Chương 2: Mũ - Logarit', 'Thông hiểu', 5],
    ['CT-K12-LY-HK1', 'K12 - Chương 1: Cơ học', 'Nhận biết', 5],
    ['CT-K12-LY-HK1', 'K12 - Chương 2: Nhiệt học', 'Thông hiểu', 5],
    ['CT-K12-HOA-HK1', 'K12 - Chương 1: Este - Lipit', 'Nhận biết', 5],
    ['CT-K12-HOA-HK1', 'K12 - Chương 2: Cacbohidrat', 'Thông hiểu', 5],
  ];
  for (const a of allocations) run('INSERT INTO PhanBoCauHoi VALUES(?,?,?,?)', ...a);

  // 6. Ngân hàng câu hỏi (50 câu: mỗi đề thi chính thức 10 câu)
  const questions: Array<[string, string, string, string, string, string[], number]> = [
    // Khối 10 - Toán (10 câu)
    ['CH-K10-T01', 'Phủ định của mệnh đề "Mọi số thực x đều thỏa x² ≥ 0" là gì?', 'K10 - Chương 1: Mệnh đề & Tập hợp', 'Nhận biết', 'TOAN', ['Tồn tại x ∈ R: x² < 0', 'Tồn tại x ∈ R: x² > 0', 'Mọi x ∈ R: x² < 0', 'Không tồn tại x'], 0],
    ['CH-K10-T02', 'Tập hợp A = {1, 2, 3} có bao nhiêu tập con?', 'K10 - Chương 1: Mệnh đề & Tập hợp', 'Nhận biết', 'TOAN', ['3', '6', '8', '9'], 2],
    ['CH-K10-T03', 'Giao của hai tập hợp A = {1, 2, 3} và B = {2, 3, 4} là:', 'K10 - Chương 1: Mệnh đề & Tập hợp', 'Nhận biết', 'TOAN', ['{1, 4}', '{2, 3}', '{1, 2, 3, 4}', '∅'], 1],
    ['CH-K10-T04', 'Hợp của hai tập hợp A = {1, 2} và B = {2, 3} là:', 'K10 - Chương 1: Mệnh đề & Tập hợp', 'Nhận biết', 'TOAN', ['{2}', '{1, 3}', '{1, 2, 3}', '{1, 2}'], 2],
    ['CH-K10-T05', 'Ký hiệu nào biểu thị tập hợp số thực?', 'K10 - Chương 1: Mệnh đề & Tập hợp', 'Nhận biết', 'TOAN', ['ℕ', 'ℤ', 'ℚ', 'ℝ'], 3],
    ['CH-K10-T06', 'Nghiệm của bất phương trình 2x - 4 > 0 là:', 'K10 - Chương 2: Bất phương trình', 'Thông hiểu', 'TOAN', ['x > 2', 'x < 2', 'x ≥ 2', 'x > -2'], 0],
    ['CH-K10-T07', 'Điểm nào thuộc miền nghiệm của bất phương trình x + y ≤ 3?', 'K10 - Chương 2: Bất phương trình', 'Thông hiểu', 'TOAN', ['(2, 2)', '(1, 1)', '(3, 1)', '(4, 0)'], 1],
    ['CH-K10-T08', 'Nghiệm của bất phương trình 3x + 6 ≤ 0 là:', 'K10 - Chương 2: Bất phương trình', 'Thông hiểu', 'TOAN', ['x ≤ -2', 'x ≥ -2', 'x ≤ 2', 'x < -2'], 0],
    ['CH-K10-T09', 'Giá trị x = 0 có thuộc miền nghiệm của 2x - 1 < 0 không?', 'K10 - Chương 2: Bất phương trình', 'Thông hiểu', 'TOAN', ['Có', 'Không', 'Chỉ khi x > 0', 'Không xác định'], 0],
    ['CH-K10-T10', 'Miền nghiệm của bất phương trình y ≥ 0 trên mặt phẳng Oxy là:', 'K10 - Chương 2: Bất phương trình', 'Thông hiểu', 'TOAN', ['Nửa mặt phẳng phía trên trục Ox', 'Nửa mặt phẳng phía dưới trục Ox', 'Bên trái trục Oy', 'Bên phải trục Oy'], 0],

    // Khối 11 - Vật lý (10 câu)
    ['CH-K11-L01', 'Chu kỳ dao động điều hòa là:', 'K11 - Chương 1: Dao động điều hòa', 'Nhận biết', 'LY', ['Thời gian thực hiện 1 dao động toàn phần', 'Số dao động trong 1 giây', 'Quãng đường đi trong 1 giây', 'Biên độ cực đại'], 0],
    ['CH-K11-L02', 'Tần số góc ω liên hệ với chu kỳ T theo công thức nào?', 'K11 - Chương 1: Dao động điều hòa', 'Nhận biết', 'LY', ['ω = 2π/T', 'ω = 2πT', 'ω = T/2π', 'ω = 1/T'], 0],
    ['CH-K11-L03', 'Đơn vị của tần số dao động trong hệ SI là:', 'K11 - Chương 1: Dao động điều hòa', 'Nhận biết', 'LY', ['Giây (s)', 'Hertz (Hz)', 'Mét (m)', 'Radian (rad)'], 1],
    ['CH-K11-L04', 'Trong dao động điều hòa x = Acos(ωt + φ), đại lượng A là:', 'K11 - Chương 1: Dao động điều hòa', 'Nhận biết', 'LY', ['Tần số', 'Chu kỳ', 'Biên độ', 'Pha ban đầu'], 2],
    ['CH-K11-L05', 'Khi vật đi qua vị trí cân bằng thì tốc độ của vật:', 'K11 - Chương 1: Dao động điều hòa', 'Nhận biết', 'LY', ['Bằng 0', 'Đạt cực đại', 'Bằng một nửa cực đại', 'Không đổi'], 1],
    ['CH-K11-L06', 'Bước sóng λ là quãng đường sóng truyền được trong:', 'K11 - Chương 2: Sóng cơ', 'Thông hiểu', 'LY', ['1 giây', '1 chu kỳ', 'nửa chu kỳ', '2 chu kỳ'], 1],
    ['CH-K11-L07', 'Sóng cơ không truyền được trong môi trường nào?', 'K11 - Chương 2: Sóng cơ', 'Thông hiểu', 'LY', ['Chất rắn', 'Chất lỏng', 'Chất khí', 'Chân không'], 3],
    ['CH-K11-L08', 'Công thức liên hệ giữa tốc độ truyền sóng v, bước sóng λ và tần số f là:', 'K11 - Chương 2: Sóng cơ', 'Thông hiểu', 'LY', ['v = λf', 'v = λ/f', 'v = f/λ', 'v = λ + f'], 0],
    ['CH-K11-L09', 'Sóng ngang là sóng có phương dao động của các phần tử:', 'K11 - Chương 2: Sóng cơ', 'Thông hiểu', 'LY', ['Trùng phương truyền sóng', 'Vuông góc với phương truyền sóng', 'Song song mặt đất', 'Không đổi'], 1],
    ['CH-K11-L10', 'Tần số sóng âm nghe được của tai người nằm trong khoảng:', 'K11 - Chương 2: Sóng cơ', 'Thông hiểu', 'LY', ['16 Hz đến 20 kHz', '1 Hz đến 100 Hz', 'Trên 20 kHz', 'Dưới 16 Hz'], 0],

    // Khối 12 - Toán (10 câu)
    ['CH-K12-T01', 'Đạo hàm của hàm số y = x² là gì?', 'K12 - Chương 1: Hàm số', 'Nhận biết', 'TOAN', ['2x', 'x', 'x²', '2'], 0],
    ['CH-K12-T02', 'Nghiệm của phương trình x² = 9 là gì?', 'K12 - Chương 1: Hàm số', 'Nhận biết', 'TOAN', ['3', '±3', '9', '0'], 1],
    ['CH-K12-T03', 'Đạo hàm của hàm số y = x³ là gì?', 'K12 - Chương 1: Hàm số', 'Nhận biết', 'TOAN', ['3x²', 'x²', '3x', 'x³'], 0],
    ['CH-K12-T04', 'Đạo hàm của hàm số y = sin(x) là gì?', 'K12 - Chương 1: Hàm số', 'Nhận biết', 'TOAN', ['-sin(x)', 'cos(x)', 'tan(x)', '1'], 1],
    ['CH-K12-T05', 'Đạo hàm của hàm số y = cos(x) là gì?', 'K12 - Chương 1: Hàm số', 'Nhận biết', 'TOAN', ['sin(x)', '-sin(x)', 'cos(x)', '-cos(x)'], 1],
    ['CH-K12-T06', 'Giá trị của log₁₀(100) bằng bao nhiêu?', 'K12 - Chương 2: Mũ - Logarit', 'Thông hiểu', 'TOAN', ['1', '2', '10', '100'], 1],
    ['CH-K12-T07', 'Nếu 2ˣ = 8 thì x bằng bao nhiêu?', 'K12 - Chương 2: Mũ - Logarit', 'Thông hiểu', 'TOAN', ['2', '3', '4', '8'], 1],
    ['CH-K12-T08', 'Giá trị của log₂(8) bằng bao nhiêu?', 'K12 - Chương 2: Mũ - Logarit', 'Thông hiểu', 'TOAN', ['2', '3', '4', '8'], 1],
    ['CH-K12-T09', 'Nếu 2ˣ = 16 thì x bằng bao nhiêu?', 'K12 - Chương 2: Mũ - Logarit', 'Thông hiểu', 'TOAN', ['2', '3', '4', '8'], 2],
    ['CH-K12-T10', 'Giá trị của log₃(27) bằng bao nhiêu?', 'K12 - Chương 2: Mũ - Logarit', 'Thông hiểu', 'TOAN', ['2', '3', '4', '9'], 1],

    // Khối 12 - Vật lý (10 câu)
    ['CH-K12-L01', 'Đơn vị lực trong hệ SI là gì?', 'K12 - Chương 1: Cơ học', 'Nhận biết', 'LY', ['Joule', 'Newton', 'Watt', 'Pascal'], 1],
    ['CH-K12-L02', 'Vật khối lượng 2 kg có gia tốc 3 m/s². Hợp lực là bao nhiêu?', 'K12 - Chương 1: Cơ học', 'Nhận biết', 'LY', ['5 N', '6 N', '1.5 N', '9 N'], 1],
    ['CH-K12-L03', 'Vật chuyển động đều vận tốc 10 m/s trong 5 s. Quãng đường là bao nhiêu?', 'K12 - Chương 1: Cơ học', 'Nhận biết', 'LY', ['2 m', '15 m', '50 m', '5 m'], 2],
    ['CH-K12-L04', 'Đơn vị công trong hệ SI là gì?', 'K12 - Chương 1: Cơ học', 'Nhận biết', 'LY', ['Newton', 'Joule', 'Watt', 'Pascal'], 1],
    ['CH-K12-L05', 'Đơn vị công suất trong hệ SI là gì?', 'K12 - Chương 1: Cơ học', 'Nhận biết', 'LY', ['Joule', 'Newton', 'Watt', 'Tesla'], 2],
    ['CH-K12-L06', 'Đơn vị nhiệt độ trong hệ SI là:', 'K12 - Chương 2: Nhiệt học', 'Thông hiểu', 'LY', ['Độ C', 'Kelvin (K)', 'Độ F', 'Joule'], 1],
    ['CH-K12-L07', 'Quá trình biến đổi trạng thái ở nhiệt độ không đổi gọi là:', 'K12 - Chương 2: Nhiệt học', 'Thông hiểu', 'LY', ['Đẳng áp', 'Đẳng tích', 'Đẳng nhiệt', 'Đoạn nhiệt'], 2],
    ['CH-K12-L08', 'Công thức định luật Boyle cho quá trình đẳng nhiệt là:', 'K12 - Chương 2: Nhiệt học', 'Thông hiểu', 'LY', ['pV = hằng số', 'V/T = hằng số', 'p/T = hằng số', 'p + V = hằng số'], 0],
    ['CH-K12-L09', 'Nhiệt lượng cần truyền để làm nóng chảy hoàn toàn 1 kg chất rắn ở nhiệt độ nóng chảy gọi là:', 'K12 - Chương 2: Nhiệt học', 'Thông hiểu', 'LY', ['Nhiệt dung riêng', 'Nhiệt nóng chảy riêng', 'Nhiệt hóa hơi riêng', 'Nội năng'], 1],
    ['CH-K12-L10', 'Đơn vị áp suất trong hệ SI là:', 'K12 - Chương 2: Nhiệt học', 'Thông hiểu', 'LY', ['Newton', 'Pascal (Pa)', 'Joule', 'Watt'], 1],

    // Khối 12 - Hóa học (10 câu)
    ['CH-K12-H01', 'Công thức tổng quát của este no, đơn chức, mạch hở là:', 'K12 - Chương 1: Este - Lipit', 'Nhận biết', 'HOA', ['CₙH₂ₙO₂ (n ≥ 2)', 'CₙH₂ₙ₊₂O', 'CₙH₂ₙO', 'CₙH₂ₙ₋₂O₂'], 0],
    ['CH-K12-H02', 'Chất nào sau đây có mùi chuối chín?', 'K12 - Chương 1: Este - Lipit', 'Nhận biết', 'HOA', ['Etyl axetat', 'Isoamyl axetat', 'Metyl fomat', 'Metyl axetat'], 1],
    ['CH-K12-H03', 'Phản ứng thủy phân este trong môi trường kiềm gọi là:', 'K12 - Chương 1: Este - Lipit', 'Nhận biết', 'HOA', ['Phản ứng xà phòng hóa', 'Phản ứng trùng ngưng', 'Phản ứng thế', 'Phản ứng cộng'], 0],
    ['CH-K12-H04', 'Chất béo là trieste của axit béo với chất nào?', 'K12 - Chương 1: Este - Lipit', 'Nhận biết', 'HOA', ['Etanol', 'Glixerol', 'Metanol', 'Etylen glicol'], 1],
    ['CH-K12-H05', 'Tên gọi của este CH₃COOCH₃ là:', 'K12 - Chương 1: Este - Lipit', 'Nhận biết', 'HOA', ['Etyl axetat', 'Metyl axetat', 'Metyl fomat', 'Etyl fomat'], 1],
    ['CH-K12-H06', 'Công thức phân tử của glucozơ là:', 'K12 - Chương 2: Cacbohidrat', 'Thông hiểu', 'HOA', ['C₆H₁₂O₆', 'C₁₂H₂₂O₁₁', '(C₆H₁₀O₅)ₙ', 'C₂H₄O₂'], 0],
    ['CH-K12-H07', 'Chất nào thuộc loại đisaccarit?', 'K12 - Chương 2: Cacbohidrat', 'Thông hiểu', 'HOA', ['Glucozơ', 'Fructozơ', 'Saccarozơ', 'Tinh bột'], 2],
    ['CH-K12-H08', 'Dung dịch nào làm xanh quỳ tím?', 'K12 - Chương 2: Cacbohidrat', 'Thông hiểu', 'HOA', ['Glucozơ', 'Saccarozơ', 'Natri hiđroxit (NaOH)', 'Tinh bột'], 2],
    ['CH-K12-H09', 'Thuốc thử để nhận biết hồ tinh bột là:', 'K12 - Chương 2: Cacbohidrat', 'Thông hiểu', 'HOA', ['Dung dịch I₂', 'Dung dịch NaCl', 'Nước cất', 'Dung dịch HCl'], 0],
    ['CH-K12-H10', 'Sản phẩm cuối cùng của quá trình thủy phân hoàn toàn tinh bột là:', 'K12 - Chương 2: Cacbohidrat', 'Thông hiểu', 'HOA', ['Fructozơ', 'Glucozơ', 'Saccarozơ', 'Xenlulozơ'], 1],
  ];

  for (const [qid, body, chapter, level, subject, choices, correct] of questions) {
    run('INSERT INTO CauHoi VALUES(?,?,?,?,?)', qid, body, chapter, level, subject);
    choices.forEach((choice, index) => {
      run('INSERT INTO PhuongAn VALUES(?,?,?,?)', `${qid}-A${index + 1}`, choice, index === correct ? 1 : 0, qid);
    });
  }

  // 7. Đề thi chính thức (chia rõ theo khối 10 / 11 / 12, mỗi đề 10 câu)
  const exams: Array<[string, string, string, string, string]> = [
    ['DE-K10-TOAN-01', 'Chờ mở', 'CT-K10-TOAN-GK', 'gv001', "SELECT maCauHoi FROM CauHoi WHERE maCauHoi LIKE 'CH-K10-T%' ORDER BY maCauHoi"],
    ['DE-K11-LY-01', 'Chờ mở', 'CT-K11-LY-GK', 'gv002', "SELECT maCauHoi FROM CauHoi WHERE maCauHoi LIKE 'CH-K11-L%' ORDER BY maCauHoi"],
    ['DE-K12-TOAN-01', 'Đang mở', 'CT-K12-TOAN-HK1', 'gv001', "SELECT maCauHoi FROM CauHoi WHERE maCauHoi LIKE 'CH-K12-T%' ORDER BY maCauHoi"],
    ['DE-K12-LY-01', 'Đang mở', 'CT-K12-LY-HK1', 'gv002', "SELECT maCauHoi FROM CauHoi WHERE maCauHoi LIKE 'CH-K12-L%' ORDER BY maCauHoi"],
    ['DE-K12-HOA-01', 'Đã kết thúc', 'CT-K12-HOA-HK1', 'gv003', "SELECT maCauHoi FROM CauHoi WHERE maCauHoi LIKE 'CH-K12-H%' ORDER BY maCauHoi"],
  ];
  for (const [deId, status, structId, creator, query] of exams) {
    run('INSERT INTO DeThi VALUES(?,?,?,?,?,?)', deId, todayDate, 10, status, structId, creator);
    for (const q of all<{ maCauHoi: string }>(query)) {
      run('INSERT INTO ChiTietDeThi VALUES(?,?)', deId, q.maCauHoi);
    }
  }

  // 8. Ca thi chính thức (chia rõ theo khối 10 / 11 / 12)
  const calls: Array<[string, string, string, string, number, string, string, string]> = [
    ['CA-K10-TOAN-01', 'Khối 10 - Kiểm tra Giữa kỳ 1 Toán học', futureOpen, futureClose, 2, 'Chờ mở', 'DE-K10-TOAN-01', 'admin'],
    ['CA-K11-LY-01', 'Khối 11 - Kiểm tra Giữa kỳ 1 Vật lý', futureOpen, futureClose, 2, 'Chờ mở', 'DE-K11-LY-01', 'admin'],
    ['CA-K12-TOAN-01', 'Khối 12 - Kỳ thi Học kỳ 1 Toán học', openNow, closeLater, 2, 'Đang mở', 'DE-K12-TOAN-01', 'admin'],
    ['CA-K12-LY-01', 'Khối 12 - Kỳ thi Học kỳ 1 Vật lý', openNow, closeLater, 2, 'Đang mở', 'DE-K12-LY-01', 'admin'],
    ['CA-K12-HOA-01', 'Khối 12 - Kỳ thi Học kỳ 1 Hóa học', pastOpen, pastClose, 1, 'Đã kết thúc', 'DE-K12-HOA-01', 'admin'],
  ];
  for (const c of calls) run('INSERT INTO CaThi VALUES(?,?,?,?,?,?,?,?)', ...c);

  // 9. Bài làm & Kết quả thi
  const activeStart = localDateTime(new Date(today.getTime() - 5 * 60000));
  run('INSERT INTO BaiLam VALUES(?,?,NULL,?,?,?)', 'BL-K12-T01-HS001', activeStart, 'Đang làm', 'hs001', 'CA-K12-TOAN-01');
  const activeQuestions = all<{ maCauHoi: string }>("SELECT maCauHoi FROM ChiTietDeThi WHERE maDe='DE-K12-TOAN-01' ORDER BY maCauHoi");
  activeQuestions.forEach((q, i) => {
    run('INSERT INTO ChiTietBaiLam(maBaiLam,thuTuCau,maCauHoi) VALUES(?,?,?)', 'BL-K12-T01-HS001', i + 1, q.maCauHoi);
  });

  seedSubmittedAttempt('BL-K12-T01-HS002', 'hs002', 'CA-K12-TOAN-01', 'DE-K12-TOAN-01', 8, 1);
  seedSubmittedAttempt('BL-K12-T01-HS003', 'hs003', 'CA-K12-TOAN-01', 'DE-K12-TOAN-01', 7, 1);
  seedSubmittedAttempt('BL-K12-H01-HS001', 'hs001', 'CA-K12-HOA-01', 'DE-K12-HOA-01', 8, 3);
  seedSubmittedAttempt('BL-K12-H01-HS002', 'hs002', 'CA-K12-HOA-01', 'DE-K12-HOA-01', 9, 3);
  seedSubmittedAttempt('BL-K12-H01-HS003', 'hs003', 'CA-K12-HOA-01', 'DE-K12-HOA-01', 6, 3);

  // 10. Báo cáo kết quả & Nhật ký hệ thống
  const reportStart = localDateTime(new Date(today.getTime() - 4 * 86400000)).slice(0, 10);
  run('INSERT INTO BaoCaoKetQua VALUES(?,?,?,?)', 'BC-K12-HOA-01', todayDate, `${reportStart} - ${todayDate}`, 'gv003');
  for (const blId of ['BL-K12-H01-HS001', 'BL-K12-H01-HS002', 'BL-K12-H01-HS003']) {
    run('INSERT INTO ChiTietBaoCao VALUES(?,?)', 'BC-K12-HOA-01', blId);
  }
  run('INSERT INTO NhatKy(thoiGian,noiDung,maNguoiDung) VALUES(?,?,?)', now(), 'Khởi tạo dữ liệu kỳ thi chính thức khối 10/11/12', 'admin');
}

function seedSubmittedAttempt(id: string, userId: string, callId: string, examId: string, targetCorrect: number, daysAgo: number) {
  const started = new Date(Date.now() - daysAgo * 86400000 - 30 * 60000);
  const submitted = new Date(started.getTime() + 18 * 60000);
  const startAt = localDateTime(started);
  const submittedAt = localDateTime(submitted);
  run('INSERT INTO BaiLam VALUES(?,?,?,?,?,?)', id, startAt, submittedAt, 'Đã nộp', userId, callId);

  const questions = all<{ maCauHoi: string }>('SELECT maCauHoi FROM ChiTietDeThi WHERE maDe=? ORDER BY maCauHoi', examId);
  let correct = 0;
  questions.forEach((question, index) => {
    const choices = all<{ maPhuongAn: string; laDapAnDung: number }>(
      'SELECT maPhuongAn,laDapAnDung FROM PhuongAn WHERE maCauHoi=? ORDER BY maPhuongAn',
      question.maCauHoi
    );
    const right = choices.find(c => c.laDapAnDung === 1);
    const wrong = choices.find(c => c.laDapAnDung === 0);
    const selected = index < targetCorrect ? right : wrong;
    if (selected?.laDapAnDung === 1) correct++;
    run('INSERT INTO ChiTietBaiLam VALUES(?,?,?,?,?)', id, index + 1, submittedAt, question.maCauHoi, selected?.maPhuongAn ?? null);
  });
  const total = questions.length;
  const score = total ? Math.round((correct / total) * 1000) / 100 : 0;
  run('INSERT INTO KetQuaThi VALUES(?,?,?,?,?,?)', id, score, correct, total - correct, 18 * 60, submittedAt);
}

seed();
