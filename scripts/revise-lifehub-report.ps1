param()
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'BAO_CAO_DO_AN_TOT_NGHIEP.docx'
$output = Join-Path $root 'BAO_CAO_DO_AN_TOT_NGHIEP_DA_CHINH_SUA.docx'
$images = Join-Path $root 'report-diagrams'
if (!(Test-Path -LiteralPath $source)) { throw "Không tìm thấy báo cáo nguồn: $source" }

function Get-Text($node, $ns) { return (($node.SelectNodes('.//w:t',$ns) | ForEach-Object { $_.InnerText }) -join '') }
function X([string]$s) { return [System.Security.SecurityElement]::Escape($s) }
function Set-SpacePreserve($doc,$textNode) { $attr=$doc.CreateAttribute('xml','space','http://www.w3.org/XML/1998/namespace');$attr.Value='preserve';[void]$textNode.Attributes.Append($attr) }
function Set-ParagraphText($doc,$node,[string]$text,$ns,[string]$wNs) {
  foreach($child in @($node.ChildNodes)) { if($child.LocalName -ne 'pPr') { [void]$node.RemoveChild($child) } }
  $run=$doc.CreateElement('w','r',$wNs);$t=$doc.CreateElement('w','t',$wNs);Set-SpacePreserve $doc $t;$t.InnerText=$text;[void]$run.AppendChild($t);[void]$node.AppendChild($run)
}
function New-Para($doc,[string]$text,$ns,[string]$wNs,[string]$style='NormalWeb',[string]$align='both',[bool]$indent=$true) {
  $p=$doc.CreateElement('w','p',$wNs);$pr=$doc.CreateElement('w','pPr',$wNs)
  if($style){$st=$doc.CreateElement('w','pStyle',$wNs);[void]$st.SetAttribute('val',$wNs,$style);[void]$pr.AppendChild($st)}
  $jc=$doc.CreateElement('w','jc',$wNs);[void]$jc.SetAttribute('val',$wNs,$align);[void]$pr.AppendChild($jc)
  $sp=$doc.CreateElement('w','spacing',$wNs);[void]$sp.SetAttribute('after',$wNs,'100');[void]$sp.SetAttribute('line',$wNs,'288');[void]$sp.SetAttribute('lineRule',$wNs,'auto');[void]$pr.AppendChild($sp)
  if($indent){$ind=$doc.CreateElement('w','ind',$wNs);[void]$ind.SetAttribute('firstLine',$wNs,'567');[void]$pr.AppendChild($ind)}
  [void]$p.AppendChild($pr);$r=$doc.CreateElement('w','r',$wNs);$t=$doc.CreateElement('w','t',$wNs);Set-SpacePreserve $doc $t;$t.InnerText=$text;[void]$r.AppendChild($t);[void]$p.AppendChild($r);return $p
}
function New-ImageParagraph($doc,[string]$rid,[string]$name,[string]$alt,[int]$id,$ns,[string]$wNs,[string]$rNs,[string]$wpNs,[string]$aNs,[string]$picNs) {
  $p=$doc.CreateElement('w','p',$wNs);$pr=$doc.CreateElement('w','pPr',$wNs);$jc=$doc.CreateElement('w','jc',$wNs);[void]$jc.SetAttribute('val',$wNs,'center');[void]$pr.AppendChild($jc);$sp=$doc.CreateElement('w','spacing',$wNs);[void]$sp.SetAttribute('before',$wNs,'80');[void]$sp.SetAttribute('after',$wNs,'40');[void]$pr.AppendChild($sp);[void]$pr.AppendChild($doc.CreateElement('w','keepNext',$wNs));[void]$p.AppendChild($pr)
  $run=$doc.CreateElement('w','r',$wNs);$drawing=$doc.CreateElement('w','drawing',$wNs);$inline=$doc.CreateElement('wp','inline',$wpNs);foreach($a in @('distT','distB','distL','distR')){[void]$inline.SetAttribute($a,'0')}
  $cx=[long](6.05*914400);$cy=[long]($cx*850/1500);$extent=$doc.CreateElement('wp','extent',$wpNs);[void]$extent.SetAttribute('cx',[string]$cx);[void]$extent.SetAttribute('cy',[string]$cy);[void]$inline.AppendChild($extent)
  $docPr=$doc.CreateElement('wp','docPr',$wpNs);[void]$docPr.SetAttribute('id',[string]$id);[void]$docPr.SetAttribute('name',$name);[void]$docPr.SetAttribute('descr',$alt);[void]$inline.AppendChild($docPr)
  $frame=$doc.CreateElement('wp','cNvGraphicFramePr',$wpNs);$locks=$doc.CreateElement('a','graphicFrameLocks',$aNs);[void]$locks.SetAttribute('noChangeAspect','1');[void]$frame.AppendChild($locks);[void]$inline.AppendChild($frame)
  $graphic=$doc.CreateElement('a','graphic',$aNs);$gd=$doc.CreateElement('a','graphicData',$aNs);[void]$gd.SetAttribute('uri',$picNs);$pic=$doc.CreateElement('pic','pic',$picNs)
  $nv=$doc.CreateElement('pic','nvPicPr',$picNs);$cnv=$doc.CreateElement('pic','cNvPr',$picNs);[void]$cnv.SetAttribute('id',[string]$id);[void]$cnv.SetAttribute('name',$name);[void]$nv.AppendChild($cnv);[void]$nv.AppendChild($doc.CreateElement('pic','cNvPicPr',$picNs));[void]$pic.AppendChild($nv)
  $fill=$doc.CreateElement('pic','blipFill',$picNs);$blip=$doc.CreateElement('a','blip',$aNs);$embed=$doc.CreateAttribute('r','embed',$rNs);$embed.Value=$rid;[void]$blip.Attributes.Append($embed);[void]$fill.AppendChild($blip);$stretch=$doc.CreateElement('a','stretch',$aNs);[void]$stretch.AppendChild($doc.CreateElement('a','fillRect',$aNs));[void]$fill.AppendChild($stretch);[void]$pic.AppendChild($fill)
  $spPr=$doc.CreateElement('pic','spPr',$picNs);$xf=$doc.CreateElement('a','xfrm',$aNs);$off=$doc.CreateElement('a','off',$aNs);[void]$off.SetAttribute('x','0');[void]$off.SetAttribute('y','0');[void]$xf.AppendChild($off);$ext2=$doc.CreateElement('a','ext',$aNs);[void]$ext2.SetAttribute('cx',[string]$cx);[void]$ext2.SetAttribute('cy',[string]$cy);[void]$xf.AppendChild($ext2);[void]$spPr.AppendChild($xf);$geom=$doc.CreateElement('a','prstGeom',$aNs);[void]$geom.SetAttribute('prst','rect');[void]$geom.AppendChild($doc.CreateElement('a','avLst',$aNs));[void]$spPr.AppendChild($geom);[void]$pic.AppendChild($spPr)
  [void]$gd.AppendChild($pic);[void]$graphic.AppendChild($gd);[void]$inline.AppendChild($graphic);[void]$drawing.AppendChild($inline);[void]$run.AppendChild($drawing);[void]$p.AppendChild($run);return $p
}
function New-TestTable($doc,[string]$wNs) {
  $xml=New-Object System.Text.StringBuilder
  [void]$xml.Append('<w:tbl xmlns:w="'+$wNs+'"><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="6" w:color="9AA5B5"/><w:left w:val="single" w:sz="6" w:color="9AA5B5"/><w:bottom w:val="single" w:sz="6" w:color="9AA5B5"/><w:right w:val="single" w:sz="6" w:color="9AA5B5"/><w:insideH w:val="single" w:sz="4" w:color="C5CCD6"/><w:insideV w:val="single" w:sz="4" w:color="C5CCD6"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="1050"/><w:gridCol w:w="7700"/><w:gridCol w:w="1650"/></w:tblGrid>')
  $rows=@(
    @('Mã','Kịch bản và tiêu chí','Kết quả chạy'),
    @('TC-TC-01','Phân tích tài chính năm: tổng năm, 12 tháng, nhóm tuần và tổng số ngày từng tháng.','Đạt'),
    @('TC-MT-01','Tiến độ mục tiêu bằng hoặc vượt 100%: trạng thái đạt, không báo động đỏ.','Đạt'),
    @('TC-MT-02','Tiến độ 75%: trạng thái cảnh báo, tỷ lệ thiếu 25%.','Đạt'),
    @('TC-MT-03','Tiến độ đúng 70%: cảnh báo màu cam, không báo động đỏ.','Đạt'),
    @('TC-MT-04','Tiến độ dưới 70%, gồm trường hợp sát ngưỡng 69,92%: bật báo động đỏ.','Đạt'),
    @('TC-MT-05','Dữ liệu biên: chỉ tiêu 0, số âm và giá trị số dạng chuỗi.','Đạt'),
    @('TC-MT-06','Tạo cấu trúc phân rã năm → nửa năm → quý → tháng → tuần và kiểm tra tỷ lệ.','Đạt'),
    @('TC-MT-07','Tái cân bằng H2 khi H1 thiếu chỉ tiêu; kiểm tra mức độ khả thi.','Đạt')
  )
  foreach($rowIndex in 0..($rows.Count-1)){$row=$rows[$rowIndex];[void]$xml.Append('<w:tr><w:cantSplit/>');foreach($cell in $row){$shade=if($rowIndex -eq 0){'<w:shd w:fill="E9ECF6"/>'}else{''};[void]$xml.Append('<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/>'+$shade+'</w:tcPr><w:p><w:pPr><w:spacing w:after="60" w:line="288" w:lineRule="auto"/></w:pPr><w:r><w:t xml:space="preserve">'+(X $cell)+'</w:t></w:r></w:p></w:tc>')};[void]$xml.Append('</w:tr>')}
  [void]$xml.Append('</w:tbl>');$frag=$doc.CreateDocumentFragment();$frag.InnerXml=$xml.ToString();return $frag
}

