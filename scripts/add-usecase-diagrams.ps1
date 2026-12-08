param([switch]$OnlyAssets)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'BAO_CAO_DO_AN_TOT_NGHIEP.docx'
$output = Join-Path $root 'BAO_CAO_DO_AN_TOT_NGHIEP_CO_USECASE.docx'
$assetDir = Join-Path $root 'report-diagrams'
if (!(Test-Path -LiteralPath $source)) { throw "Không tìm thấy báo cáo nguồn: $source" }
New-Item -ItemType Directory -Path $assetDir -Force | Out-Null

$diagrams = @(
  [pscustomobject]@{ Key='2.8'; Title='Quản lý tài khoản'; Actor='Người dùng'; Cases=@('Đăng ký tài khoản','Đăng nhập','Quên / đặt lại mật khẩu','Xem / cập nhật hồ sơ','Đổi mật khẩu','Xuất dữ liệu cá nhân','Xóa tài khoản') },
  [pscustomobject]@{ Key='2.9'; Title='Quản lý công việc'; Actor='Người dùng'; Cases=@('Tạo công việc','Xem / lọc danh sách','Xem thống kê công việc','Cập nhật công việc','Đánh dấu hoàn thành','Xóa công việc') },
  [pscustomobject]@{ Key='2.10'; Title='Quản lý sự kiện'; Actor='Người dùng'; Cases=@('Tạo sự kiện','Xem danh sách sự kiện','Xem sự kiện sắp tới','Cập nhật sự kiện','Xóa sự kiện','Kiểm tra thời gian hợp lệ') },
  [pscustomobject]@{ Key='2.11'; Title='Quản lý mục tiêu'; Actor='Người dùng'; Cases=@('Tạo / cập nhật mục tiêu','Xem danh sách và tiến độ','Cập nhật mốc con','Gợi ý mốc thực hiện','Tạo phân rã mục tiêu năm','Điều chỉnh mục tiêu nửa cuối năm','Xem cảnh báo và lịch sử điều chỉnh','Xóa mục tiêu') },
  [pscustomobject]@{ Key='2.12'; Title='Theo dõi thói quen'; Actor='Người dùng'; Cases=@('Tạo thói quen','Xem danh sách thói quen','Cập nhật thói quen','Điểm danh / bỏ điểm danh','Cập nhật chuỗi hiện tại và kỷ lục','Xóa thói quen') },
  [pscustomobject]@{ Key='2.13'; Title='Quản lý tài chính'; Actor='Người dùng'; Cases=@('Tạo giao dịch thu / chi','Xem danh sách giao dịch','Cập nhật giao dịch','Xóa giao dịch','Thiết lập / xóa ngân sách','Xem phân tích tháng và năm') },
  [pscustomobject]@{ Key='2.14'; Title='Quản lý ghi chú'; Actor='Người dùng'; Cases=@('Tạo ghi chú','Xem danh sách ghi chú','Cập nhật nội dung và nhãn','Ghim / bỏ ghim ghi chú','Xóa ghi chú') },
  [pscustomobject]@{ Key='2.15'; Title='Quản lý thông báo'; Actor='Người dùng'; Cases=@('Xem danh sách thông báo','Đánh dấu thông báo đã đọc','Đánh dấu tất cả đã đọc','Xóa thông báo','Xóa các thông báo đã đọc') },
  [pscustomobject]@{ Key='2.16'; Title='Báo cáo và thống kê'; Actor='Người dùng'; Cases=@('Xem báo cáo tổng hợp','Thống kê công việc và mục tiêu','Thống kê thói quen','Thống kê thu chi','Xuất CSV công việc','Xuất CSV thói quen','Xuất CSV giao dịch') },
  [pscustomobject]@{ Key='2.17'; Title='Trợ lý hội thoại'; Actor='Người dùng'; Cases=@('Gửi câu hỏi đến API trợ lý','Nhận phản hồi và gợi ý thao tác','Xem lịch sử hội thoại','Xóa lịch sử hội thoại') },
  [pscustomobject]@{ Key='2.18'; Title='Quản trị hệ thống'; Actor='Quản trị viên'; Cases=@('Xem dashboard quản trị','Tìm kiếm / xem tài khoản','Khóa / mở khóa tài khoản','Thay đổi vai trò tài khoản','Xem nhật ký kiểm toán','Xem phản hồi người dùng') }
)

