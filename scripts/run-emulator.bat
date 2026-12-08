@echo off
chcp 65001 >nul
echo ========================================================
echo   KHỞI ĐỘNG MÁY ẢO ANDROID CHO DỰ ÁN LIFEHUB
echo ========================================================
echo.
echo Đang bật máy ảo: Medium_Phone_API_36.0 ...
echo (Vui lòng chờ khoảng 15-30 giây để máy ảo khởi động hoàn tất)
echo.

"%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe" -avd Medium_Phone_API_36.0

pause
