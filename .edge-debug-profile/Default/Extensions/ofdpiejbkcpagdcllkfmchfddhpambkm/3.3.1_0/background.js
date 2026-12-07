/*
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
    if (message.action === 'validateApiKey') {
        const result = await validateApiKey(message.apiKey);
        sendResponse(result);
    }
});

async function validateApiKey(apiKey) {
    const url = 'https://TweetAI.com/api/rest/v1/key/validate';
    const requestBody = {};
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
    });
    console.log(response.json());
    return response.json();
}*/
