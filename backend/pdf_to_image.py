import fitz  # PyMuPDF
import sys
import os

def convert_pdf_to_images(pdf_path, output_dir, max_pages=10):
    try:
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)

        pdf_document = fitz.open(pdf_path)
        total_pages = min(len(pdf_document), max_pages)

        # zoom for 300 DPI roughly
        zoom = 2.0
        mat = fitz.Matrix(zoom, zoom)

        for page_num in range(total_pages):
            page = pdf_document.load_page(page_num)
            pix = page.get_pixmap(matrix=mat)
            
            output_file = os.path.join(output_dir, f"page_{page_num + 1}.png")
            pix.save(output_file)
            print(output_file) # Output just the filepath to stdout for Node to read
            
    except Exception as e:
        print(f"ERROR: {str(e)}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python pdf_to_image.py <pdf_path> <output_dir>", file=sys.stderr)
        sys.exit(1)
        
    pdf_path = sys.argv[1]
    output_dir = sys.argv[2]
    convert_pdf_to_images(pdf_path, output_dir)
