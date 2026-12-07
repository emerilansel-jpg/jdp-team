function redirectToImageSearch(searchProperties) {
	
    if(chrome.i18n.getMessage('lang')=='ru')
	{chrome.tabs.create({ url: "https://searchbyimage.com/?i="+encodeURIComponent(searchProperties['imageUrl'])+"&utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=url" });}
	else
	{chrome.tabs.create({ url: "https://searchbyimage.com/?i="+encodeURIComponent(searchProperties['imageUrl'])+"&utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=url" });}
	
}

function searchByInlineImage(imageUrl) {
	
//-----------------------------------------------	
 var data = {
        inlineImage: imageUrl,
		utm_source: 'extension',
		utm_medium: 'chrome',
		utm_campaign: 'asbi',
		utm_content: 'base64'
    };


if(chrome.i18n.getMessage('lang')=='ru')
{
(async () => {
  const rawResponse = await fetch("https://searchbyimage.com/search.php", {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });
  const content = await rawResponse.json();
    chrome.tabs.create({ url: "https://searchbyimage.com/?i="+content.key+"&utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=base64" });
           

})();
}else{

(async () => {
  const rawResponse = await fetch("https://searchbyimage.com/search.php", {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });
  const content = await rawResponse.json();
    chrome.tabs.create({ url: "https://searchbyimage.com/?i="+content.key+"&utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=base64" });
           

})();
}	
//-----------------------------------------------	
}



chrome.contextMenus.removeAll(function() {
chrome.contextMenus.create({
	"id":"asbi",
	"title" : chrome.i18n.getMessage("menu_name"),
	"type" : "normal",
	"contexts" : ["image"]
});
});

chrome.contextMenus.onClicked.addListener(function(info,tab){
//////////////////////////////////////////////////////////////
var imageUrl = info.srcUrl;
// Check if this is an inline image
    if (imageUrl.indexOf('base64') > -1) {
        searchByInlineImage(imageUrl, redirectToImageSearch);
    } else {
        redirectToImageSearch({
            imageUrl: imageUrl
        });
    }
//////////////////////////////////////////////////////////////	
	
});


chrome.runtime.onMessage.addListener(function(message,sender,sendResponse){
  if(message.search_similar!="")
  {chrome.tabs.create( {"url": message.search_similar}, function(tab){});}
  
});

//-------------------------------------------------------------------------------------------
//onInstall or unInstall
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === chrome.runtime.OnInstalledReason.INSTALL) {
    // Code to be executed on first install
    // eg. open a tab with a url
	if(chrome.i18n.getMessage('lang')=='ru')
	{
		chrome.tabs.create({ url: "https://searchbyimage.com/?utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=install" });
		chrome.runtime.setUninstallURL('https://searchbyimage.com/?utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=uninstall');
	}
	else
	{
		chrome.tabs.create({ url: "https://searchbyimage.com/?utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=install" });
		chrome.runtime.setUninstallURL('https://searchbyimage.com/?utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=uninstall');
	}
	
	
	
  } else if (details.reason === chrome.runtime.OnInstalledReason.UPDATE) {
    // When extension is updated
	
		if(chrome.i18n.getMessage('lang')=='ru')
	{chrome.runtime.setUninstallURL('https://searchbyimage.com/?utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=uninstall');}
	else
	{chrome.runtime.setUninstallURL('https://searchbyimage.com/?utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=uninstall');}
	
  } else if (details.reason === chrome.runtime.OnInstalledReason.CHROME_UPDATE) {
    // When browser is updated
  } else if (details.reason === chrome.runtime.OnInstalledReason.SHARED_MODULE_UPDATE) {
    // When a shared module is updated
  }
});
//-------------------------------------------------------------------------------------------