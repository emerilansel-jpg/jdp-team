// Content script to extract page title and meta description
(function() {
    'use strict';

    // Function to extract page data
    function extractPageData() {
        const title = document.title || '';
        
        // Extract meta description
        const metaDescription = document.querySelector('meta[name="description"]');
        const description = metaDescription ? metaDescription.getAttribute('content') || '' : '';
        
        return {
            title: title.trim(),
            description: description.trim(),
            url: window.location.href
        };
    }

    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'extractPageData') {
            const pageData = extractPageData();
            sendResponse(pageData);
        }
        return true; // Keep the message channel open for async response
    });



})();

