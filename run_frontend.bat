@echo off
echo ==============================================
echo Starting OCR PDF Extractor Frontend (Streamlit)
echo ==============================================

cd frontend
call pip install -r requirements.txt
echo.
echo Starting Streamlit App...
echo.
call python -m streamlit run app.py
pause