function New-Brush([string]$color) { [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($color)) }
function Draw-Text($g,[string]$text,$font,$brush,[Drawing.RectangleF]$box,[Drawing.StringAlignment]$align='Near') {
  $format = [Drawing.StringFormat]::new()
  $format.Alignment = $align
  $format.LineAlignment = [Drawing.StringAlignment]::Center
  $format.Trimming = [Drawing.StringTrimming]::EllipsisWord
  $g.DrawString($text,$font,$brush,$box,$format)
  $format.Dispose()
}
function Draw-Actor($g,[single]$x,[single]$cy,[string]$label) {
  $pen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(220,226,236),2)
  $pen.StartCap = [Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [Drawing.Drawing2D.LineCap]::Round
  $g.DrawEllipse($pen,($x-17),($cy-100),34,34)
  $g.DrawLine($pen,$x,($cy-66),$x,($cy+4))
  $g.DrawLine($pen,($x-37),($cy-40),($x+37),($cy-40))
  $g.DrawLine($pen,$x,($cy+4),($x-32),($cy+48))
  $g.DrawLine($pen,$x,($cy+4),($x+32),($cy+48))
  Draw-Text $g $label $script:fontActor $script:brushInk ([Drawing.RectangleF]::new(($x-105),($cy+57),210,30)) 'Center'
  $pen.Dispose()
}
function New-UseCaseDiagram($item,[int]$number) {
  $width = 1500; $height = 850
  $bitmap = [Drawing.Bitmap]::new($width,$height)
  $g = [Drawing.Graphics]::FromImage($bitmap)
  $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $canvas = New-Brush '#101113'; $white = New-Brush '#191A1C'; $inkBrush = New-Brush '#F1F2F4'
  $muted = New-Brush '#A8ADB5'; $violet = New-Brush '#D7DAE0'; $lineBrush = New-Brush '#C5C9D0'
  $soft = New-Brush '#151618'; $green = New-Brush '#191A1C'
  $inkPen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(220,226,236),1.6)
  $linePen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(190,196,205),1.2)
  $assocPen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(205,210,218),1.5)
  $assocPen.EndCap = [Drawing.Drawing2D.LineCap]::ArrowAnchor
  $g.Clear([Drawing.Color]::FromArgb(16,17,19))
  $gridPen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(32,255,255,255),1)
  for($gx=0;$gx -lt $width;$gx+=24){$g.DrawLine($gridPen,$gx,0,$gx,$height)}
  for($gy=0;$gy -lt $height;$gy+=24){$g.DrawLine($gridPen,0,$gy,$width,$gy)}
  $gridPen.Dispose()
  Draw-Text $g ("SƠ ĐỒ CA SỬ DỤNG  ·  {0:D2}" -f $number) $script:fontKicker $violet ([Drawing.RectangleF]::new(55,25,500,24))
  Draw-Text $g $item.Title $script:fontTitle $inkBrush ([Drawing.RectangleF]::new(55,52,900,44))

  $n = $item.Cases.Count
  $nodeH = 74.0; $nodeX = 780.0; $nodeW = 660.0
  $maxStep = 88.0
  $step = if($n -gt 1){ [Math]::Min(82.0,570.0/($n-1)) } else { 0.0 }
  $firstCenter = if($n -gt 1){ 460.0 - (($n-1)*$step/2.0) } else { 460.0 }
  $centers = @()
  for($i=0;$i -lt $n;$i++){ $centers += ($firstCenter + ($i*$step)) }
  $actorCenter = 460.0
  $hubX = 255.0
  Draw-Actor $g 115 500 $item.Actor
  $g.DrawLine($assocPen,152,$actorCenter,$hubX,$actorCenter)

  for($i=0;$i -lt $n;$i++){
    $cy = [single]$centers[$i]
    $rect = [Drawing.RectangleF]::new($nodeX,($cy-$nodeH/2),$nodeW,$nodeH)
    $g.DrawLine($assocPen,$hubX,$actorCenter,($nodeX-4),$cy)
    $g.FillEllipse($white,$rect)
    $g.DrawEllipse($inkPen,$rect)
    Draw-Text $g $item.Cases[$i] $script:fontCase $inkBrush ([Drawing.RectangleF]::new(($nodeX+24),($cy-27),($nodeW-48),54)) 'Center'
  }
  $foot = if($item.Actor -eq 'Quản trị viên'){'Yêu cầu đăng nhập và được backend xác thực quyền quản trị.'}else{'Các thao tác dữ liệu được giới hạn theo tài khoản người dùng.'}
  Draw-Text $g $foot $script:fontFoot $muted ([Drawing.RectangleF]::new(55,790,1380,28))

  $path = Join-Path $assetDir ("usecase-{0}.png" -f $item.Key.Replace('.','-'))
  $bitmap.Save($path,[Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bitmap.Dispose()
  $canvas.Dispose();$white.Dispose();$inkBrush.Dispose();$muted.Dispose();$violet.Dispose();$lineBrush.Dispose();$soft.Dispose();$green.Dispose()
  $inkPen.Dispose();$linePen.Dispose();$assocPen.Dispose()
  return $path
}

$script:fontKicker = [Drawing.Font]::new('Segoe UI',17,[Drawing.FontStyle]::Bold)
$script:fontTitle = [Drawing.Font]::new('Segoe UI',30,[Drawing.FontStyle]::Bold)
$script:fontBoundary = [Drawing.Font]::new('Segoe UI',12,[Drawing.FontStyle]::Bold)
$script:fontActor = [Drawing.Font]::new('Segoe UI',20,[Drawing.FontStyle]::Bold)
$script:fontCase = [Drawing.Font]::new('Segoe UI',24,[Drawing.FontStyle]::Regular)
$script:fontFoot = [Drawing.Font]::new('Segoe UI',18,[Drawing.FontStyle]::Regular)
$script:brushInk = New-Brush '#F1F2F4'

$assets = @{}
for($i=0;$i -lt $diagrams.Count;$i++){ $assets[$diagrams[$i].Key] = New-UseCaseDiagram $diagrams[$i] ($i+1) }

if($OnlyAssets){
  $script:fontKicker.Dispose();$script:fontTitle.Dispose();$script:fontBoundary.Dispose();$script:fontActor.Dispose();$script:fontCase.Dispose();$script:fontFoot.Dispose();$script:brushInk.Dispose()
  Write-Output "Đã tạo $($diagrams.Count) ảnh Use Case tại $assetDir"
  exit 0
}

# Work from a copy so the source document remains intact even if it is open in Word.
Copy-Item -LiteralPath $source -Destination $output -Force
$archive = [IO.Compression.ZipFile]::Open($output,[IO.Compression.ZipArchiveMode]::Update)
try {
  $docEntry = $archive.GetEntry('word/document.xml')
  $reader = [IO.StreamReader]::new($docEntry.Open())
  $docText = $reader.ReadToEnd(); $reader.Dispose()
  $doc = [Xml.XmlDocument]::new(); $doc.PreserveWhitespace = $true; $doc.LoadXml($docText)
  $wNs='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
  $rNs='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  $wpNs='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
  $aNs='http://schemas.openxmlformats.org/drawingml/2006/main'
  $picNs='http://schemas.openxmlformats.org/drawingml/2006/picture'
  $rootNode = $doc.DocumentElement
  foreach($nsPair in @(@('xmlns:r',$rNs),@('xmlns:wp',$wpNs),@('xmlns:a',$aNs),@('xmlns:pic',$picNs))){ $rootNode.SetAttribute($nsPair[0],$nsPair[1]) }
  $ns = [Xml.XmlNamespaceManager]::new($doc.NameTable)
  $ns.AddNamespace('w',$wNs)
  $ns.AddNamespace('wp',$wpNs)
  $body = $doc.SelectSingleNode('//w:body',$ns)
  $existingIds = @($doc.SelectNodes('//wp:docPr',$ns) | ForEach-Object { [int]$_.GetAttribute('id') })
  $nextDocPr = if($existingIds.Count){ ($existingIds | Measure-Object -Maximum).Maximum + 1 }else{ 1 }

  $relsEntry=$archive.GetEntry('word/_rels/document.xml.rels')
  $relReader=[IO.StreamReader]::new($relsEntry.Open());$relsText=$relReader.ReadToEnd();$relReader.Dispose()
  $rels=[Xml.XmlDocument]::new();$rels.LoadXml($relsText)
  $relNs=[Xml.XmlNamespaceManager]::new($rels.NameTable);$relNs.AddNamespace('rel','http://schemas.openxmlformats.org/package/2006/relationships')
  $relRoot=$rels.DocumentElement
  $relNumbers=@($rels.SelectNodes('//rel:Relationship',$relNs)|ForEach-Object{if($_.Id -match '^rId(\d+)$'){[int]$Matches[1]}})
  $nextRel=if($relNumbers.Count){($relNumbers|Measure-Object -Maximum).Maximum+1}else{1}
  $addedCount=0

  for($i=0;$i -lt $diagrams.Count;$i++){
    $item=$diagrams[$i]
    $heading=$null
    foreach($p in $body.SelectNodes('./w:p',$ns)){
      $style=$p.SelectSingleNode('./w:pPr/w:pStyle',$ns)
      if(!$style -or $style.GetAttribute('val',$wNs) -ne 'Heading2'){continue}
      $text=(($p.SelectNodes('.//w:t',$ns)|ForEach-Object{$_.InnerText}) -join '')
      if($text -match ('^'+[regex]::Escape($item.Key)+'\.')){ $heading=$p; break }
    }
    if(!$heading){ throw "Không tìm thấy tiêu đề use case $($item.Key) trong báo cáo." }

    $mediaName='usecase-{0}.png' -f $item.Key.Replace('.','-')
    $imgEntry=$archive.CreateEntry(('word/media/'+$mediaName),[IO.Compression.CompressionLevel]::Optimal)
    $imgOut=$imgEntry.Open();$imgIn=[IO.File]::OpenRead($assets[$item.Key]);$imgIn.CopyTo($imgOut);$imgOut.Dispose();$imgIn.Dispose()
    $rid='rId'+$nextRel;$nextRel++
    $rel=$rels.CreateElement('Relationship','http://schemas.openxmlformats.org/package/2006/relationships')
    $rel.SetAttribute('Id',$rid);$rel.SetAttribute('Type',$rNs+'/image');$rel.SetAttribute('Target','media/'+$mediaName);$relRoot.AppendChild($rel)|Out-Null

    $cx=[long](6.05*914400);$cy=[long]($cx*850/1500)
    $pict=$doc.CreateElement('w','p',$wNs)
    $pPr=$doc.CreateElement('w','pPr',$wNs);$jc=$doc.CreateElement('w','jc',$wNs);$jc.SetAttribute('val',$wNs,'center');$pPr.AppendChild($jc)|Out-Null
    $spacing=$doc.CreateElement('w','spacing',$wNs);$spacing.SetAttribute('before',$wNs,'100');$spacing.SetAttribute('after',$wNs,'60');$pPr.AppendChild($spacing)|Out-Null
    $pict.AppendChild($pPr)|Out-Null
    $run=$doc.CreateElement('w','r',$wNs);$drawing=$doc.CreateElement('w','drawing',$wNs)
    $inline=$doc.CreateElement('wp','inline',$wpNs);foreach($attr in @('distT','distB','distL','distR')){$inline.SetAttribute($attr,'0')}
    $extent=$doc.CreateElement('wp','extent',$wpNs);$extent.SetAttribute('cx',[string]$cx);$extent.SetAttribute('cy',[string]$cy);$inline.AppendChild($extent)|Out-Null
    $docPr=$doc.CreateElement('wp','docPr',$wpNs);$docPr.SetAttribute('id',[string]$nextDocPr);$docPr.SetAttribute('name',('Sơ đồ Use Case '+$item.Key+' '+$item.Title));$docPr.SetAttribute('descr',('Sơ đồ Use Case '+$item.Title+' dành cho tác nhân '+$item.Actor));$inline.AppendChild($docPr)|Out-Null
    $frame=$doc.CreateElement('wp','cNvGraphicFramePr',$wpNs);$locks=$doc.CreateElement('a','graphicFrameLocks',$aNs);$locks.SetAttribute('noChangeAspect','1');$frame.AppendChild($locks)|Out-Null;$inline.AppendChild($frame)|Out-Null
    $graphic=$doc.CreateElement('a','graphic',$aNs);$graphicData=$doc.CreateElement('a','graphicData',$aNs);$graphicData.SetAttribute('uri',$picNs)
    $pic=$doc.CreateElement('pic','pic',$picNs);$nv=$doc.CreateElement('pic','nvPicPr',$picNs)
    $cnv=$doc.CreateElement('pic','cNvPr',$picNs);$cnv.SetAttribute('id',[string]$nextDocPr);$cnv.SetAttribute('name',$mediaName);$nv.AppendChild($cnv)|Out-Null
    $cnvp=$doc.CreateElement('pic','cNvPicPr',$picNs);$nv.AppendChild($cnvp)|Out-Null;$pic.AppendChild($nv)|Out-Null
    $fill=$doc.CreateElement('pic','blipFill',$picNs);$blip=$doc.CreateElement('a','blip',$aNs);$embed=$doc.CreateAttribute('r','embed',$rNs);$embed.Value=$rid;$blip.Attributes.Append($embed)|Out-Null;$fill.AppendChild($blip)|Out-Null
    $stretch=$doc.CreateElement('a','stretch',$aNs);$fillRect=$doc.CreateElement('a','fillRect',$aNs);$stretch.AppendChild($fillRect)|Out-Null;$fill.AppendChild($stretch)|Out-Null;$pic.AppendChild($fill)|Out-Null
    $sp=$doc.CreateElement('pic','spPr',$picNs);$xfrm=$doc.CreateElement('a','xfrm',$aNs);$off=$doc.CreateElement('a','off',$aNs);$off.SetAttribute('x','0');$off.SetAttribute('y','0');$xfrm.AppendChild($off)|Out-Null;$ext=$doc.CreateElement('a','ext',$aNs);$ext.SetAttribute('cx',[string]$cx);$ext.SetAttribute('cy',[string]$cy);$xfrm.AppendChild($ext)|Out-Null;$sp.AppendChild($xfrm)|Out-Null;$geom=$doc.CreateElement('a','prstGeom',$aNs);$geom.SetAttribute('prst','rect');$av=$doc.CreateElement('a','avLst',$aNs);$geom.AppendChild($av)|Out-Null;$sp.AppendChild($geom)|Out-Null;$pic.AppendChild($sp)|Out-Null
    $graphicData.AppendChild($pic)|Out-Null;$graphic.AppendChild($graphicData)|Out-Null;$inline.AppendChild($graphic)|Out-Null;$drawing.AppendChild($inline)|Out-Null;$run.AppendChild($drawing)|Out-Null;$pict.AppendChild($run)|Out-Null
    $body.InsertAfter($pict,$heading)|Out-Null

    $caption=$doc.CreateElement('w','p',$wNs);$capPr=$doc.CreateElement('w','pPr',$wNs);$capJc=$doc.CreateElement('w','jc',$wNs);$capJc.SetAttribute('val',$wNs,'center');$capPr.AppendChild($capJc)|Out-Null;$caption.AppendChild($capPr)|Out-Null
    $capRun=$doc.CreateElement('w','r',$wNs);$capRpr=$doc.CreateElement('w','rPr',$wNs);$capItalic=$doc.CreateElement('w','i',$wNs);$capRpr.AppendChild($capItalic)|Out-Null;$capSize=$doc.CreateElement('w','sz',$wNs);$capSize.SetAttribute('val',$wNs,'20');$capRpr.AppendChild($capSize)|Out-Null;$capRun.AppendChild($capRpr)|Out-Null;$capText=$doc.CreateElement('w','t',$wNs);$capText.InnerText=('Hình 2.{0}. Sơ đồ Use Case {1}' -f $item.Key.Substring(2),$item.Title);$capRun.AppendChild($capText)|Out-Null;$caption.AppendChild($capRun)|Out-Null
    $body.InsertAfter($caption,$pict)|Out-Null
    if($item.Key -eq '2.17'){
      $note=$doc.CreateElement('w','p',$wNs);$noteRun=$doc.CreateElement('w','r',$wNs);$noteRpr=$doc.CreateElement('w','rPr',$wNs);$noteItalic=$doc.CreateElement('w','i',$wNs);$noteRpr.AppendChild($noteItalic)|Out-Null;$noteSize=$doc.CreateElement('w','sz',$wNs);$noteSize.SetAttribute('val',$wNs,'20');$noteRpr.AppendChild($noteSize)|Out-Null;$noteRun.AppendChild($noteRpr)|Out-Null;$noteText=$doc.CreateElement('w','t',$wNs);$noteText.InnerText='Ghi chú hiện trạng: Backend có API chat và lịch sử hội thoại; tuy nhiên route /assistant hiện chuyển hướng về /dashboard nên giao diện hội thoại chưa được nối vào luồng điều hướng chính.';$noteRun.AppendChild($noteText)|Out-Null;$note.AppendChild($noteRun)|Out-Null;$body.InsertAfter($note,$caption)|Out-Null
    }
    $nextDocPr++;$addedCount++
  }

  $docEntry.Delete();$newDocEntry=$archive.CreateEntry('word/document.xml',[IO.Compression.CompressionLevel]::Optimal)
  $docStream=$newDocEntry.Open();$writer=[IO.StreamWriter]::new($docStream,[Text.UTF8Encoding]::new($false));$doc.Save($writer);$writer.Dispose();$docStream.Dispose()
  $relsEntry.Delete();$newRelsEntry=$archive.CreateEntry('word/_rels/document.xml.rels',[IO.Compression.CompressionLevel]::Optimal)
  $relStream=$newRelsEntry.Open();$relWriter=[IO.StreamWriter]::new($relStream,[Text.UTF8Encoding]::new($false));$rels.Save($relWriter);$relWriter.Dispose();$relStream.Dispose()

  $ctEntry=$archive.GetEntry('[Content_Types].xml');$ctReader=[IO.StreamReader]::new($ctEntry.Open());$ctText=$ctReader.ReadToEnd();$ctReader.Dispose();$ct=[Xml.XmlDocument]::new();$ct.LoadXml($ctText)
  $ctNs=[Xml.XmlNamespaceManager]::new($ct.NameTable);$ctNs.AddNamespace('ct','http://schemas.openxmlformats.org/package/2006/content-types')
  if(!$ct.SelectSingleNode("//ct:Default[@Extension='png']",$ctNs)){$default=$ct.CreateElement('Default','http://schemas.openxmlformats.org/package/2006/content-types');$default.SetAttribute('Extension','png');$default.SetAttribute('ContentType','image/png');$ct.DocumentElement.AppendChild($default)|Out-Null}
  $ctEntry.Delete();$newCtEntry=$archive.CreateEntry('[Content_Types].xml',[IO.Compression.CompressionLevel]::Optimal);$ctStream=$newCtEntry.Open();$ctWriter=[IO.StreamWriter]::new($ctStream,[Text.UTF8Encoding]::new($false));$ct.Save($ctWriter);$ctWriter.Dispose();$ctStream.Dispose()
} finally { $archive.Dispose() }

$script:fontKicker.Dispose();$script:fontTitle.Dispose();$script:fontBoundary.Dispose();$script:fontActor.Dispose();$script:fontCase.Dispose();$script:fontFoot.Dispose();$script:brushInk.Dispose()
Write-Output "Đã chèn $addedCount sơ đồ Use Case vào $output"
Write-Output "Ảnh PNG riêng: $assetDir"
