# ==============================================================================
# Script: Kiem tra moi truong & Huong dan chuyen doi sang Mobile App (Android)
# Du an: LifeHub - Quan ly doi song ca nhan
# ==============================================================================

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  KIEM TRA CONG CU XAY DUNG MOBILE APP TREN MAY TINH      " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Kiem tra Node.js & npm
Write-Host "`n[1/5] Kiem tra Node.js & npm:" -ForegroundColor Yellow
try {
    $nodeVer = node -v
    $npmVer = npm -v
    Write-Host "  [OK] Node.js: $nodeVer" -ForegroundColor Green
    Write-Host "  [OK] npm:     v$npmVer" -ForegroundColor Green
} catch {
    Write-Host "  [LOI] Chua phat hien Node.js hoac npm trong PATH!" -ForegroundColor Red
}

# 2. Kiem tra Git
Write-Host "`n[2/5] Kiem tra Git:" -ForegroundColor Yellow
try {
    $gitVer = git --version
    Write-Host "  [OK] Git: $gitVer" -ForegroundColor Green
} catch {
    Write-Host "  [LOI] Chua cai dat Git!" -ForegroundColor Red
}

# 3. Kiem tra Android Studio
Write-Host "`n[3/5] Kiem tra Android Studio:" -ForegroundColor Yellow
$studioPath = "C:\Program Files\Android\Android Studio"
if (Test-Path $studioPath) {
    Write-Host "  [OK] Da cai dat Android Studio tai: $studioPath" -ForegroundColor Green
} else {
    Write-Host "  [CHUA CO] Khong tim thay Android Studio tai $studioPath" -ForegroundColor Red
}

# 4. Kiem tra Android SDK
Write-Host "`n[4/5] Kiem tra Android SDK & Bien moi truong ANDROID_HOME:" -ForegroundColor Yellow
$defaultSdk = "$env:LOCALAPPDATA\Android\Sdk"
$sdkPath = $defaultSdk
if ($env:ANDROID_HOME -ne $null -and (Test-Path $env:ANDROID_HOME)) {
    $sdkPath = $env:ANDROID_HOME
}

if (Test-Path $sdkPath) {
    Write-Host "  [OK] Android SDK tim thay tai: $sdkPath" -ForegroundColor Green
    if ([string]::IsNullOrEmpty($env:ANDROID_HOME)) {
        Write-Host "  [CAN LUU Y] Bien ANDROID_HOME dang de trong!" -ForegroundColor Yellow
        Write-Host "    -> Gia tri khuyen nghi: ANDROID_HOME = $sdkPath" -ForegroundColor Gray
    } else {
        Write-Host "  [OK] Bien ANDROID_HOME da duoc thiet lap: $env:ANDROID_HOME" -ForegroundColor Green
    }
} else {
    Write-Host "  [CHUA CO] Khong tim thay thu muc Android SDK tai: $sdkPath" -ForegroundColor Red
}

# 5. Kiem tra Java / JDK
Write-Host "`n[5/5] Kiem tra Java / JDK (Can JDK 17 hoac 21 cho Android Gradle):" -ForegroundColor Yellow
$studioJbr = "C:\Program Files\Android\Android Studio\jbr"
$javaSysVer = ""
try {
    $rawJava = & java -version 2>&1
    $javaSysVer = ($rawJava | Out-String).Trim()
    Write-Host "  He thong dang nhan:" -ForegroundColor Gray
    Write-Host "  $javaSysVer" -ForegroundColor Gray
} catch {}

if ($javaSysVer -match '1\.8\.') {
    Write-Host "  [CAN LUU Y] Java mac dinh trong terminal la Java 8 (1.8) -> Khong tuong thich Gradle moi!" -ForegroundColor Yellow
    if (Test-Path $studioJbr) {
        Write-Host "  [OK] MAY DA CO SAN OpenJDK 21 trong Android Studio tai: $studioJbr" -ForegroundColor Green
        Write-Host "  -> Ban chi can gan: JAVA_HOME = $studioJbr" -ForegroundColor Cyan
    }
} elseif (-not [string]::IsNullOrEmpty($env:JAVA_HOME) -and (Test-Path $env:JAVA_HOME)) {
    Write-Host "  [OK] JAVA_HOME: $env:JAVA_HOME" -ForegroundColor Green
} elseif (Test-Path $studioJbr) {
    Write-Host "  [OK] Co the dung OpenJDK 21 cua Android Studio: $studioJbr" -ForegroundColor Green
    Write-Host "  -> Can thiet lap: JAVA_HOME = $studioJbr" -ForegroundColor Cyan
}

Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host "  LENH THIET LAP NHANH BIEN MOI TRUONG CHO PHIEN NAY" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host '`$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"' -ForegroundColor White
Write-Host '`$env:ANDROID_HOME = "C:\Users\ASUS\AppData\Local\Android\Sdk"' -ForegroundColor White
Write-Host '`$env:Path = "`$env:JAVA_HOME\bin;`$env:ANDROID_HOME\platform-tools;`$env:Path"' -ForegroundColor White
Write-Host "`nChi tiet cac buoc dong goi APK xem tai file: CHUYEN_DOI_MOBILE_APP.md" -ForegroundColor Green
