# 📄 OCR PDF Extractor

A full-stack Optical Character Recognition (OCR) web application built to extract specific keywords (and their surrounding paragraphs or tables) directly from PDF documents. 

It uses **Tesseract.js** for powerful text recognition and a reliable **Python (PyMuPDF)** helper script to perfectly convert PDFs to images natively on Windows.

---

## 🛠️ Tech Stack & Project Structure

The project currently contains a streamlined Node.js backend and a Vanilla HTML frontend.

- **Backend:** Node.js / Express.js
- **Frontend:** Vanilla HTML / CSS / JS
- **OCR Engine:** Tesseract.js (Node) + PyMuPDF (Python Helper)
- **Database:** None (Data is saved directly to `extracted_data.txt`)

```text
ocr/
├── backend/
│   ├── index.js             # Main Node.js Express server
│   ├── pdf_to_image.py      # Python helper script to convert PDFs reliably
│   ├── temp_images/         # Auto-generated folder for temporary OCR processing
│   ├── extracted_data.txt   # The final output file containing your matched paragraphs
│   └── package.json         # Node.js dependencies
│
├── frontend/
│   ├── index.html           # Main Vanilla HTML UI
│   ├── style.css            # Styles for the UI
│   └── script.js            # Frontend logic to communicate with backend
│
└── start_backend.bat        # Quick-start script for Windows users
```

---

## 🚀 How to Run the App (Recommended Method)

This is the standard, most reliable way to run the application using the **Node.js + Vanilla HTML** combination.

### 1. Prerequisites
You must have the following installed on your machine:
- **Node.js** (v14 or higher)
- **Python** (for the PyMuPDF conversion helper)

### 2. Install Dependencies
Open a terminal in the `backend` folder and run:
```cmd
cd backend
npm install
pip install pymupdf
```

### 3. Start the Backend Server
Open a terminal in the root `ocr` folder and run the provided batch script:
```cmd
.\start_backend.bat
```
Alternatively, run it manually:
```cmd
cd backend
node index.js
```
*The backend API will start running on `http://localhost:8000`.*

### 4. Start the Frontend Application
Open a **new** terminal, navigate to the `frontend` folder, and use `serve` to launch the HTML app:
```cmd
cd frontend
npx serve .
```
*(Open the `http://localhost:3000` link provided in your browser!)*

---

## 📝 How the Extraction Works

1. Enter the **absolute file path** of your PDF in the frontend.
2. Enter the **keywords** you want to find (one per line).
3. Click **Extract & Save**. 

**Behind the Scenes:**
* The Node.js backend receives the file path and calls the Python helper (`pdf_to_image.py`).
* Python perfectly converts the PDF pages into high-res images and passes them back to Node.js.
* Tesseract.js (Node) scans the images, preserving spacing.
* The backend searches for your keywords and captures the **entire surrounding paragraph/table** for context.
* It writes everything to `backend/extracted_data.txt`.
* A new Notepad window pops open on your screen displaying your beautifully extracted data!
