const AutocompleteAPI = (() => {

  let services = {};
  let fnGetSettings;

  const init = params => {
    if (params.fnGetSettings) fnGetSettings = params.fnGetSettings;
  };


  const get = async (params) => {
    try {
      if (!params || !Object.prototype.hasOwnProperty.call(services, params.service)) return {error: true, data: 'Unknown suggestion service'};
      let settings = await fnGetSettings();
      let res = await services[params.service].get(params, settings);
      return res || {error: true, data: 'No suggestions'};
    } catch (e) {
      return {error: true, data: (e && e.message) || 'The suggestion request failed'};   // an answer object, never undefined
    }
  };



  /**
   * the country ending a caller names goes into the host we fetch ("www.google." + tld): a real ending only ("com",
   * "de", "co.uk", "com.au"), anything else falls back to .com (2026-11-10 review, M32: any text was accepted, which
   * let a page pick the host or the path)
   */
  var safeTld = function(tld){
    tld = String(tld || '').toLowerCase();
    return /^[a-z]{2,3}(?:\.[a-z]{2,3})?$/.test(tld) ? tld : 'com';
  };


  services.google = {
    name: 'google',
    async get (params) {
      let url = 'https://www.google.' + safeTld(params.tld);
      url += `/complete/search?`;
      if (params.cp) url += 'cp=' + params.cp + '&';
      url += `client=gws-wiz&xssi=t&hl=en&authuser=0&psi=AVxsX9KsAuOX4-EP94KmyAE.1600936964140&dpr=1&q=` + encodeURIComponent(params.query);
      let data = fetchData({url: url})
        .then(data => {
          let response = this.parse(data);
          if (response.error) return response;
          return {error: false, data: response};
        })
        .catch(error => {
          return {error: true, data: error.message};
        });
      return data;
    },
    parse (text) {
      try {
        let jsonStr = text.replace(")]}'", '');
        let json = JSON.parse(jsonStr);
        let items = json[0];
        let res = [];
        items.map(item => {
          let kw = item[0];
          kw = kw.replace(/<\/?b>/g, '');
          res.push({keyword: kw, extra: item[1]});
        });
        return res;
      } catch (e) {
        return {error: true, data: 'Parse error'};
      }
    }
  };


  services.youtube = {
    name: 'youtube',
    async get (params) {
      let url = `https://clients1.google.com/complete/search?client=youtube&hl=en&gl=${encodeURIComponent(params.lng || '')}&gs_rn=64&gs_ri=youtube&tok=qd7pItwW99nwgd8R-it9rQ&ds=yt&cp=3&gs_id=9&callback=google.sbox.p50&gs_gbg=09tlsZzNK0Dp4R&q=` + encodeURIComponent(params.query);
      let data = fetchData({url: url})
        .then(data => {
          let response = this.parse(data);
          if (response.error) return response;
          return {error: false, data: response};
        })
        .catch(error => {
          return {error: true, data: error.message};
        });
      return data;
    },
    parse (text) {
      try {
        let jsonStr = text.replace(/^[^(]*?\(/, '');
        jsonStr = jsonStr.replace(/\)[^)]*?$/, '');
        let json = JSON.parse(jsonStr);
        let items = json[1];
        let res = [];
        items.map(item => {
          let kw = item[0];
          kw = kw.replace(/<\/?b>/g, '');
          res.push({keyword: kw, extra: item[1]});
        });
        return res;
      } catch (e) {
        return {error: true, data: 'Parse error'};
      }
    }
  };


  services.bing = {
    name: 'bing',
    async get (params, settings) {
      let lng = 'en-us';
      let country = settings.country;
      if (country) {
        lng = 'en-' + country;
        if (country === 'uk') lng = 'en-gb';
      }
      let url = `https://www.bing.com/AS/Suggestions?pt=page.home&mkt=${lng}&cp=7&cvid=RANDOM&qry=` + encodeURIComponent(params.query);
      let data = fetchData({url: url})
        .then(data => {
          // let response = this.parse(data);
          // if (response.error) return response;
          return {error: false, data: {html: data, type: 'bing'}};
        })
        .catch(error => {
          return {error: true, data: error.message};
        });
      return data;
    },
    parse (text) {
      try {
        let dom = (new DOMParser()).parseFromString(text, "text/html");
        let lis = dom.querySelectorAll('ul li[role=option]');
        let res = [];
        for (let li of lis) {
          if (li.getAttribute('pw') === null && li.getAttribute('sw') === null) {
            res.push({keyword: $.trim(li.textContent)});
          }
        }
        return res;
      } catch (e) {
        return {error: true, data: 'Parse error'};
      }
    }
  };


  // 12.0.0 (owner 2026-11-08): DuckDuckGo's and Yahoo's own suggestion services for the keyword finder of the two search engines
  services.duckduckgo = {
    name: 'duckduckgo',
    async get (params, settings) {
      let url = 'https://duckduckgo.com/ac/?type=list&q=' + encodeURIComponent(params.query);
      let data = fetchData({url: url})
        .then(data => {
          let response = this.parse(data);
          if (response.error) return response;
          return {error: false, data: response};
        })
        .catch(error => {
          return {error: true, data: error.message};
        });
      return data;
    },
    parse (text) {
      try {
        let json = JSON.parse(text);   // ["query", ["suggestion", ...]]
        let items = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];
        return items.map(item => ({keyword: typeof item === 'string' ? item : (item && item.phrase) || ''})).filter(x => x.keyword);
      } catch (e) {
        return {error: true, data: 'Parse error'};
      }
    }
  };

  services.yahoo = {
    name: 'yahoo',
    async get (params, settings) {
      let url = 'https://search.yahoo.com/sugg/ff?output=fxjson&nresults=10&command=' + encodeURIComponent(params.query);
      let data = fetchData({url: url})
        .then(data => {
          let response = this.parse(data);
          if (response.error) return response;
          return {error: false, data: response};
        })
        .catch(error => {
          return {error: true, data: error.message};
        });
      return data;
    },
    parse (text) {
      try {
        let json = JSON.parse(text);   // ["query", ["suggestion", ...], [], []] (the Firefox-style answer)
        let items = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];
        return items.map(item => ({keyword: String(item)})).filter(x => x.keyword);
      } catch (e) {
        return {error: true, data: 'Parse error'};
      }
    }
  };


  services.ebay = {
    name: 'ebay',
    async get (params) {
      let url = ` https://autosug.ebaystatic.com/autosug?_jgr=1&sId=0&_ch=0&callback=0&kwd=` + encodeURIComponent(params.query);
      let data = fetchData({url: url})
        .then(data => {
          let response = this.parse(data);
          if (response.error) return response;
          return {error: false, data: response};
        })
        .catch(error => {
          return {error: true, data: error.message};
        });
      return data;
    },
    parse (text) {
      try {
        let json = JSON.parse(text);
        if (!json.res) return [];
        let items = json.res.sug;
        let res = [];
        items.map(item => {
          res.push({keyword: item});
        });
        return res;
      } catch (e) {
        return {error: true, data: 'Parse error'};
      }
    }
  };


  services.etsy = {
    name: 'etsy',
    async get (params) {
      let pageResponse = await fetchEtsySuggestionsFromTab(params);
      if (pageResponse && !pageResponse.error) {
        let response = this.parse(pageResponse.data);
        if (!response.error) return {error: false, data: response};
      }
      let url = buildEtsySuggestionsUrl(params, 'sft_nortn');
      return fetchData({
        url: url,
        credentials: 'include',
        headers: {
          'Accept': 'application/json'
        }
      })
        .then(data => {
          let response = this.parse(data);
          if (response.error) return response;
          return {error: false, data: response};
        })
        .catch(error => {
          return {error: true, data: error.message};
        });
    },
    parse (text) {
      try {
        let json = JSON.parse(text);
        let items = Array.isArray(json.results) ? json.results : [];
        if (items.length === 1 && items[0].link) return [];
        let res = [];
        items.map(item => {
          if (item.link) return;
          let kw = item.query;
          res.push({keyword: kw});
        });
        return res;
      } catch (e) {
        return {error: true, data: 'Parse error'};
      }
    }
  };


  services.pinterest = {
    name: 'pinterest',
    async get (params) {
      // the query goes in as data, JSON- and URL-encoded (quotes, &, # and % used to break the request; review M37)
      let source_url = encodeURIComponent(`/search/pins/q=${encodeURIComponent(params.query)}&term_meta[]=`);
      let dataParam = encodeURIComponent(JSON.stringify({options: {term: String(params.query || ''), pin_scope: 'pins', no_fetch_context_on_resource: false}, context: {}}));
      let url = 'https://www.pinterest.' + safeTld(params.tld);
      url += `/resource/AdvancedTypeaheadResource/get/?source_url=${source_url}&data=${dataParam}`;
      let data = fetchData({url: url, headers: {
        "x-pinterest-pws-handler": "www/search/[scope].js",
      }})
        .then(data => {
          let response = this.parse(data);
          if (response.error) return response;
          return {error: false, data: response};
        })
        .catch(error => {
          return {error: true, data: error.message};
        });
      return data;
    },
    parse (text) {
      try {
        let json = JSON.parse(text);
        let items = json.resource_response.data.items;
        let res = [];
        items.map(item => {
          let kw = item.query;
          res.push({keyword: kw});
        });
        return res;
      } catch (e) {
        return {error: true, data: 'Parse error'};
      }
    }
  };


  // Instagram hashtag search (2026-11-01): the search endpoints the extension used before are gone (404) and
  // instagram.com's own GraphQL search accepts a POST only from an instagram.com origin, with the page's tokens
  // (fb_dtsg, lsd, jazoest, viewer id, build revision). So the search runs INSIDE an open instagram.com tab (the
  // hashtag pages open from the Instagram widget, so one exists): scripting.executeScript (Chrome) or
  // tabs.executeScript (Firefox MV2), both covered by the permissions the extension already has. The tokens come
  // from the instagram.com HTML on the first call and are cached here for 20 min. Signed-out users get login_required.
  services.instagram = {
    name: 'instagram',
    DOC_ID: '27706427925724183',   // PolarisSearchBoxRefetchableQuery, instagram.com 2026-11-01 (rotates now and then)
    _tokens: null,
    async get (params) {
      let query = String(params.query || '').trim();
      if (query && query[0] !== '#') query = '#' + query;   // the search answers hashtags only for a # query
      let tab = await this.findTab();
      if (!tab) return this.makeError('unexpected_response', 'Open instagram.com in a tab (signed in) and try again: the hashtag search runs through your Instagram session.');
      let response = await this.search(tab, query, false);
      if (response.error && response.errorCode === 'stale_tokens') response = await this.search(tab, query, true);   // one retry with fresh tokens
      if (response.error && response.errorCode === 'stale_tokens') return this.makeError('unexpected_response', response.message);
      if (!response.error && Array.isArray(response.data)) {
        // the exact tag first: the Hashtag Metrics page takes the first hit as the tag's own figures, and Instagram's
        // ranking no longer puts the exact match there (2026-11-01: "#travel" answered #travelingram first)
        const wanted = query.replace(/^#/, '').toLowerCase();
        const i = response.data.findIndex(item => String(item.keyword || '').toLowerCase() === wanted);
        if (i > 0) response.data.unshift(response.data.splice(i, 1)[0]);
      }
      return response;
    },
    async findTab () {
      try {
        // with a callback: in Firefox (Manifest V2) chrome.tabs.query returns nothing without one (review H14)
        let tabs = await new Promise(resolve => chrome.tabs.query({url: ['*://www.instagram.com/*']}, found => { void chrome.runtime.lastError; resolve(found || []); }));
        if (!tabs || !tabs.length) return null;
        let ready = tabs.filter(t => t.status === 'complete' && !t.discarded);
        return (ready.length ? ready : tabs)[0];
      } catch (e) { return null; }
    },
    async search (tab, query, freshTokens) {
      const now = Date.now();
      if (freshTokens || (this._tokens && now - this._tokens.at > 20 * 60 * 1000)) this._tokens = null;
      let answer = await this.runInTab(tab, query, this._tokens ? this._tokens.value : null);
      if (!answer || typeof answer !== 'object') return this.makeError('unexpected_response', 'The Instagram tab did not answer. Reload instagram.com and try again.');
      if (!answer.ok) {
        if (answer.code === 'login_required') return this.makeError('login_required', 'Instagram requires an active logged-in session.');
        return this.makeError('unexpected_response', 'Instagram could not be reached: ' + (answer.message || answer.code || 'unknown error'));
      }
      if (answer.tokens) this._tokens = {at: now, value: answer.tokens};
      if (answer.status === 401 || answer.status === 403) return this.makeError('login_required', 'Instagram requires an active logged-in session.');
      if (answer.status === 429) return this.makeError('rate_limited', 'Instagram temporarily rate-limited the request.');
      let response = this.parse(answer.text);
      if (response.error) return response;
      return {error: false, data: response};
    },
    // runs keIgSearch in the tab: Chrome's scripting API with a function, Firefox MV2's tabs.executeScript with code
    runInTab (tab, query, tokens) {
      const args = [query, tokens, this.DOC_ID];
      if (typeof chrome !== 'undefined' && chrome.scripting && chrome.scripting.executeScript) {
        return chrome.scripting.executeScript({target: {tabId: tab.id}, func: keIgSearch, args: args})
          .then(results => results && results[0] ? results[0].result : null)
          .catch(e => ({ok: false, code: 'inject_failed', message: String(e && e.message || e)}));
      }
      if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.executeScript) {
        const code = '(' + keIgSearch.toString() + ')(' + args.map(a => JSON.stringify(a)).join(',') + ')';
        return new Promise(resolve => {
          try {
            const p = chrome.tabs.executeScript(tab.id, {code: code}, results => resolve(results && results[0] ? results[0] : null));
            if (p && p.then) p.then(results => resolve(results && results[0] ? results[0] : null), e => resolve({ok: false, code: 'inject_failed', message: String(e && e.message || e)}));
          } catch (e) { resolve({ok: false, code: 'inject_failed', message: String(e && e.message || e)}); }
        });
      }
      return Promise.resolve({ok: false, code: 'inject_failed', message: 'no script API'});
    },
    parse (text) {
      try {
        text = String(text || '').replace(/^for \(;;\);/, '');
        if (/^\s*</.test(text)) {
          return this.makeError('unexpected_response', 'Instagram answered with a page instead of data. Please log into instagram.com and try again.');
        }
        let json = JSON.parse(text);
        let error = this.parseError(json);
        if (error) return error;

        let connection = json.data && json.data.xdt_api__v1__fbsearch__topsearch_connection;
        let items = this.getHashtagItems(json);
        if (!items.length) {
          if (connection) return [];   // a valid answer with no hashtag for this query
          return this.makeError(
            'unexpected_response',
            'Instagram returned an unexpected hashtag response.'
          );
        }

        let res = [];
        items.map(item => {
          let normalized = this.normalizeHashtagItem(item);
          if (!normalized) return;
          res.push(normalized);
        });
        if (!res.length && !connection) {
          return this.makeError(
            'unexpected_response',
            'Instagram returned hashtag data in an unsupported format.'
          );
        }
        return res;
      } catch (e) {
        return this.makeError(
          'unexpected_response',
          'Instagram returned invalid JSON.'
        );
      }
    },
    parseError (json) {
      if (!json || typeof json !== 'object') {
        return this.makeError(
          'unexpected_response',
          'Instagram returned an empty response.'
        );
      }
      if (typeof json.error === 'number' && json.error) {
        return this.makeError('stale_tokens', 'Instagram rejected the request (' + json.error + (json.errorSummary ? ': ' + json.errorSummary : '') + ').');
      }
      if (Array.isArray(json.errors) && json.errors.length && !json.data) {
        return this.makeError('unexpected_response', 'Instagram search error: ' + String(json.errors[0].message || json.errors[0].description || 'unknown'));
      }
      let message = json.message || '';
      if (json.require_login) {
        return this.makeError(
          'login_required',
          message || 'Please log into Instagram and try again.'
        );
      }
      if (typeof message === 'string' && /please wait a few minutes/i.test(message)) {
        return this.makeError(
          'rate_limited',
          message
        );
      }
      if (json.status === 'fail') {
        return this.makeError(
          'unexpected_response',
          message || 'Instagram request failed.'
        );
      }
      return null;
    },
    getHashtagItems (json) {
      let direct = json.hashtags;
      if (Array.isArray(direct)) return direct;

      let graphql = json.data && json.data.xdt_api__v1__fbsearch__topsearch_connection;
      if (graphql) {
        if (Array.isArray(graphql.hashtags)) return graphql.hashtags;
        if (Array.isArray(graphql)) return graphql;
      }

      let match = this.findHashtagItems(json);
      if (match) return match;
      return [];
    },
    findHashtagItems (node) {
      if (!node || typeof node !== 'object') return null;
      if (Array.isArray(node)) {
        let hasHashtagItems = node.some(item => this.normalizeHashtagItem(item));
        if (hasHashtagItems) return node;
        for (let item of node) {
          let nested = this.findHashtagItems(item);
          if (nested) return nested;
        }
        return null;
      }
      for (let key in node) {
        let nested = this.findHashtagItems(node[key]);
        if (nested) return nested;
      }
      return null;
    },
    normalizeHashtagItem (item) {
      if (!item || typeof item !== 'object') return null;
      let hashtag = item.hashtag || (item.node && item.node.hashtag) || item;
      let keyword = hashtag.name || hashtag.keyword;
      if (!keyword) return null;
      let score = hashtag.media_count;
      if (typeof score === 'undefined' && hashtag.media_count_with_media) {
        score = hashtag.media_count_with_media;
      }
      if (typeof score === 'object' && score !== null) {
        score = score.media_count;
      }
      if (typeof score !== 'number') score = Number(score) || 0;
      return {
        keyword: keyword,
        score: score
      };
    },
    normalizeRequestError (error) {
      let code = String(error && error.message ? error.message : '');
      if (code === '401' || code === '403') {
        return this.makeError(
          'login_required',
          'Instagram requires an active logged-in session.'
        );
      }
      if (code === '429') {
        return this.makeError(
          'rate_limited',
          'Instagram temporarily rate-limited the request.'
        );
      }
      return this.makeError(
        'unexpected_response',
        code || 'Instagram request failed.'
      );
    },
    makeError (code, message) {
      return {
        error: true,
        data: code,
        errorCode: code,
        message: message
      };
    },
    generateRankToken () {
      let random = Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
      return `${Date.now()}|${random}`;
    },
    generateSearchSessionId () {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
      }
      return `ke-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }
  };


  /**
   * Runs inside an instagram.com tab (serialised by executeScript: it must not touch anything outside itself). Reads the
   * page tokens from the instagram.com HTML when none are passed, sends instagram.com's own search call, returns the
   * answer text and the tokens for the worker's cache. Never returns cookies.
   */
  async function keIgSearch (query, tokens, docId) {
    try {
      if (!tokens || !tokens.dtsg || !tokens.lsd) {
        const html = await (await fetch('https://www.instagram.com/', {credentials: 'include', headers: {'Accept': 'text/html'}})).text();
        const pick = (re) => { const m = html.match(re); return m ? m[1] : ''; };
        const dtsg = pick(/"DTSGInitialData",\[\],\{"token":"([^"]+)"/) || pick(/"DTSGInitData",\[\],\{"token":"([^"]+)"/);
        const lsd = pick(/"LSD",\[\],\{"token":"([^"]+)"/);
        const rev = pick(/"server_revision":(\d+)/) || pick(/"__spin_r":(\d+)/) || pick(/"client_revision":(\d+)/);
        const hsi = pick(/"hsi":"(\d+)"/);
        const userId = pick(/"CurrentUserInitialData",\[\],\{[^}]*?"USER_ID":"([1-9]\d*)"/) || pick(/"NON_FACEBOOK_USER_ID":"([1-9]\d*)"/) || pick(/"viewerId":"([1-9]\d*)"/) || pick(/"USER_ID":"([1-9]\d*)"/);
        let sum = 0; for (let i = 0; i < dtsg.length; i++) sum += dtsg.charCodeAt(i);
        tokens = {dtsg: dtsg, lsd: lsd, rev: rev, hsi: hsi, userId: userId, jazoest: dtsg ? '2' + sum : ''};
        if (!dtsg || !lsd) return {ok: false, code: 'login_required'};
      }
      const rankToken = Date.now() + '|' + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
      const sessionId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'ke-' + Date.now() + '-' + Math.random().toString(16).slice(2);
      const fields = {
        av: tokens.userId || '', __d: 'www', __user: '0', __a: '1', __req: '1', dpr: '1', __ccg: 'GOOD', __rev: tokens.rev, __hsi: tokens.hsi,
        __comet_req: '7', fb_dtsg: tokens.dtsg, jazoest: tokens.jazoest, lsd: tokens.lsd, __spin_r: tokens.rev, __spin_b: 'trunk',
        __spin_t: String(Math.floor(Date.now() / 1000)), fb_api_caller_class: 'RelayModern',
        fb_api_req_friendly_name: 'PolarisSearchBoxRefetchableQuery', server_timestamps: 'true',
        variables: JSON.stringify({data: {context: 'blended', include_reel: 'true', query: query, rank_token: rankToken, search_session_id: sessionId, search_surface: 'web_top_search'}, hasQuery: true}),
        doc_id: docId
      };
      const body = new URLSearchParams();
      for (const k in fields) if (fields[k] !== '' && fields[k] !== undefined && fields[k] !== null) body.set(k, fields[k]);
      const r = await fetch('https://www.instagram.com/api/graphql', {
        method: 'POST', credentials: 'include',
        headers: {'Accept': '*/*', 'Content-Type': 'application/x-www-form-urlencoded', 'X-ASBD-ID': '359341', 'X-FB-Friendly-Name': 'PolarisSearchBoxRefetchableQuery', 'X-FB-LSD': tokens.lsd, 'X-IG-App-ID': '936619743392459'},
        body: body.toString()
      });
      const text = await r.text();
      return {ok: true, status: r.status, text: text.slice(0, 400000), tokens: tokens};
    } catch (e) {
      return {ok: false, code: 'fetch_error', message: String(e && e.message || e)};
    }
  }


  services.amazon = {
    name: 'amazon',
    async get (params) {
      const tld = safeTld(params.tld);
      const host = 'https://www.amazon.' + tld;
      const url = this.buildSuggestionsUrl(host, params.query, tld);
      let data = fetchData({
        url: url,
        credentials: 'include',
        headers: {
          'Accept': 'application/json, text/javascript, */*; q=0.01',
          'X-Requested-With': 'XMLHttpRequest'
        }
      })
        .then(data => {
          let response = this.parse(data);
          if (response.error) return response;
          return {error: false, data: response};
        })
        .catch(error => {
          return {error: true, data: error.message};
        });
      return data;
    },
    buildSuggestionsUrl (host, query, tld) {
      const mid = this.getMIDbyTLD(tld);
      const lop = this.getLopByTLD(tld);
      const plainMid = this.getPlainMidByTLD(tld);
      const prefix = encodeURIComponent(query || '');
      const lastPrefix = encodeURIComponent((query || '').replace(/\s/g, ''));
      const qs = [
        'limit=11',
        'prefix=' + prefix,
        'suggestion-type=WIDGET',
        'suggestion-type=KEYWORD',
        'page-type=Search',
        'alias=aps',
        'site-variant=desktop',
        'version=3',
        'event=onkeypress',
        'wc=',
        'lop=' + encodeURIComponent(lop),
        'last-prefix=' + lastPrefix,
        'avg-ks-time=1500',
        'fb=1',
        'predicted_text_accepted=',
        'estoken=',
        'session-id=',
        'request-id=',
        'mid=' + encodeURIComponent(mid),
        'plain-mid=' + encodeURIComponent(plainMid),
        'client-info=search-ui'
      ];
      return host + '/suggestions?' + qs.join('&');
    },
    parse (text) {
      try {
        let json = JSON.parse(text);
        let items = json.suggestions;
        let res = [];
        items.map(item => {
          if (item.type === 'KEYWORD') {
            res.push({keyword: item.value});
          }
        });
        return res;
      } catch (e) {
        return {error: true, data: 'Parse error'};
      }
    },
    getLopByTLD (tld) {
      const mapping = {
        'com': 'en_US',
        'in': 'en_IN',
        'co.uk': 'en_GB',
        'ca': 'en_CA',
        'com.au': 'en_AU',
        'de': 'de_DE',
        'fr': 'fr_FR',
        'es': 'es_ES',
        'it': 'it_IT',
        'co.jp': 'ja_JP',
        'com.mx': 'es_MX',
        'com.br': 'pt_BR',
        'nl': 'nl_NL',
        'se': 'sv_SE',
        'ae': 'en_AE',
        'sa': 'en_SA',
        'sg': 'en_SG',
        'com.tr': 'tr_TR',
        'eg': 'en_EG'
      };
      return mapping[tld] || mapping.com;
    },
    getPlainMidByTLD (tld) {
      // Marketplace-specific value; US default "1" is rejected on some locales (e.g. .in).
      const mapping = {
        'in': '44571'
      };
      return mapping[tld] || '1';
    },
    getMIDbyTLD (tld) {
      let mapping = {
        "com.br": "A2Q3Y263D00KWC",
        "ca": "A2EUQ1WTGCTBG2",
        "com.mx": "A1AM78C64UM0Y8",
        "com": "ATVPDKIKX0DER",
        "ae": "A2VIGQ35RCS4UG",
        "de": "A1PA6795UKMFR9",
        "eg": "ARBP9OOSHTCHU",
        "es": "A1RKKUPIHCS9HS",
        "fr": "A13V1IB3VIYZZH",
        "co.uk": "A1F83G8C2ARO7P",
        "in": "A21TJRUUN4KGV",
        "it": "APJ6JRA9NG5V4",
        "nl": "A1805IZSGTT6HS",
        "sa": "A17E79C6D8DWNP",
        "se": "A2NODRKZP88ZB9",
        "com.tr": "A33AVAJ2PDY3EV",
        "sg": "A19VAU5U5O7RUS",
        "com.au": "A39IBJ37TRP1C6",
        "co.jp": "A1VC38T7YXB528"
      };
      let res = mapping[tld];
      if (!res) res = mapping.com;
      return res;
    }
  };


  const decodeParam = (value) => {
    if (!value) return '';
    try {
      return decodeURIComponent(String(value).replace(/\+/g, ' '));
    } catch (e) {
      return String(value);
    }
  };

  const normalizeGooglePlayParams = (params) => {
    return {
      query: (params.query || '').trim(),
      sourcePath: decodeParam(params.sourcePath) || '/store/games',
      hl: decodeParam(params.hl) || 'en',
      catalog: decodeParam(params.catalog) || 'apps',
      at: decodeParam(params.at),
      bl: decodeParam(params.bl),
      fSid: decodeParam(params.fSid)
    };
  };

  services.googleplay = {
    name: 'googleplay',
    async get (params) {
      const payload = normalizeGooglePlayParams(params);
      if (!payload.query) {
        return { error: true, data: 'Empty query' };
      }

      const built = PlayStoreAutocomplete.buildRequest(payload);
      try {
        const text = await fetchData({
          url: built.url,
          method: 'POST',
          credentials: 'include',
          headers: built.headers,
          body: built.body
        });
        const parsed = PlayStoreAutocomplete.parseResponse(text);
        if (parsed.error) return parsed;
        return { error: false, data: parsed.data };
      } catch (e) {
        return { error: true, data: e.message || 'Request failed' };
      }
    },
    parse (text) {
      return PlayStoreAutocomplete.parseResponse(text);
    }
  };


  const fetchData = async (params) => {
    // fifteen seconds at most: a suggest service that never answers used to hold the whole chain of lookups open
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 15000) : null;
    let response;
    try {
      response = await fetch(params.url, {
        method: params.method || 'GET',
        credentials: params.credentials || 'omit',
        headers: {
          ...(params.headers || {})
        },
        body: params.body,
        signal: controller ? controller.signal : undefined
      });
      if (!response.ok) {
        const msg = response.status;
        throw new Error(msg);
      }
      // the body is read inside the same deadline: a service that sends its headers and then stalls is aborted too
      // (reviewer round 1, R09)
      let data;
      if (params.json) {
        data = await response.json();
      }
      else data = await response.text();
      return data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  };


  const buildEtsySuggestionsUrl = (params, experiment) => {
    let extras = {
      expt: experiment || 'sft_nortn',
      lang: (navigator.language || 'en-US'),
      extras: []
    };
    let encodedExtras = encodeURIComponent(
      JSON.stringify(extras).replace(/"/g, '&quot;')
    );
    let pathname = encodeURIComponent(params.pathname || '/search');
    let previousQuery = encodeURIComponent(params.previousQuery || '');
    return `https://www.etsy.com/suggestions_ajax.php?extras=${encodedExtras}&version=10_12672349415_19&search_query=${encodeURIComponent(params.query)}&search_type=all&pathname=${pathname}&previous_query=${previousQuery}`;
  };


  const fetchEtsySuggestionsFromTab = async (params) => {
    if (!chrome.tabs || !chrome.tabs.query || !chrome.tabs.sendMessage) return null;
    let tabs = await new Promise(resolve => {
      chrome.tabs.query({url: ['https://www.etsy.com/*', 'https://etsy.com/*']}, function(result){
        if (chrome.runtime.lastError) {
          resolve([]);
          return;
        }
        resolve(result || []);
      });
    });
    if (!tabs.length) return null;
    let candidates = tabs
      .filter(tab => tab && tab.id && tab.url)
      .sort((a, b) => {
        let aScore = /\/search/.test(a.url) ? 1 : 0;
        let bScore = /\/search/.test(b.url) ? 1 : 0;
        return bScore - aScore;
      });
    for (let tab of candidates) {
      let response = await new Promise(resolve => {
        chrome.tabs.sendMessage(tab.id, {
          cmd: 'etsy.fetchAutocomplete',
          data: {
            query: params.query,
            previousQuery: params.previousQuery || '',
            pathname: params.pathname || '/search'
          }
        }, function(result){
          if (chrome.runtime.lastError) {
            resolve({error: true, data: chrome.runtime.lastError.message});
            return;
          }
          resolve(result || {error: true, data: 'No response'});
        });
      });
      if (response && !response.error && response.data) return response;
    }
    return null;
  };



  return {
    init,
    get
  };

})();