# Work on a new copy while the source remains available to the user.
$inputStream=[IO.File]::Open($source,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::ReadWrite)
$outputStream=[IO.File]::Create($output)
try{$inputStream.CopyTo($outputStream)}finally{$inputStream.Dispose();$outputStream.Dispose()}

$archive=[IO.Compression.ZipFile]::Open($output,[IO.Compression.ZipArchiveMode]::Update)
try {
  $entry=$archive.GetEntry('word/document.xml');$stream=$entry.Open();$reader=[IO.StreamReader]::new($stream);$doc=[Xml.XmlDocument]::new();$doc.PreserveWhitespace=$true;$doc.LoadXml($reader.ReadToEnd());$reader.Dispose();$stream.Dispose()
  $wNs='http://schemas.openxmlformats.org/wordprocessingml/2006/main';$rNs='http://schemas.openxmlformats.org/officeDocument/2006/relationships';$wpNs='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';$aNs='http://schemas.openxmlformats.org/drawingml/2006/main';$picNs='http://schemas.openxmlformats.org/drawingml/2006/picture';$ns=[Xml.XmlNamespaceManager]::new($doc.NameTable);$ns.AddNamespace('w',$wNs);$body=$doc.SelectSingleNode('/w:document/w:body',$ns)
  $headingMap=@{}
  foreach($p in $body.SelectNodes('./w:p',$ns)){$style=$p.SelectSingleNode('./w:pPr/w:pStyle',$ns);$text=Get-Text $p $ns;if($style -and $style.GetAttribute('val',$wNs) -eq 'Heading2' -and $text -match '^(\d+\.\d+)\.'){$headingMap[$Matches[1]]=$p}}

  # Replace repeated template text with concise section-specific prose and explicit IPO paragraphs in Chapter 3.
  $outputMap=@{
    '3.1'='Kết quả: cấu hình công nghệ và môi trường chạy được xác định cho ứng dụng, máy chủ và Android.';'3.2'='Kết quả: cấu trúc thư mục phân tách mã giao diện, máy chủ, kiểm thử và cấu hình đóng gói.';'3.3'='Kết quả: máy chủ Express khởi tạo các middleware và route API theo cấu hình dự án.';'3.4'='Kết quả: cơ sở dữ liệu SQLite được khởi tạo từ schema và các migration hiện có.';'3.5'='Kết quả: giao diện nhận phản hồi JSON từ API; các luồng xuất trả về CSV hoặc JSON tùy endpoint.';'3.6'='Kết quả: token được gửi trong yêu cầu cần xác thực; middleware kiểm tra danh tính và quyền trước khi xử lý.';'3.7'='Kết quả: màn hình tổng quan hiển thị dữ liệu tóm tắt theo tài khoản.';'3.8'='Kết quả: danh sách, bộ lọc và thống kê công việc được hiển thị theo dữ liệu trả về từ API.';'3.9'='Kết quả: danh sách sự kiện và sự kiện sắp tới được cập nhật sau thao tác hợp lệ.';'3.10'='Kết quả: mục tiêu, tiến độ, mốc con và thông tin phân rã được hiển thị theo phản hồi của máy chủ.';'3.11'='Kết quả: nhật ký điểm danh được lưu hoặc đảo trạng thái; chuỗi hiện tại và kỷ lục được tính lại.';'3.12'='Kết quả: giao dịch, ngân sách và số liệu phân tích được trả về; chi tiêu có thể tạo thông báo theo ngưỡng ngân sách.';'3.13'='Kết quả: ghi chú được lưu, hiển thị và cập nhật trạng thái ghim theo yêu cầu.';'3.14'='Kết quả: trạng thái đọc, xóa và danh sách thông báo được cập nhật theo tài khoản.';'3.15'='Kết quả: báo cáo tổng hợp được trả về; endpoint xuất tạo tệp CSV hoặc gói dữ liệu JSON theo chức năng.';'3.16'='Kết quả: backend có API tạo phản hồi và lưu lịch sử. Ghi chú hiện trạng: route /assistant ở client đang chuyển hướng về /dashboard, nên chưa thể khẳng định giao diện trợ lý được nối trong luồng điều hướng chính.';'3.17'='Kết quả: website quản trị hiển thị thống kê, tài khoản, phản hồi và nhật ký; thao tác khóa hoặc đổi vai trò được ghi audit log.';'3.18'='Kết quả: hồ sơ và tùy chọn cài đặt được hiển thị hoặc cập nhật theo các trường được API hỗ trợ.';'3.19'='Kết quả: lệnh đồng bộ tạo/cập nhật tài nguyên Android từ thư mục dist; đây là kết quả đóng gói, không phải bằng chứng ứng dụng đã phát hành.';'3.20'='Đầu ra: 8 kiểm thử đạt, 0 lỗi, 0 bị bỏ qua; chi tiết tại Bảng 3.1.';'3.21'='Kết quả: danh sách kịch bản đề xuất dùng cho kiểm thử tiếp theo; các kịch bản ở mục này chưa được tính là đã chạy.';'3.22'='Kết quả: ghi nhận các điểm cần rà soát về secret, quyền sở hữu, HTTPS, sao lưu và dữ liệu gửi tới dịch vụ AI; đây là đánh giá mã nguồn, không phải chứng nhận bảo mật.';'3.23'='Kết quả: tổng hợp điểm thuận lợi, giới hạn và nội dung cần đánh giá bằng thử nghiệm với người dùng.';'3.24'='Kết quả: quy trình cài đặt và chạy cục bộ được mô tả theo README và cấu hình hiện có.'
  }
  foreach($key in @($outputMap.Keys)){$outputMap[$key]=$outputMap[$key] -replace '^Kết quả:','Đầu ra:'}
  $referenceMap=@{'1.13'='[8]';'1.14'='[1], [2]';'1.15'='[3], [4]';'1.16'='[5]';'1.17'='[7]';'1.18'='[6]';'2.1'='[9]';'3.1'='[9]';'3.20'='[9]'}
  foreach($key in @($headingMap.Keys)){
    if($key -notmatch '^[123]\.') { continue }
    $h=$headingMap[$key];$texts=[Collections.Generic.List[object]]::new();$node=$h.NextSibling
    while($node -and $node.LocalName -ne 'p'){$node=$node.NextSibling}
    while($node -and $node.LocalName -eq 'p'){$st=$node.SelectSingleNode('./w:pPr/w:pStyle',$ns);$sid=if($st){$st.GetAttribute('val',$wNs)}else{''};if($sid -match '^Heading[12]'){break};$text=Get-Text $node $ns;if($text){$texts.Add([pscustomobject]@{Node=$node;Text=$text})};$node=$node.NextSibling}
    if($texts.Count -lt 2){continue}
    $one=$texts[0].Text;$two=$texts[1].Text
    if(!$one.StartsWith('Trong LifeHub,') -or !$two.StartsWith('Ở góc độ nghiệp vụ,')){continue}
    $what=$one;$reason='';$m1='. Thành phần này phục vụ nhu cầu ';$m2=', và được đặt trong trải nghiệm chung'
    $a=$one.IndexOf('Trong LifeHub,');$b=$one.IndexOf($m1);$c=$one.IndexOf($m2)
    if($a -ge 0 -and $b -gt $a){$what=$one.Substring($a+('Trong LifeHub,').Length,$b-$a-('Trong LifeHub,').Length).Trim(' ','.');if($c -gt $b){$reason=$one.Substring($b+$m1.Length,$c-($b+$m1.Length)).Trim(' ','.')}}
    $flow=$two;$f1='luồng chính bắt đầu khi người dùng ';$f2='. Giao diện gửi yêu cầu qua lớp dịch vụ API;';$fa=$two.IndexOf($f1);$fb=$two.IndexOf($f2)
    if($fa -ge 0 -and $fb -gt $fa){$flow=$two.Substring($fa+$f1.Length,$fb-($fa+$f1.Length)).Trim(' ','.');$flow=$flow -replace '^người dùng\s+người dùng\s+','người dùng ';$flow=$flow -replace '\.{2,}$',''}
    if($key -match '^3\.'){
      $what=$what -replace 'TasksPage','trang Công việc' -replace 'backend','máy chủ' -replace 'frontend','giao diện' -replace 'admin','quản trị viên' -replace 'audit log','nhật ký kiểm toán'
      $p1="Đầu vào: $what."
      $p2="Xử lý: $flow. Máy chủ kiểm tra dữ liệu và quyền truy cập, sau đó gọi xử lý nghiệp vụ tương ứng."
      $p3=$outputMap[$key]
      if($key -eq '3.20'){$p3 += ' Lệnh đã chạy: npm.cmd test.'}
      Set-ParagraphText $doc $texts[0].Node $p1 $ns $wNs;Set-ParagraphText $doc $texts[1].Node $p2 $ns $wNs
      if($texts.Count -ge 3){Set-ParagraphText $doc $texts[2].Node $p3 $ns $wNs}
      if($texts.Count -ge 4){for($i=$texts.Count-1;$i -ge 3;$i--){[void]$texts[$i].Node.ParentNode.RemoveChild($texts[$i].Node)}}
      if($referenceMap.ContainsKey($key)){$t=Get-Text $texts[2].Node $ns;Set-ParagraphText $doc $texts[2].Node ($t+' '+$referenceMap[$key]) $ns $wNs}
    } else {
      $p1="Trong LifeHub, $what. Nội dung này được xây dựng nhằm $reason."
      $p2="Luồng chính bắt đầu khi $flow. Giao diện gửi yêu cầu đến máy chủ; hệ thống xác thực phiên, kiểm tra dữ liệu và trả kết quả để ứng dụng cập nhật."
      $p3='Dữ liệu cá nhân được gắn với tài khoản bằng user_id; các thao tác cần giới hạn truy vấn theo chủ sở hữu và sử dụng câu lệnh tham số hóa.'
      $p4='Khi đánh giá, cần xét dữ liệu hợp lệ, dữ liệu thiếu, lỗi mạng và quyền truy cập. Báo cáo chỉ khẳng định quy tắc có bằng chứng trong mã nguồn; nội dung chưa triển khai được nêu là giới hạn.'
      Set-ParagraphText $doc $texts[0].Node $p1 $ns $wNs;Set-ParagraphText $doc $texts[1].Node $p2 $ns $wNs
      if($texts.Count -ge 3){Set-ParagraphText $doc $texts[2].Node $p3 $ns $wNs};if($texts.Count -ge 4){Set-ParagraphText $doc $texts[3].Node $p4 $ns $wNs}
      if($referenceMap.ContainsKey($key)){$t=Get-Text $texts[0].Node $ns;Set-ParagraphText $doc $texts[0].Node ($t+' '+$referenceMap[$key]) $ns $wNs}
    }
  }

  # Insert every Use Case diagram directly after its matching section heading, with a citation in the prose and a figure caption.
  $relsEntry=$archive.GetEntry('word/_rels/document.xml.rels');$rs=$relsEntry.Open();$rr=[IO.StreamReader]::new($rs);$rels=[Xml.XmlDocument]::new();$rels.LoadXml($rr.ReadToEnd());$rr.Dispose();$rs.Dispose();$relNs=[Xml.XmlNamespaceManager]::new($rels.NameTable);$relNs.AddNamespace('rel','http://schemas.openxmlformats.org/package/2006/relationships');$relRoot=$rels.DocumentElement
  $nums=@($rels.SelectNodes('//rel:Relationship',$relNs)|ForEach-Object{if($_.Id -match '^rId(\d+)$'){[int]$Matches[1]}});$nextRel=if($nums.Count){($nums|Measure-Object -Maximum).Maximum+1}else{1}
  $idNs=[Xml.XmlNamespaceManager]::new($doc.NameTable);$idNs.AddNamespace('wp',$wpNs);$docIds=@($doc.SelectNodes('//wp:docPr',$idNs)|ForEach-Object{[int]$_.GetAttribute('id')});$nextDoc=if($docIds.Count){($docIds|Measure-Object -Maximum).Maximum+1}else{1}
  $useCases=@(@{Key='2.8';Name='tài khoản';Actor='người dùng'},@{Key='2.9';Name='công việc';Actor='người dùng'},@{Key='2.10';Name='sự kiện';Actor='người dùng'},@{Key='2.11';Name='mục tiêu';Actor='người dùng'},@{Key='2.12';Name='thói quen';Actor='người dùng'},@{Key='2.13';Name='tài chính';Actor='người dùng'},@{Key='2.14';Name='ghi chú';Actor='người dùng'},@{Key='2.15';Name='thông báo';Actor='người dùng'},@{Key='2.16';Name='báo cáo và thống kê';Actor='người dùng'},@{Key='2.17';Name='trợ lý hội thoại';Actor='người dùng'},@{Key='2.18';Name='quản trị hệ thống';Actor='quản trị viên'})
  foreach($uc in $useCases){
    if(!$headingMap.ContainsKey($uc.Key)){throw "Không tìm thấy mục $($uc.Key) trong báo cáo."};$imgPath=Join-Path $images ('usecase-'+$uc.Key.Replace('.','-')+'.png');if(!(Test-Path $imgPath)){throw "Thiếu ảnh $imgPath"}
    $mediaName='usecase-lifehub-'+$uc.Key.Replace('.','-')+'.png';$imgEntry=$archive.CreateEntry('word/media/'+$mediaName,[IO.Compression.CompressionLevel]::Optimal);$to=$imgEntry.Open();$from=[IO.File]::OpenRead($imgPath);$from.CopyTo($to);$from.Dispose();$to.Dispose()
    $rid='rId'+$nextRel;$nextRel++;$rel=$rels.CreateElement('Relationship','http://schemas.openxmlformats.org/package/2006/relationships');$rel.SetAttribute('Id',$rid);$rel.SetAttribute('Type',$rNs+'/image');$rel.SetAttribute('Target','media/'+$mediaName);[void]$relRoot.AppendChild($rel)
    $ref=New-Para $doc ("Sơ đồ tại Hình $($uc.Key) thể hiện các chức năng $($uc.Name) do tác nhân $($uc.Actor) thực hiện.") $ns $wNs 'NormalWeb' 'both' $true
    $pic=New-ImageParagraph $doc $rid $mediaName ("Sơ đồ ca sử dụng $($uc.Name), tác nhân $($uc.Actor)") $nextDoc $ns $wNs $rNs $wpNs $aNs $picNs;$nextDoc++
    $caption=New-Para $doc ("Hình $($uc.Key). Sơ đồ ca sử dụng $($uc.Name).") $ns $wNs 'Caption' 'center' $false
    [void]$body.InsertAfter($ref,$headingMap[$uc.Key]);[void]$body.InsertAfter($pic,$ref);[void]$body.InsertAfter($caption,$pic)
  }

  # Add the executed test evidence and scenario table after section 3.20.
  $anchor=$headingMap['3.21'];$testHeading=$headingMap['3.20'];$testNodes=[Collections.Generic.List[object]]::new();$cur=$testHeading.NextSibling;while($cur -and $cur -ne $anchor){$next=$cur.NextSibling;if($cur.LocalName -eq 'p'){$tt=Get-Text $cur $ns;if($tt -match '^Đầu vào:|^Xử lý:|^Đầu ra:'){$testNodes.Add($cur)}};$cur=$next}
  if($anchor -and $testNodes.Count -ge 3){
    $intro=New-Para $doc 'Các kiểm thử tự động hiện có tập trung vào phân tích tài chính và quy tắc phân rã mục tiêu. Bảng 3.1 ghi lại kịch bản cùng kết quả chạy thực tế của lệnh npm.cmd test ngày 02/12/2026.' $ns $wNs 'NormalWeb' 'both' $true
    $cap=New-Para $doc 'Bảng 3.1. Kịch bản và kết quả kiểm thử tự động hiện có.' $ns $wNs 'Caption' 'center' $false
    $tbl=New-TestTable $doc $wNs
    [void]$body.InsertBefore($intro,$anchor);[void]$body.InsertBefore($cap,$anchor);[void]$body.InsertBefore($tbl,$anchor)
  }

  # Prefer Vietnamese terminology in prose; keep API paths and code identifiers intact.
  $termRules=@(
    @('(?i)\bUse\s*Case\b','ca sử dụng'),@('(?i)\bfrontend\b','giao diện'),@('(?i)\bbackend\b','máy chủ'),
    @('(?i)\bclient[–-]server\b','mô hình máy khách – máy chủ'),@('(?i)\bdashboard\b','bảng tổng quan'),
    @('(?i)\baudit\s+log\b','nhật ký kiểm toán'),@('(?i)\baudit\b','kiểm toán'),@('(?i)\badmin\b','quản trị viên'),
    @('(?i)\bCRUD\b','tạo, đọc, cập nhật và xóa'),@('(?i)\bmiddleware\b','lớp trung gian'),
    @('(?i)\bendpoint\b','điểm cuối API'),@('(?i)\brepository\b','kho mã nguồn'),
    @('(?i)\bschema\b','lược đồ cơ sở dữ liệu'),@('(?i)\bH2\b','nửa cuối năm'),@('(?i)\bapp\b','ứng dụng')
  )
  foreach($tn in $doc.SelectNodes('//w:t',$ns)){$value=$tn.InnerText;foreach($rule in $termRules){$value=[regex]::Replace($value,$rule[0],$rule[1])};$tn.InnerText=$value}

  # Add inline source citations to the bibliography and standardize internet references.
  $bibliography=@{
    '[1]'='[1] https://react.dev/ (React, không ghi ngày, React Documentation), truy cập ngày 02/12/2026.'
    '[2]'='[2] https://vite.dev/guide/ (Vite, không ghi ngày, Vite Guide), truy cập ngày 02/12/2026.'
    '[3]'='[3] https://nodejs.org/docs/latest/api/ (Node.js, không ghi ngày, Node.js Documentation), truy cập ngày 02/12/2026.'
    '[4]'='[4] https://expressjs.com/ (Express, không ghi ngày, Express Documentation), truy cập ngày 02/12/2026.'
    '[5]'='[5] https://www.sqlite.org/docs.html (SQLite, không ghi ngày, SQLite Documentation), truy cập ngày 02/12/2026.'
    '[6]'='[6] https://capacitorjs.com/docs (Capacitor, không ghi ngày, Capacitor Documentation), truy cập ngày 02/12/2026.'
    '[7]'='[7] https://jwt.io/introduction (Auth0, không ghi ngày, Introduction to JSON Web Tokens), truy cập ngày 02/12/2026.'
    '[8]'='[8] https://ai.google.dev/gemini-api/docs (Google AI for Developers, không ghi ngày, Gemini API Documentation), truy cập ngày 02/12/2026.'
    '[9]'='[9] LifeHub (2026), mã nguồn, lược đồ cơ sở dữ liệu, cấu hình và kiểm thử của dự án, repository nội bộ, khảo sát ngày 02/12/2026.'
  }
  foreach($p in $body.SelectNodes('./w:p',$ns)){$t=Get-Text $p $ns;if($bibliography.ContainsKey($t.Substring(0,[Math]::Min(3,$t.Length)))){$k=$t.Substring(0,3);Set-ParagraphText $doc $p $bibliography[$k] $ns $wNs}}
  foreach($p in @($body.SelectNodes('./w:p',$ns))){if((Get-Text $p $ns).StartsWith('[10] Tài liệu mẫu')){[void]$p.ParentNode.RemoveChild($p)}}

  # Apply academic paragraph alignment, 1.2 spacing and first-line indentation; keep headings and captions distinct.
  foreach($p in @($body.SelectNodes('./w:p',$ns))){$txt=Get-Text $p $ns;$pr=$p.SelectSingleNode('./w:pPr',$ns);if(!$pr){$pr=$doc.CreateElement('w','pPr',$wNs);[void]$p.PrependChild($pr)};$sty=$p.SelectSingleNode('./w:pPr/w:pStyle',$ns);$sid=if($sty){$sty.GetAttribute('val',$wNs)}else{''}
    if(!$txt -and !$p.SelectSingleNode('.//w:br|.//w:drawing',$ns)) {[void]$p.ParentNode.RemoveChild($p);continue}
    if($sid -match 'Heading|Title|Caption|Cover|Center'){continue}
    $jc=$pr.SelectSingleNode('./w:jc',$ns);if(!$jc){$jc=$doc.CreateElement('w','jc',$wNs);[void]$pr.AppendChild($jc)};[void]$jc.SetAttribute('val',$wNs,'both')
    $spacing=$pr.SelectSingleNode('./w:spacing',$ns);if(!$spacing){$spacing=$doc.CreateElement('w','spacing',$wNs);[void]$pr.AppendChild($spacing)};[void]$spacing.SetAttribute('after',$wNs,'100');[void]$spacing.SetAttribute('line',$wNs,'288');[void]$spacing.SetAttribute('lineRule',$wNs,'auto')
    if($sid -notmatch 'List|TOC|Caption|FigureNote'){$ind=$pr.SelectSingleNode('./w:ind',$ns);if(!$ind){$ind=$doc.CreateElement('w','ind',$wNs);[void]$pr.AppendChild($ind)};[void]$ind.SetAttribute('firstLine',$wNs,'567')}
  }
  # Insert consistent paragraph defaults in the styles part as well.
  $stylesEntry=$archive.GetEntry('word/styles.xml');if($stylesEntry){$ss=$stylesEntry.Open();$sr=[IO.StreamReader]::new($ss);$styles=[Xml.XmlDocument]::new();$styles.LoadXml($sr.ReadToEnd());$sr.Dispose();$ss.Dispose();$sNs=[Xml.XmlNamespaceManager]::new($styles.NameTable);$sNs.AddNamespace('w',$wNs);foreach($styleId in @('Normal','NormalWeb')){$style=$styles.SelectSingleNode("//w:style[@w:styleId='$styleId']",$sNs);if($style){$pp=$style.SelectSingleNode('./w:pPr',$sNs);if(!$pp){$pp=$styles.CreateElement('w','pPr',$wNs);[void]$style.AppendChild($pp)};$jc=$pp.SelectSingleNode('./w:jc',$sNs);if(!$jc){$jc=$styles.CreateElement('w','jc',$wNs);[void]$pp.AppendChild($jc)};[void]$jc.SetAttribute('val',$wNs,'both');$sp=$pp.SelectSingleNode('./w:spacing',$sNs);if(!$sp){$sp=$styles.CreateElement('w','spacing',$wNs);[void]$pp.AppendChild($sp)};[void]$sp.SetAttribute('line',$wNs,'288');[void]$sp.SetAttribute('lineRule',$wNs,'auto');[void]$sp.SetAttribute('after',$wNs,'100');$ind=$pp.SelectSingleNode('./w:ind',$sNs);if(!$ind){$ind=$styles.CreateElement('w','ind',$wNs);[void]$pp.AppendChild($ind)};[void]$ind.SetAttribute('firstLine',$wNs,'567')}};$stylesEntry.Delete();$new=$archive.CreateEntry('word/styles.xml',[IO.Compression.CompressionLevel]::Optimal);$os=$new.Open();$wr=[IO.StreamWriter]::new($os,[Text.UTF8Encoding]::new($false));$styles.Save($wr);$wr.Dispose();$os.Dispose()}

  # Ensure PNG media type exists, then write updated XML and relationships.
  $ct=$archive.GetEntry('[Content_Types].xml');if($ct){$cs=$ct.Open();$cr=[IO.StreamReader]::new($cs);$ctDoc=[Xml.XmlDocument]::new();$ctDoc.LoadXml($cr.ReadToEnd());$cr.Dispose();$cs.Dispose();$ctNs=[Xml.XmlNamespaceManager]::new($ctDoc.NameTable);$ctNs.AddNamespace('ct','http://schemas.openxmlformats.org/package/2006/content-types');if(!$ctDoc.SelectSingleNode("//ct:Default[@Extension='png']",$ctNs)){$d=$ctDoc.CreateElement('Default','http://schemas.openxmlformats.org/package/2006/content-types');$d.SetAttribute('Extension','png');$d.SetAttribute('ContentType','image/png');[void]$ctDoc.DocumentElement.AppendChild($d)};$ct.Delete();$ne=$archive.CreateEntry('[Content_Types].xml',[IO.Compression.CompressionLevel]::Optimal);$os=$ne.Open();$wr=[IO.StreamWriter]::new($os,[Text.UTF8Encoding]::new($false));$ctDoc.Save($wr);$wr.Dispose();$os.Dispose()}
  $entry.Delete();$newDoc=$archive.CreateEntry('word/document.xml',[IO.Compression.CompressionLevel]::Optimal);$os=$newDoc.Open();$wr=[IO.StreamWriter]::new($os,[Text.UTF8Encoding]::new($false));$doc.Save($wr);$wr.Dispose();$os.Dispose()
  $relsEntry.Delete();$newRels=$archive.CreateEntry('word/_rels/document.xml.rels',[IO.Compression.CompressionLevel]::Optimal);$os=$newRels.Open();$wr=[IO.StreamWriter]::new($os,[Text.UTF8Encoding]::new($false));$rels.Save($wr);$wr.Dispose();$os.Dispose()
} finally { $archive.Dispose() }

Write-Output "Đã tạo bản chỉnh sửa: $output"
