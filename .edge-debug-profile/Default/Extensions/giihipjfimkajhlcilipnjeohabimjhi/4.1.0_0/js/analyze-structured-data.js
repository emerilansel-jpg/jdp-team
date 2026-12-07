class CustomDataLoader {
    constructor(_tab, _tabName, _baseURL, _links, _block, hdr, hdrAlter, processStart, processError, processSuccess) {
        this.tab = _tab;
        this.tabName = _tabName;
        this.baseURL = _baseURL;
        this.links = _links;
        this.hdr = hdr;
        this.hdrAlter = hdrAlter;
        this.block = _block;
        this.processStart = processStart;
        this.processError = processError;
        this.processSuccess = processSuccess;
    }

    async _fetchData(url, type) {
        // console.log('[CustomDataLoader] _fetchData');
        const hdr = this.hdrAlter[type] ? this.hdrAlter[type] : this.hdr;

        try {
            const options = {
                headers: {
                    'Accept': hdr,
                    'Cache-control': 'no-cache'
                },
            };

            var res = await Helpers.ajaxFetch(url, options, 30000)
            if (res.ok) {
                var data = await res.text();
                return { data, error: null };
            } else {
                return { data: null, error: "Could not load data from: " + url + "\nError: " + res.status + " " + res.statusText };
            }
        } catch (e) {
            return { data: null, error: "Could not load data from: " + url + "\nError: " + e };
        }
    }

    async processFetchedData(initId) {
        // console.log('[CustomDataLoader] processFetchedData');
        const textData = [];
        var res;
        const errors = [];
        let errMsg = "";

        if (this.processStart)
            this.processStart(this.tab);

        for (let url in this.links) {
            const type = this.links[url];
            for (var i = 0; i < 3; i++) {
                res = await this._fetchData(url, type);
                if (!res.error)
                    break;
            }

            if (res.error)
                errors.push(res.error);
            else
                textData.push(res.data);
        }

        if (textData.length > 0)
            this.block.concatData(textData);

        if (errors.length > 0) {
            errMsg = "#L#" + errors.join("\n\n");
            if (this.processError)
                this.processError(this.tab, errMsg);
        }

        var res = await this.block.to_html({}, initId)

        if (this.processSuccess) {
            if (errMsg.length > 0)
                res.error.push(errMsg);

            this.processSuccess(this.tab, this.tabName, res);
        }

        return true;
    }
}

class CustomJSONLDLoader extends CustomDataLoader {
    constructor(_tab, _tabName, _baseURL, _links, _block, processStart, processError, processSuccess) {
        const hdrAlter = {};
        hdrAlter['application/activity+json'] = 'application/activity+json';
        const hdr = 'application/ld+json;q=1.0,text/plain;q=0.5,text/html;q=0.5,*/*;q=0.1';
        super(_tab, _tabName, _baseURL, _links, _block, hdr, hdrAlter, processStart, processError, processSuccess);
    }
}

class CustomRdfLoader extends CustomDataLoader {
    constructor(_tab, _tabName, _baseURL, _links, _block, processStart, processError, processSuccess) {
        const hdr = 'application/rdf+xml;q=1.0,text/plain;q=0.5,text/html;q=0.5,*/*;q=0.1';
        super(_tab, _tabName, _baseURL, _links, _block, hdr, {}, processStart, processError, processSuccess);
    }
}

class CustomTtlLoader extends CustomDataLoader {
    constructor(_tab, _tabName, _baseURL, _links, _block, processStart, processError, processSuccess) {
        const hdr = 'text/turtle,text/n3;q=1.0,text/plain;q=0.5,text/html;q=0.5,*/*;q=0.1';
        super(_tab, _tabName, _baseURL, _links, _block, hdr, {}, processStart, processError, processSuccess);
    }
}

class DataProcessor {
    constructor(_baseURL, _text) {
        this.fmt = 'ttl';
        this.baseURL = _baseURL;
        this.text = _text ? _text : [];
        this.content_type = "text/turtle;charset=utf-8";
        this.initId = 0;
    }

    concatData(_text) {
        // console.log('[DataProcessor] concatData');
        if (_text)
            this.text = this.text.concat(_text);
    }

    concatNanoText(_nano_data) {
        // console.log('[DataProcessor] concatNanoText');
        if (_nano_data && _nano_data.length > 0)
            this.text = this.text.concat(_nano_data);
    }

