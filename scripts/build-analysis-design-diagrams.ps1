$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$assetDir = Join-Path $root 'analysis-design-diagrams'
$ucDir = Join-Path $root 'report-diagrams'
$outFile = Join-Path $root 'BIEU_DO_PHAN_TICH_THIET_KE_LIFEHUB_THEO_MAU.docx'
New-Item -ItemType Directory -Path $assetDir -Force | Out-Null

$C = @{
  ink='#25324A'; muted='#748198'; purple='#6258D9'; purpleSoft='#F1EFFF';
  blue='#4777C9'; blueSoft='#EDF4FF'; teal='#16866C'; tealSoft='#EAF8F2';
  amber='#B8781A'; amberSoft='#FFF4E2'; red='#C65B56'; redSoft='#FFF0EE';
  line='#AAB4C5'; border='#DDE3ED'; paper='#F4F6FB'; white='#FFFFFF';
  navy='#1E2841'; navySoft='#E9ECF6';
}
$script:fontKicker=[Drawing.Font]::new('Segoe UI',11,[Drawing.FontStyle]::Bold)
$script:fontTitle=[Drawing.Font]::new('Segoe UI',23,[Drawing.FontStyle]::Bold)
$script:fontSub=[Drawing.Font]::new('Segoe UI',12,[Drawing.FontStyle]::Regular)
$script:fontNode=[Drawing.Font]::new('Segoe UI',13,[Drawing.FontStyle]::Regular)
$script:fontSmall=[Drawing.Font]::new('Segoe UI',10,[Drawing.FontStyle]::Regular)
$script:fontStrong=[Drawing.Font]::new('Segoe UI',12,[Drawing.FontStyle]::Bold)
$script:assets=[Collections.Generic.List[object]]::new()

