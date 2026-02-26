const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { fromPath } = require('pdf2pic');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 8000;

// ==========================================
// ⚙️ CONFIGURATION: SET YOUR FOLDERS HERE
// ==========================================
// Replace this with the path to the folder containing your PDFs and Images.
// Make sure to use double backslashes (\\) or single forward slashes (/) for Windows paths.
const SOURCE_DIRECTORY = "C:\\Users\\Lenovo\\OneDrive\\Desktop\\work-orderssss - Copy";

// The folder where processed documents will be moved so they aren't processed again.
// By default, this will be created on your Desktop.
const ARCHIVE_DIRECTORY = "C:\\Users\\Lenovo\\OneDrive\\Desktop\\archive - Copy";
// ==========================================
app.post('/extract', async (req, res) => {
    let { filter_params } = req.body;

    const sourceDir = path.normalize(SOURCE_DIRECTORY.replace(/\//g, '\\'));

    if (!fs.existsSync(sourceDir)) {
        return res.status(404).json({
            success: false,
            message: `Source directory does not exist at the provided path: ${sourceDir}. Please update SOURCE_DIRECTORY in index.js.`
        });
    }

    // Prepare temp directory for converted images
    const tempDir = path.join(__dirname, 'temp_images');
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir);
    }

    // Prepare archive directory for processed files
    if (!fs.existsSync(ARCHIVE_DIRECTORY)) {
        fs.mkdirSync(ARCHIVE_DIRECTORY, { recursive: true });
    }

    try {
        console.log(`Scanning directory: ${sourceDir}`);
        const files = fs.readdirSync(sourceDir);

        // 1. Sort files by creation date (birthtime) ascending
        const fileStats = files.map(filename => {
            const filepath = path.join(sourceDir, filename);
            const stats = fs.statSync(filepath);
            return { filename, filepath, birthtime: stats.birthtimeMs };
        });

        // Allowed extensions
        const validExtensions = ['.pdf', '.png', '.jpg', '.jpeg', '.tiff', '.bmp'];

        const validFiles = fileStats
            .filter(f => fs.statSync(f.filepath).isFile())
            .filter(f => {
                const ext = path.extname(f.filename).toLowerCase();
                return validExtensions.includes(ext);
            })
            .sort((a, b) => a.birthtime - b.birthtime); // Sort: oldest first (first come first in)

        if (validFiles.length === 0) {
            return res.status(404).json({ success: false, message: 'No files found in the source directory.' });
        }

        console.log(`Found ${validFiles.length} files. Processing in chronological order...`);

        const runPython = (file_path) => new Promise((resolve, reject) => {
            const pyScript = path.join(__dirname, 'pdf_to_image.py');
            const cmd = `python "${pyScript}" "${file_path}" "${tempDir}"`;
            exec(cmd, (error, stdout, stderr) => {
                if (error) {
                    console.error("Python Script Error:", stderr);
                    return reject(error);
                }
                const outputFiles = stdout.split('\n').map(p => p.trim()).filter(p => p);
                resolve(outputFiles);
            });
        });

        let fullExtractedText = "";

        // Helper to run our Python OCR script
        const runPythonOcr = (image_path) => new Promise((resolve, reject) => {
            const pyScript = path.join(__dirname, 'ocr_engine.py');
            const cmd = `python "${pyScript}" "${image_path}"`;

            // Set a large timeout or max buffer if outputs are huge
            exec(cmd, { maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
                if (error) {
                    console.error("Python OCR Script Error:", stderr);
                    return resolve(`[OCR Error: ${stderr}]`); // Resolve anyway so batch doesn't crash on one bad page
                }
                resolve(stdout);
            });
        });

        for (const fileItem of validFiles) {
            const file_path = fileItem.filepath;
            console.log(`\n==========================================`);
            console.log(`Processing file: ${fileItem.filename}`);
            console.log(`==========================================`);

            fullExtractedText += `\n\n=== START OF DOCUMENT: ${fileItem.filename} ===\n`;

            try {
                let imagePaths = [];
                const isPdf = file_path.toLowerCase().endsWith('.pdf');

                if (isPdf) {
                    console.log(`Converting PDF to images...`);
                    // We need to pass the current file_path to runPython
                    const pyScript = path.join(__dirname, 'pdf_to_image.py');
                    const cmd = `python "${pyScript}" "${file_path}" "${tempDir}"`;
                    imagePaths = await new Promise((resolve, reject) => {
                        exec(cmd, (error, stdout, stderr) => {
                            if (error) {
                                console.error("Python Script Error:", stderr);
                                return reject(error);
                            }
                            const outputFiles = stdout.split('\n').map(p => p.trim()).filter(p => p);
                            resolve(outputFiles);
                        });
                    });
                } else {
                    console.log(`Input is an image. Skipping PDF conversion.`);
                    imagePaths = [file_path];
                }

                for (let i = 0; i < imagePaths.length; i++) {
                    const imgPath = imagePaths[i];
                    console.log(`Processing page ${i + 1} OCR...`);

                    // --- Call Python logic instead of tesseract.js worker ---
                    const text = await runPythonOcr(imgPath);
                    fullExtractedText += `\n--- Page ${i + 1} ---\n${text.trim()}`;

                    if (isPdf) {
                        fs.unlinkSync(imgPath);
                    }
                }

                // --- NEW: Move file to archive after successful processing ---
                try {
                    const archivePath = path.join(ARCHIVE_DIRECTORY, fileItem.filename);

                    // If a file with the same name exists in archive, append timestamp to filename
                    let finalArchivePath = archivePath;
                    if (fs.existsSync(archivePath)) {
                        const parsed = path.parse(fileItem.filename);
                        const timestamp = new Date().getTime();
                        finalArchivePath = path.join(ARCHIVE_DIRECTORY, `${parsed.name}_${timestamp}${parsed.ext}`);
                    }

                    // Rename (move) the file
                    fs.renameSync(fileItem.filepath, finalArchivePath);
                    console.log(`✅ Moved to archive: ${finalArchivePath}`);
                } catch (moveErr) {
                    console.error(`⚠️ Could not move ${fileItem.filename} to archive:`, moveErr);
                }

            } catch (err) {
                console.log(`DEBUG Conversion/OCR error for ${fileItem.filename}:`, err);
                fullExtractedText += `\n[ERROR processing ${fileItem.filename}]\n`;
            }
        }

        console.log("OCR complete! Filtering results...");

        // 3. Filter the text based on parameters
        let resultText = "";

        console.log("=== DEBUG OCR OUTPUT START ===");
        console.log(fullExtractedText);
        console.log("=== DEBUG OCR OUTPUT END ===");
        fs.writeFileSync(path.join(__dirname, 'debug_raw_ocr_output.txt'), fullExtractedText, 'utf8');

        if (filter_params && filter_params.trim()) {
            const patterns = filter_params.split('\n').map(p => p.trim()).filter(p => p);
            console.log("DEBUG FILTER PATTERNS:", patterns);
            const finalOutput = [];

            // Windows \r can mess up regex line endings and empty string matching, remove them
            const lines = fullExtractedText.replace(/\r/g, '').split('\n');
            const matchedIndices = new Set();

            for (let i = 0; i < lines.length; i++) {
                let line = lines[i].trim();
                // Skip empty lines or page headers for the match check itself
                if (!line || line.startsWith("--- Page")) continue;

                let match = false;
                for (const pattern of patterns) {
                    try {
                        const regex = new RegExp(pattern, 'i');
                        if (regex.test(line)) {
                            match = true;
                            break;
                        }
                    } catch (e) {
                        // Fallback to substring match
                        if (line.toLowerCase().includes(pattern.toLowerCase())) {
                            match = true;
                            break;
                        }
                    }
                }

                if (match) {
                    // Extract context: find start of paragraph/block
                    let startIdx = i;
                    while (startIdx > 0 && lines[startIdx - 1].trim() !== "" && !lines[startIdx - 1].startsWith("--- Page")) {
                        startIdx--;
                    }

                    // Find end of paragraph/block
                    let endIdx = i;
                    while (endIdx < lines.length - 1 && lines[endIdx + 1].trim() !== "" && !lines[endIdx + 1].startsWith("--- Page")) {
                        endIdx++;
                    }

                    // Add all indices in this block
                    for (let j = startIdx; j <= endIdx; j++) {
                        matchedIndices.add(j);
                    }
                }
            }

            let lastIdx = -2;
            let currentFileNameHeader = ""; // Keep track of the file we're under

            for (let i = 0; i < lines.length; i++) {
                // Check if this line is our document start header
                if (lines[i].startsWith("=== START OF DOCUMENT: ")) {
                    currentFileNameHeader = lines[i];
                }

                if (matchedIndices.has(i)) {
                    // Add a visual separator if there's a gap between extracted blocks
                    if (lastIdx !== -2 && i - lastIdx > 1) {
                        finalOutput.push("");
                        finalOutput.push("--- [Context Break] ---");
                        finalOutput.push("");
                    }

                    // If we haven't printed the document header for this matching section yet
                    if (currentFileNameHeader !== "") {
                        // Ensure spacing before printing header if not the first entry
                        if (finalOutput.length > 0) finalOutput.push("");
                        finalOutput.push(currentFileNameHeader);
                        currentFileNameHeader = ""; // Clear it so we only print it once per document match block
                    }

                    // Normalize excessive spaces (3 or more) to 4 spaces for clean columns
                    let cleanLine = lines[i].trim().replace(/ {3,}/g, '    ');
                    finalOutput.push(cleanLine);
                    lastIdx = i;
                }
            }
            resultText = finalOutput.join('\n');
        } else {
            resultText = fullExtractedText.trim();
        }

        // 4. Save and Open Notepad
        if (!resultText) {
            return res.json({ success: false, message: 'No text matched your parameters.', extracted_text: '' });
        }

        // Determine filename
        let baseFilename = "extracted_data";
        const contentLines = resultText.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('---') && !l.startsWith('==='));
        if (contentLines.length > 0) {
            // Take the first valid line, remove invalid characters, and limit length
            const firstLine = contentLines[0];
            const sanitized = firstLine.replace(/[<>:"/\\|?*\x00-\x1F]/g, '').trim();
            if (sanitized) {
                baseFilename = sanitized.substring(0, 50).trim();
            }
        }

        const outputPath = path.join(__dirname, `${baseFilename}.txt`);
        const entryHeader = `\n--- Batch Extracted Entries ---\n`;

        fs.appendFileSync(outputPath, entryHeader + resultText + '\n', 'utf8');

        // Open Notepad (Windows only)
        if (process.platform === 'win32') {
            const { spawn } = require('child_process');
            const editor = spawn('notepad.exe', [outputPath], {
                detached: true,
                stdio: 'ignore'
            });
            editor.unref();
        }

        res.json({
            success: true,
            message: `Data successfully saved to ${baseFilename}.txt and opened in Notepad!`,
            extracted_text: resultText,
            files: validFiles.map(f => f.filename)
        });

    } catch (e) {
        console.error(e);
        res.status(500).json({ success: false, message: `An error occurred: ${e.message}` });
    }
});

app.listen(PORT, () => {
    console.log(`Backend Server running at http://localhost:${PORT}`);
});
