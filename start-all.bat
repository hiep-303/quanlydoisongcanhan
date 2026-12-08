@echo off
echo ===================================================
echo     DANG KHOI CHAY HE THONG LIFEHUB (SERVER + CLIENT)
echo ===================================================

start "LifeHub Server (Port 5000)" cmd /k "cd server && npm start"
timeout /t 2 /nobreak >nul
start "LifeHub Client (Port 5173)" cmd /k "cd client && npm run dev"

echo Da khoi dong ca Backend va Frontend thanh cong!
echo Backend API: http://localhost:5000
echo Frontend Web: http://localhost:5173
echo ===================================================
