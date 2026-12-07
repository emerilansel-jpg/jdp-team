function searchbyimage(url)
{
	
		var sbi_image = url;
		var sbi_url="";
		if(chrome.i18n.getMessage('lang')=='ru')
{sbi_url = 'https://searchbyimage.com/?i=' + encodeURIComponent(sbi_image)+'&utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=url';}
else{sbi_url = 'https://searchbyimage.com/?i=' + encodeURIComponent(sbi_image)+'&utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=url';}
		
		
		
		if (sbi_image == "" || sbi_image == null)return;
		
		
chrome.tabs.create({"url": sbi_url});
		
}



//onsearch submit
document.querySelector('#search_submit').addEventListener("click", function(e) {
var cur_search = document.getElementById("search").value.replace(/\s/,'%2520');
//chrome.tabs.create({ url: 'http://www.aliexpress.com/wholesale?SearchText='+encodeURIComponent(cur_search) })
if(cur_search.indexOf("http://")==0 || cur_search.indexOf("https://")==0)
{	
searchbyimage(cur_search);
}else{
if(chrome.i18n.getMessage('lang')!='ru')
{chrome.tabs.create({ url: 'https://www.aliexpress.com/wholesale?SearchText='+encodeURIComponent(cur_search) });}
else{chrome.tabs.create({ url: 'https://www.aliexpress.com/wholesale?SearchText='+encodeURIComponent(cur_search) });}

}	

}, false);

//onsearch click 
document.querySelector('#search').addEventListener("click", function(e) {
document.querySelector('#search').value='';
}, false);


//onlogo click 
document.querySelector('#aliexpress').addEventListener("click", function(e) {	
if(chrome.i18n.getMessage('lang')!='ru')
{chrome.tabs.create({ url: 'https://searchbyimage.com/?utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=logo' });}
else{chrome.tabs.create({ url: 'https://searchbyimage.com/?utm_source=extension&utm_medium=chrome&utm_campaign=asbi&utm_content=logo' });}	
}, false);



  let inpel = document.querySelectorAll('[inp]');

  for (let elem of inpel) {
	elem.value = chrome.i18n.getMessage(elem.getAttribute('inp'));
	
  }
