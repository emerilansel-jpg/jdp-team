// Popup script for SEO Title & Meta Editor
document.addEventListener('DOMContentLoaded', function() {
    // Get DOM elements
    const titleInput = document.getElementById('title-input');
    const metaInput = document.getElementById('meta-input');
    const titleCharCount = document.getElementById('title-char-count');
    const metaCharCount = document.getElementById('meta-char-count');
    const titlePixelInfo = document.getElementById('title-pixel-info');
    const metaPixelInfo = document.getElementById('meta-pixel-info');
    const titleAlert = document.getElementById('title-alert');
    const metaAlert = document.getElementById('meta-alert');
    const extractBtn = document.getElementById('extract-btn');
    const clearBtn = document.getElementById('clear-btn');
    const copyTitleBtn = document.getElementById('copy-title-btn');
    const copyMetaBtn = document.getElementById('copy-meta-btn');
    const status = document.getElementById('status');

    // Character limits
    const TITLE_OPTIMAL_MIN = 50;
    const TITLE_OPTIMAL_MAX = 60;
    const META_OPTIMAL_MIN = 155;
    const META_OPTIMAL_MAX = 160;

    // Pixel width estimates (approximate values for Google SERP display)
    const TITLE_MAX_PIXELS = 580;
    const META_MAX_PIXELS = 920;

    // Function to estimate pixel width of text
    function estimatePixelWidth(text, fontSize = 14) {
        // Create a temporary canvas to measure text width
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        context.font = `${fontSize}px Arial, sans-serif`;
        return Math.round(context.measureText(text).width);
    }

    // Function to update character count and validation
    function updateValidation(input, charCountElement, pixelInfoElement, alertElement, optimalMin, optimalMax, maxPixels) {
        const text = input.value;
        const charCount = text.length;
        const pixelWidth = estimatePixelWidth(text);

        // Update character count
        charCountElement.textContent = charCount;
        
        // Update pixel info
        pixelInfoElement.textContent = `(${pixelWidth}px / ${maxPixels}px)`;

        // Reset classes
        input.classList.remove('warning', 'error');
        charCountElement.classList.remove('char-count-good', 'char-count-warning', 'char-count-error');
        alertElement.classList.add('hidden');
        alertElement.classList.remove('warning', 'error');

        // Character count validation
        if (charCount === 0) {
            // No validation for empty input
        } else if (charCount >= optimalMin && charCount <= optimalMax) {
            charCountElement.classList.add('char-count-good');
        } else if (charCount > optimalMax) {
            charCountElement.classList.add('char-count-error');
            input.classList.add('error');
            alertElement.classList.remove('hidden');
            alertElement.classList.add('error');
            alertElement.textContent = `Too long! Optimal range is ${optimalMin}-${optimalMax} characters.`;
        } else if (charCount < optimalMin && charCount > 0) {
            charCountElement.classList.add('char-count-warning');
            input.classList.add('warning');
            alertElement.classList.remove('hidden');
            alertElement.classList.add('warning');
            alertElement.textContent = `Consider adding more content. Optimal range is ${optimalMin}-${optimalMax} characters.`;
        }

        // Pixel width validation
        if (pixelWidth > maxPixels) {
            if (!alertElement.classList.contains('error')) {
                input.classList.add('error');
                alertElement.classList.remove('hidden');
                alertElement.classList.add('error');
                alertElement.textContent = `Too wide for search results! Reduce length or use shorter words.`;
            }
        }
    }

    // Function to show status message
    function showStatus(message, isError = false) {
        status.textContent = message;
        status.classList.remove('error');
        if (isError) {
            status.classList.add('error');
        }
        status.classList.add('show');
        setTimeout(() => {
            status.classList.remove('show');
        }, 3000);
    }

    // Function to copy text to clipboard
    async function copyToClipboard(text, type) {
        try {
            await navigator.clipboard.writeText(text);
            showStatus(`${type} copied to clipboard!`);
        } catch (err) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            showStatus(`${type} copied to clipboard!`);
        }
    }

    // Function to extract data from current page
    async function extractPageData() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractPageData' });
            
            if (response) {
                // Set extracted values
                titleInput.value = response.title || '';
                metaInput.value = response.description || '';
                
                // Update validation for both fields first
                updateValidation(titleInput, titleCharCount, titlePixelInfo, titleAlert, TITLE_OPTIMAL_MIN, TITLE_OPTIMAL_MAX, TITLE_MAX_PIXELS);
                updateValidation(metaInput, metaCharCount, metaPixelInfo, metaAlert, META_OPTIMAL_MIN, META_OPTIMAL_MAX, META_MAX_PIXELS);
                
                // Show detection alerts if nothing was found (after validation to avoid conflicts)
                if (!response.title || !response.title.trim()) {
                    titleAlert.classList.remove('hidden');
                    titleAlert.classList.add('warning');
                    titleAlert.textContent = 'No Title Detected';
                }
                
                if (!response.description || !response.description.trim()) {
                    metaAlert.classList.remove('hidden');
                    metaAlert.classList.add('warning');
                    metaAlert.textContent = 'No Meta Description Detected';
                }
                
                showStatus('Page data extracted successfully!');
            } else {
                showStatus('Could not extract page data. Try refreshing the page.', true);
            }
        } catch (error) {
            console.error('Error extracting page data:', error);
            showStatus('Error extracting page data. Make sure you\'re on a web page.', true);
        }
    }

    // Function to clear all inputs
    function clearAll() {
        titleInput.value = '';
        metaInput.value = '';
        updateValidation(titleInput, titleCharCount, titlePixelInfo, titleAlert, TITLE_OPTIMAL_MIN, TITLE_OPTIMAL_MAX, TITLE_MAX_PIXELS);
        updateValidation(metaInput, metaCharCount, metaPixelInfo, metaAlert, META_OPTIMAL_MIN, META_OPTIMAL_MAX, META_MAX_PIXELS);
        showStatus('All fields cleared');
    }

    // Event listeners
    titleInput.addEventListener('input', () => {
        updateValidation(titleInput, titleCharCount, titlePixelInfo, titleAlert, TITLE_OPTIMAL_MIN, TITLE_OPTIMAL_MAX, TITLE_MAX_PIXELS);
    });

    metaInput.addEventListener('input', () => {
        updateValidation(metaInput, metaCharCount, metaPixelInfo, metaAlert, META_OPTIMAL_MIN, META_OPTIMAL_MAX, META_MAX_PIXELS);
    });

    extractBtn.addEventListener('click', extractPageData);
    clearBtn.addEventListener('click', clearAll);

    copyTitleBtn.addEventListener('click', () => {
        if (titleInput.value.trim()) {
            copyToClipboard(titleInput.value, 'Title');
        } else {
            showStatus('No title to copy', true);
        }
    });

    copyMetaBtn.addEventListener('click', () => {
        if (metaInput.value.trim()) {
            copyToClipboard(metaInput.value, 'Meta description');
        } else {
            showStatus('No meta description to copy', true);
        }
    });

    // Initialize validation on load
    updateValidation(titleInput, titleCharCount, titlePixelInfo, titleAlert, TITLE_OPTIMAL_MIN, TITLE_OPTIMAL_MAX, TITLE_MAX_PIXELS);
    updateValidation(metaInput, metaCharCount, metaPixelInfo, metaAlert, META_OPTIMAL_MIN, META_OPTIMAL_MAX, META_MAX_PIXELS);

    // Auto-extract data when popup opens (optional)
    // extractPageData();
});

