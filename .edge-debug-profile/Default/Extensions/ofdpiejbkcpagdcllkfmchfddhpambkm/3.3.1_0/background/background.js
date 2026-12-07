/*chrome.tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
    //if (tab.url && tab.url.includes('pro.twitter.com') && changeInfo.status === 'complete') {
        chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['contentScript.js']
        });
    //}
});*/

chrome.action.onClicked.addListener(tab => {
    chrome.windows.getCurrent((tabWindow) => { // https://developer.chrome.com/docs/extensions/reference/windows/#type-Window
        const targetURL = 'https://tweetai.com/'
        chrome.windows.getAll({populate : true, windowTypes:['popup']}, (windowArray)=>{
            //const queryURL = `chrome-extension://${chrome.runtime.id}/${targetURL}`
            const queryURL = 'tweetai.com'
            //const target = windowArray.find(item=>item.tabs[0].url === queryURL) // ❗ make sure manifest.json => permissions including "tabs"
            const target = windowArray.find(item=>item.tabs[0].url.includes(queryURL)) // ❗ make sure manifest.json => permissions including "tabs"
            if (windowArray.length > 0 && target !== undefined) {
                // Show the window that you made before.
                chrome.windows.update(target.id, {focused: true}); // https://developer.chrome.com/docs/extensions/reference/windows/#method-update
                return;
            }

            // Otherwise, Create
            //const width = Math.round(tabWindow.width * 0.5)
            const width = Math.round(tabWindow.width * 0.3)
            //const height = Math.round(tabWindow.height * 0.75)
            const height = Math.round(tabWindow.height * 0.9)
            //const left = Math.round((tabWindow.width - width) * 0.5 + tabWindow.left)
            const left = Math.round((tabWindow.width - width) * 1 + tabWindow.left)
            const top = Math.round((tabWindow.height - height) * 0.5 + tabWindow.top)

            chrome.windows.create( // https://developer.chrome.com/docs/extensions/reference/windows/#method-create
                {
                    focused: true,
                    url: targetURL,
                    type: 'popup', // https://developer.chrome.com/docs/extensions/reference/windows/#type-WindowType
                    width, height,
                    left, top
                },
                (subWindow) => {
                }
            )
        })
    })
});