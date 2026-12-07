var CookieJar = (function () {
  const prefix = 'cookies';
  const expiration_suffix = 'expiration'
  const cookie_ttl = 2 * 60 * 60 * 1000;
  const _storage = sessionStorage;


  var parseHeader = function(cookie) {
    var index, name, value, options;
    [cookie, ...options] = cookie.split(';');
    index = cookie.indexOf('=');
    if (index === -1)
      return null;
    name = cookie.substr(0, index);
    value = cookie.substr(index+1);
    return { name, value, options };
  };


  var hasExpired = function(key) {
    var expiration_key = `${key}:${expiration_suffix}`;
    var expiration = _storage.getItem(expiration_key);

    return (expiration && Date.now() > JSON.parse(expiration));
  };


  var setExpiration = function(key) {
    var expiration_key = `${key}:${expiration_suffix}`;
    if (_storage.getItem(expiration_key) === null) {
      _storage.setItem(expiration_key, Date.now() + cookie_ttl);
      return true;
    }
    return false;
  };


  var hasDomain = function(domain) {
    return _storage.getItem(`${prefix}:${domain}`) !== null;
  };


  var getDomain = function(domain) {
    var key = `${prefix}:${domain}`, item;
    if (hasExpired(key)) {
      clearItem(domain);
      return {};
    }
    item = _storage.getItem(key);
    return (item) ? JSON.parse(item) : {};
  };


  var setDomain = function(domain, item) {
    var key = `${prefix}:${domain}`;
    var list = _storage.getItem(prefix);
    list = (list) ? JSON.parse(list) : [];
    if (list.indexOf(key) === -1) list.push(key);
    setExpiration(key);
    _storage.setItem(prefix, JSON.stringify(list));
    _storage.setItem(key, JSON.stringify(item));
  };


  var clearItem = function(domain) {
    var key = `${prefix}:${domain}`;
    var list = _storage.getItem(prefix);
    if (list) {
      list = JSON.parse(list).filter(item => item !== key);
      if (list.length > 0) _storage.setItem(prefix, JSON.stringify(list));
      else _storage.removeItem(prefix);
    }
    _storage.removeItem(`${key}:${expiration_suffix}`);
    _storage.removeItem(key);
  };


  var clearAll = function() {
    var list = _storage.getItem(prefix);
    if (!list) return;
    list = JSON.parse(list);
    for (let idx of list) {
      _storage.removeItem(list[idx]);
      _storage.removeItem(`${list[idx]}:${expiration_suffix}`);
    }

    _storage.removeItem(prefix);
  };


  var add = function(domain, cookie) {
    var cookies = getDomain(domain);

    if ((cookie = parseHeader(cookie)))
      cookies[cookie.name] = cookie.value;

    setDomain(domain, cookies);

    return cookie;
  };


  var toHeader = function(domain) {
    var cookies = getDomain(domain), header = [];

    if (!cookies)
      return null;

    for (let name in cookies)
      header.push(`${name}=${cookies[name]}`);

    return header.join('; ');
  };


  var clear = function(domain) {
    domain ? clearAll() : clearItem(domain);
  };


  return {
    hasDomain: hasDomain,
    add: add,
    toHeader: toHeader,
    clear: clear
  };

}());
