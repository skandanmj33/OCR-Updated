@echo off
echo ==============================================
echo Starting OCR PDF Extractor Backend (Node.js)
echo ==============================================

cd backend
echo Installing dependencies if they don't exist...
call npm install
echo.
echo Starting Express Server on http://localhost:8000
echo.
node index.js
pause
