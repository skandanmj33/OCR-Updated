const filePath = "c:\\Users\\Lenovo\\OneDrive\\Desktop\\ocr part 2\\backend\\test_image.jpg";

fetch('http://localhost:8000/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_path: filePath, filter_params: "" })
})
    .then(r => r.json())
    .then(data => console.log(JSON.stringify(data, null, 2)))
    .catch(console.error);
