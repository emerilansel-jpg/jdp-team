(()=>{
  // Which answers are read a second time (2026-11-10 review, M49): the transcript calls always (they happen when the
  // transcript panel opens); the page's navigation and scroll answers (/next, /browse) only while the content script
  // waits for a transcript (it marks <html data-xt-transcript-wanted>). One copy of the last transcript answer stays
  // in the page, not one per answer.
  const isTranscriptCall = (u) => u.indexOf('/youtubei/v1/get_transcript') !== -1 || u.indexOf('/youtubei/v1/get_panel') !== -1;
  const isPageCall = (u) => u.indexOf('/youtubei/v1/next') !== -1 || u.indexOf('/youtubei/v1/browse') !== -1;
  const wanted = (u) => isTranscriptCall(u) || (isPageCall(u) && document.documentElement.hasAttribute('data-xt-transcript-wanted'));
  // the video a request belongs to: the one on screen when the request LEAVES (same rule as cs-youtube.js
  // getVideoIdFromURL). It travels with the answer so that the content script can refuse a late answer of the
  // previous video (reviewer round 1, R32)
  const currentVideoId = () => {
    const m = document.location.href.match(/watch\?v=([\w-]+)/);
    return m ? m[1] : '';
  };
  const keepTemplate = (url, text, videoId) => {
    document.querySelectorAll('template[data-type="transcript"]').forEach(old => old.remove());
    let node = document.createElement("template");
    node.setAttribute("data-type", "transcript");
    node.setAttribute("data-url", url);
    node.setAttribute("data-video-id", videoId);
    node.textContent = text;
    document.body.appendChild(node);
  };

  // Intercept fetch requests
  const originalFetch = window.fetch;
  window.fetch = function(...args) {
    const url = args[0];
    const urlString = typeof url === 'string' ? url : (url?.url || '');
    // Check if this is a transcript-related request
    // YouTube uses /youtubei/v1/next with continuation tokens to load transcript panels
    const isTranscriptRequest = wanted(urlString);
    if (isTranscriptRequest) {
      const videoId = currentVideoId();   // at the time of the request (R32)
      return originalFetch.apply(this, args).then(response => {
        // Clone the response so we can read it without consuming it
        const clonedResponse = response.clone();
        
        // Read the response and intercept it
        clonedResponse.json().then(data => {
          // Check if this response contains transcript data
          const transcriptData = extractTranscriptFromResponse(data);
          if (transcriptData) {
            keepTemplate(urlString, JSON.stringify(data), videoId);
            
            // Dispatch a custom event for easier listening
            window.dispatchEvent(new CustomEvent('xt-youtube-transcript', {
              detail: { data: data, transcript: transcriptData, videoId: videoId }
            }));
          }
        }).catch(e => {
          // Not JSON or error reading, ignore
        });
        
        return response;
      });
    }
    
    return originalFetch.apply(this, args);
  };

  // Intercept XMLHttpRequest as backup
  let xhr = XMLHttpRequest.prototype;
  let send = xhr.send;
  // one load listener per XHR object however often send() runs on it: a reused object answered once per earlier
  // send (reviewer round 1, R39); the video on screen is noted at every send (R32)
  let sent = new WeakMap();
  xhr.send = function() {
    let st = sent.get(this);
    if (!st) {
      st = {};
      sent.set(this, st);
      this.addEventListener("load", onLoad);
    }
    st.videoId = currentVideoId();
    return send.apply(this, arguments);
  };
  let onLoad = function() {
      let url = this.responseURL;
      let videoId = (sent.get(this) || {}).videoId || '';
      
      // Check if this is a transcript-related request
      const isTranscriptRequest = wanted(url || '');
      
      if (isTranscriptRequest) {
        if (this.responseType === '' || this.responseType === 'text') {
          try {
            let response = this.responseText;
            var json = JSON.parse(response);
            
            // Check if this response contains transcript data
            const transcriptData = extractTranscriptFromResponse(json);
            if (transcriptData) {
              keepTemplate(url, response, videoId);
              
              // Dispatch a custom event
              window.dispatchEvent(new CustomEvent('xt-youtube-transcript', {
                detail: { data: json, transcript: transcriptData, videoId: videoId }
              }));
            }
          } catch (e) {
            // Not JSON or error parsing, ignore
          }
        }
      }
  };

  // Helper function to extract transcript from response
  function extractTranscriptFromResponse(json) {
    try {
      // Check for transcript in various possible locations
      const segments = json?.actions?.[0]?.updateEngagementPanelAction?.content?.transcriptRenderer?.content?.transcriptSearchPanelRenderer?.body?.transcriptSegmentListRenderer?.initialSegments;
      
      if (segments && Array.isArray(segments) && segments.length > 0) {
        return segments;
      }
      
      // Alternative location
      const altSegments = json?.onResponseReceivedEndpoints?.[0]?.reloadContinuationItemsCommand?.continuationItems?.[0]?.transcriptRenderer?.content?.transcriptSearchPanelRenderer?.body?.transcriptSegmentListRenderer?.initialSegments;
      
      if (altSegments && Array.isArray(altSegments) && altSegments.length > 0) {
        return altSegments;
      }

      // Newer transcript panel response from /youtubei/v1/get_panel
      const modernItems =
        json?.content?.engagementPanelSectionListRenderer?.content?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents;

      if (modernItems && Array.isArray(modernItems) && modernItems.length > 0) {
        return modernItems;
      }
      
      return null;
    } catch (e) {
      return null;
    }
  }
})();
