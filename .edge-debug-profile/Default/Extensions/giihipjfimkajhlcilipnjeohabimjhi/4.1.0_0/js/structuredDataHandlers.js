const Constants = {
  RDF_TYPE: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type'
}

const RenderHtml = (function () {
  const i18n = chrome.i18n.getMessage.bind(chrome);
  const speCharsRegex = /[!'()*&?#$:@=;+.\/]/;
  const state = {
    subjectTitle: i18n('Subject'),
    predicateTitle: i18n('Predicate'),
    baseURL: '',
  };
  const propertyLabelMap = {
    "http://www.w3.org/1999/02/22-rdf-syntax-ns#label": "Label",
    "http://www.w3.org/2000/01/rdf-schema#label": "Label",
    "https://schema.org/name": "Name",
    "http://www.w3.org/2004/02/skos/core#altLabel": "AltLabel",
    "http://www.w3.org/2004/02/skos/core#prefLabel": "PrefLabel",
  };

  const Module = {
    init: function (_baseURL, _blankNodeTypes, _userInterfaceType) {
      state.baseURL = _baseURL;
      state['blankNodeTypes'] = _blankNodeTypes || {};
      if (_userInterfaceType === null) {
        state.subjectTitle = i18n('Entity');
        state.predicateTitle = i18n('Attribute');
      }
    },
    getHtml: function (resData, initId, _baseURL) {
      // console.log({ resData, initId, _baseURL });
      let expanded = null;
      const idMap = {};

      if (initId === undefined)
        initId = 0;

      if (_baseURL)
        state.baseURL = _baseURL;

      if (resData != null &&
        resData.length !== undefined &&
        resData.length > 0) {
        let str = "";
        const blankNodes = {};
        for (let i = 0; i < resData.length; i++) {
          const subj = resData[i].s;
          let isBNode = false;

          if (Module.isValueBasedNode(subj)) {
            blankNodes[subj] = state.baseURL + "#nodeID" + subj.substring(9);
            isBNode = true;
          }
          else if (Module.isBlankNode(subj)) {
            blankNodes[subj] = state.baseURL + "#" + subj.substring(2);
            isBNode = true;
          }

          if (isBNode) {
            $.each(resData[i].props, (key, val) => {
              if (key === Constants.RDF_TYPE && val.length > 0) {
                const type_name = Module.makeTypeIndetifier(val[0]);
                let id = state.blankNodeTypes[type_name];

                if (id !== undefined)
                  id++;
                else
                  id = 0;

                blankNodes[subj] = Module.makeTypeIndetifier(val[0], id);
                state.blankNodeTypes[type_name] = id;
              }
            });
          }
        }

        for (let i = 0; i < resData.length; i++) {
          const subj = resData[i].s;
          idMap[resData[i].s] = initId + i + 1;

          if (Module.isBlankNode(subj)) {
            const s = blankNodes[subj];
            if (s)
              resData[i].s = s;
            else
              resData[i].s = state.baseURL + "#" + subj.substring(2);
          }
          else if (Module.isValueBasedNode(subj)) {
            const s = blankNodes[subj];
            if (s)
              resData[i].s = s;
            else
              resData[i].s = state.baseURL + "#nodeID" + subj.substring(9);
          }

          $.each(resData[i].props, (key, val) => {

            for (let j = 0; j < val.length; j++) {
              const obj = val[j];
              if (obj.iri) {
                if (Module.isBlankNode(obj.iri)) {
                  const s = blankNodes[obj.iri];
                  if (s)
                    resData[i].props[key][j].iri = s;
                  else
                    resData[i].props[key][j].iri = state.baseURL + "#" + obj.iri.substring(2);
                }
                else if (Module.isValueBasedNode(obj.iri)) {
                  const s = blankNodes[obj.iri];
                  if (s)
                    resData[i].props[key][j].iri = s;
                  else
                    resData[i].props[key][j].iri = state.baseURL + "#nodeID" + obj.iri.substring(9);
                }
              }
            }
          });
        }

        for (let i = 0; i < resData.length; i++) {
          const item = resData[i];
          const item_num = initId + item.n;
          str +=
          `<div class='tableData table'>
          <div class='major row'>
            <div class='col col-25'><a name='sc${item_num}'>${i18n('FactCollection')} #${item_num}</a></div>
            <div class='col col-75'></div>
          </div> 
          `;
          str += Module.buildLinkRowForEntity(item.s, idMap);

          let props = "";
          props += Module.getDataRow(item.props, idMap, true);
          props += Module.getDataRow(item.props, idMap, false);

          if (props.length > 0)
            str += `<div class='major row'> 
                      <div class='col col-25'>${state.predicateTitle}s</div>
                      <div class='col col-75'></div> 
                    </div>${props}`;

          str += `
              </div> 
              `;
        }

        const tbl_start = `
                  <div class="tableContainer">`;
        const tbl_end = `
                  </div>
                  `;
        if (str.length > 0)
          expanded = tbl_start + str + tbl_end;
      }
      return expanded;
    },
    getDataRow: function (props, idMap, isRdfType) {
      if (props === undefined)
        return "";

      let str = "";
      // console.log(JSON.stringify(props));
      $.each(props, function (key, val) {
        if ((isRdfType && key !== Constants.RDF_TYPE)
          || (!isRdfType && key === Constants.RDF_TYPE))
          return;

        const key_str = Module.getResolvedValueForUri(key, true);

        for (let i = 0; i < val.length; i++) {
          const obj = val[i];
          if (obj.iri) {
            
            const iri = obj.iri;
            const entity_id = idMap[iri];
            if (entity_id !== undefined && (Module.isBlankNode(iri) || Module.isValueBasedNode(iri))) {
              str += `<div class='row data_row'>
              <div class='col col-25'> ${key_str} </div>
              <div class='col col-75 major'>
                             <a target='_blank' href='#sc${entity_id}'><i>${i18n('SeeFactCollection')} #${entity_id}</i></a>
                           </div>
                        </div>`;
            }
            else {
              const sval = Module.getResolvedValueForUri(obj.iri, null, null, true);
              const col_class = key === Constants.RDF_TYPE ? "col rdfType" : "col";
              str += `<div class='row data_row'>
                          <div class="col-25 ${col_class}"> ${key_str} </div>
                          <div class="col-75 ${col_class}"> ${sval} </div>
                        </div>`;
            }
          }
          else {
            const v = obj.value;
            let sval;
            if (obj.type) {
                sval = Module.generateLinkOrHtml(v) + "(" + Module.generateLinkOrHtml(obj.type) + ")";
            }
            else if (obj.lang) {
              sval = '"' + Module.generateLinkOrHtml(v) + '"@' + obj.lang;
            }
            else {
              sval = Module.generateLinkOrHtml(v);
            }
            str += `<div class='row data_row'>
                        <div class='col col-25'> ${key_str} </div>
                        <div class='col col-75'> ${sval} </div>
                      </div>`;
          }
        }
      });
      return str;
    },
    makeTypeIndetifier: function (obj, id) {
      const sid = (id && id > 0) ? '_' + id : '';
      if (obj.iri && !Module.isValueBasedNode(obj.iri) && !Module.isBlankNode(obj.iri)) {
        const value = obj.iri;
          const u = new URL(value);
          if (u.hash) {
            const hash = u.hash.endsWith('/') ? u.hash.substring(0, u.hash.length - 1) : u.hash;
            return state.baseURL + hash + sid;
          } else {
            const lst = u.pathname.split('/');
            let data = lst.length > 0 ? lst[lst.length - 1] : "";
            if (!data)
              data = "b";

            return state.baseURL + "#" + data + sid;
          }
      } else
        return null;
    },
    buildLinkRowForEntity: function (value, idMap) {
      let uri = String(value);
      if (uri.match(/^http(s)?:\/\//))
        uri = (new URL(uri)).href;

      let anc = "";
      if (state.baseURL && Module.isURIPrefixOfDocument(uri)) {
        const hashPos = uri.lastIndexOf("#");
        if (hashPos != -1 && hashPos != uri.length - 1) {
          anc = '<a name="' + uri.substr(hashPos + 1) + '"></a>';
        }
      }
      const sval = Module.getResolvedValueForUri(uri, null, 'ent', true);
      return `<div class='row major data_row'>
                     <div class='col col-25'> ${anc} ${state.subjectTitle} </div>
                     <div class='col col-75'> <span class="test">${sval}</span> </div>
                   </div>`;
    },
    getResolvedValueForUri: function (uri, is_key, myid, isExtendedURI) {
      var v = Module.checkSubstitution(uri, myid);

      if (v.rc == true) {
        return v.val;
      }
      else {
        var sid = myid ? ` ${myid} ` : '';
        return Module.generateLinkOrHtml(uri, is_key, sid, isExtendedURI);
      }
    },
    // Every value comes from the visited page's markup: attribute values and link text are entity-encoded, and only
    // http(s), mailto and data:image URLs become clickable (2026-11-03).
    generateLinkOrHtml: function (val, is_key, sid, isExtendedURI) {
      var s_val = String(val);
      var enc = Helpers.encodeHtmlEntities;
      var shown = function (v) { return enc(Helpers.customDecodeURI(v)); };

      if (s_val.match(/^http(s)?:\/\//)) {
        try { s_val = (new URL(s_val)).href; } catch (e) { return enc(s_val); }
        if (s_val.match(/\.(jpg|png|gif|svg|webp)($|[?#])/)) {
          return `<a ${sid} target='_blank' href="${enc(s_val)}" title="${enc(s_val)}"><img src="${enc(s_val)}" /></a>`;
        }
        return `<a ${sid} target='_blank' href="${enc(s_val)}"> ${shown(s_val)} </a>`;
      }
      else if (s_val.match(/^data:image\/(png|gif|jpg|webp)/)) {
        return `<a ${sid} target='_blank' href="${enc(s_val)}" title="${enc(s_val)}"><img src="${enc(s_val)}" /></a>`;
      }
      else if (s_val.match(/^mailto:/)) {
        return `<a ${sid} target='_blank' href="${enc(s_val)}"> ${shown(s_val)} </a>`;
      }
      else if (isExtendedURI) {
        return `<span ${sid}>${shown(s_val)}</span>`;   // an IRI of another scheme: shown, not linked
      }
      return enc(s_val);
    },
    createPrefixedLink: function (val, pref, sid) {
      let s_val = String(val);
      const enc = Helpers.encodeHtmlEntities;

      if (s_val.match(/^http(s)?:\/\//)) {
        try { s_val = (new URL(s_val)).href; } catch (e) { return enc(s_val); }
      }

      let data = s_val.substring(pref.link.length);
      if (data.endsWith("/"))
        data = data.substring(0, data.length - 1);

      if (data.indexOf("/") !== -1 || speCharsRegex.test(data))
        return `<a ${sid} target='_blank' href="${enc(s_val)}" title="${enc(s_val)}"> ${enc(Helpers.customDecodeURI(s_val))} </a>`;
      else
        return `<a ${sid} target='_blank' href="${enc(s_val)}" title="${enc(s_val)}"> ${enc(pref.ns)}:${enc(Helpers.customDecodeURI(data))}</a>`;
    },
    isBlankNode: function (str) {
      return str.startsWith("_:");
    },
    isValueBasedNode: function (str) {
      return (str.startsWith("nodeID://") || str.startsWith("nodeid://"));
    },
    isURIPrefixOfDocument: function (uri) {
      if (state.baseURL[state.baseURL.length - 1] === "#")
        return uri.startsWith(state.baseURL);
      else
        return uri.startsWith(state.baseURL + '#');
    },
    checkSubstitution: function (uri, myid) {
      if (uri.startsWith(state.baseURL)) {
        const s = uri.substr(state.baseURL.length);
        if (s[0] === "#") {
          const v = '<a ' + (myid ? myid : '') + ' target="_blank" href="' + Helpers.encodeHtmlEntities(uri) + '" title="' + Helpers.encodeHtmlEntities(uri) + '">' + Helpers.encodeHtmlEntities(Helpers.customDecodeURI(s)) + '</a>';
          return { rc: true, val: v };
        }
        else
          return { rc: false };
      }
      else {
        const anc_name = propertyLabelMap[uri];
        // console.log(uri, anc_name);
        if (anc_name) {
          const v = `<a target="_blank" href="${uri}" title="${uri}"> ${Helpers.customDecodeURI(anc_name)}</a>`;
          return { rc: true, val: v };
        }
        else
          return { rc: false };
      }
    },
  }

  return {
    init: Module.init,
    getHtml: Module.getHtml,
  };
})();

const RenderTtl = (function () {
  const state = {
    currUri: '',
  };
  const rgx = {
    ignore: /["\\\t\n\r\b\f\u0000-\u0019\ud800-\udbff]/,
    ignoreAll: /["\\\t\n\r\b\f\u0000-\u0019]|[\ud800-\udbff][\udc00-\udfff]/g,
    ignoreAndReplace: {
      '\\': '\\\\', '"': '\\"', '\t': '\\t',
      '\n': '\\n', '\r': '\\r', '\b': '\\b', '\f': '\\f'
    },
    ignore3: /["\ud800-\udbff]/,
    ignoreAll3: /[\ud800-\udbff][\udc00-\udfff]/g,
    testIgnore: /[!'()*&?#$:@=;+.\/]/,
  };

  const Module = {
    init: function (_currUri, _resolveQuery, _blankNodeTypes, _ignoreDocPre, _injectBase) {
      state.currUri = _currUri;
      state.injectBase = _injectBase || true;
      state.ignoreDocPre = _ignoreDocPre;
      state.currUriWithHash = _currUri + '#';
      state.resolveQuery = _resolveQuery;
      state.prefixes = {};
      // state.isPrefInUse = true;
      state.blankNodeTypes = _blankNodeTypes || {};
    },
    getTtl: function (n_data) {
      if (n_data != null &&
        n_data.length !== undefined &&
        n_data.length > 0) {
        let str = "";
        const triples = [];
        state.blankNodes = {};
        for (let i = 0; i < n_data.length; i++) {
          const subj = n_data[i].s;
          let isBNode = false;

          if (Module.isValueBasedNode(subj)) {
            state.blankNodes[subj] = this.VBNode2BNode(subj);
            isBNode = true;
          }
          else if (Module.isBlankNode(subj)) {
            state.blankNodes[subj] = this.fromStart(subj.substring(2));
            isBNode = true;
          }

          if (isBNode) {
            $.each(n_data[i].props, (key, val) => {
              if (key === Constants.RDF_TYPE && val.length > 0) {
                var type_name = this.makeTypeIndetifier(val[0]);
                var id = state.blankNodeTypes[type_name];

                if (id !== undefined)
                  id++;
                else
                  id = 0;

                state.blankNodes[subj] = this.makeTypeIndetifier(val[0], id);
                state.blankNodeTypes[type_name] = id;
              }
            });
          }
        }

        for (let i = 0; i < n_data.length; i++) {
          const item = n_data[i];
          const subj = Module.idFormatter(item.s);
          let props = [];
          props = props.concat(this.propertyFormatter(item.props, true));
          props = props.concat(this.propertyFormatter(item.props, false));

          for (var j = 0; j < props.length; j++) {
            str += subj + " " + props[j] + " .\n";
            triples.push(subj + " " + props[j] + " .");
          }
        }
      }

      if (state.resolveQuery) {
        let pref = "";
        if (state.injectBase)
          pref += "base <" + state.currUri + "> \n";

        pref += "prefix : <#> \n";

        $.each(state.prefixes, function (key, val) {
          pref += "prefix " + key + ": <" + val + "> \n";
        });

        return { pref, ttl: str, triples, prefixes: state.prefixes };

      }
      else {
        let pref = "";

        if (state.injectBase)
          pref += "@base <" + state.currUri + "> .\n";

        if (!state.ignoreDocPre)
          pref += "@prefix : <#> .\n";

        $.each(state.prefixes, function (key, val) {
          pref += "@prefix " + key + ": <" + val + "> .\n";
        });

        return pref + "\n" + str;
      }
    },
    propertyFormatter: function (props, only_rdf_type) {
      if (props === undefined)
        return "";

      const ret = [];
      $.each(props, (key, val) => {
        if ((only_rdf_type && key !== Constants.RDF_TYPE)
          || (!only_rdf_type && key === Constants.RDF_TYPE))
          return;

        var pred_str = Module.idFormatter(key);

        for (var i = 0; i < val.length; i++) {
          ret.push(pred_str + " " + Module.objectFormatter(val[i]));
        }
      });
      return ret;
    },
    makeTypeIndetifier: function (obj, id) {
      var sid = (id && id > 0) ? '_' + id : '';
      if (obj.iri && !Module.isValueBasedNode(obj.iri) && !Module.isBlankNode(obj.iri)) {
        var value = obj.iri;
          var u = new URL(value);
          if (u.hash) {
            var hash = u.hash.endsWith('/') ? u.hash.substring(1, u.hash.length - 1) : u.hash.substring(1);
            return this.fromStart(hash + sid);
          } else {
            var lst = u.pathname.split('/');
            var data = lst.length > 0 ? lst[lst.length - 1] : "";
            if (!data)
              data = "b";

            return this.fromStart(data + sid);
          }
        // }
      } else
        return null;
    },
    objectFormatter: function (obj) {
      let obj_str = "";
      if (obj.iri) {
        obj_str = this.idFormatter(obj.iri);
      }
      else {
        const v = obj.value;
        if (obj.type) {
            obj_str = this.getObjVal(v) + "^^<" + obj.type + ">";
        }
        else if (obj.lang) {
          obj_str = this.getObjVal(v) + '@' + obj.lang;
        }
        else {
          obj_str = this.getObjVal(v);
        }
      }
      return obj_str;
    },
    idFormatter: function (value) {
      if (Module.isValueBasedNode(value)) {
        let s = state.blankNodes[value];
        if (!s)
          s = this.VBNode2BNode(value);
        return state.ignoreDocPre ? "<" + state.currUriWithHash + s + ">"
          : ":" + s;
      }
      else if (Module.isBlankNode(value)) {
        let s = state.blankNodes[value];
        if (!s)
          s = this.fromStart(value.substring(2));
        return state.ignoreDocPre ? "<" + state.currUriWithHash + s + ">"
          : ":" + s;
      }
      else {
        value = String(value);
        if (value.match(/^http(s)?:\/\//)) {
          var url = new URL(value);
          value = url.href;
        }

          if (!state.ignoreDocPre && value.startsWith(state.currUriWithHash)) {
            const id = this.fromStart(value.substring(state.currUriWithHash.length));
            return ":" + Helpers.fixedEncodeURIComponent(decodeURIComponent(id));
          }
          else
            return "<" + this.fromStart(value) + ">";
      }
    },
    getObjVal: function (val) {
      let qv = '"';
      val = String(val);
      if (val.indexOf("\n") != -1 || val.indexOf("\r") != -1) {
        qv = '"""'
        val = this.fromStart3((val));
        val = val.replace(/\\/g, '\\\\').replace(/\"/g, "\\\"");
      } else {
        val = this.fromStart(val);
      }
      return qv + val + qv;
    },
    createPrefixedLink: function (val, pref) {
      val = String(val);
      if (val.match(/^http(s)?:\/\//)) {
        const url = new URL(val);
        val = url.href;
      }

      let data = val.substring(pref.link.length);

      if (data.endsWith("/"))
        data = data.substring(0, data.length - 1);

      if (data.indexOf("/") !== -1 || this.testIgnore.test(data))
        return "<" + this.fromStart(val) + ">";
      else
        return pref.ns + ":" + Helpers.fixedEncodeURIComponent(this.fromStart(decodeURIComponent(data)));
    },
    fromStart: function (value) {
      if (rgx.ignore.test(value)) {
        value = value.replace(rgx.ignoreAll, function (character) {
          if (rgx.ignoreAndReplace[character] !== undefined) {
            return rgx.ignoreAndReplace[character];
          } else {
            return character.replace(/./gu, function (char) {
              return "\\u" + char.codePointAt(0).toString(16).padStart(4, "0");
            });
          }
        });
      }
      return value;
    },
    fromStart3: function (value) {
      if (rgx.ignore3.test(value)) {
        value = value.replace(rgx.ignoreAll3, function (character) {
          return character.replace(/./gu, function (char) {
            return "\\u" + char.codePointAt(0).toString(16).padStart(4, "0");
          });
        });
      }
      return value;
    },    
    isBlankNode: function (str) {
      return str.startsWith("_:");
    },
    isValueBasedNode: function (str) {
      return (str.startsWith("nodeID://") || str.startsWith("nodeid://"));
    },
    VBNode2BNode: function (str) {
      return "nodeID" + this.fromStart(str.substr(9));
    }
  }

  return {
    init: Module.init,
    getTtl: Module.getTtl
  };
})();

class NanoParser {
  constructor(initId) {
    this.initId = 0;
    if (initId !== undefined)
      this.initId = initId;
    this.tokenCount = 0;
    this.unwantedData = false;
  }


  async process(strData) {
    const result = [];

    for (let i = 0; i < strData.length; i++) {
      const processdText = await this._processTextData(strData[i]);
      if (processdText)
        result.push(processdText);
    }
    return result;
  }


  _quoteFix(str) {
    var j = 0;
    var quote = 0;
    var out = [];

    while (j < str.length) {
      var ch = str[j++];
      if (quote == 0) {
        out.push(ch);
        if (ch === '"')
          quote++;
      }
      else {  // in quote
        if (ch === '"') {
          quote--;
          out.push(ch);
        } else if (ch !== '\n' && ch !== '\r') {
          out.push(ch);
        }
      }
    }

    return out.join('');
  }


  async _processTextData(strData) {
    var self = this;
    var _output = '';

    strData = this._quoteFix(strData);

    return new Promise(function (resolve, reject) {
      try {
        var lexer = new N3.Lexer({ lineMode: false });
        var ttl_data = strData;
        var tok0;
        var tok1;

        lexer.tokenize(ttl_data, function (error, token) {
          if (token) {
            if (self.tokenCount == 0) {
              tok0 = token;
            } else if (self.tokenCount == 1) {
              tok1 = token;
            }
          }

          if (token && self.tokenCount == 0 &&
            !(token.type === "IRI"
              || token.type === "abbreviation"
              || token.type === "prefixed"
              || token.type === "prefix"
              || token.type === "PREFIX"
              || token.type[0] === "@"
              || token.type === "["
            )) {
            self.unwantedData = true;
          }
          if (token && self.tokenCount == 1 &&
            !(token.type === "IRI"
              || token.type === "abbreviation"
              || token.type === "prefixed"
              || token.type === "prefix"
              || token.type === "PREFIX"
              || token.type === ","
              || token.type === ";"
              || token.type === "]"
            )) {
            self.unwantedData = true;
          }

          if (token && self.tokenCount == 1) {
            if ((tok0.type === "prefixed"
              || tok0.type === "IRI"
              || tok0.type === "abbreviation"
            )
              &&
              (tok1.type === ","
                || tok1.type === ";"
                || tok1.type === "]"
                || tok1.type === "PREFIX"
                || tok1.type === "prefix"
              )) {
              self.unwantedData = true;
            }
          }

          if (self.tokenCount == 2 && !self.unwantedData) {
            _output = strData;
          }

          if (token && !error && !self.unwantedData)
            self.tokenCount++;

          if (error || (token && token.type === "eof")) {
            self.tokenCount = 0;
            self.unwantedData = false;
            resolve(_output);
          }
        });

      } catch (ex) {
        resolve('');
      }
    });
  }

}

class TtlHandler {
  constructor(initId, make_ttl, resolveQuery, blankNodeTypes) {
    this.baseURI = null;
    this.initId = 0;
    if (initId !== undefined)
      this.initId = initId;
    // this.ns_pref = null;
    // this.ns_pref_size = 0;
    this.skip_error = true;
    this.skipped_error = [];
    this._pattern = /([0-9]*).$/gm;
    this._make_ttl = false;
    if (make_ttl)
      this._make_ttl = make_ttl;
    this.resolveQuery = resolveQuery;
    this.blankNodeTypes = blankNodeTypes || {};
    // this.ignoreDocPre = ignoreDocPre;
  }

  async process(strData, docURL) {
    this.baseURI = docURL;
    var output = this._make_ttl ? [] : '';
    // console.log('[TtlHandler] process');
    for (var i = 0; i < strData.length; i++) {
      var data = await this._processTextData(strData[i], docURL);
      if (this._make_ttl)
        output.push(data);
      else
        output += data;
    }
    return { data: output, errors: this.skipped_error };
  }

  async _processTextData(strData, docURL) {
    this.baseURI = docURL;
    const self = this;
    const userInterfaceType = null;
    // console.log('[TtlHandler] _processTextData');

    return new Promise(function (resolve, reject) {
      try {
        const store = new RDFGraphBuilder();
        const processr = new N3.Parser({ baseIRI: self.baseURI, format: 'text/n3' });
        let ttl_data = strData;

        // if (self.ns_pref !== null)
        //   ttl_data = self.ns_pref + ttl_data;
          processr.parse(ttl_data,
          function (error, tr, prefixes) {
            // console.log(error);
            if (error) {
              error = "" + error;
              error = Helpers.encodeHtmlEntities(error);
              // console.log('[TtlHandler] _processTextData', self.ns_pref_size);
              // if (self.ns_pref_size > 0) {
              //   try {
              //     var m = self._pattern.exec(error);
              //     if (m !== null)
              //       error = error.substr(0, m.index) + (processInt(m[1]) - self.ns_pref_size - 1);
              //   } catch (e) { }
              // }

              if (self.skip_error) {
                self.skipped_error.push(error);

                resolve('');
              }
              else {
                self.error = error;
                reject(self.error);
              }

            }
            else if (tr) {
              store.addTrivish(tr.subject,
                tr.predicate,
                tr.object);
            }
            else {

              var triples = store.output;
              var output;

              if (self._make_ttl) {
                RenderTtl.init(docURL, self.resolveQuery, self.blankNodeTypes, self.ignoreDocPre);
                const data = RenderTtl.getTtl(triples);
                output = data == null ? '' : data;
              }
              else {
                RenderHtml.init(docURL, self.blankNodeTypes, userInterfaceType);
                // console.log(JSON.stringify(triples));
                const html_str = RenderHtml.getHtml(triples, self.initId, this._base);
                output = html_str == null ? '' : html_str;
              }

              if (triples !== null && triples.length !== undefined)
                self.initId += triples.length;

              resolve(output);
            }
          });
      } catch (ex) {
        if (self.skip_error) {
          self.skipped_error.push(Helpers.encodeHtmlEntities("" + ex.toString()));
          resolve('');
        }
        else
          reject(ex.toString());
      }
    });
  }

}

class QuadHandler {
  constructor(initId, make_ttl, resolveQuery, blankNodeTypes, ignoreDocPre) {
    this.baseURI = null;
    this.initId = 0;
    if (initId !== undefined)
      this.initId = initId;
    this.skip_error = true;
    this.skipped_error = [];
    this._pattern = /([0-9]*).$/gm;
    this._make_ttl = false;
    if (make_ttl)
      this._make_ttl = make_ttl;
    this.resolveQuery = resolveQuery;
    this.blankNodeTypes = blankNodeTypes || {};
    this.ignoreDocPre = ignoreDocPre;
  }

  async process(strData, docURL) {
    this.baseURI = docURL;
    let output = this._make_ttl ? [] : '';

    for (let i = 0; i < strData.length; i++) {
      const data = await this._processTextData(strData[i], docURL);
      if (this._make_ttl)
        output = output.concat(data);
      else
        output += data;
    }
    return { data: output, errors: this.skipped_error };
  }

  async _processTextData(strData, docURL) {
    this.baseURI = docURL;
    const self = this;
    const userInterfaceType = null;
    // console.log(strData);
    return new Promise(function (resolve, reject) {
      try {
        const stores = {};
        const processr = new N3.Parser({ baseIRI: self.baseURI, format: 'N-Quads' });

        processr.parse(strData,
          function (error, tr, prefixes) {
            if (error) {
              error = "" + error;
              error = Helpers.encodeHtmlEntities(error);

              if (self.skip_error) {
                self.skipped_error.push(error);

                resolve('');
              }
              else {
                self.error = error;
                reject(self.error);
              }

            }
            else if (tr) {
              let id = tr.graph.id;
              if (!id)
                id = '#def#';

                let s = stores[id];
              if (!s) {
                s = new RDFGraphBuilder();
                stores[id] = s;
              }

              s.addTrivish(tr.subject,
                tr.predicate,
                tr.object);
            } else {
              let output = (self._make_ttl) ? [] : '';
              for (var id in stores) {
                const store = stores[id];
                const triples = store.output;

                if (self._make_ttl) {
                  RenderTtl.init(docURL, self.resolveQuery, self.blankNodeTypes, self.ignoreDocPre)
                  const ttlData = RenderTtl.getTtl(triples);
                  if (ttlData)
                    output.push(ttlData);
                }
                else {
                  RenderHtml.init(docURL, self.blankNodeTypes, userInterfaceType);
                  
                const html = RenderHtml.getHtml(triples, self.initId, this._base);
                  if (html)
                    output += html;
                }

                if (triples !== null && triples.length !== undefined)
                  self.initId += triples.length;
              }

              resolve(output);
            }
          });
      } catch (ex) {
        if (self.skip_error) {
          self.skipped_error.push(Helpers.encodeHtmlEntities("" + ex.toString()));
          resolve('');
        }
        else
          reject(ex.toString());
      }
    });
  }

}

class jsonLdHandler {
  constructor(make_ttl) {
    this.initId = 0;
    this.skip_error = true;
    this.skipped_error = [];
    this._make_ttl = false;
    if (make_ttl)
      this._make_ttl = make_ttl;
  }

  fix_json(v) {
    const ret = [];
    let inStr = false;
    for (let i = 0; i < v.length; i++) {
      var ch = v[i];
      if (inStr) {
        switch (ch) {
          case '"': inStr = false; break;
          case '\n': ch = '\\n'; break;
          case '\t': ch = '    '; break;
          case '\r': ch = '\\r'; break;
          case '\f': ch = '\\f'; break;
          case '\b': ch = '\\b'; break;
        }
        if (ch === '"')
          inStr = false;

      } else {
        if (ch === '"')
          inStr = true;
      }
      ret.push(ch);
    }
    return ret.join('');
  }

  decodeURLs(data) {
    if (Array.isArray(data)) {
      return data.map(item => this.decodeURLs(item));
    } else if (typeof data === "object" && data !== null) {
      const decodedObject = {};
      for (const key in data) {
        decodedObject[key] = this.decodeURLs(data[key]);
      }
      return decodedObject;
    } else if (typeof data === "string" && data.startsWith("http")) {
      try { return decodeURIComponent(data); } catch (e) { return data; }   // "https://a/100%" is not an escape sequence
    } else {
      return data;
    }
  }

  async process(strData, docURL, blankNodeTypes) {
    var output = this._make_ttl ? [] : '';

    for (var i = 0; i < strData.length; i++) {
      try {
        var json_str = strData[i].trim();
        var jsonld_data = null;
        try {
          jsonld_data = JSON.parse(json_str);
        } catch (ex) {
          json_str = this.fix_json(json_str);
          jsonld_data = JSON.parse(json_str);
        }

        if (jsonld_data != null) {
          try {
            var txt = JSON.stringify(jsonld_data, null, 2);
            if (txt)
              strData[i] = txt;
          } catch (e) { }

          var _base = docURL;

          if (jsonld_data["@context"] && jsonld_data["@context"]["@base"])
            _base = jsonld_data["@context"]["@base"];
          else if (jsonld_data["@base"])
            _base = jsonld_data["@base"];
            // console.log(JSON.stringify(jsonld_data));
          var expanded = await jsonld.expand(jsonld_data, { base: _base });
          // console.log(JSON.stringify(expanded));
          const decodedData = this.decodeURLs(expanded);
          var nquads = await jsonld.toRDF(decodedData, { base: _base, format: 'application/n-quads', includeRelativeUrls: true });
          // console.log(JSON.stringify(nquads));
          var handler = new QuadHandler(this.initId, this._make_ttl, false, blankNodeTypes);
          handler.skip_error = false;
          var ret = await handler.process([nquads], _base);
          if (ret.errors.length > 0) {
            this.skipped_error = this.skipped_error.concat(ret.errors);
          } else {
            if (this._make_ttl) {
              output = output.concat(ret.data);
            } else {
              output += ret.data;
              output += "\n\n";
            }

            this.initId = handler.initId;
          }
        }
      } catch (ex) {
        if (strData[i].replace(/\s/g, '').length > 1) {
          if (this.skip_error)
            this.skipped_error.push(Helpers.encodeHtmlEntities("" + ex.toString()));
          else
            throw ex;
        }
      }
    }
    return { data: output, errors: this.skipped_error };
  }
}

class rdfaHandler {
  constructor() {
  }

  async process(data, docURL, blankNodeTypes) {
    const userInterfaceType = null;
    RenderHtml.init(docURL, blankNodeTypes, userInterfaceType);
    // console.log(JSON.stringify(data));
                var str = RenderHtml.getHtml(data);
    return { data: str, errors: [] };
  }
}

class RDFGraphBuilder {
  constructor(options) {
    this.RDF_PREFIX = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#';
    this.RDF_TYPE = this.RDF_PREFIX + 'type';
    this.xsdString = 'http://www.w3.org/2001/XMLSchema#string',
      this.output = [];
  }

  _IriOrBlank(entity) {
    if (entity.termType !== 'NamedNode')
      return 'id' in entity ? entity.id : '_:' + entity.value;
    return entity.value;
  }

  addTrivish(n_subj, n_pred, n_obj) {
    var s = null;
    var o = null;
    var subj = this._IriOrBlank(n_subj);
    var pred = this._IriOrBlank(n_pred);
    var obj = (n_obj.termType === "Literal") ? n_obj.value : this._IriOrBlank(n_obj);

    for (var i = 0; i < this.output.length; i++)
      if (this.output[i].s === subj) {
        s = this.output[i];
        break;
      }

    if (s == null) {
      s = { s: subj, n: this.output.length + 1 };
      this.output.push(s);
    }

    if (s.props === undefined)
      s.props = new Object();
    if (s.props_obj === undefined)
      s.props_obj = new Object();

    var p = s.props[pred];
    var p_obj = s.props_obj[pred];
    if (p === undefined) {
      s.props[pred] = [];
      s.props_obj[pred] = {};
    }

    p = s.props[pred];
    p_obj = s.props_obj[pred];

    if (!p_obj[obj]) {
      p_obj[obj] = 1;

      if (n_obj.termType === "Literal") {
        p.push({
          value: n_obj.value,
          type: (n_obj.datatypeString !== this.xsdString) ? n_obj.datatypeString : "",
          lang: n_obj.language
        });
      } else {
        p.push({ iri: obj });
      }
    }
  }
}