    async to_html(blankNodeTypes, initId) {
        let html = null;
        let error = [];
        // console.log('[DataProcessor] to_html', this.text);
        try {
            if (this.text && this.text.length > 0) {
                var handler = new TtlHandler(initId, false, false, blankNodeTypes);
                const ret = await handler.process(this.text, this.baseURL);

                if (ret.errors.length > 0)
                    error = error.concat(ret.errors);

                html = ret.data;
                this.initId = handler.initId;
            }

            return { initId: this.initId, html, error };

        } catch (ex) {
            error.push(ex.toString());
            return { initId: 0, html: null, error };
        }
    }

    async to_json() {
        // console.log('[DataProcessor] to_json');
        return { txt: this.text, error: "" };
    }

    out_from(resolveQuery, data, error) {
        // console.log('[DataProcessor] out_from');
        const res = { txt: "", error: "" };
        let outdata = [];
        let errors = [];

        if (data) {
            if ($.isArray(data))
                outdata = outdata.concat(data);
            else
                outdata.push(data);
        }

        if (error) {
            if ($.isArray(error))
                errors = errors.concat(error);
            else
                errors.push("\n" + error);
        }

        if (resolveQuery) {
            res.txt = outdata;
        } else {
            for (var i = 0; i < outdata.length; i++)
                res.txt += outdata[i] + "\n\n";
        }

        res.error = errors.join("\n\n");

        return res;

    }
}

class DataPreparer extends DataProcessor {
    constructor(_baseURL, _text) {
        super(_baseURL, _text);
    }

    async _ttlGen() {
        // console.log('[DataPreparer] _ttlGen');
        return { ttl: this.text, error: [] };
    }

    async to_html(blankNodeTypes, initId) {
        // console.log('[DataPreparer] to_html');
        let html = null;
        let error = [];

        try {
            if (this.text && this.text.length > 0) {
                const v = await this._ttlGen();

                if (v.error.length > 0)
                    error = error.concat(v.error);

                const handler = new TtlHandler(initId, false, false, blankNodeTypes);
                const ret = await handler.process(v.ttl, this.baseURL);

                if (ret.errors.length > 0)
                    error = error.concat(ret.errors);

                html = ret.data;
                this.initId = handler.initId;
            }

            return { initId: this.initId, html, error };

        } catch (ex) {
            error.push(ex.toString());
            return { initId: 0, html: null, error };
        }
    }

}

class CustomTtlProcessor extends DataProcessor {
    constructor(_baseURL, _text) {
        super(_baseURL, _text);
        this.nanoTxt = [];
        this.nanoTxt_curly = [];
    }

    async to_html(blankNodeTypes, initId) {
        // console.log('[CustomTtlProcessor] to_html');
        const res = await super.to_html(blankNodeTypes, initId);

        let html = res.html;
        let error = res.error;

        initId = res.initId;

        try {
            // if (this.nanoTxt && this.nanoTxt.length > 0) {
            //     const handler = new TtlHandler(initId, false, false, blankNodeTypes);
            //     const ret = await handler.processNano(this.nanoTxt, this.baseURL);

            //     if (ret.errors.length > 0)
            //         error = error.concat(ret.errors);

            //     this.nanoTxt = ret.text;

            //     if (html)
            //         html += ret.data;
            //     else
            //         html = ret.data;

            //     this.initId = handler.initId;
            // }

            // if (this.nanoTxt_curly && this.nanoTxt_curly.length > 0) {
            //     var handler = new TtlHandler(initId, false, false, blankNodeTypes);
            //     var ret = await handler.processNano_curly(this.nanoTxt_curly, this.baseURL);

            //     this.nanoTxt = ret.text;
            //     this.nanoTxt_curly = [];

            //     if (html)
            //         html += ret.data;
            //     else
            //         html = ret.data;

            //     this.initId = handler.initId;
            // }

            return { initId: this.initId, html, error };

        } catch (ex) {
            error.push(ex.toString());
            return { initId, html, error };
        }
    }
}

class CustomJsonldProcessor extends DataProcessor {
    constructor(_baseURL, _text) {
        super(_baseURL, _text);
        this.fmt = "jsonld";
        this.content_type = "application/ld+json;charset=utf-8";
    }

    async to_html(blankNodeTypes, initId) {
        // console.log('[CustomJsonldProcessor] to_html');
        let html = null;
        let error = [];

        try {
            if (this.text && this.text.length > 0) {
                const handler = new jsonLdHandler();
                const ret = await handler.process(this.text, this.baseURL, blankNodeTypes);

                if (ret.errors.length > 0)
                    error = error.concat(ret.errors);

                html = ret.data;
                this.initId = handler.initId;
            }

            return { initId: this.initId, html, error };

        } catch (ex) {
            error.push(ex.toString());
            return { initId: 0, html: null, error };
        }
    }

