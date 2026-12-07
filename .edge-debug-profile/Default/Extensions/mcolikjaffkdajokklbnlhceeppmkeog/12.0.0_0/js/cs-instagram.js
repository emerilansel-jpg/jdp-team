var Tool = (function(){

  var source = 'instgr';

  var rootSel = '.header__search';
  var sidebarSelector;// = '.x1dr59a3.x1n327nk';
  var observer;
  var suggestionsTimer;
  var suggestionsList = {};
  var cachedSuggestions = {};
  var darkMode = false;
  var restoreScrollTop = 0;
  var loadMoreClicked = false;

  var vendor = (navigator.userAgent.match(/(Chrome|Firefox)/) || [])[1];


  var init = function(){
    initWindowMessaging();
    chrome.runtime.sendMessage({cmd: 'api.getConfig'}, function(json){
      if (!json.error && json.data && json.data.instagram) {
        sidebarSelector = json.data.instagram.sidebarSelector;
      }
    });
    initAVGWidget();
    darkMode = isDarkMode();
    setTimeout( function(){
      processPage();
    }, 1500 );
    // initURLChangeListener(function(){
    //   setTimeout( function(){
    //     // processPage();
    //   }, 500 );
    // });
  };


  var initWindowMessaging = function(){
    window.addEventListener("message", function(event){
      var payload = event.data;
      if (!payload || typeof payload !== 'object') return;
      var cmd = payload.cmd;
      var data = payload.data;
      if (!cmd) return;
      if (cmd === 'xt.resize') {
        if (event.origin !== 'https://keywordseverywhere.com' || !data) return;   // our own frames only
        var height = data.height;
        var source = data.source;
        var selector = '.xt-widget-iframe';
        if (!selector) return;
        if (height <= 0) return;
        if (source === 'instgr_sidebar') {
          selector = '#xt-instagram-sidebar-iframe'
        }
        else if (source === 'instgr_avg') {
          selector = '#xt-instagram-avg-widget-iframe';
        }
        $(selector + ' iframe').height(height + 10);
      }
    }, false);
  };


  function parseFollowers(raw) {
    if (!raw || typeof raw !== 'string') return 0;

    // Convert full-width digits (e.g. Arabic) to ASCII
    const normalizeDigits = (str) => str.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) =>
      String.fromCharCode(0x30 + (d.charCodeAt(0) & 0xf)));   // U+0660..0669 and U+06F0..06F9 -> "0".."9"
    raw = normalizeDigits(raw).trim();
    // Handle localized multipliers
    const suffixes = {
      'Mio': 1e6, 'Mrd': 1e9, 'mil': 1e3, 'mln': 1e6, 'tys': 1e3,   // de, es/pt, pl...
      'K': 1e3, 'k': 1e3,
      'M': 1e6, 'm': 1e6,
      'B': 1e9, 'b': 1e9,
      '万': 1e4,  // Chinese/Japanese/Korean
      '억': 1e8,  // Korean 100 million
      '千万': 1e7, '百万': 1e6,  // Chinese, rarely used
      '만': 1e4,  // Korean
      'ألف': 1e3, 'مليون': 1e6 // Arabic
    };
    let multiplier = 1;
    for (const [suffix, factor] of Object.entries(suffixes).sort((a, b) => b[0].length - a[0].length)) {   // "Mio" before "M"
      if (raw.includes(suffix)) {
        multiplier = factor;
        raw = raw.replace(suffix, '');
        break;
      }
    }
    // A full number ("1,234,567", "1.234.567", "1 234 567"): every separator is a thousands separator. A short form
    // ("1.2M", "1,2 Mio.", "12,5 mil"): the comma or the dot is the decimal mark (2026-11-10 review, M82: "1.234.567"
    // read as 1 and "1,2 Mio." as 12,000,000)
    let num = multiplier === 1 ? raw.replace(/[^\d]/g, '') : raw.replace(/\s/g, '').replace(',', '.').replace(/[^\d.]/g, '');
    let result = parseFloat(num);
    return isNaN(result) ? 0 : Math.round(result * multiplier);
  }


  // The sums of the profile widget over the collected posts (each post once). The most-liked post is left out as an
  // outlier, whole: its likes, its comments and its place in the count (its comments stayed in the sum and raised the
  // comment average and the engagement rate; reviewer round 1, R36). Of several posts with the same top likes the
  // first is the one left out. posts is 0 when nothing remains: no averages, no widget, never a division by zero.
  var summarizePosts = function(posts){
    var counts = {posts: 0, likes: 0, comments: 0, maxLikes: 0, maxLikesIndex: 0};
    if (!posts.length) return counts;
    posts.forEach(function(post, index){
      if (post.likes > counts.maxLikes) {
        counts.maxLikes = post.likes;
        counts.maxLikesIndex = index;
      }
    });
    posts.forEach(function(post, index){
      if (index === counts.maxLikesIndex) return;
      counts.posts++;
      counts.likes += post.likes;
      counts.comments += post.comments || 0;
    });
    return counts;
  };


  /**
   * the profile's follower count from the page. Instagram's markup differs by account and state (owner 2026-11-11: no
   * engagement rate on a profile whose count had no title attribute), so in order: the exact count in the title of the
   * followers link, the short count shown in that link ("792K"), the same in the header's second figure, and the
   * page's description when it is this profile's (metaFollowers).
   */
  // The follower count at the start of a page description, ONLY when the description is this profile's. Instagram
  // keeps the first profile's tags while the visitor clicks on to others, so a mention of the name is not enough
  // (reviewer round 8, R8-01: '@alice' is inside '@alice_shop', another account's bio may say "founder of @alice"),
  // and the display name in front of the handle is free text that no rule about quotes or brackets can tell from the
  // owner (round 9, R9-01: the name 'Bob (@alice) "Studio"'). So only ONE structure is recognised: the description
  // that ENDS with its owner, "792K Followers, 156 Following, 1,234 Posts - See Instagram photos and videos from
  // Name (@handle)". Whatever the name holds stands before that last handle, and nothing stands after it. The form
  // with a quoted bio after the handle is not read at all. Second lock: the page's own address tag (og:url or the
  // canonical link, pageUser), when there is one, must name this profile too. Anything else: 0, and the engagement
  // rate stays "-" until a reliable source answers.
  var metaFollowers = function(meta, user, pageUser){
    meta = String(meta || '');
    user = String(user || '').toLowerCase();
    if (!user) return 0;
    if (pageUser && String(pageUser).toLowerCase() !== user) return 0;
    var owner = meta.match(/\(@([A-Za-z0-9._]+)\)\s*$/);
    if (!owner || owner[1].toLowerCase() !== user) return 0;
    var m = meta.match(/^\s*([\d.,]+\s?[KMBkmb]?)\s/);   // "792K Followers, 156 Following, ..."
    return m ? parseFollowers(m[1]) : 0;
  };
  // the profile name in an instagram.com address ("https://www.instagram.com/alice/" -> "alice"), '' when it is none
  var profileOfUrl = function(url){
    var m = String(url || '').match(/^https?:\/\/(?:www\.)?instagram\.com\/([A-Za-z0-9._]+)\/?(?:[?#].*)?$/i);
    return m ? m[1] : '';
  };


  var readFollowers = function(path){
    var firstNumber = function($scope){
      var text = '';
      $scope.find('span').each(function(){
        var t = $.trim($(this).text());
        if (!$(this).children().length && /\d/.test(t)) { text = t; return false; }
      });
      return text;
    };
    var found = 0;
    $('a[href*="/followers"]').each(function(){
      var $title = $(this).find('span[title]').first();
      found = parseFollowers($title.attr('title') || '') || parseFollowers(firstNumber($(this)));
      if (found) return false;
    });
    if (found) return found;
    var $stats = $('header ul li');
    if ($stats.length >= 3) found = parseFollowers($stats.eq(1).find('span[title]').first().attr('title') || '') || parseFollowers(firstNumber($stats.eq(1)));
    if (found) return found;
    var user = (path || '').split('/').filter(Boolean)[0] || '';
    var meta = $('meta[property="og:description"]').attr('content') || $('meta[name="description"]').attr('content') || '';
    var pageUser = profileOfUrl($('meta[property="og:url"]').attr('content') || $('link[rel="canonical"]').attr('href') || '');
    return metaFollowers(meta, user, pageUser);
  };


  var initAVGWidget = function(){
    var path = document.location.pathname;
    var $templates = $('body > template.xt-ig-tap');   // our own answer copies only
    var followers = readFollowers(path);
    var isTags = false;
    var igData = [];
    // a post is counted once, by its code (else its id): overlapping pages, a repeated request or an answer stored
    // twice counted the same post again and again (reviewer round 1, R37)
    var seenPosts = {};
    var addPost = function(key, post){
      if (key !== undefined && key !== null && key !== '') {
        if (seenPosts['k' + key]) return;
        seenPosts['k' + key] = true;
      }
      igData.push(post);
    };
    $templates.map(function(i, template){
      if (template.dataset.path !== path) {
        document.body.removeChild(template);
        return;
      }
      try {
        // parsed once per answer (this function runs every 3 s)
        var json = template.__xtJson || (template.__xtJson = JSON.parse(template.textContent));
        var tagsAnswer = (template.dataset.url || '').indexOf('/fbsearch/') !== -1;   // per answer (it stayed true for the later ones)
        if (tagsAnswer) isTags = true;
        if (tagsAnswer) {
          var sections = json.media_grid.sections;
          sections.map(function(section){
            var items = section.layout_content.fill_items;
            if (!items) items = section.layout_content.medias;
            items.map(function(item){
              addPost(item.media.code || item.media.id || item.media.pk, {
                code: item.media.code,
                likes: Number(item.media.like_count) || 0,   // hidden likes: 0, never NaN
                // comments: item.media.comment_count
              });
            });
          });
        }
        else if (json.items) {
          json.items.map(function(item, index){
            addPost(item.code || item.id || item.pk, {
              code: item.code,
              likes: Number(item.like_count) || 0,
              comments: Number(item.comment_count) || 0,
            });
          });
        }
        else if (json.data && json.data.xdt_api__v1__feed__user_timeline_graphql_connection) {
          var edges = json.data.xdt_api__v1__feed__user_timeline_graphql_connection.edges;
          edges.map(function(edge, index){
            var item = edge.node;
            if (typeof item.like_count !== 'undefined') {
              addPost(item.code || item.id || item.pk, {
                code: item.code,
                likes: Number(item.like_count) || 0,
                comments: Number(item.comment_count) || 0,
              });
            }
          });
        }
        else if (json.data && json.data.user && json.data.user.follower_count) {
          followers = json.data.user.follower_count;
        }
      } catch (e) {}
    });
    var counts = summarizePosts(igData);
    var avgLikes = '-';
    var avgComments = '-';
    if (counts.posts) {
      avgLikes = Math.round((counts.likes / counts.posts));
      avgComments = Math.round((counts.comments / counts.posts));
    }
    var engagement = '-';
    if (followers && counts.posts) engagement = ((avgLikes + avgComments) * 100 / followers).toFixed(2);   // no posts left: '-', not NaN (R36)
    var $widget = $('#xt-instagram-avg-widget');
    if (counts.posts) {
      if (!$widget[0]) {
        var selector = 'main header > section';
        var method = 'insertBefore';
        if (isTags) {
          selector = 'main [role=button]';
          method = 'insertBefore';
        }
        var $sibling = $(selector);
        if (isTags) $sibling = $($sibling[0]).parent();
        if ($sibling.length > 1) $sibling = $($sibling[0]);
        $widget = $('<div>', { id: 'xt-instagram-avg-widget' })[method]($sibling[0]);
        $widget.html(`
          <div id="xt-instagram-avg-widget-content"></div>
          <div id="xt-instagram-avg-widget-footer"></div>
        `);
        if (!isTags) {
          addIframe($widget.find('#xt-instagram-avg-widget-footer'), isDarkMode(), 'xt-instagram-avg-widget-iframe', 'instgr_avg');
        }
        else {
          $widget.addClass('xt-instagram-avg-widget-tags')
        }
      }
      var html = '';

      if (isTags) {
        html = `
          <a class="xt-instagram-stats-logo" href="https://keywordseverywhere.com/instagram-metrics.html" target="_blank">
            <img class="xt-ke-logo" src="${chrome.runtime.getURL('img/icon24.png')}">
          </a>
          <span>Avg likes</span> <b>${avgLikes.toLocaleString()}</b>
          <button class="xt-instagram-stats-more-btn"><small>Analyze more</small></button>
        `;
      } else {
        // the approved mockup (site-instagram.html): K mark + title in a header row, label / value-chip rows, the chip and
        // the two notes on one row, the frame chip under them (the K mark used to sit over the first value; owner 2026-11-09)
        html = `
          <div class="xt-ig-hd">
            <a class="xt-instagram-stats-logo" href="https://keywordseverywhere.com/instagram-metrics.html" target="_blank">
              <img class="xt-ke-logo" src="${chrome.runtime.getURL('img/icon24.png')}">
            </a>
            <h3>Profile metrics</h3>
          </div>
          <div class="xt-ig-kv">
            <div><span>Avg likes per post</span> <b>${avgLikes.toLocaleString()}</b></div>
            <div><span>Avg comments per post</span> <b>${avgComments.toLocaleString()}</b></div>
            <div><span>Engagement rate</span> <b>${engagement}%</b></div>
          </div>
          <div class="xt-ig-row">
            <button class="xt-instagram-stats-more-btn"><small>Analyze more posts</small></button>
            <small class="xt-ig-notes">
              <a class="xt-ig-stats-btn" href="${chrome.runtime.getURL('html/igstats.html?theme=' + Common.hostTheme())}" target="_blank">Based on ${counts.posts} posts</a>
              <a href="https://keywordseverywhere.com/instagram-metrics.html" target="_blank">How these metrics are calculated</a>
            </small>
          </div>
        `;
      }
      $widget.find('#xt-instagram-avg-widget-content').html(html);

      if (restoreScrollTop) {
        setTimeout(function(){
          window.scrollTo({left: 0, top: restoreScrollTop, behavior: 'smooth'});
          restoreScrollTop = 0;
        }, 1000);
      }
      $widget.find('.xt-ig-stats-btn').click(function(){
        chrome.runtime.sendMessage({cmd: 'ig.setData', data: {
          posts: igData, maxIndex: counts.maxLikesIndex, url: document.location.href}
        });
      });
      $widget.find('.xt-instagram-stats-more-btn').click(function(e){
        e.preventDefault();
        loadMoreClicked = true;
        restoreScrollTop = document.documentElement.scrollTop;
        if (!restoreScrollTop) restoreScrollTop = 1;
        window.scrollTo({left: 0, top: document.documentElement.scrollHeight, behavior: 'smooth'});
      });
    }
    setTimeout(function(){
      initAVGWidget();
    }, 3000);
  };


  var processPage = function(){
    addGenerateHashtagsBtn();
  };


  var waitSidebarReady = function(){
    return new Promise(resolve => {
      let attempt = 10;
      let timer = setInterval(() => {
        if (attempt-- <= 0) {
          clearInterval(timer);
          resolve();
        }
        let sidebar = document.querySelector(sidebarSelector);
        if (sidebar) {
          resolve(sidebar);
          clearInterval(timer);
        }
      }, 500);
    });
  };


  var menuItemTemplate = function(darkmode, text){
    var fill = darkmode ? 'white' : '';
    return `<span aria-describedby=":r4:" class="x4k7w5x x1h91t0o x1h9r5lt x1jfb8zj xv2umb2 x1beo9mf xaigb6o x12ejxvf x3igimt xarpa2k xedcshv x1lytzrv x1t2pt76 x7ja8zs x1qrby5j"><div class="x1n2onr6"><a class="x1i10hfl xjbqb8w x6umtig x1b1mbwd xaqea5y xav7gou x9f619 x1ypdohk xt0psk2 xe8uvvx xdj266r x11i5rnm xat24cr x1mh8g0r xexx8yu x4uap5 x18d9i69 xkhd6sd x16tdsg8 x1hl2dhg xggy1nq x1a2a7pz _a6hd" href="/explore/" role="link" tabindex="0"><div class="x9f619 x3nfvp2 xr9ek0c xjpr12u xo237n4 x6pnmvc x7nr27j x12dmmrz xz9dl7a xn6708d xsag5q8 x1ye3gou x80pfx3 x159b3zp x1dn74xm xif99yt x172qv1o x10djquj x1lhsz42 xzauu7c xdoji71 x1dejxi8 x9k3k5o xs3sg5q x11hdxyr x12ldp4w x1wj20lx x1lq5wgf xgqcy7u x30kzoy x9jhf4c"><div><div class="x9f619 xjbqb8w x78zum5 x168nmei x13lgxp2 x5pf9jr xo71vjh x1n2onr6 x1plvlek xryxfnj x1c4vz4f x2lah0s xdt5ytf xqjyukv x1qjc9v5 x1oa3qoh x1nhvcw1" style="margin-left: 14px;"><div class="x9f619 xxk0z11 xii2z7h x11xpdln x19c4wfv xvy4d1p"><svg height="22" viewBox="0 0 24 24" width="22" xmlns="http://www.w3.org/2000/svg"><path fill="${fill}" d="m13.001 18c-.047 0-.094-.004-.142-.013-.406-.078-.674-.47-.596-.877l2-10.5c.077-.408.468-.673.877-.597.406.078.674.47.596.877l-2 10.5c-.068.36-.382.61-.735.61z"/><path fill="${fill}" d="m9.001 18c-.047 0-.094-.004-.142-.013-.406-.078-.674-.47-.596-.877l2-10.5c.077-.408.469-.673.877-.597.406.078.674.47.596.877l-2 10.5c-.068.36-.382.61-.735.61z"/><path fill="${fill}" d="m17.25 15h-10.5c-.414 0-.75-.336-.75-.75s.336-.75.75-.75h10.5c.414 0 .75.336.75.75s-.336.75-.75.75z"/><path fill="${fill}" d="m17.25 10.5h-10.5c-.414 0-.75-.336-.75-.75s.336-.75.75-.75h10.5c.414 0 .75.336.75.75s-.336.75-.75.75z"/><path fill="${fill}" d="m21.25 24h-18.5c-1.517 0-2.75-1.233-2.75-2.75v-18.5c0-1.517 1.233-2.75 2.75-2.75h18.5c1.517 0 2.75 1.233 2.75 2.75v18.5c0 1.517-1.233 2.75-2.75 2.75zm-18.5-22.5c-.689 0-1.25.561-1.25 1.25v18.5c0 .689.561 1.25 1.25 1.25h18.5c.689 0 1.25-.561 1.25-1.25v-18.5c0-.689-.561-1.25-1.25-1.25z"/></svg></div></div></div><div class="x6s0dn4 x9f619 xxk0z11 x6ikm8r xeq5yr9 x1swvt13 x1s85apg xzzcqpx" style="opacity: 1;"><div style="width: 100%;"><div class="" style="width: 100%;"><span class="x1lliihq x1plvlek xryxfnj x1n2onr6 x193iq5w xeuugli x1fj9vlw x13faqbe x1vvkbs x1s928wv xhkezso x1gmr53x x1cpjm7i x1fgarty x1943h6x x1i0vuye xl565be xo1l8bm x5n08af x1tu3fi x3x7a5m x10wh9bi x1wdrske x8viiok x18hxmgj" dir="auto" style="line-height: var(--base-line-clamp-line-height); --base-line-clamp-line-height: 20px;"><span class="x1lliihq x193iq5w x6ikm8r x10wlt62 xlyipyv xuxw1ft" style="margin-left: 15px;">${text}</span></span></div></div></div></div></a></div></span>`;
  };


  var addGenerateHashtagsBtn = async function() {
    darkMode = isDarkMode();
    let sidebar = await waitSidebarReady();
    let widgetContainer = 'body';
    var $btn;
    var $btnBulk;
    if (sidebar) {
      let $newPost = $(sidebar).find('[aria-label="New post"]');
      if (!$newPost[0]) $newPost = $(sidebar).find('svg[aria-label]')[6];
      let $newPostItem = $($newPost).closest('a[role=link]').parent().parent().parent();
      $btn = $(menuItemTemplate(darkMode, 'Generate HashTags')).insertAfter($newPostItem);
      $btnBulk = $(menuItemTemplate(darkMode, 'Hashtags Metrics')).insertAfter($btn);
      if (vendor !== 'Firefox') {
        addIframe($newPostItem.parent(), darkMode,  'xt-instagram-sidebar-iframe', 'instgr_sidebar');
      }
    }
    else return;
    let btnURL = chrome.runtime.getURL(`html/page.html?page=hashtags&service=instagram`);
    let btnBulkURL = chrome.runtime.getURL(`html/page.html?page=hashtags_bulk&service=instagram`);
    $btn.click(function(e) {
      e.preventDefault();   // the copied menu row keeps Instagram's own link: the tab must stay where it is (review M83)
      e.stopPropagation();
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: btnURL
      });
    });
    $btnBulk.click(function(e) {
      e.preventDefault();
      e.stopPropagation();
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: btnBulkURL
      });
    });

  };


  var isDarkMode = function() {
    let bgColor = getComputedStyle(document.body).backgroundColor;
    let res = bgColor !== "rgb(255, 255, 255)";
    if (res) document.documentElement.setAttribute('dark', 'dark');
    return res;
  };


  var addIframe = function($parent, darkMode, id, source){
    var html = Common.renderIframeHTML({
      iframeSrcParam: source,
      darkMode: darkMode
    });
    var $div = $('<div>', {id: id}).html(html);
    $parent.append($div);
  };


  var processRelatedSearch = function(manual){
    var list = $('.related-searches__item-text');
    var keywords = {};
    for (var i = 0, len = list.length; i < len; i++) {
      var keyword = Common.cleanKeyword( list[i].textContent );
      keywords[ keyword ] = list[i];
    }
    var settings = Starter.getSettings();
    if ((!settings.sourceList.gprsea && !manual) || !Common.getIsValidAPIKey() ) {
      var rows = [];
      for (var keyword in keywords) {
        rows.push({keyword: keyword});
      }
      Common.renderWidgetTable(rows, getRenderParams({json: null}));
      return;
    }
    processKeywords( keywords, {} );
  };


  var processKeywords = function( keywords, table ){
    Common.processKeywords({
        keywords: Object.keys( keywords ),
        tableNode: table,
        src: source
      },
      function(json){
        processRelatedSearchResponse( json, keywords );
      }
    );
  };


  var processRelatedSearchResponse = function( json, keywords ){
    var data = json.data;
    var rows = [];
    if (json.error_code === 'NOCREDITS') {
      for (var keyword in keywords) {
        rows.push({keyword: keyword});
      }
      Common.renderWidgetTable(rows, getRenderParams({json: null, nocredits: true}));
      return;
    }

    if (typeof json.data !== 'object') return;
    for (var key in json.data) {
      var item = json.data[key];
      rows.push(item);
    }
    if (!rows.length) return;
    rows.sort(function(a,b){
      var aVol = parseInt(String(a.vol).replace(/[,.\s]/g, ''), 10) || 0;   // a row without a volume ("-") sorts as 0, not NaN
      var bVol = parseInt(String(b.vol).replace(/[,.\s]/g, ''), 10) || 0;
      return bVol - aVol;
    });
    Common.renderWidgetTable(rows, getRenderParams({json: json}));
  };


  var getRenderParams = function(params){
    var nocredits = params.nocredits;
    var settings = Starter.getSettings();
    var query = getQuery() || '';
    var res = {
      settingEnabled: settings.sourceList.bingco,
      type: 'related',
      title: 'Related Keywords',
      query: query,
      columnName: 'Keyword',
      rootSelector: 'xt-related-search',
      addTo: '.js-results-sidebar',
      addMethod: 'prependTo',
      iframeSrcParam: 'related',
      filename: 'ddg-' + query.replace(/\s+/g, '_'),
      fnGenerateLink: function(keywordEnc){
        return document.location.origin + '/search?q=' + keywordEnc;
      },
      onAdded: function($root){
        // checkWidgetPosition($root, $('#related'));
      },
      onClosed: function(){
        // clearTimeout(checkWidgetPositionTimer);
      },
      loadAll: function(){
        var $this = $(this);
        var $parent = $this.closest('.xt-widget-table');
        if (nocredits || !Common.getIsValidAPIKey()) {
          chrome.runtime.sendMessage({
            cmd: 'new_tab',
            data: 'https://keywordseverywhere.com/ctl/subscriptions'
          });
          return;
        }
        processRelatedSearch('manual');
        $this.remove();
      }
    };
    for (var key in params) {
      res[key] = params[key];
    }
    return res;
  };


  var processQueryResponse = function( json ){
    var data;
    if (json.data) data = json.data[0];
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<link/>', {
          class: 'xt-ddg-query'
        })
        .attr('id', 'xt-info');
      var settings = Starter.getSettings();
      $node
        .insertAfter( $(rootSel) );
    }
    if (json.error_code === 'NOCREDITS') {
      return;
    }
    else if (!data) {
      Common.processEmptyData(json, $node);
      return;
    }
    else {
      if(data.vol != '-') {
        Common.addKeywords(data.keyword);
        var html = Common.getResultLineHTML(data);
        html = Common.appendStar(html, data);
        html = Common.appendKeg(html, json, data);
        $node.html(html);
        var color = Common.highlight(data);
        if (color) {
          $node.addClass('xt-highlight');
          $node.css({background: color});
        }
      }
      else {
        $node.html('');
      }
    }
  };


  var initURLChangeListener = function( cbProcessPage ){
    var url = document.location.href;
    var timer = setInterval(function(){
      if (!chrome.runtime || !chrome.runtime.id) { clearInterval(timer); return; }   // the extension was updated: this copy retires
      if ( url !== document.location.href ) {
        url = document.location.href;
        cbProcessPage( url );
      }
    }, 1000);
  };


  var initMutationObserver = function( target ){
    var settings = Starter.getSettings();
    if (!settings.showMetricsForSuggestions) return;
    if (observer) observer.disconnect();
    observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
          if (!mutation.addedNodes.length) return;
          processChildList(mutation.addedNodes);
        }
      });
    });

    var config = { subtree: true, childList: true, characterData: true };
    observer.observe(target, config);
  };


  var processChildList = function(children){
    for (var i = 0, len = children.length; i < len; i++) {
      var node = children[i];
      var $node = $(node);
      if ($node.hasClass('acp')) {
        processSuggestion(node);
      }
    }
  };


  var processSuggestion = function(node){
    var $node = $(node);
    var keyword = $.trim(node.textContent);
    if (!keyword) return;
    if (!suggestionsTimer) suggestionsList = {};
    suggestionsList[keyword] = node;
    if (suggestionsTimer) clearTimeout(suggestionsTimer);
    suggestionsTimer = setTimeout(function(){
      processSuggestionsList();
    }, 100);
  };



  var processSuggestionsList = function(){
    var list = $.extend({}, suggestionsList);
    var key = Object.keys(list).join('');
    if (cachedSuggestions[key]) {
      processSuggestionsListResponse(cachedSuggestions[key], list);
      return;
    }
    suggestionsTimer = null;
    Common.processKeywords({
        keywords: Object.keys( list ),
        tableNode: {},
        src: source
      },
      function(json){
        processSuggestionsListResponse( json, list );
        cachedSuggestions[key] = json;
      }
    );
  };


  var processSuggestionsListResponse = function(json, keywords){
    var data = json.data;
    for (var key in data) {
      var item = data[key];
      var node = keywords[ item.keyword ];
      var $node = $(node);
      $node.find('.xt-suggestions-search').remove();
      var $span = $('<span/>').addClass('xt-suggestions-search xt-sg');   // 12.0.0: the column block (style.css "THE OTHER SITES")
      if (item.vol != '-' && item.vol != '0') {
        var html = Common.getResultBlockHTML(item);
        var color = Common.highlight(item);
        if (color) {
          $span.addClass('xt-highlight');
          $span.css({background: color});
        }
        // html = Common.appendStar(html, item);
        // html = Common.appendKeg(html, json, item);
        $span.html(html);
      }
      else $span.addClass('xt-sg-empty');
      $node.append( $span );
    }
  };


  var getSource = function(){
    return source;
  };


  return {
    init: init,
    getSource: getSource
  };

})();
