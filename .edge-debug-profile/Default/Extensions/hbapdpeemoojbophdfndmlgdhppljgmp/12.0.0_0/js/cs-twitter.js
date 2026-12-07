var Tool = (function(){

  var vendor = (navigator.userAgent.match(/(Chrome|Firefox)/) || [])[1];

  var source = 'xtwttr';

  var settings;
  var observer = null;

  var suggestionsTimer;
  var suggestionsList = {};
  var cachedSuggestions = {};

  var processTweetsTimer = null;
  var relatedTimer = null;

  var $widgetsRoot;
  var metricsResponse;
  var observedTarget = null;
  var pendingStatsRender = null;
  var pendingStatsRenderTimer = null;
  var pendingStatsTries = 0;
  var DEBUG = false;   // true prints the [KE][TW] trace
  var mainObserverRetryTimer = null;

  var twitterData = [];
  var restoreScrollTop = 0;
  var loadMoreClicked = false;
  var scrollCount = 0;

  var shouldReprocessTweetsForNode = function(node){
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    var dataTestId = node.getAttribute('data-testid');
    if (dataTestId === 'cellInnerDiv' || dataTestId === 'tweet' || dataTestId === 'UserName') return true;
    if (node.matches && node.matches('[data-testid="sidebarColumn"]')) return true;
    if (node.querySelector && node.querySelector('[data-testid="cellInnerDiv"], [data-testid="tweet"], [data-testid="UserName"], [data-testid="sidebarColumn"]')) return true;
    return false;
  };


  var logTwitterDebug = function(step, extra){
    if (!DEBUG) return;
    try {
      console.log('[KE][TW]', step, {
        url: document.location.href,
        tweetsCollected: twitterData.length,
        hasWidgetsRoot: !!($widgetsRoot && $widgetsRoot[0]),
        hasPendingStats: !!pendingStatsRender,
        hasPendingTimer: !!pendingStatsRenderTimer,
        loadMoreClicked: loadMoreClicked,
        ...(extra || {})
      });
    } catch (e) {
    }
  };


  var init = function(){
    settings = Starter.getSettings();
    logTwitterDebug('init_start');
    initWindowMessaging();
    $('body').addClass('xt-' + source);
    ensureMainObserver();
    setTimeout( function(){
      logTwitterDebug('init_delayed_bootstrap');
      ensureMainObserver();
      processPage();
      injectSidebarIframe();
      initSuggestions();
    }, 500 );
    initURLChangeListener(function(url){
      logTwitterDebug('url_change_detected', {nextUrl: url});
      setTimeout( function(){
        logTwitterDebug('url_change_reprocess');
        ensureMainObserver();
        processPage();
        injectSidebarIframe();
      }, 1000 );
    });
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
        var selector = '#xt-twitter-widgets-root';
        if (source === 'twitter_sidebar') selector = '#xt-twitter-sidebar-iframe';
        if (!selector) return;
        if (height <= 0) return;
        $(selector + ' iframe').height(height + 10);
      }
    }, false);
  };


  var initSuggestions = function(){
    var timer = setInterval(function(){
      if (!observer) {
        var node = $('#searchBoxContainer')[0];
        if (node) {
          clearInterval(timer);
          initMutationObserver(node);
        }
      }
    }, 500);
  };


  var processPage = function(){
    scrollCount = 0;
    twitterData = [];
    loadMoreClicked = false;
    restoreScrollTop = 0;
    pendingStatsRender = null;   // the previous page's figures are not rendered on this one (review M77)
    pendingStatsTries = 0;
    if ($widgetsRoot) { $widgetsRoot.remove(); $widgetsRoot = null; }
    logTwitterDebug('process_page_start');
    processTweets();
  };


  var getWidgetsRootMountPoint = function(){
    var $sidebar = $('[data-testid="sidebarColumn"]').first();
    if (!$sidebar[0]) {
      logTwitterDebug('mount_sidebar_missing');
      return null;
    }

    var $form = $sidebar.find('form').first();
    if ($form[0]) {
      var $legacyTarget = $form.parent().parent().parent().parent().next();
      if ($legacyTarget[0]) {
        logTwitterDebug('mount_point_found', {
          strategy: 'legacy_after_form',
          targetTag: $legacyTarget[0].tagName || ''
        });
        return {
          method: 'insertAfter',
          $target: $legacyTarget
        };
      }

      var $cell = $form.closest('[data-testid="cellInnerDiv"]').first();
      if ($cell[0]) {
        logTwitterDebug('mount_point_found', {
          strategy: 'cell_after_form',
          targetTag: $cell[0].tagName || ''
        });
        return {
          method: 'insertAfter',
          $target: $cell
        };
      }

      logTwitterDebug('mount_point_found', {
        strategy: 'append_sidebar_with_form',
        targetTag: $sidebar[0].tagName || ''
      });
      return {
        method: 'appendTo',
        $target: $sidebar
      };
    }

    logTwitterDebug('mount_point_found', {
      strategy: 'append_sidebar_no_form',
      targetTag: $sidebar[0].tagName || ''
    });
    return {
      method: 'appendTo',
      $target: $sidebar
    };
  };


  // The card goes under X's "Subscribe to Premium" widget (owner 2026-11-09); when X does not show it (Premium
  // subscribers) the card sits under the search box like the stats widget.
  var getSidebarCardMountPoint = function(){
    var mountPoint = getWidgetsRootMountPoint();
    if (!mountPoint || !mountPoint.$target || !mountPoint.$target[0] || mountPoint.method !== 'insertAfter') return mountPoint;
    var container = mountPoint.$target[0].parentNode;
    var premium = container && container.querySelector('a[href^="/i/premium"]');
    if (!premium) return mountPoint;
    var card = premium;
    while (card.parentNode && card.parentNode !== container) card = card.parentNode;
    if (card.parentNode !== container) return mountPoint;
    return {method: 'insertAfter', $target: $(card)};
  };


  var initWidgetsRoot = function(){
    var mountPoint = getWidgetsRootMountPoint();
    if (!mountPoint || !mountPoint.$target || !mountPoint.$target[0]) {
      logTwitterDebug('widgets_root_init_failed');
      return false;
    }
    if ($widgetsRoot && $widgetsRoot[0] && $widgetsRoot[0].isConnected) return true;   // still in the page: kept (it was rebuilt on every batch of posts; review M76)
    if ($widgetsRoot) $widgetsRoot.remove();
    $widgetsRoot = $('<div>', {id: 'xt-twitter-widgets-root'});
    $widgetsRoot[mountPoint.method](mountPoint.$target);
    $widgetsRoot.html(`
      <div id="xt-twitter-stats-container"></div>
    `);
    logTwitterDebug('widgets_root_init_success', {
      method: mountPoint.method
    });
    return true;
  };


  var schedulePendingStatsRender = function(){
    if (pendingStatsRenderTimer || !pendingStatsRender) {
      logTwitterDebug('pending_render_skip', {
        reason: pendingStatsRenderTimer ? 'timer_exists' : 'no_pending_stats'
      });
      return;
    }
    if (++pendingStatsTries > 20) { pendingStatsRender = null; return; }   // no right column for ten seconds (a narrow window): it stops
    pendingStatsRenderTimer = setTimeout(function(){
      pendingStatsRenderTimer = null;
      if (!pendingStatsRender) {
        return;
      }
      renderStats(
        pendingStatsRender.stats,
        pendingStatsRender.profileInfo,
        pendingStatsRender.twitterData
      );
    }, 500);
  };


  var flushPendingStatsRender = function(){
    if (!pendingStatsRender) return;
    renderStats(
      pendingStatsRender.stats,
      pendingStatsRender.profileInfo,
      pendingStatsRender.twitterData
    );
  };


  var isDarkMode = function(){
    var dark = document.body.style.backgroundColor === 'rgb(0, 0, 0)';
    var dim = document.body.style.backgroundColor === 'rgb(21, 32, 43)';
    return dark ? 'dark' : (dim ? 'dim' : false);
  };


  var getIframeDarkMode = function(){
    return !!isDarkMode();
  };


  // The "14 free X tools" frame as a card at the top of the right column, under the search box (owner 2026-11-09): X's
  // primary column (eleven nav items, Post, the account block) has no spare height on common windows, so an entry under
  // the nav made it scroll (r113/r114). The right column scrolls with the page. Profile pages carry the promo inside the
  // stats widget instead (renderStats removes the card).
  var injectSidebarIframe = function(){
    if ($('#xt-twitter-sidebar-iframe')[0]) return;
    if ($('#xt-twitter-widgets-root')[0]) return;
    var mountPoint = getSidebarCardMountPoint();
    if (!mountPoint || !mountPoint.$target || !mountPoint.$target[0]) return;
    document.documentElement.setAttribute('dark', isDarkMode());
    var html = Common.renderIframeHTML({
      query: '',
      settingEnabled: true,
      darkMode: getIframeDarkMode(),
      iframeSrcParam: 'twitter_sidebar'
    });
    var $root = $('<div>', {id: 'xt-twitter-sidebar-iframe'});
    $root.html(html);
    $root[mountPoint.method](mountPoint.$target);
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


  var processTweets = function(){
    var $tweets = $('[data-testid="tweet"]');
    logTwitterDebug('process_tweets_start', {
      foundTweetNodes: $tweets.length
    });
    $tweets.map(function(i, tweet){
      var $tweet = $(tweet);
      var $spans = $tweet.find('span');
      var ignored = false;
      var pinned = !!$tweet.find('[data-testid="socialContext"]').text().match(/Pinned/);
      if (pinned) ignored = true;
      for (var i = 0, len = $spans.length; i < len; i++) {
        var span = $spans[i];
        var text = span.textContent.trim();
        if (text === 'Ad') ignored = 'ad';
        else if (text.indexOf('reposted') !== -1) ignored = 'resposted';
        else if (text === 'Pinned') ignored = 'pinned';
        if (ignored) break;
      }
      var url = getTweetURL($tweet);
      for (var i = 0, len = twitterData.length; i < len; i++) {
        var item = twitterData[i];
        if (url === item.url) return;
      }
      var str = $tweet.find('[aria-label][role=group]').attr('aria-label') || '';   // a post without the group: zeros, no throw (review M80)
      var replies = labelCount(str, 'repl');
      var reposts = labelCount(str, 'reposts?');
      var likes = labelCount(str, 'likes?');
      var views = labelCount(str, 'views?');
      if (!views) {
        // another interface language: the same counts from each button's own label, whatever its words (review M79)
        var countOf = function(selector){
          var el = $tweet.find(selector)[0];
          var m = ((el && el.getAttribute('aria-label')) || '').match(/\d[\d.,\s\u00a0]*/);
          return m ? (parseInt(m[0].replace(/[^\d]/g, ''), 10) || 0) : 0;
        };
        var viewsAlt = countOf('a[href*="/analytics"]');
        if (viewsAlt) {
          views = viewsAlt;
          replies = countOf('[data-testid="reply"]');
          reposts = countOf('[data-testid="retweet"], [data-testid="unretweet"]');
          likes = countOf('[data-testid="like"], [data-testid="unlike"]');
        }
      }
      if (!views) ignored = 'noviews';
      twitterData.push({url: url, replies: replies, reposts: reposts, likes: likes, views: views, ignored: ignored});
    });
    logTwitterDebug('process_tweets_done', {
      collectedTweets: twitterData.length
    });
    calcStats();
  };


  // One count of the post's label ("12 replies, 1,234 reposts, 12,345 likes, 123,456 views"). The number is taken
  // whole, with its grouping commas: "1,234 reposts" read 234 (reviewer round 1, R38). A grouping comma is followed
  // by three digits at once; the items of the label are separated by ", " and are never joined.
  var labelCount = function(str, word){
    var m = (str || '').match(new RegExp('(\\d{1,3}(?:,\\d{3})+|\\d+) ' + word));
    return m ? (parseInt(m[1].replace(/,/g, ''), 10) || 0) : 0;
  };


  var getTweetURL = function($tweet){
    var url = '';
    $tweet.find('a').map(function(i, a){
      var id = (a.href.match(/\/status\/(\d+)/) || [])[1];
      if (!url && id) url = a.href;
    });
    return url;
  };


  var getProfileInfo = function(){
    var $user = $('[data-testid="UserName"]');
    var links = $user.parent().find('[role=link]');
    var nameAndTwitterId = $user.text().split('@');
    var name = '';
    var twitterId = '';
    if (nameAndTwitterId.length === 3) {
      name = '@' + nameAndTwitterId[1];
      twitterId = nameAndTwitterId[2];
    }
    else if (nameAndTwitterId.length === 2) {
      name = nameAndTwitterId[0];
      twitterId = nameAndTwitterId[1];
    }
    twitterId = twitterId.replace('Follows you', '');
    var verifiedSVG = $user.find('svg')[0];
    var followers;
    var img = $(links[0]).find('img').attr('src');
    links.map(function(i, link){
      var followersText = link.textContent;
      if (followersText.indexOf('Followers') === -1) return;
      followersText = followersText.replace(/ Followers?/, '');
      followersText = followersText.replace(/,/g, '');
      followers = parseFloat(followersText) || 0;   // "1.9M" is 1,900,000 (parseInt made it 1,000,000; review M78)
      if (followersText.indexOf('B') > 0) followers *= 1000000000;
      if (followersText.indexOf('M') > 0) followers *= 1000000;
      if (followersText.indexOf('K') > 0) followers *= 1000;
      followers = Math.round(followers);
    });
    return {
      name,
      twitterId,
      img,
      followers,
      verifiedSVG
    }
  };


  var calcStats = function(){
    var profileInfo = getProfileInfo();
    if (!profileInfo.twitterId) {
      logTwitterDebug('calc_stats_no_profile', {
        profileName: profileInfo.name || '',
        followers: profileInfo.followers || 0
      });
      return;
    }
    var maxIndex = 0;
    var maxViews = 0;
    twitterData.map(function(tweet, index){
      if (tweet.views > maxViews) {
        maxViews = tweet.views;
        maxIndex = index;
      }
    });
    var stats = {replies: 0, reposts: 0, likes: 0, views: 0, tweets: 0, maxViewsIndex: maxIndex};
    twitterData.map(function(tweet, index){
      if (index === maxIndex) return;
      if (tweet.ignored) return;
      stats.replies += tweet.replies;
      stats.reposts += tweet.reposts;
      stats.likes += tweet.likes;
      stats.views += tweet.views;
      stats.tweets++;
    });
    logTwitterDebug('calc_stats_ready', {
      profileName: profileInfo.name || '',
      twitterId: profileInfo.twitterId || '',
      followers: profileInfo.followers || 0,
      tweetsUsed: stats.tweets,
      maxViewsIndex: stats.maxViewsIndex
    });
    renderStats(stats, profileInfo, twitterData);
  };


  var renderStats = function(stats, profileInfo, twitterData){
    logTwitterDebug('render_stats_start', {
      twitterId: profileInfo.twitterId || '',
      tweetsUsed: stats.tweets
    });
    $('#xt-twitter-sidebar-iframe').remove();
    if (!initWidgetsRoot()) {
      pendingStatsRender = {stats, profileInfo, twitterData};
      logTwitterDebug('render_stats_deferred', {
        twitterId: profileInfo.twitterId || ''
      });
      schedulePendingStatsRender();
      return;
    }
    pendingStatsRender = null;
    pendingStatsTries = 0;
    var avgViews = (stats.views / stats.tweets);
    var avgLikes = (stats.likes / stats.tweets);
    var avgReplies = (stats.replies / stats.tweets);
    var avgReposts = (stats.reposts / stats.tweets);
    var followerEngagementRate = (((avgLikes + avgReplies + avgReposts) / profileInfo.followers) * 100).toFixed(2);
    var imprEngagementRate = ( ( (avgLikes + avgReplies + avgReposts) / avgViews ) * 100 ).toFixed(2);
    var $widget = $('#xt-twitter-stats-container');
    var verifiedHTML = '';
    if (profileInfo.verifiedSVG) {
      verifiedHTML = profileInfo.verifiedSVG.outerHTML;
    }
    var len = twitterData.filter(function(item){
      return !item.ignored;
    }).length;
    $widget.toggleClass('xt-twitter-not-enough', len < 5);   // taken off again once enough posts are in (it stayed for a profile whose first screen had under five countable posts; owner 2026-11-11)
    var dark = document.body.style.backgroundColor === 'rgb(0, 0, 0)';
    var dim = document.body.style.backgroundColor === 'rgb(21, 32, 43)';
    var darkValue = dark ? 'dark' : (dim? 'dim' : false);
    document.documentElement.setAttribute('dark', darkValue );
    var html = `
      <div class="xt-twitter-stats-header">
        <img src="${Common.escapeHtml(profileInfo.img || '')}" class="${profileInfo.img ? '' : 'xt-hidden'}"/>
        <strong>${Common.escapeHtml(profileInfo.name)} ${verifiedHTML}</strong><br>
        <span>@${Common.escapeHtml(profileInfo.twitterId)}</span>
      </div>
      <a class="xt-twitter-stats-logo" href="https://keywordseverywhere.com/x-twitter-metrics.html" target="_blank"><img class="xt-ke-logo" src="${chrome.runtime.getURL('/img/icon24.png')}"></a>
      <div class="xt-twitter-stats-spinner xt-hidden">
        <img src="${chrome.runtime.getURL('img/spinner32.gif')}">
      </div>
      <div class="xt-twitter-stats-table">
        <div><span>Avg impressions</span> <b>${Common.formatNumber(avgViews)}</b></div>
        <div><span>Avg likes</span> <b>${Common.formatNumber(avgLikes)}</b></div>
        <div><span>Avg replies</span> <b>${Common.formatNumber(avgReplies)}</b></div>
        <div><span>Avg reposts</span> <b>${Common.formatNumber(avgReposts)}</b></div>
        <div><span>Follower engagement rate</span> <b>${followerEngagementRate.toLocaleString()}%</b></div>
        <div><span>Impression engagement rate</span> <b>${imprEngagementRate.toLocaleString()}%</b></div>
      </div>
      <div class="xt-center xt-twitter-stats-load-container">
        <span class="xt-hidden">Not enough Tweets loaded</span>
        <button class="xt-twitter-stats-center-more-btn xt-twitter-stats-more-btn" href="#">Analyze Metrics</button>
      </div>
      `;
    html += `<div class="xt-twitter-stats-more-container">
        <button class="xt-twitter-stats-more-btn" href="#"><small>Analyze more posts</small></button>
      </div>`;
    html += `<div class="xt-twitter-stats-line xt-twitter-stats-notes"><small><a class="xt-twitter-stats-btn" href="${chrome.runtime.getURL('html/twitterstats.html?theme=' + Common.hostTheme())}" target="_blank">Based on the last ${stats.tweets} posts</a></small><small class="xt-twitter-stats-sep">&middot;</small><small><a href="https://keywordseverywhere.com/x-twitter-metrics.html" target="_blank">How these metrics are calculated</a></small></div>`;
    // the figures live in their own wrapper (display: contents, so the layout is unchanged); the promo frame and the
    // footer are created once per profile and stay, so the frame is not reloaded with every batch of posts
    var profileKey = String(profileInfo.twitterId || '') + '|' + (darkValue || '');
    if ($widget.attr('data-xt-profile') !== profileKey || !$widget.children('.xt-twitter-stats-body')[0]) {
      var iframeHTML = Common.renderIframeHTML({
        settingEnabled: true,
        darkMode: !!darkValue,
        iframeSrcParam: source
      });
      $widget.attr('data-xt-profile', profileKey).html('<div class="xt-twitter-stats-body" style="display: contents"></div>' + iframeHTML + `<div class="xt-twitter-stats-footer"></div>`);
    }
    $widget.children('.xt-twitter-stats-body').html(html);
    $widget.find('.xt-twitter-stats-btn').click(function(){
      chrome.runtime.sendMessage({cmd: 'twitter.setData', data: {
        tweets: twitterData, maxIndex: stats.maxViewsIndex, url: document.location.href}
      });
    });
    $widget.find('.xt-twitter-stats-more-btn').click(function(e){
      e.preventDefault();
      loadMoreClicked = true;
      restoreScrollTop = document.documentElement.scrollTop;
      if (!restoreScrollTop) restoreScrollTop = 1;
      window.scrollTo({left: 0, top: document.documentElement.scrollHeight, behavior: 'auto'});
    });
    $widget.find('.xt-twitter-stats-spinner').addClass('xt-hidden');
    if (loadMoreClicked) {
      $widget.find('.xt-twitter-stats-load-container .xt-hidden').removeClass('xt-hidden');
      $widget.find('.xt-twitter-stats-load-container .xt-twitter-stats-more-btn').text('Analyze more posts');
    }
    logTwitterDebug('render_stats_complete', {
      twitterId: profileInfo.twitterId || '',
      widgetHtmlLength: $widget.html() ? $widget.html().length : 0
    });
  };


  var initMutationObserver = function( target ){
    var settings = Starter.getSettings();
    if (!target) return false;
    if (observedTarget === target && observer) return true;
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
    observedTarget = target;
    logTwitterDebug('observer_attached', {
      targetTag: target.tagName || ''
    });
    return true;
  };


  var ensureMainObserver = function(){
    var target = $('main[role=main]')[0];
    if (initMutationObserver(target)) {
      if (mainObserverRetryTimer) {
        clearInterval(mainObserverRetryTimer);
        mainObserverRetryTimer = null;
      }
      return;
    }
    if (mainObserverRetryTimer) return;
    logTwitterDebug('observer_waiting_for_main');
    mainObserverRetryTimer = setInterval(function(){
      var retryTarget = $('main[role=main]')[0];
      if (!initMutationObserver(retryTarget)) return;
      clearInterval(mainObserverRetryTimer);
      mainObserverRetryTimer = null;
    }, 500);
  };


  var processChildList = function(children){
    injectSidebarIframe();
    flushPendingStatsRender();
    for (var i = 0, len = children.length; i < len; i++) {
      var node = children[i];
      if (shouldReprocessTweetsForNode(node)) {
        logTwitterDebug('reprocess_trigger', {
          dataTestId: node.getAttribute ? (node.getAttribute('data-testid') || '') : ''
        });
        clearTimeout(processTweetsTimer);
        $('.xt-twitter-stats-spinner').removeClass('xt-hidden');
        $('.xt-twitter-stats-more-btn').addClass('xt-hidden');
        processTweetsTimer = setTimeout(function(){
          processTweets();
          if (restoreScrollTop) {
            setTimeout(function(){
              window.scrollTo({left: 0, top: restoreScrollTop, behavior: 'smooth'});
              restoreScrollTop = 0;
            }, 1000);
          }
        }, 500);
      }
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