    async to_jsonld() {
        // console.log('[CustomJsonldProcessor] to_jsonld');
        return { txt: this.text, error: "" };
    }
}

class CustomRdfaProcessor extends DataPreparer {
    constructor(_baseURL, _text, _n3data) {
        super(_baseURL, [_text]);
        this.n3data = _n3data;
    }

    async to_html(blankNodeTypes, initId) {
        // console.log('[CustomRdfaProcessor] to_html');
        let html = null;
        let error = [];

        try {
            if (this.n3data) {
                const handler = new rdfaHandler();
                const ret = await handler.process(this.n3data, this.baseURL, blankNodeTypes);

                if (ret.errors.length > 0)
                    error = error.concat(ret.errors);

                html = ret.data;
            }

            return { initId: 0, html, error };

        } catch (ex) {
            error.push(ex.toString());
            return { initId: 0, html: null, error };
        }
    }
}

(function () {
    const i18n = chrome.i18n.getMessage.bind(chrome);
    const $main = $('#main');
    const $siteUrl = $('#site-url');
    const $siteUrlLink = $('#site-url-link');

    const currentUrl = new URL(window.location.href);

    const state = {
        tabID: currentUrl.searchParams.get("tabID"),
        tabURL: '',
        asdData: {
            baseURL: null,
            tabs: [],
            jsonld: null,
            rdfa: null,
            turtle: null,
            rdf: null,
            rdfa: null,
            links: {}
        }
    }

    const Tabs = {
        JSON_LD: 'jsonld',
        RDFA: 'rdfa',
        POSH: 'posh',
        RICH: 'richresults'
    }

    const init = function () {
        Localize.init();
        getStorageSettings();
        bindEvents();
    };

    function bindEvents() {
        $(document).on('click', '.tab-btn', onTabChange);   // the tab buttons sit in the subnav, outside #main, since the restyle
        $(document).on('click', '.sd-alert a', function (e) { e.preventDefault(); showTab(Tabs.RICH); });
    }
    function getStorageSettings() {
        Helpers.getStorage([`tabURL_${state.tabID}`]).then((res) => {
            state.tabURL = res[`tabURL_${state.tabID}`];
            initUI();
        })
    }

    function initUI() {
        // $('.help').smTooltip();
        $siteUrl.text(state.tabURL);
        $('#version-foot').text('SEO Minion ' + chrome.runtime.getManifest().version);
        $siteUrlLink.attr('href', state.tabURL);
        chrome.tabs.sendMessage(parseInt(state.tabID), { cmd: 'analyze_structured_data_page.gatherDocData' }, function (response) {
            if (chrome.runtime.lastError) {
                console.log(chrome.runtime.lastError);
                return;
            }
            if (!response || !response.ping) {
                hideDataTabs();
            }
        });
    }

    // the page is gone (closed, navigated away): nothing to analyse
    function hideDataTabs() {
        $('.tab-item .renderArea').remove();
        $('.tab-item[data-tab="jsonld"]').append('<div class="renderArea alignleft"><strong>' + Helpers.encodeHtmlEntities(i18n('PageNotReachable') || 'The page is no longer open.') + '</strong></div>');

        showTab("jsonld");
    }

    function onTabChange() {
        const tab = $(this).data("tab");
        showTab(tab);
    }

    function showTab(tab) {
        $(".tab-item").removeClass("active");
        $(".tab-btn").removeClass("active");

        $(`.tab-item[data-tab="${tab}"]`).addClass("active");
        $(`.tab-btn[data-tab="${tab}"]`).addClass("active");
    }
    function renderEmptyTabContent(tab) {
        let msg = '';
        switch (tab) {
            case Tabs.JSON_LD:
                msg = i18n('NoJsonLdDataFound');
                break;
            case Tabs.RDFA:
                msg = i18n('NoRdfaDataFound');
                break;
            case Tabs.POSH:
                msg = i18n('NoPoshDataFound');
                break;
        }

        $(`.tab-content .tab-item[data-tab="${tab}"]`).find('.renderArea').html('<strong>' + msg + '</strong>');
    }

    function errorController(fmt_name, errors) {
        let errorDiv = "";
        let errorText = "";
        let msg = "";

        if (errors) {
            if ($.isArray(errors)) {
                for (let i = 0; i < errors.length; i++) {
                    if (errors[i].startsWith("#L#"))
                        errorText += "<div class='row'><div class='col'>" + errors[i].substring(3) + "</div></div>";
                    else
                        errorDiv += "<div class='row'><div class='col'>" + errors[i] + "</div></div>";
                }
            }
            else if (errors.length > 0) {
                errorDiv += "<div class='row'><div class='col'>" + errors + "</div></div>";
            }

            if (errorDiv.length > 0)
                msg += "<div class='tableData table'><div class='row'><div class='col'>" + fmt_name
                    + " found, but its error:</div></div>"
                    + errorDiv + "</div>";

            if (errorText.length > 0)
                msg += "<div class='tableData table'>"
                    + errorText + "</div>";

        }
        return (msg.length > 0) ? msg : null;
    }

    function updateTabContents(tabname, title, val) {
        let html = "";
        const $tabItem = $(`.tab-item[data-tab="${tabname}"]`);
        // $('.loader', $tabItem).hide();
        $('.renderArea', $tabItem).remove();

        $tabItem.append("<div class='renderArea alignleft'/>");

        if (val.html && val.html.trim().length > 0) {
            html += val.html;
            state.asdData.tabs.push(tabname);
        }
        if (val.error) {
            const errorMsg = errorController(title, val.error);
            if (errorMsg) {
                html += errorMsg;
                if (state.errorDisplay)
                    state.errorDisplay.push(tabname);
            }
        }
        if (html.length > 0 && html.replace(/\s/g, "").length > 0) {
            $('.renderArea', $tabItem).append(html);
            return true;
        } else {
            renderEmptyTabContent(tabname)
            return false;
        }
    }

    async function updateTabContentExec(tabname, title, block) {
        const blankNodeTypes = {};
        const val = await block.to_html(blankNodeTypes, 0);
        return updateTabContents(tabname, title, val);
    }

    async function displayData() {
        state.errorDisplay = [];
        state.asdData.tabs = [];
        state.isJsonLdData = false;
        state.isRdfaData = false;
        state.isPoshData = false;

        if (state.asdData.jsonld)
            state.isJsonLdData = await updateTabContentExec(Tabs.JSON_LD, 'JSON-LD', state.asdData.jsonld);
        if (state.asdData.rdfa)
            state.isRdfaData = await updateTabContentExec(Tabs.RDFA, 'RDFa', state.asdData.rdfa);
        if (state.asdData.posh)
            state.isPoshData = await updateTabContentExec(Tabs.POSH, 'POSH', state.asdData.posh);
        const errors = renderRichResults();

        if (!state.isJsonLdData) {
            renderEmptyTabContent(Tabs.JSON_LD);
        }
        if (!state.isRdfaData) {
            renderEmptyTabContent(Tabs.RDFA);
        }
        if (!state.isPoshData) {
            renderEmptyTabContent(Tabs.POSH);
        }
        if (errors) {
            showTab(Tabs.RICH);   // blocks with errors: the page opens on the findings
        } else if (state.isJsonLdData) {
            showTab(Tabs.JSON_LD);
        } else if (state.isRdfaData) {
            showTab(Tabs.RDFA);
        } else if (state.isPoshData) {
            showTab(Tabs.POSH);
        } else {
            showTab(Tabs.JSON_LD);
        }
    }

    // renders the Rich results tab; returns the number of blocks with errors (missing required properties or invalid
    // JSON), which the tab label carries and a strip at the top of the JSON-LD tab points to (owner 2026-11-02)
    function renderRichResults() {
        const $tab = $('.tab-item[data-tab="richresults"]');
        const $btn = $('.tab-btn[data-tab="richresults"]').text(i18n('RichResults'));
        $('.sd-alert').remove();
        let errors = 0;
        try {
            const results = RichResults.validate(state.asdData.jsonldTexts || []);
            $tab.html('<div class="renderArea alignleft rr-area">' + RichResults.render(results) + '</div>');
            errors = results.filter(r => r.status === 'errors' || r.status === 'invalid').length;
            if (errors) {
                $btn.text(i18n('RichResultsTabErrors', [String(errors)]));
                $('.tab-item[data-tab="jsonld"]').prepend('<div class="sd-alert">' + Helpers.encodeHtmlEntities(i18n('StructuredDataErrorsStrip', [String(errors)])) + ' <a href="#">' + Helpers.encodeHtmlEntities(i18n('OpenRichResults')) + '</a></div>');
            }
        } catch (e) {
            console.log(e);
            $tab.html('<strong>' + i18n('NoJsonLdDataFound') + '</strong>');
        }
        return errors;
    }

    // linked data (<link rel="alternate" type="application/ld+json" ...> and friends) fetched by the loaders above
    function processStartCallback(tab) {
        $(`#${tab}_items #load_${tab}`).attr('disabled', 'disabled');
    }

    function processErrorCallback(tab, errMsg) {
        $(`#${tab}_items #load_${tab}`).removeAttr('disabled');
        const $tabItem = $(`.tab-item[data-tab="${tab}"]`);
        if (!$tabItem[0] || !errMsg) return;
        if (!$('.renderArea', $tabItem)[0]) $tabItem.append("<div class='renderArea alignleft'/>");
        $('.renderArea', $tabItem).append("<div class='tableData table'><div class='row'><div class='col'>" + Helpers.encodeHtmlEntities(String(errMsg).replace(/^#L#/, '')) + "</div></div></div>");
    }

    function processSuccessCallback(tab, tabName, rc) {
        if (rc) {
            updateTabContents(tab, tabName, rc);
            $(`#${tab}_items table.loader`).hide();

            $(`#tab-${tab}`).show();
            $(`#${tab}-save`).show();
        }
    }

    async function processData(dData) {
        const doc_URL = dData.doc_URL;

        var url = new URL(doc_URL);
        url.hash = '';
        state.asdData.baseURL = url.toString();

        var val = { d: dData, initId: 0, blankNodeTypes: {} };
        var blankNodeTypes = {};

        try {
            state.asdData.links.jsonld = null;
            // state.asdData.links.ttl = null;

            state.asdData.jsonld = new CustomJsonldProcessor(state.asdData.baseURL, dData.jsonld.text);
            state.asdData.jsonld.concatNanoText(dData.jsonld_nano.text);
            state.asdData.jsonldTexts = [].concat(dData.jsonld.text || [], dData.jsonld_nano.text || []);

            state.asdData.posh = new CustomTtlProcessor(state.asdData.baseURL, [dData.posh.text]);
            state.asdData.rdfa = new CustomRdfaProcessor(state.asdData.baseURL, dData.rdfa.ttl, dData.rdfa.data);

            if (dData.posh.links) {
                const jsonld_links = {};
                const rdf_links = {};
                const ttl_links = {};

                for (let href in val.d.posh.links) {
                    const type = val.d.posh.links[href];
                    // console.log(type, jsonld_links);
                    if (type === 'application/json+ld' || type === 'application/ld+json' || type === 'application/activity+json')
                        jsonld_links[href] = type;
                    else if (type === 'application/rdf+xml')
                        rdf_links[href] = type;
                    else if (type === 'text/turtle' || type === 'text/n3')
                        ttl_links[href] = type;
                }

                if (Object.keys(jsonld_links).length > 0) {
                    state.asdData.links.jsonld = new CustomJSONLDLoader("jsonld", "JSON-LD", state.asdData.baseURL, jsonld_links, state.asdData.jsonld, processStartCallback, processErrorCallback, processSuccessCallback);
                    state.asdData.links.jsonld.processFetchedData(0);
                }

                if (Object.keys(rdf_links).length > 0) {
                    state.asdData.links.rdf = new CustomRdfLoader("rdf", "RDF/XML", state.asdData.baseURL, rdf_links, state.asdData.rdf, processStartCallback, processErrorCallback, processSuccessCallback);
                    state.asdData.links.rdf.processFetchedData(0);
                }

                if (Object.keys(ttl_links).length > 0) {
                    state.asdData.links.ttl = new CustomTtlLoader("turtle", "Turtle", state.asdData.baseURL, ttl_links, state.asdData.posh, processStartCallback, processErrorCallback, processSuccessCallback);
                    state.asdData.links.ttl.processFetchedData(0);
                }
            }
        } catch (e) {
            console.log(e);
        }
    }

    const onDocData = async function (request) {
        try {
            const dData = JSON.parse(request.data);
            if (request.is_data_exists) {
                await processData(dData);
                await displayData();
            }
        } catch (e) {
            console.log("ASD_STATUS: onMsg=" + e);
        }
    };

    // Synchronous on purpose: an async listener answers EVERY message with a promise (Chrome 148+ treats that as
    // the response) and would take the answer away from the worker's own handlers. Only this page's doc_data
    // notification is handled, and it has no response.
    chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
        // the data of this page's tab only (two analyzer pages open at once each keep their own)
        if (!request || !sender || !sender.tab || String(sender.tab.id) !== String(state.tabID)) return false;
        if (request.property !== "doc_data") return false;
        onDocData(request);
        return false;
    });

    init();
})();