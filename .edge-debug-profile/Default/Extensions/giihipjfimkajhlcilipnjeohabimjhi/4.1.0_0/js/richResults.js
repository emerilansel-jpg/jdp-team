/**
 * Rich results checks for JSON-LD items: each item is compared with the required and recommended properties of
 * Google's documented rich result for its type. The outcome is "required properties present", not a promise of a
 * rich result: whether Google shows one also depends on the site, the content and Google's current feature set.
 * "a|b" means any of the listed properties satisfies the check and "parent?child" means the child is checked
 * inside every parent entry. "parent[Type]?child" checks only the entries of that @type, "[=Type]" also the entries
 * without a @type (the property's default type), "[not-last]" every entry but the last one. Every supplied entry of a
 * nested collection must be an object: a string, a number, an empty object or an unresolved @id reference is reported
 * as an invalid entry with its position. A dotted path ("suggestedAnswer.text") validates every collection it
 * traverses and needs the final property, with a real value (not null, not blank, not an empty object or list), in
 * EVERY entry of it; a segment marked "~" ("item~.name") may legitimately be a plain value, in which case that
 * alternative is simply not in use, any other plain value where an object is wanted is an invalid entry. "a|b":
 * either satisfies the line, but a supplied alternative whose collections are malformed makes the line fail (a bad
 * suggestedAnswer is not excused by a good acceptedAnswer). "a>b": a takes precedence and b is ignored when a is
 * satisfied, as Google documents for Offer.price over priceSpecification.price. "spec @when prop=VALUE" and
 * "spec @unless prop=VALUE" apply a line only when the item's property has (or lacks) that value ("@when prop" = is
 * present); "spec @supplied" applies a line only to the entries that supply the path's first property (an optional
 * branch whose every supplied entry must then be complete: "mainEntity?suggestedAnswer.text @supplied"); a line
 * that does not apply is skipped.
 *
 * Every rule carries the page of Google's Search Central documentation it was read from (all under
 * https://developers.google.com/search/docs/appearance/structured-data/) and the date it was last checked.
 * Types Google no longer shows are listed in DEPRECATED with the announcement.
 */