function Brush([string]$color){ return [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($color)) }
function Text($g,[string]$value,$font,[string]$color,[Drawing.RectangleF]$rect,[string]$align='Near'){
  $b=Brush $color;$f=[Drawing.StringFormat]::new();$f.Alignment=[Drawing.StringAlignment]::$align;$f.LineAlignment=[Drawing.StringAlignment]::Center;$f.Trimming=[Drawing.StringTrimming]::EllipsisWord
  [void]$g.DrawString($value,$font,$b,$rect,$f);$f.Dispose();$b.Dispose()
}
function NewCanvas([string]$kicker,[string]$title){
  $bmp=[Drawing.Bitmap]::new(1500,850);$g=[Drawing.Graphics]::FromImage($bmp);$g.SmoothingMode=[Drawing.Drawing2D.SmoothingMode]::AntiAlias;$g.TextRenderingHint=[Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([Drawing.ColorTranslator]::FromHtml($C.paper));$wb=Brush $C.white;[void]$g.FillRectangle($wb,20,18,1460,814);$wb.Dispose()
  $pb=Brush $C.purple;[void]$g.FillRectangle($pb,20,18,7,814);$pb.Dispose()
  Text $g $kicker $script:fontKicker $C.purple ([Drawing.RectangleF]::new(58,34,760,22))
  Text $g $title $script:fontTitle $C.ink ([Drawing.RectangleF]::new(58,61,1370,42))
  return @{Bitmap=$bmp;Graphics=$g}
}
function SaveCanvas($canvas,[string]$fileName){
  $path=Join-Path $assetDir $fileName;$canvas.Bitmap.Save($path,[Drawing.Imaging.ImageFormat]::Png);$canvas.Graphics.Dispose();$canvas.Bitmap.Dispose();return $path
}
function Rounded($g,[Drawing.RectangleF]$r,[string]$fill,[string]$stroke,[single]$thick=1.5){
  $b=Brush $fill;$p=[Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml($stroke),$thick);[void]$g.FillRectangle($b,$r);[void]$g.DrawRectangle($p,$r.X,$r.Y,$r.Width,$r.Height);$b.Dispose();$p.Dispose()
}
function Arrow($g,[single]$x1,[single]$y1,[single]$x2,[single]$y2,[string]$color=$C.line,[string]$label='',[bool]$dashed=$false){
  $p=[Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml($color),2);$p.EndCap=[Drawing.Drawing2D.LineCap]::Triangle;if($dashed){$p.DashStyle=[Drawing.Drawing2D.DashStyle]::Dash};[void]$g.DrawLine($p,$x1,$y1,$x2,$y2)
  if($label){$mx=($x1+$x2)/2;$my=($y1+$y2)/2;Text $g $label $script:fontSmall $color ([Drawing.RectangleF]::new(($mx-65),($my-20),130,17)) 'Center'};$p.Dispose()
}
function AddAsset([string]$section,[string]$title,[string]$caption,[string]$path,[string]$note=''){
  $script:assets.Add([pscustomobject]@{Section=$section;Title=$title;Caption=$caption;Path=$path;Note=$note})
}
function Card($g,[single]$x,[single]$y,[single]$w,[single]$h,[string]$title,[string[]]$body,[string]$accent=$C.purple){
  $r=[Drawing.RectangleF]::new($x,$y,$w,$h);Rounded $g $r $C.white $C.border 1.5;$ab=Brush $accent;[void]$g.FillRectangle($ab,$x,$y,6,$h);$ab.Dispose()
  Text $g $title $script:fontStrong $C.ink ([Drawing.RectangleF]::new(($x+18),($y+9),($w-34),25))
  $line=0;foreach($s in $body){Text $g $s $script:fontSmall $C.muted ([Drawing.RectangleF]::new(($x+18),($y+38+($line*19)),($w-34),18));$line++}
}

# 1. Kiến trúc thành phần: app cá nhân, admin web, API và SQLite.
$c=NewCanvas 'A · KIẾN TRÚC' 'Kiến trúc tổng thể hệ thống LifeHub'
$g=$c.Graphics
Card $g 75 250 290 205 'ỨNG DỤNG CÁ NHÂN · CHÍNH' @('React 18 · Vite','Capacitor / Android','Công việc · lịch · mục tiêu','thói quen · tài chính · ghi chú') $C.purple
Card $g 75 500 290 170 'WEBSITE QUẢN TRỊ · PHỤ' @('React entry admin.html','Dashboard · tài khoản','phản hồi · audit log') $C.blue
Card $g 480 330 260 225 'REST API' @('Express routes','JWT authentication','requireAuth / requireAdmin','Controllers · Services') $C.teal
Card $g 870 250 250 205 'SQLITE' @('node:sqlite','Quan hệ và chỉ mục','Dữ liệu theo user_id') $C.amber
Card $g 870 500 250 170 'GEMINI API · TÙY CHỌN' @('Chỉ backend gọi dịch vụ','Cấu hình GEMINI_API_KEY','Không có khóa: Local AI') $C.purple
Arrow $g 365 350 480 390 $C.purple 'JSON / HTTPS'
Arrow $g 365 570 480 500 $C.blue 'JSON / HTTPS'
Arrow $g 740 385 870 340 $C.teal 'Truy vấn SQL'
Arrow $g 740 500 870 580 $C.purple 'Ngữ cảnh AI'
Text $g 'Dữ liệu cá nhân lưu ở máy chủ; ứng dụng di động là giao diện người dùng trọng tâm.' $script:fontSmall $C.muted ([Drawing.RectangleF]::new(480,700,640,28)) 'Center'
$p=SaveCanvas $c '01-kien-truc-tong-the.png';AddAsset 'A. Kiến trúc và phạm vi' 'Kiến trúc tổng thể' 'Hình 2.1. Kiến trúc tổng thể hệ thống LifeHub' $p

# 2. Tổng quan tác nhân và nhóm use case.
$c=NewCanvas 'B · TÁC NHÂN & CHỨC NĂNG' 'Tác nhân và nhóm chức năng hệ thống'
$g=$c.Graphics
Card $g 65 185 260 125 'KHÁCH' @('Đăng ký','Đăng nhập / khôi phục mật khẩu') $C.blue
Card $g 65 350 260 205 'NGƯỜI DÙNG CÁ NHÂN' @('Quản lý dữ liệu cá nhân','Xem tổng quan và báo cáo','Dùng app di động là chính') $C.purple
Card $g 65 610 260 125 'QUẢN TRỊ VIÊN' @('Tài khoản admin','Dùng website quản trị') $C.teal
Rounded $g ([Drawing.RectangleF]::new(390,145,1020,625)) $C.white $C.border 2
Text $g 'HỆ THỐNG LIFEHUB' $script:fontStrong $C.ink ([Drawing.RectangleF]::new(420,158,900,30))
Card $g 440 215 420 190 'QUẢN LÝ CÁ NHÂN' @('Công việc · sự kiện','Mục tiêu · thói quen','Thu chi · ngân sách · ghi chú') $C.purple
Card $g 935 215 420 190 'TỔNG HỢP VÀ HỖ TRỢ' @('Dashboard và thống kê','Thông báo · xuất CSV/JSON','Trợ lý theo ngữ cảnh (API)') $C.blue
Card $g 440 475 420 190 'TÀI KHOẢN VÀ DỮ LIỆU' @('Hồ sơ · đổi mật khẩu','JWT · phạm vi user_id','Xuất / xóa dữ liệu') $C.teal
Card $g 935 475 420 190 'QUẢN TRỊ HỆ THỐNG' @('Tìm kiếm tài khoản','Khóa / mở khóa · đổi vai trò','Phản hồi · nhật ký kiểm toán') $C.amber
Arrow $g 325 245 440 300 $C.blue
Arrow $g 325 445 440 330 $C.purple
Arrow $g 325 670 935 575 $C.teal
$p=SaveCanvas $c '02-tac-nhan-va-chuc-nang.png';AddAsset 'B. Tác nhân và Use Case' 'Tác nhân và nhóm chức năng' 'Hình 2.2. Tác nhân và nhóm chức năng của LifeHub' $p

# 3-13. Tổng quan use-case và 11 sơ đồ chi tiết tái sử dụng từ báo cáo.
$c=NewCanvas 'B · TÁC NHÂN & CHỨC NĂNG' 'Sơ đồ Use Case tổng quan'
$g=$c.Graphics
Rounded $g ([Drawing.RectangleF]::new(360,130,1080,640)) $C.white $C.border 2
Text $g 'RANH GIỚI HỆ THỐNG · LIFEHUB' $script:fontStrong $C.muted ([Drawing.RectangleF]::new(390,145,800,26))
Card $g 425 205 450 160 'NGƯỜI DÙNG CÁ NHÂN' @('Dữ liệu cá nhân và nhật ký','Tổng hợp · báo cáo · trợ lý') $C.purple
Card $g 920 205 450 160 'TÀI KHOẢN' @('Đăng ký · đăng nhập','Hồ sơ · bảo mật dữ liệu') $C.blue
Card $g 425 430 450 160 'QUẢN LÝ HOẠT ĐỘNG' @('Công việc · sự kiện · mục tiêu','Thói quen · tài chính · ghi chú') $C.teal
Card $g 920 430 450 160 'QUẢN TRỊ' @('Quản lý tài khoản','Phản hồi · audit log') $C.amber
Card $g 670 640 450 90 'DỊCH VỤ CHUNG' @('API xác thực · SQLite · thông báo') $C.navy
Text $g 'Tác nhân: Khách · Người dùng cá nhân · Quản trị viên' $script:fontStrong $C.ink ([Drawing.RectangleF]::new(65,420,260,95)) 'Center'
Arrow $g 325 450 425 285 $C.purple
Arrow $g 325 470 425 500 $C.teal
Arrow $g 325 440 920 500 $C.amber
Arrow $g 875 500 900 685 $C.navy
$p=SaveCanvas $c '03-usecase-tong-quan.png';AddAsset 'B. Tác nhân và Use Case' 'Use Case tổng quan' 'Hình 2.3. Sơ đồ Use Case tổng quan' $p 'Các sơ đồ Use Case chi tiết theo phân hệ được trình bày tiếp theo.'

$ucDefs=@(
  @('2.8','Quản lý tài khoản','Người dùng','Đăng ký tài khoản','Đăng nhập','Quên / đặt lại mật khẩu','Xem / cập nhật hồ sơ','Đổi mật khẩu','Xuất dữ liệu cá nhân','Xóa tài khoản'),
  @('2.9','Quản lý công việc','Người dùng','Tạo công việc','Xem / lọc danh sách','Xem thống kê công việc','Cập nhật công việc','Đánh dấu hoàn thành','Xóa công việc'),
  @('2.10','Quản lý sự kiện','Người dùng','Tạo sự kiện','Xem danh sách sự kiện','Xem sự kiện sắp tới','Cập nhật sự kiện','Xóa sự kiện','Kiểm tra thời gian hợp lệ'),
  @('2.11','Quản lý mục tiêu','Người dùng','Tạo / cập nhật mục tiêu','Xem danh sách và tiến độ','Cập nhật mốc con','Gợi ý mốc thực hiện','Tạo phân rã mục tiêu năm','Tái cân bằng giai đoạn H2','Xem cảnh báo và lịch sử điều chỉnh','Xóa mục tiêu'),
  @('2.12','Theo dõi thói quen','Người dùng','Tạo thói quen','Xem danh sách thói quen','Cập nhật thói quen','Điểm danh / bỏ điểm danh','Cập nhật chuỗi hiện tại và kỷ lục','Xóa thói quen'),
  @('2.13','Quản lý tài chính','Người dùng','Tạo giao dịch thu / chi','Xem danh sách giao dịch','Cập nhật giao dịch','Xóa giao dịch','Thiết lập / xóa ngân sách','Xem phân tích tháng và năm'),
  @('2.14','Quản lý ghi chú','Người dùng','Tạo ghi chú','Xem danh sách ghi chú','Cập nhật nội dung và nhãn','Ghim / bỏ ghim ghi chú','Xóa ghi chú'),
  @('2.15','Quản lý thông báo','Người dùng','Xem danh sách thông báo','Đánh dấu thông báo đã đọc','Đánh dấu tất cả đã đọc','Xóa thông báo','Xóa các thông báo đã đọc'),
  @('2.16','Báo cáo và thống kê','Người dùng','Xem báo cáo tổng hợp','Thống kê công việc và mục tiêu','Thống kê thói quen','Thống kê thu chi','Xuất CSV công việc','Xuất CSV thói quen','Xuất CSV giao dịch'),
  @('2.17','Trợ lý hội thoại','Người dùng','Gửi câu hỏi đến API trợ lý','Nhận phản hồi và gợi ý thao tác','Xem lịch sử hội thoại','Xóa lịch sử hội thoại'),
  @('2.18','Quản trị hệ thống','Quản trị viên','Xem dashboard quản trị','Tìm kiếm / xem tài khoản','Khóa / mở khóa tài khoản','Thay đổi vai trò tài khoản','Xem nhật ký kiểm toán','Xem phản hồi người dùng')
)
$ucIndex=0
foreach($u in $ucDefs){
  $ucIndex++;$key=$u[0];$img=Join-Path $ucDir ('usecase-'+$key.Replace('.','-')+'.png')
  if(!(Test-Path -LiteralPath $img)){throw "Thiếu ảnh Use Case: $img. Chạy scripts/add-usecase-diagrams.ps1 trước."}
  $note='Tác nhân: '+$u[2]+'; quyền dữ liệu được kiểm tra ở backend.'
  if($key -eq '2.17'){$note='Ghi chú hiện trạng: backend có API chat/lịch sử và trang AssistantPage; tuy nhiên route /assistant hiện chuyển hướng về /dashboard nên giao diện chưa được nối trong điều hướng chính.'}
  AddAsset 'B. Tác nhân và Use Case' ('Use Case '+$key+' · '+$u[1]) ("Hình 2.{0}. Sơ đồ Use Case {1}" -f ($key.Substring(2)),$u[1]) $img $note
}

# Activities: các bước theo luồng trong controllers, middleware và service.
$flowDefs=@(
  [pscustomobject]@{Title='Đăng nhập và xác thực phiên';Error='Thông tin sai / tài khoản khóa: trả 401 hoặc 403.';Steps=@(@('Bắt đầu','start','user'),@('Nhập email và mật khẩu','action','client'),@('POST /api/auth/login','action','api'),@('Tìm tài khoản, kiểm tra mật khẩu và trạng thái khóa','action','api'),@('Tài khoản hợp lệ?','decision','api'),@('Tạo JWT, trả token và hồ sơ','action','api'),@('Client lưu phiên và mở ứng dụng','end','client'))},
  [pscustomobject]@{Title='Tạo công việc và cập nhật trạng thái';Error='Thiếu tiêu đề: trả lỗi 400; bản ghi khác chủ sở hữu: không cho sửa.';Steps=@(@('Bắt đầu','start','user'),@('Nhập thông tin công việc','action','client'),@('POST /api/tasks','action','api'),@('Kiểm tra tiêu đề và gắn user_id','action','api'),@('Lưu bản ghi vào SQLite','database','db'),@('Trả dữ liệu công việc mới','action','api'),@('Cập nhật danh sách / trạng thái trên app','end','client'))},
  [pscustomobject]@{Title='Tạo hoặc cập nhật sự kiện';Error='Thiếu trường bắt buộc hoặc end_time ≤ start_time: trả lỗi 400.';Steps=@(@('Bắt đầu','start','user'),@('Nhập tiêu đề và thời gian','action','client'),@('POST /api/events hoặc PATCH /api/events/:id','action','api'),@('Kiểm tra quyền sở hữu và trường bắt buộc','action','api'),@('Thời gian kết thúc sau bắt đầu?','decision','api'),@('Ghi sự kiện vào SQLite','database','db'),@('Trả sự kiện đã lưu cho client','end','client'))},
  [pscustomobject]@{Title='Phân rã và tái cân bằng mục tiêu năm';Error='Dữ liệu mục tiêu không hợp lệ: trả lỗi; kết quả dưới 70% có thể kích hoạt cảnh báo đỏ.';Steps=@(@('Bắt đầu','start','user'),@('Nhập mục tiêu năm và giá trị thực tế H1','action','client'),@('Gọi API tạo phân rã / đánh giá giai đoạn','action','api'),@('Tính H1, H2, quý, tháng và tuần','action','api'),@('Mức hoàn thành H1 dưới 70%?','decision','api'),@('Tính phương án H2 và lưu adjustment','database','db'),@('Trả cấu trúc mục tiêu và cảnh báo','end','client'))},
  [pscustomobject]@{Title='Điểm danh thói quen và tính chuỗi';Error='Không tìm thấy thói quen thuộc tài khoản: trả lỗi 404.';Steps=@(@('Bắt đầu','start','user'),@('Chọn thói quen và ngày điểm danh','action','client'),@('POST /api/habits/:id/toggle-log','action','api'),@('Kiểm tra thói quen theo user_id','action','api'),@('Đã có nhật ký ngày này?','decision','api'),@('Tạo hoặc đảo completed; tính lại streak','database','db'),@('Trả streak và best_streak','end','client'))},
  [pscustomobject]@{Title='Ghi giao dịch và kiểm tra ngân sách';Error='Số tiền không dương, loại giao dịch hoặc danh mục không hợp lệ: trả lỗi 400.';Steps=@(@('Bắt đầu','start','user'),@('Nhập thu / chi, số tiền, danh mục, ngày','action','client'),@('POST /api/finance/transactions','action','api'),@('Kiểm tra dữ liệu và lưu giao dịch','database','db'),@('Cập nhật balance cho thu / chi','action','api'),@('Chi tiêu chạm ngưỡng ngân sách?','decision','api'),@('Tạo notification nếu đạt ngưỡng; trả kết quả','end','db'))},
  [pscustomobject]@{Title='Quản lý ghi chú và trạng thái ghim';Error='Ghi chú không thuộc tài khoản hoặc tiêu đề trống: từ chối thao tác.';Steps=@(@('Bắt đầu','start','user'),@('Tạo, sửa, tìm hoặc ghim ghi chú','action','client'),@('Gọi notes API kèm Bearer token','action','api'),@('Kiểm tra user_id và dữ liệu đầu vào','action','api'),@('Ghi / cập nhật / xóa trong SQLite','database','db'),@('Đọc lại danh sách theo ghim và thời gian','action','api'),@('Cập nhật giao diện ghi chú','end','client'))},
  [pscustomobject]@{Title='Xem và xử lý thông báo';Error='Mọi truy vấn giới hạn theo user_id của phiên đăng nhập.';Steps=@(@('Bắt đầu','start','user'),@('Mở trung tâm thông báo','action','client'),@('GET /api/notifications','action','api'),@('Lọc theo trạng thái đọc, sắp xếp mới nhất','action','api'),@('Trả danh sách và số chưa đọc','database','db'),@('Đánh dấu đọc / xóa / dọn mục đã đọc','action','api'),@('Tải lại trạng thái thông báo','end','client'))},
  [pscustomobject]@{Title='Tạo báo cáo và xuất CSV';Error='type ngoài tasks / habits / transactions được xử lý theo nhánh giao dịch mặc định.';Steps=@(@('Bắt đầu','start','user'),@('Chọn loại báo cáo','action','client'),@('Gọi summary hoặc export-csv','action','api'),@('Truy vấn dữ liệu theo user_id','database','db'),@('Tổng hợp số liệu hoặc tạo CSV UTF-8 BOM','action','api'),@('Trả JSON hoặc tệp text/csv','action','api'),@('Hiển thị báo cáo / tải tệp','end','client'))},
  [pscustomobject]@{Title='Trợ lý AI theo dữ liệu người dùng';Error='GEMINI_API_KEY không cấu hình hoặc dịch vụ ngoài lỗi: xử lý bằng chế độ nội bộ / lỗi API.';Steps=@(@('Bắt đầu','start','user'),@('Gửi prompt đến assistant API','action','client'),@('Lưu tin nhắn người dùng','database','db'),@('Tập hợp công việc, mục tiêu, thói quen, lịch và tài chính','action','api'),@('Có GEMINI_API_KEY?','decision','api'),@('Gọi Gemini hoặc bộ luật Local AI','external','db'),@('Lưu câu trả lời và trả suggestedActions','end','api'))},
  [pscustomobject]@{Title='Admin khóa tài khoản và ghi audit log';Error='Không phải admin: middleware trả 403; không thể tự khóa tài khoản.';Steps=@(@('Bắt đầu','start','user'),@('Admin chọn khóa / mở khóa tài khoản','action','client'),@('PATCH /api/admin/users/:id/lock','action','api'),@('requireAdmin xác minh JWT và role','action','api'),@('Tài khoản đích hợp lệ và không phải chính admin?','decision','api'),@('Cập nhật users.is_locked và thêm audit_logs','database','db'),@('Trả trạng thái mới cho website admin','end','client'))}
)
function DrawFlow($def,[int]$n){
  $c=NewCanvas ('C · BIỂU ĐỒ HOẠT ĐỘNG  ·  '+('{0:D2}' -f $n)) $def.Title;$g=$c.Graphics
  $laneXs=@{user=270;client=270;api=750;db=1230;external=1230};$laneNames=@(@('NGƯỜI DÙNG / CLIENT',60,480),@('EXPRESS API / NGHIỆP VỤ',510,480),@('SQLITE / DỊCH VỤ',990,450))
  $laneBrushes=@($C.purpleSoft,$C.blueSoft,$C.tealSoft);$laneStrokes=@($C.purple,$C.blue,$C.teal)
  for($i=0;$i -lt 3;$i++){ $x=$laneNames[$i][1];$w=$laneNames[$i][2];$b=Brush $laneBrushes[$i];[void]$g.FillRectangle($b,$x,128,$w,620);$b.Dispose();Text $g $laneNames[$i][0] $script:fontKicker $laneStrokes[$i] ([Drawing.RectangleF]::new(($x+12),132,($w-24),22)) 'Center';$pn=[Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml($C.border),1);[void]$g.DrawRectangle($pn,$x,128,$w,620);$pn.Dispose() }
  $steps=$def.Steps;$nsteps=$steps.Count;$stepY=[Math]::Min(80,530.0/[Math]::Max(1,$nsteps-1));$firstY=190.0+(530.0-(($nsteps-1)*$stepY))/2.0;$nodes=@()
  for($i=0;$i -lt $nsteps;$i++){ $step=$steps[$i];$cx=[single]$laneXs[$step[2]];$cy=[single]($firstY+$i*$stepY);$w=360.0;$h=58.0;if($step[1] -eq 'decision'){$w=300.0;$h=76.0};$nodes+=,[pscustomobject]@{X=$cx-$w/2;Y=$cy-$h/2;W=$w;H=$h;CX=$cx;CY=$cy;Label=$step[0];Kind=$step[1];Lane=$step[2]} }
  for($i=0;$i -lt ($nodes.Count-1);$i++){ $a=$nodes[$i];$b=$nodes[$i+1];$y1=$a.Y+$a.H;$y2=$b.Y;Arrow $g $a.CX $y1 $b.CX $y2 $C.line $(if($a.Kind -eq 'decision'){'Có / đạt'}else{''}) }
  # Rejected/error branch from a decision to a red response callout on the right side of that lane.
  $decisionIndex=-1;for($i=0;$i -lt $nodes.Count;$i++){if($nodes[$i].Kind -eq 'decision'){$decisionIndex=$i;break}}
  if($decisionIndex -ge 0){$d=$nodes[$decisionIndex];$errX=1140.0;$errY=$d.CY-24;$errRect=[Drawing.RectangleF]::new($errX,$errY,270,50);Rounded $g $errRect $C.redSoft $C.red 1.5;Text $g 'Không đạt: trả lỗi / dừng luồng' $script:fontSmall $C.red ([Drawing.RectangleF]::new(($errX+8),($errY+3),254,44)) 'Center';Arrow $g ($d.X+$d.W) $d.CY $errX $d.CY $C.red 'Không' }
  foreach($node in $nodes){$r=[Drawing.RectangleF]::new($node.X,$node.Y,$node.W,$node.H);$fill=$C.white;$stroke=$C.blue
    if($node.Kind -eq 'start' -or $node.Kind -eq 'end'){$fill=$C.tealSoft;$stroke=$C.teal;$b=Brush $fill;$p=[Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml($stroke),2);[void]$g.FillEllipse($b,$r);[void]$g.DrawEllipse($p,$r);$b.Dispose();$p.Dispose()}
    elseif($node.Kind -eq 'decision'){$pts=[Drawing.PointF[]]@([Drawing.PointF]::new($node.CX,$node.Y),[Drawing.PointF]::new(($node.X+$node.W),$node.CY),[Drawing.PointF]::new($node.CX,($node.Y+$node.H)),[Drawing.PointF]::new($node.X,$node.CY));$b=Brush $C.amberSoft;$p=[Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml($C.amber),2);[void]$g.FillPolygon($b,$pts);[void]$g.DrawPolygon($p,$pts);$b.Dispose();$p.Dispose()}
    else{$stroke=if($node.Lane -eq 'db'){$C.teal}else{$C.blue};$fill=if($node.Lane -eq 'db'){$C.tealSoft}else{$C.white};Rounded $g $r $fill $stroke 1.8}
    Text $g $node.Label $script:fontNode $C.ink ([Drawing.RectangleF]::new(($node.X+12),($node.Y+5),($node.W-24),($node.H-10))) 'Center'
  }
  $laneNote='Luồng chính theo API và controller hiện có; nhánh lỗi minh họa phản hồi được xử lý.'
  Text $g $laneNote $script:fontSmall $C.muted ([Drawing.RectangleF]::new(60,770,1370,26)) 'Center'
  return SaveCanvas $c ('activity-{0:D2}.png' -f $n)
}
for($i=0;$i -lt $flowDefs.Count;$i++){$p=DrawFlow $flowDefs[$i] ($i+1);AddAsset 'C. Biểu đồ hoạt động' $flowDefs[$i].Title ('Hình 2.{0}. Biểu đồ hoạt động: {1}' -f (15+$i),$flowDefs[$i].Title) $p $flowDefs[$i].Error}

# 25-29. Sequence diagrams: participants and ordered request/response messages.
$seqDefs=@(
 [pscustomobject]@{Title='Trình tự đăng nhập';Participants=@('Người dùng','Ứng dụng','Auth API','SQLite','JWT');Messages=@(@(0,1,'Nhập email / mật khẩu','call'),@(1,2,'POST /api/auth/login','call'),@(2,3,'SELECT user theo email','call'),@(3,2,'User + password_hash','return'),@(2,4,'bcrypt compare · signToken','call'),@(4,2,'JWT có thời hạn','return'),@(2,1,'200 + token + user','return'),@(1,0,'Lưu phiên · mở dashboard','return'))},
 [pscustomobject]@{Title='Trình tự tạo công việc';Participants=@('Người dùng','App React','API Express','requireAuth','taskController','SQLite');Messages=@(@(0,1,'Nhập công việc','call'),@(1,2,'POST /api/tasks + Bearer token','call'),@(2,3,'Xác minh JWT','call'),@(3,2,'req.user','return'),@(2,4,'createTask(req.user.id, body)','call'),@(4,5,'INSERT tasks(user_id, ...)','call'),@(5,4,'Bản ghi đã lưu','return'),@(4,2,'201 + task JSON','return'),@(2,1,'Phản hồi API','return'),@(1,0,'Cập nhật danh sách','return'))},
 [pscustomobject]@{Title='Trình tự ghi giao dịch và cảnh báo ngân sách';Participants=@('Người dùng','App React','Finance API','Controller','SQLite','Notification');Messages=@(@(0,1,'Nhập khoản chi','call'),@(1,2,'POST /transactions','call'),@(2,3,'Xác thực và validate','call'),@(3,4,'INSERT transaction','call'),@(3,4,'Cập nhật balance','call'),@(3,4,'Đọc budget + tổng chi','call'),@(4,3,'Tỷ lệ sử dụng','return'),@(3,4,'Nếu đạt ngưỡng: INSERT notification','call'),@(3,2,'201 + giao dịch','return'),@(2,1,'JSON kết quả','return'))},
 [pscustomobject]@{Title='Trình tự trợ lý hội thoại';Participants=@('Người dùng','Client','AI API','aiService','SQLite / Gemini');Messages=@(@(0,1,'Nhập prompt','call'),@(1,2,'POST /api/assistant/chat','call'),@(2,4,'Lưu tin nhắn user','call'),@(2,3,'processUserPrompt(userId, prompt)','call'),@(3,4,'Đọc tasks / goals / habits / events / finance','call'),@(4,3,'Ngữ cảnh dữ liệu','return'),@(3,4,'Gọi Gemini nếu có API key','call'),@(3,2,'reply + suggestedActions + mode','return'),@(2,4,'Lưu câu trả lời assistant','call'),@(2,1,'Phản hồi hội thoại','return'))},
 [pscustomobject]@{Title='Trình tự admin khóa tài khoản và ghi audit';Participants=@('Quản trị viên','Admin Web','Admin API','requireAdmin','Controller','SQLite');Messages=@(@(0,1,'Xác nhận khóa tài khoản','call'),@(1,2,'PATCH /users/:id/lock','call'),@(2,3,'Xác minh JWT và role=admin','call'),@(3,2,'Cho phép / từ chối','return'),@(2,4,'toggleLockUser','call'),@(4,5,'Đọc user đích','call'),@(4,5,'UPDATE is_locked','call'),@(4,5,'INSERT audit_logs','call'),@(5,4,'Kết quả cập nhật','return'),@(4,2,'JSON trạng thái mới','return'),@(2,1,'200 / lỗi 4xx','return'))}
)
function DrawSequence($def,[int]$n){
  $c=NewCanvas ('D · BIỂU ĐỒ TRÌNH TỰ  ·  '+('{0:D2}' -f $n)) $def.Title;$g=$c.Graphics;$parts=$def.Participants;$m=$parts.Count;$xLeft=95.0;$xRight=1405.0;$gap=($xRight-$xLeft)/[Math]::Max(1,($m-1));$xs=@()
  for($i=0;$i -lt $m;$i++){$x=$xLeft+$i*$gap;$xs+=$x;$rect=[Drawing.RectangleF]::new(($x-89),142,178,56);$fill=if($i -eq 0){$C.purpleSoft}else{if($i -eq ($m-1)){$C.tealSoft}else{$C.white}};$stroke=if($i -eq 0){$C.purple}else{if($i -eq ($m-1)){$C.teal}else{$C.border}};Rounded $g $rect $fill $stroke 1.6;Text $g $parts[$i] $script:fontSmall $C.ink ([Drawing.RectangleF]::new(($x-82),147,164,46)) 'Center';$lp=[Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml($C.line),1.2);$lp.DashStyle=[Drawing.Drawing2D.DashStyle]::Dash;[void]$g.DrawLine($lp,$x,198,$x,748);$lp.Dispose()}
  $y=230.0
  foreach($msg in $def.Messages){$from=[int]$msg[0];$to=[int]$msg[1];$kind=$msg[3];$clr=if($kind -eq 'return'){$C.muted}else{$C.blue};Arrow $g $xs[$from] $y $xs[$to] $y $clr $msg[2] ($kind -eq 'return');$y+=([Math]::Min(54,470.0/$def.Messages.Count))}
  Text $g 'Thứ tự thông điệp từ trên xuống dưới · đường nét đứt biểu diễn phản hồi.' $script:fontSmall $C.muted ([Drawing.RectangleF]::new(80,775,1340,26)) 'Center'
  return SaveCanvas $c ('sequence-{0:D2}.png' -f $n)
}
for($i=0;$i -lt $seqDefs.Count;$i++){$p=DrawSequence $seqDefs[$i] ($i+1);$note='Mỗi yêu cầu dữ liệu cá nhân cần Bearer JWT; middleware/controller giới hạn thao tác theo user_id.';if($i -eq 3){$note='Mô tả hợp đồng backend; route /assistant hiện chuyển hướng về /dashboard ở client.'};AddAsset 'D. Biểu đồ trình tự' $seqDefs[$i].Title ('Hình 2.{0}. Biểu đồ trình tự: {1}' -f (26+$i),$seqDefs[$i].Title) $p $note}

# 30-31. ERD SQLite, chia nhóm để giữ chữ đọc được.
function DrawEntity($g,[single]$x,[single]$y,[single]$w,[single]$h,[string]$name,[string[]]$fields,[string]$accent=$C.blue){
  Rounded $g ([Drawing.RectangleF]::new($x,$y,$w,$h)) $C.white $C.border 1.4;$b=Brush $accent;[void]$g.FillRectangle($b,$x,$y,$w,32);$b.Dispose();Text $g $name.ToUpperInvariant() $script:fontSmall $C.white ([Drawing.RectangleF]::new(($x+8),($y+3),($w-16),25)) 'Center'
  $yy=$y+37;foreach($field in $fields){Text $g $field $script:fontSmall $C.ink ([Drawing.RectangleF]::new(($x+10),$yy,($w-20),17));$yy+=18}
}
function DrawErdPersonal{
  $c=NewCanvas 'E · MÔ HÌNH DỮ LIỆU' 'ERD 1 · Tài khoản và dữ liệu cá nhân';$g=$c.Graphics
  $nodes=@(
   @{x=420;y=170;n='tasks';f=@('PK id','FK user_id → users.id','title · status · due_date')},@{x=820;y=170;n='events';f=@('PK id','FK user_id → users.id','title · start_time · end_time')},@{x=1220;y=170;n='goals';f=@('PK id','FK user_id → users.id','progress · milestones · annual_breakdown')},
   @{x=420;y=365;n='goal_adjustments';f=@('PK id','FK goal_id → goals.id','FK user_id → users.id · stage · reason')},@{x=820;y=365;n='habits';f=@('PK id','FK user_id → users.id','frequency · streak · best_streak')},@{x=1220;y=365;n='habit_logs';f=@('PK id','FK habit_id → habits.id','FK user_id → users.id · log_date · completed')},
   @{x=420;y=560;n='transactions';f=@('PK id','FK user_id → users.id','type · amount · category · date')},@{x=820;y=560;n='budgets';f=@('PK id','FK user_id → users.id','category · monthly_limit · month_year')},@{x=1220;y=560;n='notes';f=@('PK id','FK user_id → users.id','title · content · tags(JSON) · is_pinned')},
   @{x=620;y=720;n='notifications';f=@('PK id','FK user_id → users.id','type · title · is_read · created_at')},@{x=1020;y=720;n='ai_chats';f=@('PK id','FK user_id → users.id','role · content · suggested_actions')}
  );$u=[Drawing.RectangleF]::new(55,390,270,180)
  foreach($nd in $nodes){Arrow $g 325 480 ($nd.x) ($nd.y+52) $C.line '1 : N'}
  Arrow $g 1220 235 610 420 $C.teal 'goal_id'
  Arrow $g 820 430 1220 430 $C.teal 'habit_id'
  DrawEntity $g 55 390 270 180 'users' @('PK id · email UNIQUE','role · is_locked','timezone · language · theme','balance · created_at') $C.purple
  foreach($nd in $nodes){$entityAccent=$C.blue;if($nd.n -match 'goal|habit'){$entityAccent=$C.teal};DrawEntity $g $nd.x $nd.y 310 108 $nd.n $nd.f $entityAccent}
  Text $g 'Khóa ngoại có ON DELETE CASCADE như khai báo trong SQLite; budgets có UNIQUE(user_id, category, month_year).' $script:fontSmall $C.muted ([Drawing.RectangleF]::new(70,790,1360,24)) 'Center'
  return SaveCanvas $c 'erd-1-du-lieu-ca-nhan.png'
}
function DrawErdSupport{
  $c=NewCanvas 'E · MÔ HÌNH DỮ LIỆU' 'ERD 2 · Phản hồi và nhật ký quản trị';$g=$c.Graphics
  Arrow $g 420 465 650 310 $C.amber 'user_id tùy chọn · logic' $true
  Arrow $g 420 465 650 600 $C.amber 'actor_id · logic' $true
  DrawEntity $g 90 380 330 180 'users' @('PK id','name · email UNIQUE','role · is_locked') $C.purple
  DrawEntity $g 650 200 500 220 'feedback' @('PK id','user_id NULLABLE · không khai báo FK','email · subject · message','status · created_at') $C.blue
  DrawEntity $g 650 500 500 220 'audit_logs' @('PK id','actor_id · không khai báo FK','actor_email · action','target_type · target_id · details') $C.amber
  Text $g 'Đường nối nét đứt thể hiện quan hệ logic trong dữ liệu; schema hiện không khai báo FOREIGN KEY cho feedback.user_id hoặc audit_logs.actor_id.' $script:fontSmall $C.muted ([Drawing.RectangleF]::new(100,770,1300,36)) 'Center'
  return SaveCanvas $c 'erd-2-quan-tri-va-phan-hoi.png'
}
$p=DrawErdPersonal;AddAsset 'E. ERD cơ sở dữ liệu' 'ERD tài khoản và dữ liệu cá nhân' 'Hình 2.31. ERD nhóm tài khoản và dữ liệu cá nhân' $p 'Sơ đồ thể hiện các khóa chính, khóa ngoại và một số trường nghiệp vụ chính trong schema SQLite.'
$p=DrawErdSupport;AddAsset 'E. ERD cơ sở dữ liệu' 'ERD phản hồi và audit log' 'Hình 2.32. ERD nhóm phản hồi và quản trị' $p 'Đường liên hệ users–feedback và users–audit_logs là liên hệ logic; schema không khai báo khóa ngoại cho hai trường này.'

# 33. Triển khai: Android app, admin static site, backend và dữ liệu.
$c=NewCanvas 'F · TRIỂN KHAI' 'Sơ đồ triển khai hệ thống'
$g=$c.Graphics
Card $g 70 235 300 210 'THIẾT BỊ NGƯỜI DÙNG' @('Android App','Capacitor WebView','React / Vite bundle') $C.purple
Card $g 70 505 300 185 'TRÌNH DUYỆT QUẢN TRỊ' @('Admin Web tĩnh','client/dist-admin','Chỉ tài khoản role=admin') $C.blue
Card $g 505 340 330 250 'BACKEND HOST' @('Node.js + Express','REST API :5000','JWT · middleware · controllers','CORS theo môi trường') $C.teal
Card $g 980 235 330 210 'SQLITE FILE' @('server/data/app.db','node:sqlite','Sao lưu cùng máy chủ') $C.amber
Card $g 980 505 330 185 'DỊCH VỤ AI NGOÀI' @('Gemini API (tùy chọn)','Chỉ backend giữ API key','Local AI khi không cấu hình') $C.purple
Arrow $g 370 335 505 410 $C.purple 'HTTPS / JSON'
Arrow $g 370 590 505 515 $C.blue 'HTTPS / JSON'
Arrow $g 835 405 980 340 $C.teal 'SQL'
Arrow $g 835 520 980 590 $C.purple 'HTTPS nếu bật'
Text $g 'Phân tách build: app cá nhân → dist; website admin → dist-admin. Không gộp giao diện quản trị vào luồng sử dụng cá nhân.' $script:fontSmall $C.muted ([Drawing.RectangleF]::new(80,730,1340,36)) 'Center'
$p=SaveCanvas $c 'deployment.png';AddAsset 'F. Sơ đồ triển khai' 'Sơ đồ triển khai' 'Hình 2.33. Sơ đồ triển khai LifeHub' $p

# Build standalone, landscape Word document from diagram assets.
$document=[System.Text.StringBuilder]::new();$relations=[System.Collections.Generic.List[object]]::new();$imageRel=@{};$relationCounter=1;$docPrCounter=1
function Esc([string]$s){[System.Security.SecurityElement]::Escape($s)}
function AddPara([string]$text,[string]$style='Normal',[string]$align='both'){
  $j='both';if($align -eq 'center'){$j='center'}
  [void]$script:document.Append('<w:p><w:pPr><w:pStyle w:val="'+$style+'"/><w:jc w:val="'+$j+'"/></w:pPr><w:r><w:t xml:space="preserve">'+(Esc $text)+'</w:t></w:r></w:p>')
}
function PageBreak{[void]$script:document.Append('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')}
function AddPicture([string]$path,[string]$alt){
  $name=[IO.Path]::GetFileName($path);$rid='rId'+$script:relationCounter;$script:relationCounter++
  $script:imageRel[$name]=$rid;$script:relations.Add([pscustomobject]@{Id=$rid;Name=$name})
  $cx=[long](10.35*914400);$bmp=[Drawing.Image]::FromFile($path);$cy=[long]($cx*$bmp.Height/$bmp.Width);$bmp.Dispose();$id=$script:docPrCounter;$script:docPrCounter++
  $safeAlt=Esc $alt;$safeName=Esc $name
  $xml='<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="120" w:after="60"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+$cx+'" cy="'+$cy+'"/><wp:docPr id="'+$id+'" name="'+$safeName+'" descr="'+$safeAlt+'"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+$id+'" name="'+$safeName+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+$rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+$cx+'" cy="'+$cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
  [void]$script:document.Append($xml)
}

# Cover and visual index.
AddPara 'ĐỒ ÁN TỐT NGHIỆP' 'CoverEyebrow' 'center'
AddPara 'BỘ BIỂU ĐỒ PHÂN TÍCH VÀ THIẾT KẾ' 'CoverTitle' 'center'
AddPara 'HỆ THỐNG QUẢN LÝ ĐỜI SỐNG CÁ NHÂN LIFEHUB' 'CoverTitle' 'center'
AddPara 'Tài liệu sơ đồ độc lập · cập nhật theo kiến trúc React, Express và SQLite của dự án' 'Subtitle' 'center'
PageBreak
AddPara 'DANH MỤC BIỂU ĐỒ' 'Heading1'
$sections=$script:assets|Group-Object Section
foreach($sec in $sections){AddPara $sec.Name 'Heading2';foreach($asset in $sec.Group){AddPara ($asset.Caption+' — '+$asset.Title) 'Normal'}}

$lastSection=''
foreach($asset in $script:assets){
  PageBreak
  if($asset.Section -ne $lastSection){AddPara $asset.Section 'Heading1';$lastSection=$asset.Section}
  AddPara $asset.Title 'Heading2' 'center'
  AddPicture $asset.Path $asset.Caption
  AddPara $asset.Caption 'Caption' 'center'
  if($asset.Note){AddPara $asset.Note 'FigureNote'}
}

$documentXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>'+$script:document.ToString()+'<w:sectPr><w:headerReference w:type="default" r:id="rId'+$script:relationCounter+'"/><w:footerReference w:type="default" r:id="rId'+($script:relationCounter+1)+'"/><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="650" w:right="650" w:bottom="650" w:left="650" w:header="350" w:footer="350" w:gutter="0"/></w:sectPr></w:body></w:document>'
$styles=@'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Segoe UI" w:hAnsi="Segoe UI" w:eastAsia="Segoe UI"/><w:sz w:val="22"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="290" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="180" w:after="130"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="6258D9"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="80" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/><w:color w:val="25324A"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="CoverTitle"><w:name w:val="Cover Title"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:before="300" w:after="170"/></w:pPr><w:rPr><w:b/><w:sz w:val="40"/><w:color w:val="25324A"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="CoverEyebrow"><w:name w:val="Cover Eyebrow"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:before="1900" w:after="220"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="6258D9"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:before="150"/></w:pPr><w:rPr><w:sz w:val="23"/><w:color w:val="748198"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="Caption"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:after="100"/></w:pPr><w:rPr><w:i/><w:sz w:val="19"/><w:color w:val="748198"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="FigureNote"><w:name w:val="Figure Note"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="60" w:after="80"/></w:pPr><w:rPr><w:sz w:val="18"/><w:color w:val="66738A"/></w:rPr></w:style></w:styles>
'@
$header='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:color w:val="748198"/><w:sz w:val="16"/></w:rPr><w:t>LifeHub · PHÂN TÍCH VÀ THIẾT KẾ</w:t></w:r></w:p></w:hdr>'
$footer='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:color w:val="748198"/><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>'
$contentTypes='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>'
$rootRels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
$relsXml=[System.Text.StringBuilder]::new();[void]$relsXml.Append('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">')
foreach($item in $script:relations){[void]$relsXml.Append('<Relationship Id="'+$item.Id+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/'+$item.Name+'"/>')}
$headerId='rId'+$script:relationCounter;$footerId='rId'+($script:relationCounter+1)
[void]$relsXml.Append('<Relationship Id="'+$headerId+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="'+$footerId+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>')
$docRel='<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'

if(Test-Path -LiteralPath $outFile){Remove-Item -LiteralPath $outFile -Force}
$archive=[IO.Compression.ZipFile]::Open($outFile,[IO.Compression.ZipArchiveMode]::Create)
try{
  function AddZipText($zip,[string]$name,[string]$content){$entry=$zip.CreateEntry($name,[IO.Compression.CompressionLevel]::Optimal);$stream=$entry.Open();$writer=[IO.StreamWriter]::new($stream,[Text.UTF8Encoding]::new($false));$writer.Write($content);$writer.Dispose();$stream.Dispose()}
  AddZipText $archive '[Content_Types].xml' $contentTypes
  AddZipText $archive '_rels/.rels' $rootRels
  AddZipText $archive 'word/document.xml' $documentXml
  AddZipText $archive 'word/styles.xml' $styles
  AddZipText $archive 'word/header1.xml' $header
  AddZipText $archive 'word/footer1.xml' $footer
  AddZipText $archive 'word/_rels/document.xml.rels' $relsXml.ToString()
  AddZipText $archive 'word/_rels/header1.xml.rels' '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'
  foreach($asset in $script:assets){$name=[IO.Path]::GetFileName($asset.Path);$entry=$archive.CreateEntry(('word/media/'+$name),[IO.Compression.CompressionLevel]::Optimal);$dest=$entry.Open();$src=[IO.File]::OpenRead($asset.Path);$src.CopyTo($dest);$dest.Dispose();$src.Dispose()}
}finally{$archive.Dispose()}

$script:fontKicker.Dispose();$script:fontTitle.Dispose();$script:fontSub.Dispose();$script:fontNode.Dispose();$script:fontSmall.Dispose();$script:fontStrong.Dispose()
Write-Output "Đã tạo tài liệu: $outFile"
Write-Output "Tổng số biểu đồ: $($script:assets.Count)"
Write-Output "Ảnh PNG riêng: $assetDir"
