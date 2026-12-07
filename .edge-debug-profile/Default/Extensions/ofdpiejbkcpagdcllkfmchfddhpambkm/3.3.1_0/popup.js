/*document.addEventListener('DOMContentLoaded', async () => {
    alert('woohoo');
    console.log('woohoo');
    alert('woohoo2: ' + document.getElementById('api_key').value);
    const apiKey = document.getElementById('api_key').value.trim();
    console.log('loading domcontentloaded ' + apiKey);
    if (apiKey) {
        const result = await validateApiKey(apiKey);
        if (result?.success === true) {
            document.querySelector('#tweetai-remaining-credits').innerText = result.remaining;
        }
    }
});*/

/*async function init() {
    console.log('hello');
    alert("blah");
    //document.querySelector('#api_key').addEventListener('input', async () => {
        const apiKey = document.getElementById('api_key').value.trim();
        alert("apikey: " + apiKey);
        if (apiKey) {
            const result = await validateApiKey(apiKey);
            if (result?.success === true) {
                document.querySelector('#tweetai-remaining-credits').innerText = result.remaining;
            }
        }
    //});
}
document.addEventListener('DOMContentLoaded', init);*/

/*function validateApiKey(apiKey) {
    return new Promise((resolve) => {
        chrome.runtime.sendMessage(
            { action: 'validateApiKey', apiKey },
            (response) => {
                resolve(response);
            }
        );
    });
}*/

const spinnerSvg = '<svg class="animate-spin mx-auto -ml-1- mr-3- mt-1- h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">\n' +
    '      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>\n' +
    '      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>\n' +
    '    </svg>';

async function validateApiKey(apiKey) {
    //alert('validateApiKey');
    //console.log('validateApiKey');

    let url = 'https://api.tweetai.com/api/rest/v1/key/validate';
    //url = 'https://127.0.0.1:8004/api/rest/v1/inspiration/generate';
    try {
        const requestBody = {};

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            },
            //body: JSON.stringify(requestBody),
        });

        /*if (!response.ok) {
            throw new Error('API error');
        }*/

        return response.json();
    } catch (error) {
        alert('Sorry, an error occurred, please try again later and contact support quoting this error: ' + error);
        console.error('Error occurred:', error);
        return null;
    }
}

document.getElementById('save').addEventListener('click', async () => {

    const toneOfVoice = document.getElementById('tone-of-voice').value.trim();
    chrome.storage.sync.set({"toneOfVoice": toneOfVoice}, () => {});

    const language = document.getElementById('language').value.trim();
    chrome.storage.sync.set({"language": language}, () => {});

    const apiKey = document.getElementById('api_key').value.trim();
    if (apiKey) {
        // Add spinner
        const spinner = document.createElement('span');
        spinner.className = 'tweetai-spinner';
        spinner.innerHTML = spinnerSvg;
        const saveButton = document.querySelector('#save');
        //let restoreButtonText = saveButton.innerText;
        saveButton.innerText = '';
        saveButton.disabled = true;
        saveButton.appendChild(spinner);


        const result = await validateApiKey(apiKey);
        if (result?.success === true) {
            //document.querySelector('#tweetai-remaining-credits').innerText = result.remaining;
            /*localStorage.setItem('apiKey', apiKey)
            alert('✅ API key saved successfully.');
            window.close();*/
            chrome.storage.sync.set({'tweetaiApiKey': apiKey}, () => {
                alert('✅ Changes saved successfully.');
                //reloadTwitterTabs();
                //location.reload();
                window.close();
            });
            saveButton.disabled = false;
            saveButton.innerText = 'Save';
        } else {
            alert('Sorry, you have entered an invalid API key.')
            saveButton.disabled = false;
            saveButton.innerText = 'Save';
        }
    } else {
        //alert('Please enter your API key.');
        /*localStorage.setItem('apiKey', apiKey);
        window.close();*/
        chrome.storage.sync.set({'tweetaiApiKey': apiKey}, () => {
            //alert('API key saved!');
            //reloadTwitterTabs();
            window.close();
        });
    }
});

document.querySelector('#tweetai_close').addEventListener('click', (event) => {
    event.preventDefault();
    window.close();
});

/*window.onload = async function() {
    if (localStorage.getItem('apiKey')) {
        let apiKey = localStorage.getItem('apiKey');
        document.getElementById('api_key').value = apiKey;
        //console.log('apiKey ' + apiKey);
        const result = await validateApiKey(apiKey);
        if (result?.success === true) {
            document.querySelector('#tweetai-remaining-credits').innerText = result.remaining;
        }
    } else {
        document.querySelector('#tweetai-remaining-credits').innerText = '0';
        document.getElementById('ext-how-to-get-api-key').className = '';
    }
};*/

chrome.storage.sync.get('tweetaiApiKey', async ({ tweetaiApiKey }) => {
    if (tweetaiApiKey) {
        document.getElementById('api_key').value = tweetaiApiKey;
        //console.log('apiKey ' + apiKey);
        const result = await validateApiKey(tweetaiApiKey);
        if (result?.success === true) {
            document.querySelector('#tweetai-remaining-credits').innerText = result.remaining;
        }
    } else {
        document.querySelector('#tweetai-remaining-credits').innerText = '0';
        document.getElementById('ext-how-to-get-api-key').className = '';
    }
});

chrome.storage.sync.get('toneOfVoice', async ({ toneOfVoice }) => {
    if (toneOfVoice) {
        document.getElementById('tone-of-voice').value = toneOfVoice;
    }
});

chrome.storage.sync.get('language', async ({ language }) => {
    if (language) {
        document.getElementById('language').value = language;
    }
});

function reloadTwitterTabs() {
    chrome.tabs.query({ url: "*://twitter.com/*" }, (tabs) => {
        tabs.forEach((tab) => {
            chrome.tabs.reload(tab.id);
        });
    });
}

/*function getApiKey(callback) {
    chrome.storage.sync.get('apiKey', ({ apiKey }) => {
        if (callback) {
            callback(apiKey);
        }
    });
}

chrome.storage.onChanged.addListener((changes) => {
    if (changes.apiKey) {
        getApiKey((newApiKey) => {
            // Do something with the newApiKey
        });
    }
});*/

