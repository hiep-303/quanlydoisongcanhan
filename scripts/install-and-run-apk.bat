@echo off
set "ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"
set "APK=c:\quanlydoisongcanhan\client\android\app\build\outputs\apk\debug\app-debug.apk"

echo ========================================================
echo   CAI DAT VA KHOI CHAY LIFEHUB TREN MAY AO ANDROID
echo ========================================================
echo.

echo 1. Dang kiem tra may ao...
"%ADB%" devices

echo.
echo 2. Dang cai dat app LifeHub...
"%ADB%" -s emulator-5554 install -r "%APK%"

echo.
echo 3. Dang khoi chay LifeHub tren may ao...
"%ADB%" -s emulator-5554 shell am start -n com.lifehub.app/.MainActivity

echo.
echo ========================================================
echo   [OK] DA MO UNG DUNG LIFEHUB TREN MAY AO THANH CONG!
echo ========================================================
