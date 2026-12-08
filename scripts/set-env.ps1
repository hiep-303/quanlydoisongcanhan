[System.Environment]::SetEnvironmentVariable("JAVA_HOME", "C:\Program Files\Android\Android Studio\jbr", "User")
[System.Environment]::SetEnvironmentVariable("ANDROID_HOME", "C:\Users\ASUS\AppData\Local\Android\Sdk", "User")

$currentPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
$jbrBin = "C:\Program Files\Android\Android Studio\jbr\bin"
$adbBin = "C:\Users\ASUS\AppData\Local\Android\Sdk\platform-tools"

$parts = $currentPath -split ';' | Where-Object { $_ -ne '' }
$modified = $false

if ($parts -notcontains $jbrBin) {
    $parts = @($jbrBin) + $parts
    $modified = $true
}
if ($parts -notcontains $adbBin) {
    $parts = @($adbBin) + $parts
    $modified = $true
}

if ($modified) {
    $newPath = $parts -join ';'
    [System.Environment]::SetEnvironmentVariable("Path", $newPath, "User")
}

Write-Host "Da thiet lap thanh cong:"
Write-Host "JAVA_HOME: " ([System.Environment]::GetEnvironmentVariable("JAVA_HOME", "User"))
Write-Host "ANDROID_HOME: " ([System.Environment]::GetEnvironmentVariable("ANDROID_HOME", "User"))