var RichResults = (function () {

  var i18n = chrome.i18n.getMessage.bind(chrome);

  var CHECKED = '2026-11-03';
  var RULES = {
    // article: no required properties; Google lists author, author.name, author.url, dateModified, datePublished, headline, image as recommended
    Article: { ref: 'article', required: [], recommended: ['headline', 'image', 'datePublished', 'dateModified', 'author', 'author?name', 'author?url'] },
    // product (product snippets): name + one of review, aggregateRating, offers. An Offer needs price or priceSpecification.price (priceCurrency
    // is recommended for snippets, required only for merchant listings); an AggregateOffer needs lowPrice and priceCurrency. image is required only for merchant listings
    Product: { ref: 'product-snippet', required: ['name', 'offers|review|aggregateRating', 'offers[=Offer]?price>priceSpecification.price', 'offers[AggregateOffer]?lowPrice', 'offers[AggregateOffer]?priceCurrency'], recommended: ['image', 'description', 'brand', 'sku', 'gtin|gtin8|gtin12|gtin13|gtin14|isbn|mpn', 'offers[=Offer]?priceCurrency>priceSpecification.priceCurrency', 'offers[=Offer]?availability', 'offers[=Offer]?priceValidUntil', 'offers[=Offer]?url', 'offers[=Offer]?itemCondition', 'offers[AggregateOffer]?highPrice', 'offers[AggregateOffer]?offerCount', 'aggregateRating', 'review'] },
    // qapage: Question needs answerCount, name and acceptedAnswer or suggestedAnswer; every supplied Answer of either branch needs text
    QAPage: { ref: 'qapage', required: ['mainEntity', 'mainEntity?name', 'mainEntity?answerCount', 'mainEntity?acceptedAnswer|suggestedAnswer', 'mainEntity?acceptedAnswer.text @supplied', 'mainEntity?suggestedAnswer.text @supplied'], recommended: ['mainEntity?text', 'mainEntity?author', 'mainEntity?dateCreated', 'mainEntity?acceptedAnswer.upvoteCount @supplied', 'mainEntity?suggestedAnswer.upvoteCount @supplied'] },
    // breadcrumb: every ListItem needs position and a name (its own, or the name of an item given as a Thing; an item URL is no name); item on every entry but the last
    BreadcrumbList: { ref: 'breadcrumb', required: ['itemListElement', 'itemListElement?position', 'itemListElement?name|item~.name', 'itemListElement[not-last]?item'], recommended: [] },
    // organization: no required properties
    Organization: { ref: 'organization', required: [], recommended: ['name', 'url', 'logo', 'alternateName', 'sameAs', 'contactPoint', 'address', 'description', 'telephone', 'email'] },
    // local-business: address and name required; the PostalAddress fields are listed with the address
    LocalBusiness: { ref: 'local-business', required: ['name', 'address'], recommended: ['address?streetAddress', 'address?addressLocality', 'address?postalCode', 'address?addressCountry', 'address?addressRegion', 'telephone', 'openingHoursSpecification', 'geo', 'url', 'priceRange', 'image', 'aggregateRating', 'review'] },
    // recipe: image and name required
    Recipe: { ref: 'recipe', required: ['name', 'image'], recommended: ['author', 'datePublished', 'description', 'prepTime', 'cookTime', 'totalTime', 'recipeYield', 'recipeIngredient', 'recipeInstructions', 'aggregateRating', 'nutrition', 'keywords', 'recipeCategory', 'recipeCuisine', 'video'] },
    // event: location, name, startDate required; a Place location needs an address, a VirtualLocation a url
    Event: { ref: 'event', required: ['name', 'startDate', 'location', 'location?address|url'], recommended: ['endDate', 'description', 'image', 'offers', 'performer', 'organizer', 'eventStatus', 'eventAttendanceMode', 'location?name'] },
    // video: name, thumbnailUrl, uploadDate required
    VideoObject: { ref: 'video', required: ['name', 'thumbnailUrl', 'uploadDate'], recommended: ['description', 'duration', 'contentUrl|embedUrl', 'expires', 'interactionStatistic', 'hasPart'] },
    // job-posting: datePosted, description, hiringOrganization, title and jobLocation required. A remote job declares jobLocationType TELECOMMUTE and then needs
    // applicantLocationRequirements (fully remote) or jobLocation (remote or at a site); without that declaration a job needs its jobLocation
    JobPosting: { ref: 'job-posting', required: ['title', 'description', 'datePosted', 'hiringOrganization', 'jobLocation @unless jobLocationType=TELECOMMUTE', 'applicantLocationRequirements|jobLocation @when jobLocationType=TELECOMMUTE'], recommended: ['validThrough', 'baseSalary', 'employmentType', 'identifier', 'jobLocationType', 'directApply'] },
    // review-snippet: author, itemReviewed (with name), reviewRating (with ratingValue) required
    Review: { ref: 'review-snippet', required: ['itemReviewed', 'itemReviewed?name', 'reviewRating', 'reviewRating?ratingValue', 'author'], recommended: ['name', 'datePublished', 'reviewBody', 'publisher'] },
    // site-name: name and url required; the sitelinks search box (potentialAction) was retired in November 2024
    WebSite: { ref: 'site-name', required: ['name', 'url'], recommended: ['alternateName'] },
    // software-app: name, offers.price and one of aggregateRating or review required
    SoftwareApplication: { ref: 'software-app', required: ['name', 'aggregateRating|review', 'offers', 'offers?price'], recommended: ['applicationCategory', 'operatingSystem'] },
    // course (course list): name, description, provider required
    Course: { ref: 'course', required: ['name', 'description', 'provider', 'provider?name'], recommended: ['offers', 'hasCourseInstance', 'url', 'image'] },
    // dataset: description and name required
    Dataset: { ref: 'dataset', required: ['name', 'description'], recommended: ['url', 'sameAs', 'creator', 'license', 'distribution', 'keywords', 'temporalCoverage', 'spatialCoverage', 'alternateName'] },
    // image-license-metadata: contentUrl and one of creator, creditText, copyrightNotice, license required
    ImageObject: { ref: 'image-license-metadata', required: ['contentUrl', 'creator|creditText|copyrightNotice|license'], recommended: ['acquireLicensePage', 'creator?name', 'license'] },
    // movie: image and name required
    Movie: { ref: 'movie', required: ['name', 'image'], recommended: ['dateCreated', 'director', 'review', 'aggregateRating'] },
    // book: author, name, workExample required
    Book: { ref: 'book', required: ['name', 'author', 'workExample'], recommended: ['url', 'sameAs', 'isbn'] }
  };

  // rich results Google no longer shows (the type is reported, its properties are not checked)
  var DEPRECATED = {
    HowTo: 'September 2023 (search/blog/2023/08/howto-faq-changes)',
    FAQPage: 'May 2026 (search/updates#may-2026: no longer shown since 7 May 2026; the documentation was removed in June 2026)'
  };

  var ALIASES = {
    NewsArticle: 'Article', BlogPosting: 'Article', TechArticle: 'Article', ScholarlyArticle: 'Article', Report: 'Article', LiveBlogPosting: 'Article',
    MobileApplication: 'SoftwareApplication', WebApplication: 'SoftwareApplication', VideoGame: 'SoftwareApplication',
    Clip: 'VideoObject',
    Restaurant: 'LocalBusiness', Store: 'LocalBusiness', Hotel: 'LocalBusiness', Dentist: 'LocalBusiness', Physician: 'LocalBusiness', LodgingBusiness: 'LocalBusiness',
    FoodEstablishment: 'LocalBusiness', CafeOrCoffeeShop: 'LocalBusiness', Bakery: 'LocalBusiness', BarOrPub: 'LocalBusiness', MedicalBusiness: 'LocalBusiness', MedicalClinic: 'LocalBusiness',
    AutoRepair: 'LocalBusiness', AutoDealer: 'LocalBusiness', HairSalon: 'LocalBusiness', BeautySalon: 'LocalBusiness', RealEstateAgent: 'LocalBusiness', LegalService: 'LocalBusiness',
    Attorney: 'LocalBusiness', Plumber: 'LocalBusiness', Electrician: 'LocalBusiness', HomeAndConstructionBusiness: 'LocalBusiness', HealthAndBeautyBusiness: 'LocalBusiness',
    ProfessionalService: 'LocalBusiness', FinancialService: 'LocalBusiness', TravelAgency: 'LocalBusiness', SportsActivityLocation: 'LocalBusiness', ExerciseGym: 'LocalBusiness',
    Corporation: 'Organization', NGO: 'Organization', EducationalOrganization: 'Organization', GovernmentOrganization: 'Organization', NewsMediaOrganization: 'Organization',
    OnlineStore: 'Organization', OnlineBusiness: 'Organization',
    MusicEvent: 'Event', BusinessEvent: 'Event', SportsEvent: 'Event', TheaterEvent: 'Event', EducationEvent: 'Event', Festival: 'Event', ComedyEvent: 'Event', DanceEvent: 'Event',
    ExhibitionEvent: 'Event', ScreeningEvent: 'Event', SocialEvent: 'Event', LiteraryEvent: 'Event', SaleEvent: 'Event', FoodEvent: 'Event', ChildrensEvent: 'Event', VisualArtsEvent: 'Event',
    ProductModel: 'Product', IndividualProduct: 'Product', Vehicle: 'Product', Car: 'Product'
  };

  var DATE_PROPS = { datePublished: 1, dateModified: 1, startDate: 1, endDate: 1, uploadDate: 1, datePosted: 1, validThrough: 1, dateCreated: 1, expires: 1 };
  var URL_PROPS = { image: 1, url: 1, logo: 1, thumbnailUrl: 1, contentUrl: 1, embedUrl: 1, sameAs: 1 };
  var NUMBER_PROPS = { price: 1, ratingValue: 1, reviewCount: 1, ratingCount: 1, position: 1, answerCount: 1 };
  var ISO_DATE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

  var escapeHTML = function (value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  var typeNames = function (node) {
    var t = node && node['@type'];
    if (!t) return [];
    return (Array.isArray(t) ? t : [t]).map(function (x) { return String(x).replace(/^.*[\/#:]/, ''); });
  };

  // Collects every node in a block (including @graph and nested nodes) so @id references can be resolved.
  var collectNodes = function (value, nodesById, depth) {
    if (depth > 12 || !value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach(function (v) { collectNodes(v, nodesById, depth + 1); });
      return;
    }
    if (value['@id'] && Object.keys(value).length > 1) nodesById[value['@id']] = value;
    for (var key in value) {
      if (key === '@graph' || key.charAt(0) !== '@') collectNodes(value[key], nodesById, depth + 1);
    }
  };

  var topLevelItems = function (data) {
    if (Array.isArray(data)) return data.reduce(function (acc, d) { return acc.concat(topLevelItems(d)); }, []);
    if (data && typeof data === 'object') {
      if (data['@graph']) return topLevelItems(data['@graph']);
      return [data];
    }
    return [];
  };

  var resolve = function (value, nodesById) {
    if (value && typeof value === 'object' && !Array.isArray(value) && value['@id'] && Object.keys(value).length === 1 && nodesById[value['@id']]) {
      return nodesById[value['@id']];
    }
    return value;
  };

  var isPresent = function (value) {
    if (value === undefined || value === null) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    if (typeof value === 'number' || typeof value === 'boolean') return true;
    if (Array.isArray(value)) return value.some(isPresent);
    if (typeof value === 'object') return Object.keys(value).length > 0;
    return false;
  };

  // Returns the values found at a dotted path, following arrays and @id references.
  var getValues = function (node, path, nodesById) {
    var parts = path.split('.');
    var current = [node];
    for (var i = 0; i < parts.length; i++) {
      var next = [];
      current.forEach(function (item) {
        item = resolve(item, nodesById);
        if (!item || typeof item !== 'object') return;
        var v = item[parts[i]];
        if (v === undefined) return;
        (Array.isArray(v) ? v : [v]).forEach(function (x) { next.push(resolve(x, nodesById)); });
      });
      current = next;
    }
    return current.filter(isPresent);
  };

  // Every supplied entry of a collection, in order, with its 1-based position and whether it is a usable object:
  // a string, a number, a boolean, null, an empty object or an @id reference that resolves to nothing is not.
  var entriesOf = function (node, path, nodesById) {
    var parts = path.split('.');
    var current = [node];
    for (var i = 0; i < parts.length - 1; i++) {
      var next = [];
      current.forEach(function (item) {
        item = resolve(item, nodesById);
        if (!item || typeof item !== 'object') return;
        var v = item[parts[i]];
        if (v === undefined) return;
        (Array.isArray(v) ? v : [v]).forEach(function (x) { next.push(x); });
      });
      current = next;
    }
    var out = [];
    current.forEach(function (item) {
      item = resolve(item, nodesById);
      if (!item || typeof item !== 'object') return;
      var v = item[parts[parts.length - 1]];
      if (v === undefined) return;
      (Array.isArray(v) ? v : [v]).forEach(function (raw, index) {
        var value = resolve(raw, nodesById);
        var valid = !!value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length > 0 &&
          !(Object.keys(value).length === 1 && value['@id']);   // an unresolved reference
        out.push({ value: value, position: index + 1, valid: valid });
      });
    });
    return out;
  };

  // "parent[Type,=Default,not-last]" -> { path, types, untyped, notLast }
  var parseParent = function (text) {
    var m = text.match(/^([^\[]+)\[([^\]]*)\]$/);
    var spec = { path: m ? m[1] : text, types: [], untyped: false, notLast: false };
    if (m) {
      m[2].split(',').forEach(function (mod) {
        mod = mod.trim();
        if (mod === 'not-last') spec.notLast = true;
        else if (mod.charAt(0) === '=') { spec.types.push(mod.slice(1)); spec.untyped = true; }
        else if (mod) spec.types.push(mod);
      });
    }
    return spec;
  };

  // One alternative path ("text", "suggestedAnswer.text", "item~.name") inside a node: 'absent' when its first
  // property is not supplied (a null or blank value is not supplied), or when a segment marked "~" holds only plain
  // values (an item given as a URL string has no item.name: that alternative is not in use); 'ok' when every
  // collection on the way holds only objects and every one of them has the final property with a real value; else
  // the list of what is wrong: shape problems (invalid entries by position: null, an empty object, an unresolved @id,
  // a plain value where an object is wanted, an empty value among the final ones) and missing final properties by
  // position. Shape problems make a supplied alternative veto the line; a merely missing final property does not.
  var isScalar = function (v) { return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'; };
  var evalPath = function (node, path, nodesById) {
    var parts = path.split('.').map(function (part) { return { name: part.replace(/~$/, ''), scalarOk: /~$/.test(part) }; });
    var nodes = [{ value: node, label: '' }];
    var problems = [];
    var shape = false;
    var notInUse = false;
    for (var i = 0; i < parts.length; i++) {
      var last = i === parts.length - 1;
      var next = [];
      var supplied = false;
      var here = parts.slice(0, i + 1).map(function (p) { return p.name; }).join('.');
      nodes.forEach(function (n) {
        var entries = entriesOf(n.value, parts[i].name, nodesById);
        var present = entries.filter(function (e) { return isPresent(e.value); });
        if (!present.length) {
          if (i > 0) problems.push({ missing: n.label });   // an entry on the way lacks the next property (or has it empty)
          return;
        }
        supplied = true;
        if (last) {
          // the final value: every supplied entry must be a real value (null, "", {} or [] among them is reported)
          if (present.length < entries.length) {
            shape = true;
            problems.push({ invalid: here, positions: entries.filter(function (e) { return !isPresent(e.value); }).map(function (e) { return e.position; }), total: entries.length, at: n.label });
          }
          return;
        }
        if (parts[i].scalarOk && entries.every(function (e) { return isScalar(e.value); })) { notInUse = true; return; }
        var invalid = entries.filter(function (e) { return !e.valid; });
        if (invalid.length) {
          shape = true;
          problems.push({ invalid: here, positions: invalid.map(function (e) { return e.position; }), total: entries.length, at: n.label });
        }
        entries.forEach(function (e) { if (e.valid) next.push({ value: e.value, label: (n.label ? n.label + ' ' : '') + here + '[' + e.position + ']' }); });
      });
      if (i === 0 && !supplied) return { status: 'absent' };
      if (i === 0 && notInUse && !problems.length) return { status: 'absent' };
      if (!last) nodes = next;
    }
    return problems.length ? { status: 'bad', shape: shape, problems: problems } : { status: 'ok' };
  };

  var describe = function (problems) {
    return problems.map(function (p) {
      if (p.invalid) return (p.at ? p.at + ': ' : '') + i18n('InvalidEntries', [p.positions.join(', '), String(p.total), p.invalid]);
      return i18n('MissingIn', [p.missing]);
    }).join('; ');
  };

  // "a|b.c" on one node: at least one alternative is satisfied and no supplied alternative is malformed (a merely
  // incomplete alternative beside a satisfied one is not an error). "a>b": b is looked at only when a is not
  // satisfied (Google ignores priceSpecification when offers.price is there).
  var evalAlternatives = function (node, alternatives, nodesById) {
    var results = [];
    alternatives.split('|').forEach(function (chain) {
      var steps = chain.split('>');
      for (var i = 0; i < steps.length; i++) {
        var r = evalPath(node, steps[i], nodesById);
        results.push(r);
        if (r.status === 'ok') break;
      }
    });
    var malformed = results.filter(function (r) { return r.status === 'bad' && r.shape; });
    if (malformed.length) return { ok: false, detail: malformed.map(function (r) { return describe(r.problems); }).join('; ') };
    if (results.some(function (r) { return r.status === 'ok'; })) return { ok: true, detail: '' };
    var incomplete = results.filter(function (r) { return r.status === 'bad'; });
    return { ok: false, absent: !incomplete.length, detail: incomplete.map(function (r) { return describe(r.problems); }).join('; ') };
  };

  // "spec @when prop=VALUE" / "spec @unless prop=VALUE" / "spec @when prop": does the line apply to this item?
  var applies = function (node, condition, nodesById) {
    var m = condition.match(/^(when|unless)\s+([\w.]+)(?:=(.+))?$/);
    if (!m) return true;   // "supplied" is decided per entry below
    var values = getValues(node, m[2], nodesById).map(function (v) { return String(v).replace(/^.*[\/#:]/, '').toLowerCase(); });
    var met = m[3] === undefined ? values.length > 0 : values.indexOf(m[3].toLowerCase()) !== -1;
    return m[1] === 'when' ? met : !met;
  };

  // spec: "a|b" on the node, or "parent?child|child2" checked in every parent entry, optionally with a condition.
  var check = function (node, spec, nodesById) {
    var cond = spec.indexOf(' @');
    var condition = cond === -1 ? '' : spec.slice(cond + 2);
    if (cond !== -1) spec = spec.slice(0, cond);
    var q = spec.indexOf('?');
    var label = spec;
    var res = { prop: label, ok: true, skipped: false, detail: '' };
    if (condition && !applies(node, condition, nodesById)) {
      res.skipped = true;
      return res;
    }
    var onlySupplied = condition === 'supplied';
    if (q === -1) {
      var one = evalAlternatives(node, spec, nodesById);
      if (onlySupplied && one.absent) { res.skipped = true; return res; }
      res.ok = one.ok;
      res.detail = one.detail;
      return res;
    }
    var parent = parseParent(spec.slice(0, q));
    var childSpec = spec.slice(q + 1);
    res.prop = parent.path + (parent.types.length ? ' (' + parent.types.join(', ') + ')' : '') + (parent.notLast ? ' [1..n-1]' : '') + '.' + childSpec;
    var entries = entriesOf(node, parent.path, nodesById);
    if (!entries.length) {
      res.skipped = true;   // the parent is absent: its own check reports that
      return res;
    }
    var total = entries.length;
    // invalid entries of the collection itself are reported once by entriesCheck(); the valid ones are checked here
    var parents = entries.filter(function (e) {
      if (!e.valid) return false;
      if (parent.notLast && e.position === total) return false;
      if (!parent.types.length) return true;
      var types = typeNames(e.value);
      if (!types.length) return parent.untyped;
      return types.some(function (t) { return parent.types.indexOf(t) !== -1; });
    });
    if (!parents.length) {
      res.skipped = true;   // no entry of that type or position: another rule line covers the others
      return res;
    }
    var failing = [];
    var details = [];
    var seen = 0;
    parents.forEach(function (e) {
      var r = evalAlternatives(e.value, childSpec, nodesById);
      if (onlySupplied && r.absent) return;   // this entry does not supply the branch: nothing to be complete
      seen++;
      if (r.ok) return;
      failing.push(e.position);
      if (r.detail) details.push(i18n('EntryN', [String(e.position)]) + ': ' + r.detail);
    });
    if (onlySupplied && !seen) { res.skipped = true; return res; }
    if (failing.length) {
      res.ok = false;
      var parts = [];
      if (parents.length > 1) parts.push(i18n('MissingInXofY', [String(failing.length), String(parents.length)]) + ' (' + failing.join(', ') + ')');
      res.detail = parts.concat(details).join('; ');
    }
    return res;
  };

  // One check per supplied collection: every entry must be a usable object. A single wrong-shaped value ("mainEntity":
  // "text") and a mixed list (one Question and one string) are both reported, with the positions of the bad entries.
  var entriesCheck = function (node, path, nodesById) {
    var entries = entriesOf(node, path, nodesById);
    var invalid = entries.filter(function (e) { return !e.valid; });
    if (!invalid.length) return null;
    var detail = entries.length === 1
      ? i18n('WrongShape', [path])
      : i18n('InvalidEntries', [invalid.map(function (e) { return String(e.position); }).join(', '), String(entries.length), path]);
    return { prop: path, ok: false, skipped: false, detail: detail };
  };

  // the collection paths the nested specs of a rule look into, in order, each once
  var parentsOf = function (specs) {
    var seen = {};
    var out = [];
    specs.forEach(function (spec) {
      var cond = spec.indexOf(' @');
      if (cond !== -1) spec = spec.slice(0, cond);
      var q = spec.indexOf('?');
      if (q === -1) return;
      var path = parseParent(spec.slice(0, q)).path;
      if (seen[path]) return;
      seen[path] = true;
      out.push(path);
    });
    return out;
  };

  // skipped lines go; a collection's shape problem reported by entriesCheck() and again by the line that names the
  // collection itself is shown once
  var reported = function (checks) {
    var seen = {};
    return checks.filter(function (c) {
      if (c.skipped) return false;
      var key = c.prop + '|' + c.detail;
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
  };

  var formatWarnings = function (node, nodesById, warnings, prefix, depth) {
    if (depth > 4 || !node || typeof node !== 'object' || Array.isArray(node)) return;
    for (var key in node) {
      if (key.charAt(0) === '@') continue;
      var values = Array.isArray(node[key]) ? node[key] : [node[key]];
      values.forEach(function (value) {
        var label = prefix + key;
        if (DATE_PROPS[key] && typeof value === 'string' && !ISO_DATE.test(value.trim())) {
          warnings.push(i18n('InvalidDate', [label, value]));
        }
        if (URL_PROPS[key] && typeof value === 'string' && !/^https?:\/\//i.test(value.trim())) {
          warnings.push(i18n('RelativeURL', [label, value]));
        }
        if (NUMBER_PROPS[key] && value !== null && value !== undefined && isNaN(parseFloat(String(value).replace(/,/g, '.')))) {
          warnings.push(i18n('NotNumeric', [label, String(value)]));
        }
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          formatWarnings(resolve(value, nodesById), nodesById, warnings, label + '.', depth + 1);
        }
      });
    }
  };

  var validate = function (texts) {
    var results = [];
    (texts || []).forEach(function (text, index) {
      if (!text || !String(text).trim()) return;
      var data;
      try {
        data = JSON.parse(String(text).trim());
      } catch (e) {
        results.push({ status: 'invalid', block: index + 1, message: e.message });
        return;
      }
      var nodesById = {};
      collectNodes(data, nodesById, 0);
      topLevelItems(data).forEach(function (item) {
        var types = typeNames(item);
        var result = { status: 'info', types: types, block: index + 1, required: [], recommended: [], warnings: [] };
        if (!types.length) {
          result.status = 'notype';
          results.push(result);
          return;
        }
        var ruleName = null;
        var deprecated = null;
        for (var i = 0; i < types.length && !ruleName && !deprecated; i++) {
          if (DEPRECATED[types[i]]) deprecated = types[i];
          else if (RULES[types[i]]) ruleName = types[i];
          else if (ALIASES[types[i]]) ruleName = ALIASES[types[i]];
          else if (/Business$/.test(types[i])) ruleName = 'LocalBusiness';
        }
        result.rule = ruleName;
        if (deprecated) {
          result.status = 'deprecated';
          result.deprecated = DEPRECATED[deprecated];
        }
        else if (ruleName) {
          var rule = RULES[ruleName];
          result.ref = rule.ref;
          if (rule.note) result.note = i18n(rule.note);
          var requiredParents = parentsOf(rule.required);
          var recommendedParents = parentsOf(rule.recommended).filter(function (p) { return requiredParents.indexOf(p) === -1; });
          var entriesChecks = function (paths) {
            return paths.map(function (path) { return entriesCheck(item, path, nodesById); }).filter(Boolean);
          };
          result.required = reported(entriesChecks(requiredParents).concat(rule.required.map(function (spec) { return check(item, spec, nodesById); })));
          result.recommended = reported(entriesChecks(recommendedParents).concat(rule.recommended.map(function (spec) { return check(item, spec, nodesById); })));
          var missingRequired = result.required.filter(function (c) { return !c.ok; }).length;
          result.status = missingRequired ? 'errors' : 'eligible';
        }
        formatWarnings(item, nodesById, result.warnings, '', 0);
        results.push(result);
      });
    });
    return results;
  };

  var renderChecks = function (checks, missingClass) {
    if (!checks.length) return '';
    return '<ul class="rr-checks">' + checks.map(function (c) {
      var cls = c.ok ? 'rr-ok' : missingClass;
      var text = c.ok ? i18n('Present') : i18n('Missing') + (c.detail ? ' (' + c.detail + ')' : '');
      return '<li class="' + cls + '"><span class="rr-prop">' + escapeHTML(c.prop) + '</span> <span class="rr-state">' + escapeHTML(text) + '</span></li>';
    }).join('') + '</ul>';
  };

  var render = function (results) {
    if (!results.length) return '<strong>' + escapeHTML(i18n('NoJsonLdDataFound')) + '</strong>';
    var counts = { eligible: 0, errors: 0, info: 0, invalid: 0, notype: 0, deprecated: 0 };
    results.forEach(function (r) { counts[r.status] = (counts[r.status] || 0) + 1; });
    var html = '<p class="rr-intro">' + escapeHTML(i18n('RichResultsIntro')) + '</p>';
    html += '<p class="rr-summary">' + escapeHTML(i18n('RichResultsSummary', [String(results.length), String(counts.eligible), String(counts.errors), String(counts.info + counts.notype + counts.deprecated)])) + '</p>';
    results.forEach(function (r) {
      if (r.status === 'invalid') {
        html += '<div class="rr-item rr-status-errors"><div class="rr-head"><span class="rr-type">JSON-LD #' + r.block + '</span><span class="rr-badge">' + escapeHTML(i18n('InvalidJsonLd', [String(r.block), r.message])) + '</span></div></div>';
        return;
      }
      var badge = { eligible: i18n('Eligible'), errors: i18n('MissingRequired'), info: i18n('NoRichResultType'), notype: i18n('NoTypeProperty'), deprecated: i18n('DeprecatedRichResult') }[r.status];
      var typeLabel = r.types.length ? r.types.join(', ') : '-';
      var ruleLabel = r.rule && r.rule !== r.types[0] ? ' <span class="rr-rule">(' + escapeHTML(r.rule) + ')</span>' : '';
      html += '<div class="rr-item rr-status-' + r.status + '"><div class="rr-head"><span class="rr-type">' + escapeHTML(typeLabel) + ruleLabel + '</span><span class="rr-badge">' + escapeHTML(badge) + '</span></div>';
      if (r.deprecated) html += '<div class="rr-section"><div class="rr-note">' + escapeHTML(i18n('DeprecatedSince', [r.deprecated])) + '</div></div>';
      if (r.note) html += '<div class="rr-section"><div class="rr-note">' + escapeHTML(r.note) + '</div></div>';
      if (r.required.length) html += '<div class="rr-section"><div class="rr-section-title">' + escapeHTML(i18n('Required')) + '</div>' + renderChecks(r.required, 'rr-missing') + '</div>';
      if (r.recommended.length) html += '<div class="rr-section"><div class="rr-section-title">' + escapeHTML(i18n('Recommended')) + '</div>' + renderChecks(r.recommended, 'rr-warn') + '</div>';
      if (r.warnings.length) html += '<div class="rr-section"><div class="rr-section-title">' + escapeHTML(i18n('Warnings')) + '</div><ul class="rr-checks">' + r.warnings.map(function (w) { return '<li class="rr-warn"><span class="rr-state">' + escapeHTML(w) + '</span></li>'; }).join('') + '</ul></div>';
      html += '</div>';
    });
    return html;
  };

  return {
    validate: validate,
    render: render,
    RULES: RULES,
    DEPRECATED: DEPRECATED,
    CHECKED: CHECKED
  };

})();
