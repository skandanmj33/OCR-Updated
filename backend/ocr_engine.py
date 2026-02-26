import sys
import os
import shutil
import pytesseract
from PIL import Image
import warnings

def get_text_easyocr(image_path):
    import easyocr
    # Suppress annoying warnings from easyocr
    warnings.filterwarnings("ignore", category=UserWarning)
    try:
        # Redirect stdout/stderr to completely suppress EasyOCR init warnings that break Node.js
        old_stdout = sys.stdout
        old_stderr = sys.stderr
        sys.stdout = open(os.devnull, 'w')
        sys.stderr = open(os.devnull, 'w')
        
        try:
            # Read image directly as bytes to avoid imageio Dicom/plugin parsing bugs on Windows paths
            with open(image_path, 'rb') as f:
                img_bytes = f.read()

            # Initialize easyocr reader for English
            reader = easyocr.Reader(['en'], gpu=False, verbose=False)
            result = reader.readtext(img_bytes)
        finally:
            # Restore stdout/stderr
            sys.stdout = old_stdout
            sys.stderr = old_stderr
        
        # EasyOCR returns a list of tuples: (bounding_box, text, confidence)
        # We just want to join the text lines
        extracted_text = "\n".join([item[1] for item in result])
        return extracted_text
    except Exception as e:
        return f"[EasyOCR Error: {str(e)}]"

def get_text_pytesseract(image_path):
    try:
        # Many Windows users use standard tesseract install path
        if os.path.exists(r'C:\Program Files\Tesseract-OCR\tesseract.exe'):
            pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
            
        # Open image with PIL
        img = Image.open(image_path)
        text = pytesseract.image_to_string(img)
        return text
    except Exception as e:
        return f"[PyTesseract Error: {str(e)}]"

def main():
    if len(sys.argv) < 2:
        print("Usage: python ocr_engine.py <image_path>", file=sys.stderr)
        sys.exit(1)
        
    image_path = sys.argv[1]
    
    if not os.path.exists(image_path):
        print(f"Error: File not found - {image_path}", file=sys.stderr)
        sys.exit(1)
        
    try:
        # Option 1: Just use EasyOCR (usually more accurate for varied structures)
        # text = get_text_easyocr(image_path)
        
        # Option 2: Just use PyTesseract (usually faster, good for clean documents)
        text = get_text_pytesseract(image_path)
        
        # Print output to stdout for Node.js to read
        print(text)

        # Save to a text file so it can be opened in Notepad
        output_file = os.path.splitext(image_path)[0] + ".txt"
        with open(output_file, "w", encoding="utf-8") as f:
            f.write(text)
        
        # Archive the processed image
        abs_path = os.path.abspath(image_path)
        directory = os.path.dirname(abs_path)
        filename = os.path.basename(abs_path)
        archive_dir = os.path.join(directory, "archive")
        
        if not os.path.exists(archive_dir):
            os.makedirs(archive_dir)
            
        shutil.move(abs_path, os.path.join(archive_dir, filename))

    except Exception as e:
        print(f"Fatal OCR Error: {str(e)}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
