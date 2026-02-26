@echo off
echo ==============================================
echo Starting OCR PDF Extractor Backend (FastAPI)
echo ==============================================

cd backend
call pip install -r requirements.txt
echo.
echo Starting server on http://localhost:8000
echo.
call uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
