document.addEventListener('DOMContentLoaded', () => {
    const extractBtn = document.getElementById('extractBtn');
    const filterParamsInput = document.getElementById('filterParams');
    const resultContainer = document.getElementById('resultContainer');
    const statusMessage = document.getElementById('statusMessage');
    const resultTextPreview = document.getElementById('resultTextPreview');
    const btnText = document.querySelector('.btn-text');
    const loader = document.querySelector('.loader');

    const BACKEND_URL = 'http://localhost:8000/extract';

    function showStatus(message, isSuccess) {
        statusMessage.textContent = message;
        statusMessage.className = 'status-message';
        statusMessage.classList.add(isSuccess ? 'status-success' : 'status-error');
        resultContainer.style.display = 'block';
    }

    function setLoading(isLoading) {
        extractBtn.disabled = isLoading;
        btnText.style.display = isLoading ? 'none' : 'inline';
        loader.style.display = isLoading ? 'inline-block' : 'none';

        if (isLoading) {
            resultContainer.style.display = 'none';
            resultTextPreview.value = '';
        }
    }

    extractBtn.addEventListener('click', async () => {
        const filterParams = filterParamsInput.value;

        setLoading(true);

        try {
            const response = await fetch(BACKEND_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    filter_params: filterParams
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                showStatus('✅ ' + data.message, true);
                resultTextPreview.value = data.extracted_text;

                // Show the success modal
                const modal = document.getElementById("archiveModal");
                const message = document.getElementById("archiveMessage");
                // Use the message from backend or a default success message
                if (data.files && data.files.length > 0) {
                    message.innerHTML = '<strong>Scanned Files:</strong><br><ol style="text-align: left; margin-top: 10px;">' +
                        data.files.map(file => `<li>${file}</li>`).join('') +
                        '</ol>';
                } else {
                    message.innerText = data.message || "File has been extracted from the work orders to the archive.";
                }
                modal.style.display = "block";
            } else {
                showStatus('❌ ' + (data.message || 'An error occurred during extraction.'), false);
                resultTextPreview.value = '';
            }
        } catch (error) {
            console.error('Extraction error:', error);
            showStatus('❌ Could not connect to the Backend API. Make sure start_backend.bat is running!', false);
        } finally {
            setLoading(false);
        }
    });
});
