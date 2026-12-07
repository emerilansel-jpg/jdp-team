(() => {
  const REQUEST_EVENT = 'xt-etsy-autocomplete-request';
  const RESPONSE_EVENT = 'xt-etsy-autocomplete-response';

  const encodeExtras = (experiment) => encodeURIComponent(
    JSON.stringify({
      expt: experiment,
      lang: navigator.language || 'en-US',
      extras: []
    }).replace(/"/g, '&quot;')
  );

  const buildUrl = (payload, experiment) => {
    return 'https://www.etsy.com/suggestions_ajax.php?extras=' + encodeExtras(experiment)
      + '&version=10_12672349415_19'
      + '&search_query=' + encodeURIComponent(payload.query || '')
      + '&search_type=all'
      + '&pathname=' + encodeURIComponent(payload.pathname || '/search')
      + '&previous_query=' + encodeURIComponent(payload.previousQuery || '');
  };

  const respond = (requestId, response) => {
    // as a JSON string, readable from both sides in Chrome and Firefox
    window.dispatchEvent(new CustomEvent(RESPONSE_EVENT, {
      detail: JSON.stringify({requestId, response})
    }));
  };

  window.addEventListener(REQUEST_EVENT, async function(event){
    let payload = event.detail;
    if (typeof payload === 'string') { try { payload = JSON.parse(payload); } catch (e) { payload = null; } }
    if (!payload || typeof payload.requestId !== 'string') return;
    const requestId = payload.requestId;
    const experiments = ['sft_nortn', 'v7_rtn_norr', 'off'];

    for (const experiment of experiments) {
      try {
        const response = await fetch(buildUrl(payload, experiment), {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Accept': 'application/json'
          }
        });
        if (response.status === 429) break;   // the site said "slow down": no further variants
        if (!response.ok) continue;
        const text = await response.text();
        respond(requestId, {error: false, data: text});
        return;
      } catch (error) {}
    }

    respond(requestId, {error: true, data: 'Etsy request failed'});
  });
})();
