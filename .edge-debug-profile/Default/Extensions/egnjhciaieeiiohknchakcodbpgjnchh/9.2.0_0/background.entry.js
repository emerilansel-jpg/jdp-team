/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ 8465
(module, __unused_webpack_exports, __webpack_require__) {


module.exports = __webpack_require__(809);


/***/ },

/***/ 809
(module) {



var AsyncLock = function (opts) {
	opts = opts || {};

	this.Promise = opts.Promise || Promise;

	// format: {key : [fn, fn]}
	// queues[key] = null indicates no job running for key
	this.queues = Object.create(null);

	// lock is reentrant for same domain
	this.domainReentrant = opts.domainReentrant || false;
	if (this.domainReentrant) {
		if (typeof process === 'undefined' || typeof process.domain === 'undefined') {
			throw new Error(
				'Domain-reentrant locks require `process.domain` to exist. Please flip `opts.domainReentrant = false`, ' +
				'use a NodeJS version that still implements Domain, or install a browser polyfill.');
		}
		// domain of current running func {key : fn}
		this.domains = Object.create(null);
	}

	this.timeout = opts.timeout || AsyncLock.DEFAULT_TIMEOUT;
	this.maxOccupationTime = opts.maxOccupationTime || AsyncLock.DEFAULT_MAX_OCCUPATION_TIME;
	this.maxExecutionTime = opts.maxExecutionTime || AsyncLock.DEFAULT_MAX_EXECUTION_TIME;
	if (opts.maxPending === Infinity || (Number.isInteger(opts.maxPending) && opts.maxPending >= 0)) {
		this.maxPending = opts.maxPending;
	} else {
		this.maxPending = AsyncLock.DEFAULT_MAX_PENDING;
	}
};

AsyncLock.DEFAULT_TIMEOUT = 0; //Never
AsyncLock.DEFAULT_MAX_OCCUPATION_TIME = 0; //Never
AsyncLock.DEFAULT_MAX_EXECUTION_TIME = 0; //Never
AsyncLock.DEFAULT_MAX_PENDING = 1000;

/**
 * Acquire Locks
 *
 * @param {String|Array} key 	resource key or keys to lock
 * @param {function} fn 	async function
 * @param {function} cb 	callback function, otherwise will return a promise
 * @param {Object} opts 	options
 */
AsyncLock.prototype.acquire = function (key, fn, cb, opts) {
	if (Array.isArray(key)) {
		return this._acquireBatch(key, fn, cb, opts);
	}

	if (typeof (fn) !== 'function') {
		throw new Error('You must pass a function to execute');
	}

	// faux-deferred promise using new Promise() (as Promise.defer is deprecated)
	var deferredResolve = null;
	var deferredReject = null;
	var deferred = null;

	if (typeof (cb) !== 'function') {
		opts = cb;
		cb = null;

		// will return a promise
		deferred = new this.Promise(function(resolve, reject) {
			deferredResolve = resolve;
			deferredReject = reject;
		});
	}

	opts = opts || {};

	var resolved = false;
	var timer = null;
	var occupationTimer = null;
	var executionTimer = null;
	var self = this;

	var done = function (locked, err, ret) {

		if (occupationTimer) {
			clearTimeout(occupationTimer);
			occupationTimer = null;
		}

		if (executionTimer) {
			clearTimeout(executionTimer);
			executionTimer = null;
		}

		if (locked) {
			if (!!self.queues[key] && self.queues[key].length === 0) {
				delete self.queues[key];
			}
			if (self.domainReentrant) {
				delete self.domains[key];
			}
		}

		if (!resolved) {
			if (!deferred) {
				if (typeof (cb) === 'function') {
					cb(err, ret);
				}
			}
			else {
				//promise mode
				if (err) {
					deferredReject(err);
				}
				else {
					deferredResolve(ret);
				}
			}
			resolved = true;
		}

		if (locked) {
			//run next func
			if (!!self.queues[key] && self.queues[key].length > 0) {
				self.queues[key].shift()();
			}
		}
	};

	var exec = function (locked) {
		if (resolved) { // may due to timed out
			return done(locked);
		}

		if (timer) {
			clearTimeout(timer);
			timer = null;
		}

		if (self.domainReentrant && locked) {
			self.domains[key] = process.domain;
		}

		var maxExecutionTime = opts.maxExecutionTime || self.maxExecutionTime;
		if (maxExecutionTime) {
			executionTimer = setTimeout(function () {
				if (!!self.queues[key]) {
					done(locked, new Error('Maximum execution time is exceeded ' + key));
				}
			}, maxExecutionTime);
		}

		// Callback mode
		if (fn.length === 1) {
			var called = false;
			try {
				fn(function (err, ret) {
					if (!called) {
						called = true;
						done(locked, err, ret);
					}
				});
			} catch (err) {
				// catching error thrown in user function fn
				if (!called) {
					called = true;
					done(locked, err);
				}
			}
		}
		else {
			// Promise mode
			self._promiseTry(function () {
				return fn();
			})
			.then(function(ret){
				done(locked, undefined, ret);
			}, function(error){
				done(locked, error);
			});
		}
	};

	if (self.domainReentrant && !!process.domain) {
		exec = process.domain.bind(exec);
	}

	var maxPending = opts.maxPending || self.maxPending;

	if (!self.queues[key]) {
		self.queues[key] = [];
		exec(true);
	}
	else if (self.domainReentrant && !!process.domain && process.domain === self.domains[key]) {
		// If code is in the same domain of current running task, run it directly
		// Since lock is re-enterable
		exec(false);
	}
	else if (self.queues[key].length >= maxPending) {
		done(false, new Error('Too many pending tasks in queue ' + key));
	}
	else {
		var taskFn = function () {
			exec(true);
		};
		if (opts.skipQueue) {
			self.queues[key].unshift(taskFn);
		} else {
			self.queues[key].push(taskFn);
		}

		var timeout = opts.timeout || self.timeout;
		if (timeout) {
			timer = setTimeout(function () {
				timer = null;
				done(false, new Error('async-lock timed out in queue ' + key));
			}, timeout);
		}
	}

	var maxOccupationTime = opts.maxOccupationTime || self.maxOccupationTime;
		if (maxOccupationTime) {
			occupationTimer = setTimeout(function () {
				if (!!self.queues[key]) {
					done(false, new Error('Maximum occupation time is exceeded in queue ' + key));
				}
			}, maxOccupationTime);
		}

	if (deferred) {
		return deferred;
	}
};

/*
 * Below is how this function works:
 *
 * Equivalent code:
 * self.acquire(key1, function(cb){
 *     self.acquire(key2, function(cb){
 *         self.acquire(key3, fn, cb);
 *     }, cb);
 * }, cb);
 *
 * Equivalent code:
 * var fn3 = getFn(key3, fn);
 * var fn2 = getFn(key2, fn3);
 * var fn1 = getFn(key1, fn2);
 * fn1(cb);
 */
AsyncLock.prototype._acquireBatch = function (keys, fn, cb, opts) {
	if (typeof (cb) !== 'function') {
		opts = cb;
		cb = null;
	}

	var self = this;
	var getFn = function (key, fn) {
		return function (cb) {
			self.acquire(key, fn, cb, opts);
		};
	};

	var fnx = keys.reduceRight(function (prev, key) {
		return getFn(key, prev);
	}, fn);

	if (typeof (cb) === 'function') {
		fnx(cb);
	}
	else {
		return new this.Promise(function (resolve, reject) {
			// check for promise mode in case keys is empty array
			if (fnx.length === 1) {
				fnx(function (err, ret) {
					if (err) {
						reject(err);
					}
					else {
						resolve(ret);
					}
				});
			} else {
				resolve(fnx());
			}
		});
	}
};

/*
 *	Whether there is any running or pending asyncFunc
 *
 *	@param {String} key
 */
AsyncLock.prototype.isBusy = function (key) {
	if (!key) {
		return Object.keys(this.queues).length > 0;
	}
	else {
		return !!this.queues[key];
	}
};

/**
 * Promise.try() implementation to become independent of Q-specific methods
 */
AsyncLock.prototype._promiseTry = function(fn) {
	try {
		return this.Promise.resolve(fn());
	} catch (e) {
		return this.Promise.reject(e);
	}
};

module.exports = AsyncLock;


/***/ },

/***/ 9434
(__unused_webpack_module, exports, __webpack_require__) {

var __webpack_unused_export__;
/**
 * @license React
 * react-compiler-runtime.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */


var ReactSharedInternals =
  (__webpack_require__(6540).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE);
__webpack_unused_export__ = function (size) {
  return ReactSharedInternals.H.useMemoCache(size);
};


/***/ },

/***/ 9869
(__unused_webpack_module, exports) {

var __webpack_unused_export__;
/**
 * @license React
 * react.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */


var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element"),
  REACT_PORTAL_TYPE = Symbol.for("react.portal"),
  REACT_FRAGMENT_TYPE = Symbol.for("react.fragment"),
  REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode"),
  REACT_PROFILER_TYPE = Symbol.for("react.profiler"),
  REACT_CONSUMER_TYPE = Symbol.for("react.consumer"),
  REACT_CONTEXT_TYPE = Symbol.for("react.context"),
  REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref"),
  REACT_SUSPENSE_TYPE = Symbol.for("react.suspense"),
  REACT_MEMO_TYPE = Symbol.for("react.memo"),
  REACT_LAZY_TYPE = Symbol.for("react.lazy"),
  REACT_ACTIVITY_TYPE = Symbol.for("react.activity"),
  MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
function getIteratorFn(maybeIterable) {
  if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
  maybeIterable =
    (MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL]) ||
    maybeIterable["@@iterator"];
  return "function" === typeof maybeIterable ? maybeIterable : null;
}
var ReactNoopUpdateQueue = {
    isMounted: function () {
      return !1;
    },
    enqueueForceUpdate: function () {},
    enqueueReplaceState: function () {},
    enqueueSetState: function () {}
  },
  assign = Object.assign,
  emptyObject = {};
function Component(props, context, updater) {
  this.props = props;
  this.context = context;
  this.refs = emptyObject;
  this.updater = updater || ReactNoopUpdateQueue;
}
Component.prototype.isReactComponent = {};
Component.prototype.setState = function (partialState, callback) {
  if (
    "object" !== typeof partialState &&
    "function" !== typeof partialState &&
    null != partialState
  )
    throw Error(
      "takes an object of state variables to update or a function which returns an object of state variables."
    );
  this.updater.enqueueSetState(this, partialState, callback, "setState");
};
Component.prototype.forceUpdate = function (callback) {
  this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
};
function ComponentDummy() {}
ComponentDummy.prototype = Component.prototype;
function PureComponent(props, context, updater) {
  this.props = props;
  this.context = context;
  this.refs = emptyObject;
  this.updater = updater || ReactNoopUpdateQueue;
}
var pureComponentPrototype = (PureComponent.prototype = new ComponentDummy());
pureComponentPrototype.constructor = PureComponent;
assign(pureComponentPrototype, Component.prototype);
pureComponentPrototype.isPureReactComponent = !0;
var isArrayImpl = Array.isArray;
function noop() {}
var ReactSharedInternals = { H: null, A: null, T: null, S: null },
  hasOwnProperty = Object.prototype.hasOwnProperty;
function ReactElement(type, key, props) {
  var refProp = props.ref;
  return {
    $$typeof: REACT_ELEMENT_TYPE,
    type: type,
    key: key,
    ref: void 0 !== refProp ? refProp : null,
    props: props
  };
}
function cloneAndReplaceKey(oldElement, newKey) {
  return ReactElement(oldElement.type, newKey, oldElement.props);
}
function isValidElement(object) {
  return (
    "object" === typeof object &&
    null !== object &&
    object.$$typeof === REACT_ELEMENT_TYPE
  );
}
function escape(key) {
  var escaperLookup = { "=": "=0", ":": "=2" };
  return (
    "$" +
    key.replace(/[=:]/g, function (match) {
      return escaperLookup[match];
    })
  );
}
var userProvidedKeyEscapeRegex = /\/+/g;
function getElementKey(element, index) {
  return "object" === typeof element && null !== element && null != element.key
    ? escape("" + element.key)
    : index.toString(36);
}
function resolveThenable(thenable) {
  switch (thenable.status) {
    case "fulfilled":
      return thenable.value;
    case "rejected":
      throw thenable.reason;
    default:
      switch (
        ("string" === typeof thenable.status
          ? thenable.then(noop, noop)
          : ((thenable.status = "pending"),
            thenable.then(
              function (fulfilledValue) {
                "pending" === thenable.status &&
                  ((thenable.status = "fulfilled"),
                  (thenable.value = fulfilledValue));
              },
              function (error) {
                "pending" === thenable.status &&
                  ((thenable.status = "rejected"), (thenable.reason = error));
              }
            )),
        thenable.status)
      ) {
        case "fulfilled":
          return thenable.value;
        case "rejected":
          throw thenable.reason;
      }
  }
  throw thenable;
}
function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
  var type = typeof children;
  if ("undefined" === type || "boolean" === type) children = null;
  var invokeCallback = !1;
  if (null === children) invokeCallback = !0;
  else
    switch (type) {
      case "bigint":
      case "string":
      case "number":
        invokeCallback = !0;
        break;
      case "object":
        switch (children.$$typeof) {
          case REACT_ELEMENT_TYPE:
          case REACT_PORTAL_TYPE:
            invokeCallback = !0;
            break;
          case REACT_LAZY_TYPE:
            return (
              (invokeCallback = children._init),
              mapIntoArray(
                invokeCallback(children._payload),
                array,
                escapedPrefix,
                nameSoFar,
                callback
              )
            );
        }
    }
  if (invokeCallback)
    return (
      (callback = callback(children)),
      (invokeCallback =
        "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar),
      isArrayImpl(callback)
        ? ((escapedPrefix = ""),
          null != invokeCallback &&
            (escapedPrefix =
              invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"),
          mapIntoArray(callback, array, escapedPrefix, "", function (c) {
            return c;
          }))
        : null != callback &&
          (isValidElement(callback) &&
            (callback = cloneAndReplaceKey(
              callback,
              escapedPrefix +
                (null == callback.key ||
                (children && children.key === callback.key)
                  ? ""
                  : ("" + callback.key).replace(
                      userProvidedKeyEscapeRegex,
                      "$&/"
                    ) + "/") +
                invokeCallback
            )),
          array.push(callback)),
      1
    );
  invokeCallback = 0;
  var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
  if (isArrayImpl(children))
    for (var i = 0; i < children.length; i++)
      (nameSoFar = children[i]),
        (type = nextNamePrefix + getElementKey(nameSoFar, i)),
        (invokeCallback += mapIntoArray(
          nameSoFar,
          array,
          escapedPrefix,
          type,
          callback
        ));
  else if (((i = getIteratorFn(children)), "function" === typeof i))
    for (
      children = i.call(children), i = 0;
      !(nameSoFar = children.next()).done;

    )
      (nameSoFar = nameSoFar.value),
        (type = nextNamePrefix + getElementKey(nameSoFar, i++)),
        (invokeCallback += mapIntoArray(
          nameSoFar,
          array,
          escapedPrefix,
          type,
          callback
        ));
  else if ("object" === type) {
    if ("function" === typeof children.then)
      return mapIntoArray(
        resolveThenable(children),
        array,
        escapedPrefix,
        nameSoFar,
        callback
      );
    array = String(children);
    throw Error(
      "Objects are not valid as a React child (found: " +
        ("[object Object]" === array
          ? "object with keys {" + Object.keys(children).join(", ") + "}"
          : array) +
        "). If you meant to render a collection of children, use an array instead."
    );
  }
  return invokeCallback;
}
function mapChildren(children, func, context) {
  if (null == children) return children;
  var result = [],
    count = 0;
  mapIntoArray(children, result, "", "", function (child) {
    return func.call(context, child, count++);
  });
  return result;
}
function lazyInitializer(payload) {
  if (-1 === payload._status) {
    var ctor = payload._result;
    ctor = ctor();
    ctor.then(
      function (moduleObject) {
        if (0 === payload._status || -1 === payload._status)
          (payload._status = 1), (payload._result = moduleObject);
      },
      function (error) {
        if (0 === payload._status || -1 === payload._status)
          (payload._status = 2), (payload._result = error);
      }
    );
    -1 === payload._status && ((payload._status = 0), (payload._result = ctor));
  }
  if (1 === payload._status) return payload._result.default;
  throw payload._result;
}
var reportGlobalError =
    "function" === typeof reportError
      ? reportError
      : function (error) {
          if (
            "object" === typeof window &&
            "function" === typeof window.ErrorEvent
          ) {
            var event = new window.ErrorEvent("error", {
              bubbles: !0,
              cancelable: !0,
              message:
                "object" === typeof error &&
                null !== error &&
                "string" === typeof error.message
                  ? String(error.message)
                  : String(error),
              error: error
            });
            if (!window.dispatchEvent(event)) return;
          } else if (
            "object" === typeof process &&
            "function" === typeof process.emit
          ) {
            process.emit("uncaughtException", error);
            return;
          }
          console.error(error);
        },
  Children = {
    map: mapChildren,
    forEach: function (children, forEachFunc, forEachContext) {
      mapChildren(
        children,
        function () {
          forEachFunc.apply(this, arguments);
        },
        forEachContext
      );
    },
    count: function (children) {
      var n = 0;
      mapChildren(children, function () {
        n++;
      });
      return n;
    },
    toArray: function (children) {
      return (
        mapChildren(children, function (child) {
          return child;
        }) || []
      );
    },
    only: function (children) {
      if (!isValidElement(children))
        throw Error(
          "React.Children.only expected to receive a single React element child."
        );
      return children;
    }
  };
__webpack_unused_export__ = REACT_ACTIVITY_TYPE;
__webpack_unused_export__ = Children;
__webpack_unused_export__ = Component;
__webpack_unused_export__ = REACT_FRAGMENT_TYPE;
__webpack_unused_export__ = REACT_PROFILER_TYPE;
__webpack_unused_export__ = PureComponent;
__webpack_unused_export__ = REACT_STRICT_MODE_TYPE;
__webpack_unused_export__ = REACT_SUSPENSE_TYPE;
exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE =
  ReactSharedInternals;
__webpack_unused_export__ = {
  __proto__: null,
  c: function (size) {
    return ReactSharedInternals.H.useMemoCache(size);
  }
};
__webpack_unused_export__ = function (fn) {
  return function () {
    return fn.apply(null, arguments);
  };
};
__webpack_unused_export__ = function () {
  return null;
};
__webpack_unused_export__ = function (element, config, children) {
  if (null === element || void 0 === element)
    throw Error(
      "The argument must be a React element, but you passed " + element + "."
    );
  var props = assign({}, element.props),
    key = element.key;
  if (null != config)
    for (propName in (void 0 !== config.key && (key = "" + config.key), config))
      !hasOwnProperty.call(config, propName) ||
        "key" === propName ||
        "__self" === propName ||
        "__source" === propName ||
        ("ref" === propName && void 0 === config.ref) ||
        (props[propName] = config[propName]);
  var propName = arguments.length - 2;
  if (1 === propName) props.children = children;
  else if (1 < propName) {
    for (var childArray = Array(propName), i = 0; i < propName; i++)
      childArray[i] = arguments[i + 2];
    props.children = childArray;
  }
  return ReactElement(element.type, key, props);
};
__webpack_unused_export__ = function (defaultValue) {
  defaultValue = {
    $$typeof: REACT_CONTEXT_TYPE,
    _currentValue: defaultValue,
    _currentValue2: defaultValue,
    _threadCount: 0,
    Provider: null,
    Consumer: null
  };
  defaultValue.Provider = defaultValue;
  defaultValue.Consumer = {
    $$typeof: REACT_CONSUMER_TYPE,
    _context: defaultValue
  };
  return defaultValue;
};
__webpack_unused_export__ = function (type, config, children) {
  var propName,
    props = {},
    key = null;
  if (null != config)
    for (propName in (void 0 !== config.key && (key = "" + config.key), config))
      hasOwnProperty.call(config, propName) &&
        "key" !== propName &&
        "__self" !== propName &&
        "__source" !== propName &&
        (props[propName] = config[propName]);
  var childrenLength = arguments.length - 2;
  if (1 === childrenLength) props.children = children;
  else if (1 < childrenLength) {
    for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++)
      childArray[i] = arguments[i + 2];
    props.children = childArray;
  }
  if (type && type.defaultProps)
    for (propName in ((childrenLength = type.defaultProps), childrenLength))
      void 0 === props[propName] &&
        (props[propName] = childrenLength[propName]);
  return ReactElement(type, key, props);
};
__webpack_unused_export__ = function () {
  return { current: null };
};
__webpack_unused_export__ = function (render) {
  return { $$typeof: REACT_FORWARD_REF_TYPE, render: render };
};
__webpack_unused_export__ = isValidElement;
__webpack_unused_export__ = function (ctor) {
  return {
    $$typeof: REACT_LAZY_TYPE,
    _payload: { _status: -1, _result: ctor },
    _init: lazyInitializer
  };
};
__webpack_unused_export__ = function (type, compare) {
  return {
    $$typeof: REACT_MEMO_TYPE,
    type: type,
    compare: void 0 === compare ? null : compare
  };
};
__webpack_unused_export__ = function (scope) {
  var prevTransition = ReactSharedInternals.T,
    currentTransition = {};
  ReactSharedInternals.T = currentTransition;
  try {
    var returnValue = scope(),
      onStartTransitionFinish = ReactSharedInternals.S;
    null !== onStartTransitionFinish &&
      onStartTransitionFinish(currentTransition, returnValue);
    "object" === typeof returnValue &&
      null !== returnValue &&
      "function" === typeof returnValue.then &&
      returnValue.then(noop, reportGlobalError);
  } catch (error) {
    reportGlobalError(error);
  } finally {
    null !== prevTransition &&
      null !== currentTransition.types &&
      (prevTransition.types = currentTransition.types),
      (ReactSharedInternals.T = prevTransition);
  }
};
__webpack_unused_export__ = function () {
  return ReactSharedInternals.H.useCacheRefresh();
};
__webpack_unused_export__ = function (usable) {
  return ReactSharedInternals.H.use(usable);
};
__webpack_unused_export__ = function (action, initialState, permalink) {
  return ReactSharedInternals.H.useActionState(action, initialState, permalink);
};
__webpack_unused_export__ = function (callback, deps) {
  return ReactSharedInternals.H.useCallback(callback, deps);
};
__webpack_unused_export__ = function (Context) {
  return ReactSharedInternals.H.useContext(Context);
};
__webpack_unused_export__ = function () {};
__webpack_unused_export__ = function (value, initialValue) {
  return ReactSharedInternals.H.useDeferredValue(value, initialValue);
};
__webpack_unused_export__ = function (create, deps) {
  return ReactSharedInternals.H.useEffect(create, deps);
};
__webpack_unused_export__ = function (callback) {
  return ReactSharedInternals.H.useEffectEvent(callback);
};
__webpack_unused_export__ = function () {
  return ReactSharedInternals.H.useId();
};
__webpack_unused_export__ = function (ref, create, deps) {
  return ReactSharedInternals.H.useImperativeHandle(ref, create, deps);
};
__webpack_unused_export__ = function (create, deps) {
  return ReactSharedInternals.H.useInsertionEffect(create, deps);
};
__webpack_unused_export__ = function (create, deps) {
  return ReactSharedInternals.H.useLayoutEffect(create, deps);
};
__webpack_unused_export__ = function (create, deps) {
  return ReactSharedInternals.H.useMemo(create, deps);
};
__webpack_unused_export__ = function (passthrough, reducer) {
  return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
};
__webpack_unused_export__ = function (reducer, initialArg, init) {
  return ReactSharedInternals.H.useReducer(reducer, initialArg, init);
};
__webpack_unused_export__ = function (initialValue) {
  return ReactSharedInternals.H.useRef(initialValue);
};
__webpack_unused_export__ = function (initialState) {
  return ReactSharedInternals.H.useState(initialState);
};
__webpack_unused_export__ = function (
  subscribe,
  getSnapshot,
  getServerSnapshot
) {
  return ReactSharedInternals.H.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
};
__webpack_unused_export__ = function () {
  return ReactSharedInternals.H.useTransition();
};
__webpack_unused_export__ = "19.2.4";


/***/ },

/***/ 6522
(module, __unused_webpack_exports, __webpack_require__) {

/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */



if (true) {
  /* unused reexport */ __webpack_require__(9434);
} else // removed by dead control flow
{}


/***/ },

/***/ 6540
(module, __unused_webpack_exports, __webpack_require__) {



if (true) {
  module.exports = __webpack_require__(9869);
} else // removed by dead control flow
{}


/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/compat get default export */
/******/ 	(() => {
/******/ 		// getDefaultExport function for compatibility with non-harmony modules
/******/ 		__webpack_require__.n = (module) => {
/******/ 			var getter = module && module.__esModule ?
/******/ 				() => (module['default']) :
/******/ 				() => (module);
/******/ 			__webpack_require__.d(getter, { a: getter });
/******/ 			return getter;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/define property getters */
/******/ 	(() => {
/******/ 		// define getter functions for harmony exports
/******/ 		__webpack_require__.d = (exports, definition) => {
/******/ 			for(var key in definition) {
/******/ 				if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 					Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 				}
/******/ 			}
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/global */
/******/ 	(() => {
/******/ 		__webpack_require__.g = (function() {
/******/ 			if (typeof globalThis === 'object') return globalThis;
/******/ 			try {
/******/ 				return this || new Function('return this')();
/******/ 			} catch (e) {
/******/ 				if (typeof window === 'object') return window;
/******/ 			}
/******/ 		})();
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	(() => {
/******/ 		__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ 	})();
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};

;// ./app/js/activeHours.ts
const ACTIVE_HOURS_STEP_MINUTES = 15;
const DAYS_OF_WEEK = [1, 2, 3, 4, 5, 6, 7];
const MINUTES_PER_DAY = 24 * 60;
const ALWAYS_ACTIVE_HOURS = DAYS_OF_WEEK.map(dayOfWeek => ({
    dayOfWeek,
    startMinute: 0,
    endMinute: MINUTES_PER_DAY
}));
/**
 * Whether a value from outside the extension, like an imported file, can be used as active hours:
 * at most one window per day, each within the day and not empty. An empty list is valid, and means
 * Tab Wrangler is never active.
 */
function isActiveHours(value) {
    if (!Array.isArray(value))
        return false;
    const days = new Set();
    return value.every(window => {
        if (typeof window !== "object" || window === null)
            return false;
        const { dayOfWeek, endMinute, startMinute } = window;
        if (!DAYS_OF_WEEK.includes(dayOfWeek) || days.has(dayOfWeek))
            return false;
        days.add(dayOfWeek);
        return Number.isInteger(startMinute) && Number.isInteger(endMinute) && startMinute >= 0 && endMinute <= MINUTES_PER_DAY && startMinute < endMinute;
    });
}
// Long enough that any schedule that is not always active has a change in it.
const STATE_LOOKAHEAD_DAYS = 8;
function getDayOfWeek(date) {
    return (date.getDay() || 7);
}
function isAllDay(window) {
    return window.startMinute === 0 && window.endMinute === MINUTES_PER_DAY;
}
function isAlwaysActive(activeHours) {
    return DAYS_OF_WEEK.every(dayOfWeek => activeHours.some(window => window.dayOfWeek === dayOfWeek && isAllDay(window)));
}
/**
 * Returns the active periods overlapping `[fromMs, toMs)` as `[start, end)` timestamps in local
 * time, joining periods that touch at midnight.
 */
function getActivePeriods(fromMs, toMs, activeHours) {
    const periods = [];
    const from = new Date(fromMs);
    for (let day = new Date(from.getFullYear(), from.getMonth(), from.getDate()); day.getTime() < toMs; day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)) {
        const window = activeHours.find(w => w.dayOfWeek === getDayOfWeek(day));
        if (window == null)
            continue;
        // Built from local wall-clock time so DST changes shift the window like a clock on the wall.
        const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, window.startMinute);
        const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, window.endMinute);
        if (end.getTime() <= fromMs)
            continue;
        const last = periods[periods.length - 1];
        if (last != null && last[1] === start.getTime())
            last[1] = end.getTime();
        else
            periods.push([start.getTime(), end.getTime()]);
    }
    return periods;
}
/** Milliseconds of `[fromMs, toMs)` that fall outside active hours. */
function inactiveMs(fromMs, toMs, activeHours) {
    if (toMs <= fromMs || isAlwaysActive(activeHours))
        return 0;
    const activeMs = getActivePeriods(fromMs, toMs, activeHours).reduce((sum, [start, end]) => sum + Math.max(0, Math.min(end, toMs) - Math.max(start, fromMs)), 0);
    return toMs - fromMs - activeMs;
}
function getActiveHoursState(nowMs, activeHours) {
    var _a;
    if (isAlwaysActive(activeHours))
        return {
            active: true,
            nextChangeAt: null
        };
    const lookaheadEnd = new Date(nowMs);
    lookaheadEnd.setDate(lookaheadEnd.getDate() + STATE_LOOKAHEAD_DAYS);
    const periods = getActivePeriods(nowMs, lookaheadEnd.getTime(), activeHours);
    const current = periods.find(([start, end]) => start <= nowMs && nowMs < end);
    if (current != null)
        return {
            active: true,
            nextChangeAt: current[1]
        };
    const next = periods.find(([start]) => start > nowMs);
    return {
        active: false,
        nextChangeAt: (_a = next === null || next === void 0 ? void 0 : next[0]) !== null && _a !== void 0 ? _a : null
    };
}
function isWithinActiveHours(nowMs, activeHours) {
    return getActiveHoursState(nowMs, activeHours).active;
}
/** Sorted by day so the stored value does not depend on the order days were selected. */
function setActiveWindow(activeHours, dayOfWeek, window) {
    const next = activeHours.filter(w => w.dayOfWeek !== dayOfWeek);
    if (window != null)
        next.push(Object.assign({ dayOfWeek }, window));
    return next.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
}
function getFirstDayOfWeek() {
    var _a, _b, _c, _d;
    // `Intl.Locale` requires a tag, so take the one formatters resolve for the configured locale.
    const locale = new Intl.Locale(new Intl.DateTimeFormat().resolvedOptions().locale);
    // Sunday first like en-US where neither the method (Chrome 130+, Firefox 153+) nor the older
    // getter (Chrome 99-129) exists.
    return ((_d = (_c = ((_b = (_a = locale.getWeekInfo) === null || _a === void 0 ? void 0 : _a.call(locale)) !== null && _b !== void 0 ? _b : locale.weekInfo)) === null || _c === void 0 ? void 0 : _c.firstDay) !== null && _d !== void 0 ? _d : 7);
}
function getDaysOfWeekInLocaleOrder() {
    const firstDay = getFirstDayOfWeek();
    return DAYS_OF_WEEK.map((_, i) => (firstDay - 1 + i) % 7 + 1);
}
function formatDayOfWeek(dayOfWeek, weekday) {
    // January 1, 2024 was a Monday, so day N of that month is ISO weekday N.
    return new Intl.DateTimeFormat(undefined, {
        weekday
    }).format(new Date(2024, 0, dayOfWeek));
}
function formatMinuteOfDay(minute) {
    return new Intl.DateTimeFormat(undefined, {
        timeStyle: "short"
    }).format(new Date(2024, 0, 1, 0, minute));
}
/** Formats when active hours next change, leaving out the day when it is today. */
function formatActiveHoursChange(changeAtMs, nowMs) {
    const changeAt = new Date(changeAtMs);
    const isToday = changeAt.toDateString() === new Date(nowMs).toDateString();
    return new Intl.DateTimeFormat(undefined, {
        hour: "numeric",
        minute: "2-digit",
        weekday: isToday ? undefined : "short"
    }).format(changeAt);
}

// EXTERNAL MODULE: ./node_modules/react/compiler-runtime.js
var compiler_runtime = __webpack_require__(6522);
;// ./app/js/tabGroupTitles.ts
// Tab group titles by group ID. Tabs only carry their `groupId`, so this keeps titles in sync with
// `chrome.tabGroups` events for Tab Rules to match synchronously. This is a SINGLETON used by both
// background.ts and the UI, like `settings`.
const TabGroupTitles = {
    // Groups created, renamed or removed while loading, which the load must not overwrite with its
    // older snapshot. Only set while loading.
    _initChangedIds: null,
    _initPromise: undefined,
    _listeners: new Set(),
    _titles: new Map(),
    _version: 0,
    // Loads the titles of all open groups. Later changes arrive through the listeners registered
    // below.
    init() {
        if (this._initPromise != null)
            return this._initPromise;
        // Firefox before 139 has no tab groups.
        if (!chrome.tabGroups) {
            this._initPromise = Promise.resolve();
            return this._initPromise;
        }
        const initChangedIds = new Set();
        this._initChangedIds = initChangedIds;
        this._initPromise = (async () => {
            const groups = await chrome.tabGroups.query({});
            groups.forEach(group => {
                var _a;
                if (!initChangedIds.has(group.id))
                    this._titles.set(group.id, (_a = group.title) !== null && _a !== void 0 ? _a : "");
            });
            this._initChangedIds = null;
            this._notify();
        })();
        return this._initPromise;
    },
    get(groupId) {
        return this._titles.get(groupId);
    },
    // Changes whenever any title does, for `useSyncExternalStore`.
    getVersion() {
        return this._version;
    },
    remove(groupId) {
        var _a;
        (_a = this._initChangedIds) === null || _a === void 0 ? void 0 : _a.add(groupId);
        this._titles.delete(groupId);
        this._notify();
    },
    set(groupId, title) {
        var _a;
        (_a = this._initChangedIds) === null || _a === void 0 ? void 0 : _a.add(groupId);
        this._titles.set(groupId, title);
        this._notify();
    },
    subscribe(listener) {
        this._listeners.add(listener);
        return () => {
            this._listeners.delete(listener);
        };
    },
    _notify() {
        this._version += 1;
        this._listeners.forEach(listener => listener());
    }
};
// Registered when the module loads so a service worker adds them synchronously on its first turn.
if (chrome.tabGroups) {
    const setGroup = (group) => {
        var _a;
        TabGroupTitles.set(group.id, (_a = group.title) !== null && _a !== void 0 ? _a : "");
    };
    chrome.tabGroups.onCreated.addListener(setGroup);
    chrome.tabGroups.onUpdated.addListener(setGroup);
    chrome.tabGroups.onRemoved.addListener(group => {
        TabGroupTitles.remove(group.id);
    });
}
/* harmony default export */ const tabGroupTitles = (TabGroupTitles);

;// ./app/js/tabRules.ts
/*
 * Tab Rules are evaluated top-to-bottom and the first rule that matches a tab decides its outcome.
 * A rule matches when all of its conditions match, or any of them with `match: "some"`. A rule
 * with no conditions matches every tab. A tab that matches no rule is never locked or made stale.
 */

const TAB_RULES_VERSION = 1;
const DEFAULT_STALE_AFTER_SECONDS = 60 * 60;
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
// Kept beside `TabCondition` so a new condition type is added to both together.
function isTabCondition(value) {
    if (!isRecord(value))
        return false;
    switch (value.type) {
        case "audible":
        case "pinned":
            return true;
        case "groupId":
            return value.op === "none" || value.op === "some";
        case "groupTitle":
        case "title":
        case "url":
            return value.op === "includes" && typeof value.value === "string";
        default:
            // A condition from a newer version. It never matches here: see `matchesCondition`.
            return typeof value.type === "string";
    }
}
// Kept beside `RuleOutcome` so a new action is added to both together.
function isRuleOutcome(value) {
    if (!isRecord(value))
        return false;
    switch (value.action) {
        case "lock":
            return true;
        case "stale":
            return typeof value.afterSeconds === "number" && Number.isFinite(value.afterSeconds) &&
                // 0 is not offered by the options page but rules migrated from legacy settings can have it.
                value.afterSeconds >= 0 && (value.save === "corral" || value.save === "none");
        default:
            // An action from a newer version. Its tabs are neither locked nor made stale here.
            return typeof value.action === "string";
    }
}
/**
 * Whether a value from outside the extension, like an imported file, can be stored as Tab Rules.
 * Conditions and actions this version knows must be well formed. Ones it does not know are let
 * through as long as they have the shape of one: rules written by a newer version also arrive
 * through sync storage, where they have no effect until this version catches up, and dropping them
 * would let their tabs fall through to a rule that closes them.
 */
function isTabRulesConfig(value) {
    return isRecord(value) && value.version === TAB_RULES_VERSION && Array.isArray(value.rules) && value.rules.every(rule => isRecord(rule) && typeof rule.id === "string" && (rule.match === "every" || rule.match === "some") && Array.isArray(rule.when) && rule.when.every(isTabCondition) && isRuleOutcome(rule.then));
}
function generateRuleId() {
    return Math.random().toString(36).slice(2, 10);
}
function matchesCondition(condition, tab) {
    switch (condition.type) {
        case "url":
            return condition.op === "includes" && tab.url != null && tab.url.includes(condition.value);
        case "title":
            return condition.op === "includes" && tab.title != null && tab.title.includes(condition.value);
        case "audible":
            return tab.audible === true;
        case "groupId":
            {
                const grouped = "groupId" in tab && tab.groupId > 0;
                return condition.op === "some" ? grouped : !grouped;
            }
        case "groupTitle":
            {
                const title = "groupId" in tab && tab.groupId > 0 ? tabGroupTitles.get(tab.groupId) : null;
                return condition.op === "includes" && title != null && title.includes(condition.value);
            }
        case "pinned":
            return tab.pinned;
        default:
            condition;
            return false;
    }
}
function matchesRule(rule, tab) {
    if (rule.when.length === 0)
        return true;
    return rule.match === "some" ? rule.when.some(condition => matchesCondition(condition, tab)) : rule.when.every(condition => matchesCondition(condition, tab));
}
function findMatchingRule(tab, config) {
    var _a;
    return (_a = config.rules.find(rule => matchesRule(rule, tab))) !== null && _a !== void 0 ? _a : null;
}
function getTabOutcome(tab, config) {
    var _a, _b;
    return (_b = (_a = findMatchingRule(tab, config)) === null || _a === void 0 ? void 0 : _a.then) !== null && _b !== void 0 ? _b : null;
}
// The final "Else" rule: the last rule, when it matches every tab.
function findElseRule(config) {
    const rule = config.rules[config.rules.length - 1];
    return rule != null && rule.when.length === 0 ? rule : null;
}
/**
 * Ensures the rules end with an "Else" rule so every tab has an outcome. Rules without one, like
 * an empty list from an import or a manual edit, leave unmatched tabs open forever, so the added
 * rule locks them: behavior stays the same and the UI can show and edit it.
 */
function withElseRule(config) {
    if (findElseRule(config) != null)
        return config;
    return Object.assign(Object.assign({}, config), { rules: [...config.rules, {
                id: generateRuleId(),
                match: "every",
                when: [],
                then: {
                    action: "lock"
                }
            }] });
}
/**
 * Milliseconds a tab may stay inactive before it is stale; `Infinity` when its rule never makes it
 * stale. Without a tab, returns the longest stale timeout of any rule so callers clamping all tab
 * times never cut a tab's time short.
 */
function getStaleAfterMs(config, tab) {
    if (tab != null) {
        const outcome = getTabOutcome(tab, config);
        return (outcome === null || outcome === void 0 ? void 0 : outcome.action) === "stale" ? outcome.afterSeconds * 1000 : Infinity;
    }
    const staleSeconds = config.rules.flatMap(rule => rule.then.action === "stale" ? [rule.then.afterSeconds] : []);
    return staleSeconds.length > 0 ? Math.max(...staleSeconds) * 1000 : Infinity;
}
// Whether a tab closed under its rule goes to the corral. Tabs whose rule doesn't make them stale,
// like ones closed by hand, are always saved.
function shouldSaveToCorral(tab, config) {
    const outcome = getTabOutcome(tab, config);
    return (outcome === null || outcome === void 0 ? void 0 : outcome.action) !== "stale" || outcome.save === "corral";
}
function isUrlIncludesRule(rule) {
    return rule.when.length === 1 && rule.when[0].type === "url" && rule.when[0].op === "includes" && rule.then.action === "lock";
}
function createLockRule(condition) {
    return {
        id: generateRuleId(),
        match: "every",
        when: [condition],
        then: {
            action: "lock"
        }
    };
}
function createUrlIncludesRule(value) {
    return createLockRule({
        type: "url",
        op: "includes",
        value
    });
}
const LEGACY_RULE_SETTINGS = ["filterAudio", "filterGroupedTabs", "minutesInactive", "secondsInactive", "whitelist"];
/**
 * Builds Tab Rules equivalent to the settings that preceded them: pinned tabs, then each whitelist
 * entry, then audio, then tab groups, then a final rule making every other tab stale after the
 * inactive timeout. Audio and tab group toggles that were off become no rule at all. New installs
 * get the rules built from the default settings.
 */
function buildTabRulesFromLegacySettings(legacy) {
    const whitelist = Array.isArray(legacy.whitelist) ? legacy.whitelist.filter((entry) => typeof entry === "string") : [];
    // Older versions may have stored the timeout as strings, so coerce like `stayOpen` always has.
    const afterSeconds = Math.round(Number(legacy.minutesInactive) * 60 + Number(legacy.secondsInactive));
    return {
        version: TAB_RULES_VERSION,
        rules: [createLockRule({
                type: "pinned"
            }), ...whitelist.map(createUrlIncludesRule), ...(legacy.filterAudio ? [createLockRule({
                    type: "audible"
                })] : []), ...(legacy.filterGroupedTabs ? [createLockRule({
                    type: "groupId",
                    op: "some"
                })] : []), {
                id: generateRuleId(),
                match: "every",
                when: [],
                then: {
                    action: "stale",
                    afterSeconds: Number.isFinite(afterSeconds) && afterSeconds >= 0 ? afterSeconds : DEFAULT_STALE_AFTER_SECONDS,
                    save: "corral"
                }
            }]
    };
}

;// ./app/js/util.ts
function assertUnreachable(_never, message) {
    throw new Error(message);
}
function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function extractHostname(url) {
    let hostname;
    // find & remove protocol (http, ftp, etc.) and get hostname
    if (url.indexOf("://") > -1) {
        hostname = url.split("/")[2];
    }
    else {
        hostname = url.split("/")[0];
    }
    // find & remove port number
    hostname = hostname.split(":")[0];
    // find & remove "?"
    hostname = hostname.split("?")[0];
    return hostname;
}
// Original code from https://stackoverflow.com/a/23945027/368697.
function extractRootDomain(url) {
    let domain = extractHostname(url);
    const splitArr = domain.split(".");
    const arrLen = splitArr.length;
    // extracting the root domain here if there is a subdomain
    if (arrLen > 2) {
        domain = splitArr[arrLen - 2] + "." + splitArr[arrLen - 1];
        // check to see if it's using a Country Code Top Level Domain (ccTLD) (i.e. ".me.uk")
        if (splitArr[arrLen - 1].length === 2 && splitArr[arrLen - 2].length === 2) {
            // this is using a ccTLD
            domain = splitArr[arrLen - 3] + "." + domain;
        }
    }
    return domain;
}
/**
 * Serializes closed tabs for comparison. Because the "REMOVED_SAVED_TABS" action comes from the
 * popup, the tabs to remove are serialized as strings to pass from popup -> serviceWorker and so
 * object comparison is not possible.
 */
function serializeTab(tab) {
    // @ts-expect-error `closedAt` is a TW expando property
    return `${tab.id}:${tab.windowId}:${tab.closedAt}`;
}
// Tab group IDs are only unique within a browser session, so a saved tab's `groupId` refers to a
// group that may still exist only if the tab was closed after the browser last started.
function getRestorableGroupId(tab, browserStartedAt) {
    if (browserStartedAt == null || tab.groupId == null || tab.groupId < 0)
        return null;
    // @ts-expect-error `closedAt` is a TW expando property on tabs
    const closedAt = tab.closedAt;
    return closedAt != null && closedAt >= browserStartedAt ? tab.groupId : null;
}

;// ./app/js/queries.ts
const STORAGE_SYNC_PERSIST_DEFAULTS = {
    paused: false,
    theme: "system"
};
async function getStorageSyncPersist() {
    const data = await chrome.storage.sync.get("persist:settings");
    return Object.assign({}, STORAGE_SYNC_PERSIST_DEFAULTS, data["persist:settings"]);
}
const STORAGE_LOCAL_PERSIST_DEFAULTS = {
    installDate: Date.now(),
    savedTabs: [],
    tabTimes: {},
    totalTabsRemoved: 0,
    totalTabsUnwrangled: 0,
    totalTabsWrangled: 0
};
async function getStorageLocalPersist() {
    const data = await chrome.storage.local.get("persist:localStorage");
    return Object.assign({}, STORAGE_LOCAL_PERSIST_DEFAULTS, data["persist:localStorage"]);
}

;// ./node_modules/lodash-es/_arrayPush.js
/**
 * Appends the elements of `values` to `array`.
 *
 * @private
 * @param {Array} array The array to modify.
 * @param {Array} values The values to append.
 * @returns {Array} Returns `array`.
 */
function arrayPush(array, values) {
  var index = -1,
      length = values.length,
      offset = array.length;

  while (++index < length) {
    array[offset + index] = values[index];
  }
  return array;
}

/* harmony default export */ const _arrayPush = (arrayPush);

;// ./node_modules/lodash-es/_freeGlobal.js
/** Detect free variable `global` from Node.js. */
var freeGlobal = typeof __webpack_require__.g == 'object' && __webpack_require__.g && __webpack_require__.g.Object === Object && __webpack_require__.g;

/* harmony default export */ const _freeGlobal = (freeGlobal);

;// ./node_modules/lodash-es/_root.js


/** Detect free variable `self`. */
var freeSelf = typeof self == 'object' && self && self.Object === Object && self;

/** Used as a reference to the global object. */
var root = _freeGlobal || freeSelf || Function('return this')();

/* harmony default export */ const _root = (root);

;// ./node_modules/lodash-es/_Symbol.js


/** Built-in value references. */
var _Symbol_Symbol = _root.Symbol;

/* harmony default export */ const _Symbol = (_Symbol_Symbol);

;// ./node_modules/lodash-es/_getRawTag.js


/** Used for built-in method references. */
var objectProto = Object.prototype;

/** Used to check objects for own properties. */
var _getRawTag_hasOwnProperty = objectProto.hasOwnProperty;

/**
 * Used to resolve the
 * [`toStringTag`](http://ecma-international.org/ecma-262/7.0/#sec-object.prototype.tostring)
 * of values.
 */
var nativeObjectToString = objectProto.toString;

/** Built-in value references. */
var symToStringTag = _Symbol ? _Symbol.toStringTag : undefined;

/**
 * A specialized version of `baseGetTag` which ignores `Symbol.toStringTag` values.
 *
 * @private
 * @param {*} value The value to query.
 * @returns {string} Returns the raw `toStringTag`.
 */
function getRawTag(value) {
  var isOwn = _getRawTag_hasOwnProperty.call(value, symToStringTag),
      tag = value[symToStringTag];

  try {
    value[symToStringTag] = undefined;
    var unmasked = true;
  } catch (e) {}

  var result = nativeObjectToString.call(value);
  if (unmasked) {
    if (isOwn) {
      value[symToStringTag] = tag;
    } else {
      delete value[symToStringTag];
    }
  }
  return result;
}

/* harmony default export */ const _getRawTag = (getRawTag);

;// ./node_modules/lodash-es/_objectToString.js
/** Used for built-in method references. */
var _objectToString_objectProto = Object.prototype;

/**
 * Used to resolve the
 * [`toStringTag`](http://ecma-international.org/ecma-262/7.0/#sec-object.prototype.tostring)
 * of values.
 */
var _objectToString_nativeObjectToString = _objectToString_objectProto.toString;

/**
 * Converts `value` to a string using `Object.prototype.toString`.
 *
 * @private
 * @param {*} value The value to convert.
 * @returns {string} Returns the converted string.
 */
function objectToString(value) {
  return _objectToString_nativeObjectToString.call(value);
}

/* harmony default export */ const _objectToString = (objectToString);

;// ./node_modules/lodash-es/_baseGetTag.js




/** `Object#toString` result references. */
var nullTag = '[object Null]',
    undefinedTag = '[object Undefined]';

/** Built-in value references. */
var _baseGetTag_symToStringTag = _Symbol ? _Symbol.toStringTag : undefined;

/**
 * The base implementation of `getTag` without fallbacks for buggy environments.
 *
 * @private
 * @param {*} value The value to query.
 * @returns {string} Returns the `toStringTag`.
 */
function baseGetTag(value) {
  if (value == null) {
    return value === undefined ? undefinedTag : nullTag;
  }
  return (_baseGetTag_symToStringTag && _baseGetTag_symToStringTag in Object(value))
    ? _getRawTag(value)
    : _objectToString(value);
}

/* harmony default export */ const _baseGetTag = (baseGetTag);

;// ./node_modules/lodash-es/isObjectLike.js
/**
 * Checks if `value` is object-like. A value is object-like if it's not `null`
 * and has a `typeof` result of "object".
 *
 * @static
 * @memberOf _
 * @since 4.0.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is object-like, else `false`.
 * @example
 *
 * _.isObjectLike({});
 * // => true
 *
 * _.isObjectLike([1, 2, 3]);
 * // => true
 *
 * _.isObjectLike(_.noop);
 * // => false
 *
 * _.isObjectLike(null);
 * // => false
 */
function isObjectLike(value) {
  return value != null && typeof value == 'object';
}

/* harmony default export */ const lodash_es_isObjectLike = (isObjectLike);

;// ./node_modules/lodash-es/_baseIsArguments.js



/** `Object#toString` result references. */
var argsTag = '[object Arguments]';

/**
 * The base implementation of `_.isArguments`.
 *
 * @private
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is an `arguments` object,
 */
function baseIsArguments(value) {
  return lodash_es_isObjectLike(value) && _baseGetTag(value) == argsTag;
}

/* harmony default export */ const _baseIsArguments = (baseIsArguments);

;// ./node_modules/lodash-es/isArguments.js



/** Used for built-in method references. */
var isArguments_objectProto = Object.prototype;

/** Used to check objects for own properties. */
var isArguments_hasOwnProperty = isArguments_objectProto.hasOwnProperty;

/** Built-in value references. */
var propertyIsEnumerable = isArguments_objectProto.propertyIsEnumerable;

/**
 * Checks if `value` is likely an `arguments` object.
 *
 * @static
 * @memberOf _
 * @since 0.1.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is an `arguments` object,
 *  else `false`.
 * @example
 *
 * _.isArguments(function() { return arguments; }());
 * // => true
 *
 * _.isArguments([1, 2, 3]);
 * // => false
 */
var isArguments = _baseIsArguments(function() { return arguments; }()) ? _baseIsArguments : function(value) {
  return lodash_es_isObjectLike(value) && isArguments_hasOwnProperty.call(value, 'callee') &&
    !propertyIsEnumerable.call(value, 'callee');
};

/* harmony default export */ const lodash_es_isArguments = (isArguments);

;// ./node_modules/lodash-es/isArray.js
/**
 * Checks if `value` is classified as an `Array` object.
 *
 * @static
 * @memberOf _
 * @since 0.1.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is an array, else `false`.
 * @example
 *
 * _.isArray([1, 2, 3]);
 * // => true
 *
 * _.isArray(document.body.children);
 * // => false
 *
 * _.isArray('abc');
 * // => false
 *
 * _.isArray(_.noop);
 * // => false
 */
var isArray = Array.isArray;

/* harmony default export */ const lodash_es_isArray = (isArray);

;// ./node_modules/lodash-es/_isFlattenable.js




/** Built-in value references. */
var spreadableSymbol = _Symbol ? _Symbol.isConcatSpreadable : undefined;

/**
 * Checks if `value` is a flattenable `arguments` object or array.
 *
 * @private
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is flattenable, else `false`.
 */
function isFlattenable(value) {
  return lodash_es_isArray(value) || lodash_es_isArguments(value) ||
    !!(spreadableSymbol && value && value[spreadableSymbol]);
}

/* harmony default export */ const _isFlattenable = (isFlattenable);

;// ./node_modules/lodash-es/_baseFlatten.js



/**
 * The base implementation of `_.flatten` with support for restricting flattening.
 *
 * @private
 * @param {Array} array The array to flatten.
 * @param {number} depth The maximum recursion depth.
 * @param {boolean} [predicate=isFlattenable] The function invoked per iteration.
 * @param {boolean} [isStrict] Restrict to values that pass `predicate` checks.
 * @param {Array} [result=[]] The initial result value.
 * @returns {Array} Returns the new flattened array.
 */
function baseFlatten(array, depth, predicate, isStrict, result) {
  var index = -1,
      length = array.length;

  predicate || (predicate = _isFlattenable);
  result || (result = []);

  while (++index < length) {
    var value = array[index];
    if (depth > 0 && predicate(value)) {
      if (depth > 1) {
        // Recursively flatten arrays (susceptible to call stack limits).
        baseFlatten(value, depth - 1, predicate, isStrict, result);
      } else {
        _arrayPush(result, value);
      }
    } else if (!isStrict) {
      result[result.length] = value;
    }
  }
  return result;
}

/* harmony default export */ const _baseFlatten = (baseFlatten);

;// ./node_modules/lodash-es/_arrayMap.js
/**
 * A specialized version of `_.map` for arrays without support for iteratee
 * shorthands.
 *
 * @private
 * @param {Array} [array] The array to iterate over.
 * @param {Function} iteratee The function invoked per iteration.
 * @returns {Array} Returns the new mapped array.
 */
function arrayMap(array, iteratee) {
  var index = -1,
      length = array == null ? 0 : array.length,
      result = Array(length);

  while (++index < length) {
    result[index] = iteratee(array[index], index, array);
  }
  return result;
}

/* harmony default export */ const _arrayMap = (arrayMap);

;// ./node_modules/lodash-es/isSymbol.js



/** `Object#toString` result references. */
var symbolTag = '[object Symbol]';

/**
 * Checks if `value` is classified as a `Symbol` primitive or object.
 *
 * @static
 * @memberOf _
 * @since 4.0.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is a symbol, else `false`.
 * @example
 *
 * _.isSymbol(Symbol.iterator);
 * // => true
 *
 * _.isSymbol('abc');
 * // => false
 */
function isSymbol(value) {
  return typeof value == 'symbol' ||
    (lodash_es_isObjectLike(value) && _baseGetTag(value) == symbolTag);
}

/* harmony default export */ const lodash_es_isSymbol = (isSymbol);

;// ./node_modules/lodash-es/_isKey.js



/** Used to match property names within property paths. */
var reIsDeepProp = /\.|\[(?:[^[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/,
    reIsPlainProp = /^\w*$/;

/**
 * Checks if `value` is a property name and not a property path.
 *
 * @private
 * @param {*} value The value to check.
 * @param {Object} [object] The object to query keys on.
 * @returns {boolean} Returns `true` if `value` is a property name, else `false`.
 */
function isKey(value, object) {
  if (lodash_es_isArray(value)) {
    return false;
  }
  var type = typeof value;
  if (type == 'number' || type == 'symbol' || type == 'boolean' ||
      value == null || lodash_es_isSymbol(value)) {
    return true;
  }
  return reIsPlainProp.test(value) || !reIsDeepProp.test(value) ||
    (object != null && value in Object(object));
}

/* harmony default export */ const _isKey = (isKey);

;// ./node_modules/lodash-es/isObject.js
/**
 * Checks if `value` is the
 * [language type](http://www.ecma-international.org/ecma-262/7.0/#sec-ecmascript-language-types)
 * of `Object`. (e.g. arrays, functions, objects, regexes, `new Number(0)`, and `new String('')`)
 *
 * @static
 * @memberOf _
 * @since 0.1.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is an object, else `false`.
 * @example
 *
 * _.isObject({});
 * // => true
 *
 * _.isObject([1, 2, 3]);
 * // => true
 *
 * _.isObject(_.noop);
 * // => true
 *
 * _.isObject(null);
 * // => false
 */
function isObject(value) {
  var type = typeof value;
  return value != null && (type == 'object' || type == 'function');
}

/* harmony default export */ const lodash_es_isObject = (isObject);

;// ./node_modules/lodash-es/isFunction.js



/** `Object#toString` result references. */
var asyncTag = '[object AsyncFunction]',
    funcTag = '[object Function]',
    genTag = '[object GeneratorFunction]',
    proxyTag = '[object Proxy]';

/**
 * Checks if `value` is classified as a `Function` object.
 *
 * @static
 * @memberOf _
 * @since 0.1.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is a function, else `false`.
 * @example
 *
 * _.isFunction(_);
 * // => true
 *
 * _.isFunction(/abc/);
 * // => false
 */
function isFunction(value) {
  if (!lodash_es_isObject(value)) {
    return false;
  }
  // The use of `Object#toString` avoids issues with the `typeof` operator
  // in Safari 9 which returns 'object' for typed arrays and other constructors.
  var tag = _baseGetTag(value);
  return tag == funcTag || tag == genTag || tag == asyncTag || tag == proxyTag;
}

/* harmony default export */ const lodash_es_isFunction = (isFunction);

;// ./node_modules/lodash-es/_coreJsData.js


/** Used to detect overreaching core-js shims. */
var coreJsData = _root['__core-js_shared__'];

/* harmony default export */ const _coreJsData = (coreJsData);

;// ./node_modules/lodash-es/_isMasked.js


/** Used to detect methods masquerading as native. */
var maskSrcKey = (function() {
  var uid = /[^.]+$/.exec(_coreJsData && _coreJsData.keys && _coreJsData.keys.IE_PROTO || '');
  return uid ? ('Symbol(src)_1.' + uid) : '';
}());

/**
 * Checks if `func` has its source masked.
 *
 * @private
 * @param {Function} func The function to check.
 * @returns {boolean} Returns `true` if `func` is masked, else `false`.
 */
function isMasked(func) {
  return !!maskSrcKey && (maskSrcKey in func);
}

/* harmony default export */ const _isMasked = (isMasked);

;// ./node_modules/lodash-es/_toSource.js
/** Used for built-in method references. */
var funcProto = Function.prototype;

/** Used to resolve the decompiled source of functions. */
var funcToString = funcProto.toString;

/**
 * Converts `func` to its source code.
 *
 * @private
 * @param {Function} func The function to convert.
 * @returns {string} Returns the source code.
 */
function toSource(func) {
  if (func != null) {
    try {
      return funcToString.call(func);
    } catch (e) {}
    try {
      return (func + '');
    } catch (e) {}
  }
  return '';
}

/* harmony default export */ const _toSource = (toSource);

;// ./node_modules/lodash-es/_baseIsNative.js





/**
 * Used to match `RegExp`
 * [syntax characters](http://ecma-international.org/ecma-262/7.0/#sec-patterns).
 */
var reRegExpChar = /[\\^$.*+?()[\]{}|]/g;

/** Used to detect host constructors (Safari). */
var reIsHostCtor = /^\[object .+?Constructor\]$/;

/** Used for built-in method references. */
var _baseIsNative_funcProto = Function.prototype,
    _baseIsNative_objectProto = Object.prototype;

/** Used to resolve the decompiled source of functions. */
var _baseIsNative_funcToString = _baseIsNative_funcProto.toString;

/** Used to check objects for own properties. */
var _baseIsNative_hasOwnProperty = _baseIsNative_objectProto.hasOwnProperty;

/** Used to detect if a method is native. */
var reIsNative = RegExp('^' +
  _baseIsNative_funcToString.call(_baseIsNative_hasOwnProperty).replace(reRegExpChar, '\\$&')
  .replace(/hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g, '$1.*?') + '$'
);

/**
 * The base implementation of `_.isNative` without bad shim checks.
 *
 * @private
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is a native function,
 *  else `false`.
 */
function baseIsNative(value) {
  if (!lodash_es_isObject(value) || _isMasked(value)) {
    return false;
  }
  var pattern = lodash_es_isFunction(value) ? reIsNative : reIsHostCtor;
  return pattern.test(_toSource(value));
}

/* harmony default export */ const _baseIsNative = (baseIsNative);

;// ./node_modules/lodash-es/_getValue.js
/**
 * Gets the value at `key` of `object`.
 *
 * @private
 * @param {Object} [object] The object to query.
 * @param {string} key The key of the property to get.
 * @returns {*} Returns the property value.
 */
function getValue(object, key) {
  return object == null ? undefined : object[key];
}

/* harmony default export */ const _getValue = (getValue);

;// ./node_modules/lodash-es/_getNative.js



/**
 * Gets the native function at `key` of `object`.
 *
 * @private
 * @param {Object} object The object to query.
 * @param {string} key The key of the method to get.
 * @returns {*} Returns the function if it's native, else `undefined`.
 */
function getNative(object, key) {
  var value = _getValue(object, key);
  return _baseIsNative(value) ? value : undefined;
}

/* harmony default export */ const _getNative = (getNative);

;// ./node_modules/lodash-es/_nativeCreate.js


/* Built-in method references that are verified to be native. */
var nativeCreate = _getNative(Object, 'create');

/* harmony default export */ const _nativeCreate = (nativeCreate);

;// ./node_modules/lodash-es/_hashClear.js


/**
 * Removes all key-value entries from the hash.
 *
 * @private
 * @name clear
 * @memberOf Hash
 */
function hashClear() {
  this.__data__ = _nativeCreate ? _nativeCreate(null) : {};
  this.size = 0;
}

/* harmony default export */ const _hashClear = (hashClear);

;// ./node_modules/lodash-es/_hashDelete.js
/**
 * Removes `key` and its value from the hash.
 *
 * @private
 * @name delete
 * @memberOf Hash
 * @param {Object} hash The hash to modify.
 * @param {string} key The key of the value to remove.
 * @returns {boolean} Returns `true` if the entry was removed, else `false`.
 */
function hashDelete(key) {
  var result = this.has(key) && delete this.__data__[key];
  this.size -= result ? 1 : 0;
  return result;
}

/* harmony default export */ const _hashDelete = (hashDelete);

;// ./node_modules/lodash-es/_hashGet.js


/** Used to stand-in for `undefined` hash values. */
var HASH_UNDEFINED = '__lodash_hash_undefined__';

/** Used for built-in method references. */
var _hashGet_objectProto = Object.prototype;

/** Used to check objects for own properties. */
var _hashGet_hasOwnProperty = _hashGet_objectProto.hasOwnProperty;

/**
 * Gets the hash value for `key`.
 *
 * @private
 * @name get
 * @memberOf Hash
 * @param {string} key The key of the value to get.
 * @returns {*} Returns the entry value.
 */
function hashGet(key) {
  var data = this.__data__;
  if (_nativeCreate) {
    var result = data[key];
    return result === HASH_UNDEFINED ? undefined : result;
  }
  return _hashGet_hasOwnProperty.call(data, key) ? data[key] : undefined;
}

/* harmony default export */ const _hashGet = (hashGet);

;// ./node_modules/lodash-es/_hashHas.js


/** Used for built-in method references. */
var _hashHas_objectProto = Object.prototype;

/** Used to check objects for own properties. */
var _hashHas_hasOwnProperty = _hashHas_objectProto.hasOwnProperty;

/**
 * Checks if a hash value for `key` exists.
 *
 * @private
 * @name has
 * @memberOf Hash
 * @param {string} key The key of the entry to check.
 * @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
 */
function hashHas(key) {
  var data = this.__data__;
  return _nativeCreate ? (data[key] !== undefined) : _hashHas_hasOwnProperty.call(data, key);
}

/* harmony default export */ const _hashHas = (hashHas);

;// ./node_modules/lodash-es/_hashSet.js


/** Used to stand-in for `undefined` hash values. */
var _hashSet_HASH_UNDEFINED = '__lodash_hash_undefined__';

/**
 * Sets the hash `key` to `value`.
 *
 * @private
 * @name set
 * @memberOf Hash
 * @param {string} key The key of the value to set.
 * @param {*} value The value to set.
 * @returns {Object} Returns the hash instance.
 */
function hashSet(key, value) {
  var data = this.__data__;
  this.size += this.has(key) ? 0 : 1;
  data[key] = (_nativeCreate && value === undefined) ? _hashSet_HASH_UNDEFINED : value;
  return this;
}

/* harmony default export */ const _hashSet = (hashSet);

;// ./node_modules/lodash-es/_Hash.js






/**
 * Creates a hash object.
 *
 * @private
 * @constructor
 * @param {Array} [entries] The key-value pairs to cache.
 */
function Hash(entries) {
  var index = -1,
      length = entries == null ? 0 : entries.length;

  this.clear();
  while (++index < length) {
    var entry = entries[index];
    this.set(entry[0], entry[1]);
  }
}

// Add methods to `Hash`.
Hash.prototype.clear = _hashClear;
Hash.prototype['delete'] = _hashDelete;
Hash.prototype.get = _hashGet;
Hash.prototype.has = _hashHas;
Hash.prototype.set = _hashSet;

/* harmony default export */ const _Hash = (Hash);

;// ./node_modules/lodash-es/_listCacheClear.js
/**
 * Removes all key-value entries from the list cache.
 *
 * @private
 * @name clear
 * @memberOf ListCache
 */
function listCacheClear() {
  this.__data__ = [];
  this.size = 0;
}

/* harmony default export */ const _listCacheClear = (listCacheClear);

;// ./node_modules/lodash-es/eq.js
/**
 * Performs a
 * [`SameValueZero`](http://ecma-international.org/ecma-262/7.0/#sec-samevaluezero)
 * comparison between two values to determine if they are equivalent.
 *
 * @static
 * @memberOf _
 * @since 4.0.0
 * @category Lang
 * @param {*} value The value to compare.
 * @param {*} other The other value to compare.
 * @returns {boolean} Returns `true` if the values are equivalent, else `false`.
 * @example
 *
 * var object = { 'a': 1 };
 * var other = { 'a': 1 };
 *
 * _.eq(object, object);
 * // => true
 *
 * _.eq(object, other);
 * // => false
 *
 * _.eq('a', 'a');
 * // => true
 *
 * _.eq('a', Object('a'));
 * // => false
 *
 * _.eq(NaN, NaN);
 * // => true
 */
function eq(value, other) {
  return value === other || (value !== value && other !== other);
}

/* harmony default export */ const lodash_es_eq = (eq);

;// ./node_modules/lodash-es/_assocIndexOf.js


/**
 * Gets the index at which the `key` is found in `array` of key-value pairs.
 *
 * @private
 * @param {Array} array The array to inspect.
 * @param {*} key The key to search for.
 * @returns {number} Returns the index of the matched value, else `-1`.
 */
function assocIndexOf(array, key) {
  var length = array.length;
  while (length--) {
    if (lodash_es_eq(array[length][0], key)) {
      return length;
    }
  }
  return -1;
}

/* harmony default export */ const _assocIndexOf = (assocIndexOf);

;// ./node_modules/lodash-es/_listCacheDelete.js


/** Used for built-in method references. */
var arrayProto = Array.prototype;

/** Built-in value references. */
var splice = arrayProto.splice;

/**
 * Removes `key` and its value from the list cache.
 *
 * @private
 * @name delete
 * @memberOf ListCache
 * @param {string} key The key of the value to remove.
 * @returns {boolean} Returns `true` if the entry was removed, else `false`.
 */
function listCacheDelete(key) {
  var data = this.__data__,
      index = _assocIndexOf(data, key);

  if (index < 0) {
    return false;
  }
  var lastIndex = data.length - 1;
  if (index == lastIndex) {
    data.pop();
  } else {
    splice.call(data, index, 1);
  }
  --this.size;
  return true;
}

/* harmony default export */ const _listCacheDelete = (listCacheDelete);

;// ./node_modules/lodash-es/_listCacheGet.js


/**
 * Gets the list cache value for `key`.
 *
 * @private
 * @name get
 * @memberOf ListCache
 * @param {string} key The key of the value to get.
 * @returns {*} Returns the entry value.
 */
function listCacheGet(key) {
  var data = this.__data__,
      index = _assocIndexOf(data, key);

  return index < 0 ? undefined : data[index][1];
}

/* harmony default export */ const _listCacheGet = (listCacheGet);

;// ./node_modules/lodash-es/_listCacheHas.js


/**
 * Checks if a list cache value for `key` exists.
 *
 * @private
 * @name has
 * @memberOf ListCache
 * @param {string} key The key of the entry to check.
 * @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
 */
function listCacheHas(key) {
  return _assocIndexOf(this.__data__, key) > -1;
}

/* harmony default export */ const _listCacheHas = (listCacheHas);

;// ./node_modules/lodash-es/_listCacheSet.js


/**
 * Sets the list cache `key` to `value`.
 *
 * @private
 * @name set
 * @memberOf ListCache
 * @param {string} key The key of the value to set.
 * @param {*} value The value to set.
 * @returns {Object} Returns the list cache instance.
 */
function listCacheSet(key, value) {
  var data = this.__data__,
      index = _assocIndexOf(data, key);

  if (index < 0) {
    ++this.size;
    data.push([key, value]);
  } else {
    data[index][1] = value;
  }
  return this;
}

/* harmony default export */ const _listCacheSet = (listCacheSet);

;// ./node_modules/lodash-es/_ListCache.js






/**
 * Creates an list cache object.
 *
 * @private
 * @constructor
 * @param {Array} [entries] The key-value pairs to cache.
 */
function ListCache(entries) {
  var index = -1,
      length = entries == null ? 0 : entries.length;

  this.clear();
  while (++index < length) {
    var entry = entries[index];
    this.set(entry[0], entry[1]);
  }
}

// Add methods to `ListCache`.
ListCache.prototype.clear = _listCacheClear;
ListCache.prototype['delete'] = _listCacheDelete;
ListCache.prototype.get = _listCacheGet;
ListCache.prototype.has = _listCacheHas;
ListCache.prototype.set = _listCacheSet;

/* harmony default export */ const _ListCache = (ListCache);

;// ./node_modules/lodash-es/_Map.js



/* Built-in method references that are verified to be native. */
var _Map_Map = _getNative(_root, 'Map');

/* harmony default export */ const _Map = (_Map_Map);

;// ./node_modules/lodash-es/_mapCacheClear.js




/**
 * Removes all key-value entries from the map.
 *
 * @private
 * @name clear
 * @memberOf MapCache
 */
function mapCacheClear() {
  this.size = 0;
  this.__data__ = {
    'hash': new _Hash,
    'map': new (_Map || _ListCache),
    'string': new _Hash
  };
}

/* harmony default export */ const _mapCacheClear = (mapCacheClear);

;// ./node_modules/lodash-es/_isKeyable.js
/**
 * Checks if `value` is suitable for use as unique object key.
 *
 * @private
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is suitable, else `false`.
 */
function isKeyable(value) {
  var type = typeof value;
  return (type == 'string' || type == 'number' || type == 'symbol' || type == 'boolean')
    ? (value !== '__proto__')
    : (value === null);
}

/* harmony default export */ const _isKeyable = (isKeyable);

;// ./node_modules/lodash-es/_getMapData.js


/**
 * Gets the data for `map`.
 *
 * @private
 * @param {Object} map The map to query.
 * @param {string} key The reference key.
 * @returns {*} Returns the map data.
 */
function getMapData(map, key) {
  var data = map.__data__;
  return _isKeyable(key)
    ? data[typeof key == 'string' ? 'string' : 'hash']
    : data.map;
}

/* harmony default export */ const _getMapData = (getMapData);

;// ./node_modules/lodash-es/_mapCacheDelete.js


/**
 * Removes `key` and its value from the map.
 *
 * @private
 * @name delete
 * @memberOf MapCache
 * @param {string} key The key of the value to remove.
 * @returns {boolean} Returns `true` if the entry was removed, else `false`.
 */
function mapCacheDelete(key) {
  var result = _getMapData(this, key)['delete'](key);
  this.size -= result ? 1 : 0;
  return result;
}

/* harmony default export */ const _mapCacheDelete = (mapCacheDelete);

;// ./node_modules/lodash-es/_mapCacheGet.js


/**
 * Gets the map value for `key`.
 *
 * @private
 * @name get
 * @memberOf MapCache
 * @param {string} key The key of the value to get.
 * @returns {*} Returns the entry value.
 */
function mapCacheGet(key) {
  return _getMapData(this, key).get(key);
}

/* harmony default export */ const _mapCacheGet = (mapCacheGet);

;// ./node_modules/lodash-es/_mapCacheHas.js


/**
 * Checks if a map value for `key` exists.
 *
 * @private
 * @name has
 * @memberOf MapCache
 * @param {string} key The key of the entry to check.
 * @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
 */
function mapCacheHas(key) {
  return _getMapData(this, key).has(key);
}

/* harmony default export */ const _mapCacheHas = (mapCacheHas);

;// ./node_modules/lodash-es/_mapCacheSet.js


/**
 * Sets the map `key` to `value`.
 *
 * @private
 * @name set
 * @memberOf MapCache
 * @param {string} key The key of the value to set.
 * @param {*} value The value to set.
 * @returns {Object} Returns the map cache instance.
 */
function mapCacheSet(key, value) {
  var data = _getMapData(this, key),
      size = data.size;

  data.set(key, value);
  this.size += data.size == size ? 0 : 1;
  return this;
}

/* harmony default export */ const _mapCacheSet = (mapCacheSet);

;// ./node_modules/lodash-es/_MapCache.js






/**
 * Creates a map cache object to store key-value pairs.
 *
 * @private
 * @constructor
 * @param {Array} [entries] The key-value pairs to cache.
 */
function MapCache(entries) {
  var index = -1,
      length = entries == null ? 0 : entries.length;

  this.clear();
  while (++index < length) {
    var entry = entries[index];
    this.set(entry[0], entry[1]);
  }
}

// Add methods to `MapCache`.
MapCache.prototype.clear = _mapCacheClear;
MapCache.prototype['delete'] = _mapCacheDelete;
MapCache.prototype.get = _mapCacheGet;
MapCache.prototype.has = _mapCacheHas;
MapCache.prototype.set = _mapCacheSet;

/* harmony default export */ const _MapCache = (MapCache);

;// ./node_modules/lodash-es/memoize.js


/** Error message constants. */
var FUNC_ERROR_TEXT = 'Expected a function';

/**
 * Creates a function that memoizes the result of `func`. If `resolver` is
 * provided, it determines the cache key for storing the result based on the
 * arguments provided to the memoized function. By default, the first argument
 * provided to the memoized function is used as the map cache key. The `func`
 * is invoked with the `this` binding of the memoized function.
 *
 * **Note:** The cache is exposed as the `cache` property on the memoized
 * function. Its creation may be customized by replacing the `_.memoize.Cache`
 * constructor with one whose instances implement the
 * [`Map`](http://ecma-international.org/ecma-262/7.0/#sec-properties-of-the-map-prototype-object)
 * method interface of `clear`, `delete`, `get`, `has`, and `set`.
 *
 * @static
 * @memberOf _
 * @since 0.1.0
 * @category Function
 * @param {Function} func The function to have its output memoized.
 * @param {Function} [resolver] The function to resolve the cache key.
 * @returns {Function} Returns the new memoized function.
 * @example
 *
 * var object = { 'a': 1, 'b': 2 };
 * var other = { 'c': 3, 'd': 4 };
 *
 * var values = _.memoize(_.values);
 * values(object);
 * // => [1, 2]
 *
 * values(other);
 * // => [3, 4]
 *
 * object.a = 2;
 * values(object);
 * // => [1, 2]
 *
 * // Modify the result cache.
 * values.cache.set(object, ['a', 'b']);
 * values(object);
 * // => ['a', 'b']
 *
 * // Replace `_.memoize.Cache`.
 * _.memoize.Cache = WeakMap;
 */
function memoize(func, resolver) {
  if (typeof func != 'function' || (resolver != null && typeof resolver != 'function')) {
    throw new TypeError(FUNC_ERROR_TEXT);
  }
  var memoized = function() {
    var args = arguments,
        key = resolver ? resolver.apply(this, args) : args[0],
        cache = memoized.cache;

    if (cache.has(key)) {
      return cache.get(key);
    }
    var result = func.apply(this, args);
    memoized.cache = cache.set(key, result) || cache;
    return result;
  };
  memoized.cache = new (memoize.Cache || _MapCache);
  return memoized;
}

// Expose `MapCache`.
memoize.Cache = _MapCache;

/* harmony default export */ const lodash_es_memoize = (memoize);

;// ./node_modules/lodash-es/_memoizeCapped.js


/** Used as the maximum memoize cache size. */
var MAX_MEMOIZE_SIZE = 500;

/**
 * A specialized version of `_.memoize` which clears the memoized function's
 * cache when it exceeds `MAX_MEMOIZE_SIZE`.
 *
 * @private
 * @param {Function} func The function to have its output memoized.
 * @returns {Function} Returns the new memoized function.
 */
function memoizeCapped(func) {
  var result = lodash_es_memoize(func, function(key) {
    if (cache.size === MAX_MEMOIZE_SIZE) {
      cache.clear();
    }
    return key;
  });

  var cache = result.cache;
  return result;
}

/* harmony default export */ const _memoizeCapped = (memoizeCapped);

;// ./node_modules/lodash-es/_stringToPath.js


/** Used to match property names within property paths. */
var rePropName = /[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;

/** Used to match backslashes in property paths. */
var reEscapeChar = /\\(\\)?/g;

/**
 * Converts `string` to a property path array.
 *
 * @private
 * @param {string} string The string to convert.
 * @returns {Array} Returns the property path array.
 */
var stringToPath = _memoizeCapped(function(string) {
  var result = [];
  if (string.charCodeAt(0) === 46 /* . */) {
    result.push('');
  }
  string.replace(rePropName, function(match, number, quote, subString) {
    result.push(quote ? subString.replace(reEscapeChar, '$1') : (number || match));
  });
  return result;
});

/* harmony default export */ const _stringToPath = (stringToPath);

;// ./node_modules/lodash-es/_baseToString.js





/** Used as references for various `Number` constants. */
var INFINITY = 1 / 0;

/** Used to convert symbols to primitives and strings. */
var symbolProto = _Symbol ? _Symbol.prototype : undefined,
    symbolToString = symbolProto ? symbolProto.toString : undefined;

/**
 * The base implementation of `_.toString` which doesn't convert nullish
 * values to empty strings.
 *
 * @private
 * @param {*} value The value to process.
 * @returns {string} Returns the string.
 */
function baseToString(value) {
  // Exit early for strings to avoid a performance hit in some environments.
  if (typeof value == 'string') {
    return value;
  }
  if (lodash_es_isArray(value)) {
    // Recursively convert values (susceptible to call stack limits).
    return _arrayMap(value, baseToString) + '';
  }
  if (lodash_es_isSymbol(value)) {
    return symbolToString ? symbolToString.call(value) : '';
  }
  var result = (value + '');
  return (result == '0' && (1 / value) == -INFINITY) ? '-0' : result;
}

/* harmony default export */ const _baseToString = (baseToString);

;// ./node_modules/lodash-es/toString.js


/**
 * Converts `value` to a string. An empty string is returned for `null`
 * and `undefined` values. The sign of `-0` is preserved.
 *
 * @static
 * @memberOf _
 * @since 4.0.0
 * @category Lang
 * @param {*} value The value to convert.
 * @returns {string} Returns the converted string.
 * @example
 *
 * _.toString(null);
 * // => ''
 *
 * _.toString(-0);
 * // => '-0'
 *
 * _.toString([1, 2, 3]);
 * // => '1,2,3'
 */
function toString_toString(value) {
  return value == null ? '' : _baseToString(value);
}

/* harmony default export */ const lodash_es_toString = (toString_toString);

;// ./node_modules/lodash-es/_castPath.js





/**
 * Casts `value` to a path array if it's not one.
 *
 * @private
 * @param {*} value The value to inspect.
 * @param {Object} [object] The object to query keys on.
 * @returns {Array} Returns the cast property path array.
 */
function castPath(value, object) {
  if (lodash_es_isArray(value)) {
    return value;
  }
  return _isKey(value, object) ? [value] : _stringToPath(lodash_es_toString(value));
}

/* harmony default export */ const _castPath = (castPath);

;// ./node_modules/lodash-es/_toKey.js


/** Used as references for various `Number` constants. */
var _toKey_INFINITY = 1 / 0;

/**
 * Converts `value` to a string key if it's not a string or symbol.
 *
 * @private
 * @param {*} value The value to inspect.
 * @returns {string|symbol} Returns the key.
 */
function toKey(value) {
  if (typeof value == 'string' || lodash_es_isSymbol(value)) {
    return value;
  }
  var result = (value + '');
  return (result == '0' && (1 / value) == -_toKey_INFINITY) ? '-0' : result;
}

/* harmony default export */ const _toKey = (toKey);

;// ./node_modules/lodash-es/_baseGet.js



/**
 * The base implementation of `_.get` without support for default values.
 *
 * @private
 * @param {Object} object The object to query.
 * @param {Array|string} path The path of the property to get.
 * @returns {*} Returns the resolved value.
 */
function baseGet(object, path) {
  path = _castPath(path, object);

  var index = 0,
      length = path.length;

  while (object != null && index < length) {
    object = object[_toKey(path[index++])];
  }
  return (index && index == length) ? object : undefined;
}

/* harmony default export */ const _baseGet = (baseGet);

;// ./node_modules/lodash-es/_stackClear.js


/**
 * Removes all key-value entries from the stack.
 *
 * @private
 * @name clear
 * @memberOf Stack
 */
function stackClear() {
  this.__data__ = new _ListCache;
  this.size = 0;
}

/* harmony default export */ const _stackClear = (stackClear);

;// ./node_modules/lodash-es/_stackDelete.js
/**
 * Removes `key` and its value from the stack.
 *
 * @private
 * @name delete
 * @memberOf Stack
 * @param {string} key The key of the value to remove.
 * @returns {boolean} Returns `true` if the entry was removed, else `false`.
 */
function stackDelete(key) {
  var data = this.__data__,
      result = data['delete'](key);

  this.size = data.size;
  return result;
}

/* harmony default export */ const _stackDelete = (stackDelete);

;// ./node_modules/lodash-es/_stackGet.js
/**
 * Gets the stack value for `key`.
 *
 * @private
 * @name get
 * @memberOf Stack
 * @param {string} key The key of the value to get.
 * @returns {*} Returns the entry value.
 */
function stackGet(key) {
  return this.__data__.get(key);
}

/* harmony default export */ const _stackGet = (stackGet);

;// ./node_modules/lodash-es/_stackHas.js
/**
 * Checks if a stack value for `key` exists.
 *
 * @private
 * @name has
 * @memberOf Stack
 * @param {string} key The key of the entry to check.
 * @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
 */
function stackHas(key) {
  return this.__data__.has(key);
}

/* harmony default export */ const _stackHas = (stackHas);

;// ./node_modules/lodash-es/_stackSet.js




/** Used as the size to enable large array optimizations. */
var LARGE_ARRAY_SIZE = 200;

/**
 * Sets the stack `key` to `value`.
 *
 * @private
 * @name set
 * @memberOf Stack
 * @param {string} key The key of the value to set.
 * @param {*} value The value to set.
 * @returns {Object} Returns the stack cache instance.
 */
function stackSet(key, value) {
  var data = this.__data__;
  if (data instanceof _ListCache) {
    var pairs = data.__data__;
    if (!_Map || (pairs.length < LARGE_ARRAY_SIZE - 1)) {
      pairs.push([key, value]);
      this.size = ++data.size;
      return this;
    }
    data = this.__data__ = new _MapCache(pairs);
  }
  data.set(key, value);
  this.size = data.size;
  return this;
}

/* harmony default export */ const _stackSet = (stackSet);

;// ./node_modules/lodash-es/_Stack.js







/**
 * Creates a stack cache object to store key-value pairs.
 *
 * @private
 * @constructor
 * @param {Array} [entries] The key-value pairs to cache.
 */
function Stack(entries) {
  var data = this.__data__ = new _ListCache(entries);
  this.size = data.size;
}

// Add methods to `Stack`.
Stack.prototype.clear = _stackClear;
Stack.prototype['delete'] = _stackDelete;
Stack.prototype.get = _stackGet;
Stack.prototype.has = _stackHas;
Stack.prototype.set = _stackSet;

/* harmony default export */ const _Stack = (Stack);

;// ./node_modules/lodash-es/_setCacheAdd.js
/** Used to stand-in for `undefined` hash values. */
var _setCacheAdd_HASH_UNDEFINED = '__lodash_hash_undefined__';

/**
 * Adds `value` to the array cache.
 *
 * @private
 * @name add
 * @memberOf SetCache
 * @alias push
 * @param {*} value The value to cache.
 * @returns {Object} Returns the cache instance.
 */
function setCacheAdd(value) {
  this.__data__.set(value, _setCacheAdd_HASH_UNDEFINED);
  return this;
}

/* harmony default export */ const _setCacheAdd = (setCacheAdd);

;// ./node_modules/lodash-es/_setCacheHas.js
/**
 * Checks if `value` is in the array cache.
 *
 * @private
 * @name has
 * @memberOf SetCache
 * @param {*} value The value to search for.
 * @returns {number} Returns `true` if `value` is found, else `false`.
 */
function setCacheHas(value) {
  return this.__data__.has(value);
}

/* harmony default export */ const _setCacheHas = (setCacheHas);

;// ./node_modules/lodash-es/_SetCache.js




/**
 *
 * Creates an array cache object to store unique values.
 *
 * @private
 * @constructor
 * @param {Array} [values] The values to cache.
 */
function SetCache(values) {
  var index = -1,
      length = values == null ? 0 : values.length;

  this.__data__ = new _MapCache;
  while (++index < length) {
    this.add(values[index]);
  }
}

// Add methods to `SetCache`.
SetCache.prototype.add = SetCache.prototype.push = _setCacheAdd;
SetCache.prototype.has = _setCacheHas;

/* harmony default export */ const _SetCache = (SetCache);

;// ./node_modules/lodash-es/_arraySome.js
/**
 * A specialized version of `_.some` for arrays without support for iteratee
 * shorthands.
 *
 * @private
 * @param {Array} [array] The array to iterate over.
 * @param {Function} predicate The function invoked per iteration.
 * @returns {boolean} Returns `true` if any element passes the predicate check,
 *  else `false`.
 */
function arraySome(array, predicate) {
  var index = -1,
      length = array == null ? 0 : array.length;

  while (++index < length) {
    if (predicate(array[index], index, array)) {
      return true;
    }
  }
  return false;
}

/* harmony default export */ const _arraySome = (arraySome);

;// ./node_modules/lodash-es/_cacheHas.js
/**
 * Checks if a `cache` value for `key` exists.
 *
 * @private
 * @param {Object} cache The cache to query.
 * @param {string} key The key of the entry to check.
 * @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
 */
function cacheHas(cache, key) {
  return cache.has(key);
}

/* harmony default export */ const _cacheHas = (cacheHas);

;// ./node_modules/lodash-es/_equalArrays.js




/** Used to compose bitmasks for value comparisons. */
var COMPARE_PARTIAL_FLAG = 1,
    COMPARE_UNORDERED_FLAG = 2;

/**
 * A specialized version of `baseIsEqualDeep` for arrays with support for
 * partial deep comparisons.
 *
 * @private
 * @param {Array} array The array to compare.
 * @param {Array} other The other array to compare.
 * @param {number} bitmask The bitmask flags. See `baseIsEqual` for more details.
 * @param {Function} customizer The function to customize comparisons.
 * @param {Function} equalFunc The function to determine equivalents of values.
 * @param {Object} stack Tracks traversed `array` and `other` objects.
 * @returns {boolean} Returns `true` if the arrays are equivalent, else `false`.
 */
function equalArrays(array, other, bitmask, customizer, equalFunc, stack) {
  var isPartial = bitmask & COMPARE_PARTIAL_FLAG,
      arrLength = array.length,
      othLength = other.length;

  if (arrLength != othLength && !(isPartial && othLength > arrLength)) {
    return false;
  }
  // Check that cyclic values are equal.
  var arrStacked = stack.get(array);
  var othStacked = stack.get(other);
  if (arrStacked && othStacked) {
    return arrStacked == other && othStacked == array;
  }
  var index = -1,
      result = true,
      seen = (bitmask & COMPARE_UNORDERED_FLAG) ? new _SetCache : undefined;

  stack.set(array, other);
  stack.set(other, array);

  // Ignore non-index properties.
  while (++index < arrLength) {
    var arrValue = array[index],
        othValue = other[index];

    if (customizer) {
      var compared = isPartial
        ? customizer(othValue, arrValue, index, other, array, stack)
        : customizer(arrValue, othValue, index, array, other, stack);
    }
    if (compared !== undefined) {
      if (compared) {
        continue;
      }
      result = false;
      break;
    }
    // Recursively compare arrays (susceptible to call stack limits).
    if (seen) {
      if (!_arraySome(other, function(othValue, othIndex) {
            if (!_cacheHas(seen, othIndex) &&
                (arrValue === othValue || equalFunc(arrValue, othValue, bitmask, customizer, stack))) {
              return seen.push(othIndex);
            }
          })) {
        result = false;
        break;
      }
    } else if (!(
          arrValue === othValue ||
            equalFunc(arrValue, othValue, bitmask, customizer, stack)
        )) {
      result = false;
      break;
    }
  }
  stack['delete'](array);
  stack['delete'](other);
  return result;
}

/* harmony default export */ const _equalArrays = (equalArrays);

;// ./node_modules/lodash-es/_Uint8Array.js


/** Built-in value references. */
var Uint8Array = _root.Uint8Array;

/* harmony default export */ const _Uint8Array = (Uint8Array);

;// ./node_modules/lodash-es/_mapToArray.js
/**
 * Converts `map` to its key-value pairs.
 *
 * @private
 * @param {Object} map The map to convert.
 * @returns {Array} Returns the key-value pairs.
 */
function mapToArray(map) {
  var index = -1,
      result = Array(map.size);

  map.forEach(function(value, key) {
    result[++index] = [key, value];
  });
  return result;
}

/* harmony default export */ const _mapToArray = (mapToArray);

;// ./node_modules/lodash-es/_setToArray.js
/**
 * Converts `set` to an array of its values.
 *
 * @private
 * @param {Object} set The set to convert.
 * @returns {Array} Returns the values.
 */
function setToArray(set) {
  var index = -1,
      result = Array(set.size);

  set.forEach(function(value) {
    result[++index] = value;
  });
  return result;
}

/* harmony default export */ const _setToArray = (setToArray);

;// ./node_modules/lodash-es/_equalByTag.js







/** Used to compose bitmasks for value comparisons. */
var _equalByTag_COMPARE_PARTIAL_FLAG = 1,
    _equalByTag_COMPARE_UNORDERED_FLAG = 2;

/** `Object#toString` result references. */
var boolTag = '[object Boolean]',
    dateTag = '[object Date]',
    errorTag = '[object Error]',
    mapTag = '[object Map]',
    numberTag = '[object Number]',
    regexpTag = '[object RegExp]',
    setTag = '[object Set]',
    stringTag = '[object String]',
    _equalByTag_symbolTag = '[object Symbol]';

var arrayBufferTag = '[object ArrayBuffer]',
    dataViewTag = '[object DataView]';

/** Used to convert symbols to primitives and strings. */
var _equalByTag_symbolProto = _Symbol ? _Symbol.prototype : undefined,
    symbolValueOf = _equalByTag_symbolProto ? _equalByTag_symbolProto.valueOf : undefined;

/**
 * A specialized version of `baseIsEqualDeep` for comparing objects of
 * the same `toStringTag`.
 *
 * **Note:** This function only supports comparing values with tags of
 * `Boolean`, `Date`, `Error`, `Number`, `RegExp`, or `String`.
 *
 * @private
 * @param {Object} object The object to compare.
 * @param {Object} other The other object to compare.
 * @param {string} tag The `toStringTag` of the objects to compare.
 * @param {number} bitmask The bitmask flags. See `baseIsEqual` for more details.
 * @param {Function} customizer The function to customize comparisons.
 * @param {Function} equalFunc The function to determine equivalents of values.
 * @param {Object} stack Tracks traversed `object` and `other` objects.
 * @returns {boolean} Returns `true` if the objects are equivalent, else `false`.
 */
function equalByTag(object, other, tag, bitmask, customizer, equalFunc, stack) {
  switch (tag) {
    case dataViewTag:
      if ((object.byteLength != other.byteLength) ||
          (object.byteOffset != other.byteOffset)) {
        return false;
      }
      object = object.buffer;
      other = other.buffer;

    case arrayBufferTag:
      if ((object.byteLength != other.byteLength) ||
          !equalFunc(new _Uint8Array(object), new _Uint8Array(other))) {
        return false;
      }
      return true;

    case boolTag:
    case dateTag:
    case numberTag:
      // Coerce booleans to `1` or `0` and dates to milliseconds.
      // Invalid dates are coerced to `NaN`.
      return lodash_es_eq(+object, +other);

    case errorTag:
      return object.name == other.name && object.message == other.message;

    case regexpTag:
    case stringTag:
      // Coerce regexes to strings and treat strings, primitives and objects,
      // as equal. See http://www.ecma-international.org/ecma-262/7.0/#sec-regexp.prototype.tostring
      // for more details.
      return object == (other + '');

    case mapTag:
      var convert = _mapToArray;

    case setTag:
      var isPartial = bitmask & _equalByTag_COMPARE_PARTIAL_FLAG;
      convert || (convert = _setToArray);

      if (object.size != other.size && !isPartial) {
        return false;
      }
      // Assume cyclic values are equal.
      var stacked = stack.get(object);
      if (stacked) {
        return stacked == other;
      }
      bitmask |= _equalByTag_COMPARE_UNORDERED_FLAG;

      // Recursively compare objects (susceptible to call stack limits).
      stack.set(object, other);
      var result = _equalArrays(convert(object), convert(other), bitmask, customizer, equalFunc, stack);
      stack['delete'](object);
      return result;

    case _equalByTag_symbolTag:
      if (symbolValueOf) {
        return symbolValueOf.call(object) == symbolValueOf.call(other);
      }
  }
  return false;
}

/* harmony default export */ const _equalByTag = (equalByTag);

;// ./node_modules/lodash-es/_baseGetAllKeys.js



/**
 * The base implementation of `getAllKeys` and `getAllKeysIn` which uses
 * `keysFunc` and `symbolsFunc` to get the enumerable property names and
 * symbols of `object`.
 *
 * @private
 * @param {Object} object The object to query.
 * @param {Function} keysFunc The function to get the keys of `object`.
 * @param {Function} symbolsFunc The function to get the symbols of `object`.
 * @returns {Array} Returns the array of property names and symbols.
 */
function baseGetAllKeys(object, keysFunc, symbolsFunc) {
  var result = keysFunc(object);
  return lodash_es_isArray(object) ? result : _arrayPush(result, symbolsFunc(object));
}

/* harmony default export */ const _baseGetAllKeys = (baseGetAllKeys);

;// ./node_modules/lodash-es/_arrayFilter.js
/**
 * A specialized version of `_.filter` for arrays without support for
 * iteratee shorthands.
 *
 * @private
 * @param {Array} [array] The array to iterate over.
 * @param {Function} predicate The function invoked per iteration.
 * @returns {Array} Returns the new filtered array.
 */
function arrayFilter(array, predicate) {
  var index = -1,
      length = array == null ? 0 : array.length,
      resIndex = 0,
      result = [];

  while (++index < length) {
    var value = array[index];
    if (predicate(value, index, array)) {
      result[resIndex++] = value;
    }
  }
  return result;
}

/* harmony default export */ const _arrayFilter = (arrayFilter);

;// ./node_modules/lodash-es/stubArray.js
/**
 * This method returns a new empty array.
 *
 * @static
 * @memberOf _
 * @since 4.13.0
 * @category Util
 * @returns {Array} Returns the new empty array.
 * @example
 *
 * var arrays = _.times(2, _.stubArray);
 *
 * console.log(arrays);
 * // => [[], []]
 *
 * console.log(arrays[0] === arrays[1]);
 * // => false
 */
function stubArray() {
  return [];
}

/* harmony default export */ const lodash_es_stubArray = (stubArray);

;// ./node_modules/lodash-es/_getSymbols.js



/** Used for built-in method references. */
var _getSymbols_objectProto = Object.prototype;

/** Built-in value references. */
var _getSymbols_propertyIsEnumerable = _getSymbols_objectProto.propertyIsEnumerable;

/* Built-in method references for those with the same name as other `lodash` methods. */
var nativeGetSymbols = Object.getOwnPropertySymbols;

/**
 * Creates an array of the own enumerable symbols of `object`.
 *
 * @private
 * @param {Object} object The object to query.
 * @returns {Array} Returns the array of symbols.
 */
var getSymbols = !nativeGetSymbols ? lodash_es_stubArray : function(object) {
  if (object == null) {
    return [];
  }
  object = Object(object);
  return _arrayFilter(nativeGetSymbols(object), function(symbol) {
    return _getSymbols_propertyIsEnumerable.call(object, symbol);
  });
};

/* harmony default export */ const _getSymbols = (getSymbols);

;// ./node_modules/lodash-es/_baseTimes.js
/**
 * The base implementation of `_.times` without support for iteratee shorthands
 * or max array length checks.
 *
 * @private
 * @param {number} n The number of times to invoke `iteratee`.
 * @param {Function} iteratee The function invoked per iteration.
 * @returns {Array} Returns the array of results.
 */
function baseTimes(n, iteratee) {
  var index = -1,
      result = Array(n);

  while (++index < n) {
    result[index] = iteratee(index);
  }
  return result;
}

/* harmony default export */ const _baseTimes = (baseTimes);

;// ./node_modules/lodash-es/stubFalse.js
/**
 * This method returns `false`.
 *
 * @static
 * @memberOf _
 * @since 4.13.0
 * @category Util
 * @returns {boolean} Returns `false`.
 * @example
 *
 * _.times(2, _.stubFalse);
 * // => [false, false]
 */
function stubFalse() {
  return false;
}

/* harmony default export */ const lodash_es_stubFalse = (stubFalse);

;// ./node_modules/lodash-es/isBuffer.js



/** Detect free variable `exports`. */
var freeExports = typeof exports == 'object' && exports && !exports.nodeType && exports;

/** Detect free variable `module`. */
var freeModule = freeExports && typeof module == 'object' && module && !module.nodeType && module;

/** Detect the popular CommonJS extension `module.exports`. */
var moduleExports = freeModule && freeModule.exports === freeExports;

/** Built-in value references. */
var Buffer = moduleExports ? _root.Buffer : undefined;

/* Built-in method references for those with the same name as other `lodash` methods. */
var nativeIsBuffer = Buffer ? Buffer.isBuffer : undefined;

/**
 * Checks if `value` is a buffer.
 *
 * @static
 * @memberOf _
 * @since 4.3.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is a buffer, else `false`.
 * @example
 *
 * _.isBuffer(new Buffer(2));
 * // => true
 *
 * _.isBuffer(new Uint8Array(2));
 * // => false
 */
var isBuffer = nativeIsBuffer || lodash_es_stubFalse;

/* harmony default export */ const lodash_es_isBuffer = (isBuffer);

;// ./node_modules/lodash-es/_isIndex.js
/** Used as references for various `Number` constants. */
var MAX_SAFE_INTEGER = 9007199254740991;

/** Used to detect unsigned integer values. */
var reIsUint = /^(?:0|[1-9]\d*)$/;

/**
 * Checks if `value` is a valid array-like index.
 *
 * @private
 * @param {*} value The value to check.
 * @param {number} [length=MAX_SAFE_INTEGER] The upper bounds of a valid index.
 * @returns {boolean} Returns `true` if `value` is a valid index, else `false`.
 */
function isIndex(value, length) {
  var type = typeof value;
  length = length == null ? MAX_SAFE_INTEGER : length;

  return !!length &&
    (type == 'number' ||
      (type != 'symbol' && reIsUint.test(value))) &&
        (value > -1 && value % 1 == 0 && value < length);
}

/* harmony default export */ const _isIndex = (isIndex);

;// ./node_modules/lodash-es/isLength.js
/** Used as references for various `Number` constants. */
var isLength_MAX_SAFE_INTEGER = 9007199254740991;

/**
 * Checks if `value` is a valid array-like length.
 *
 * **Note:** This method is loosely based on
 * [`ToLength`](http://ecma-international.org/ecma-262/7.0/#sec-tolength).
 *
 * @static
 * @memberOf _
 * @since 4.0.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is a valid length, else `false`.
 * @example
 *
 * _.isLength(3);
 * // => true
 *
 * _.isLength(Number.MIN_VALUE);
 * // => false
 *
 * _.isLength(Infinity);
 * // => false
 *
 * _.isLength('3');
 * // => false
 */
function isLength(value) {
  return typeof value == 'number' &&
    value > -1 && value % 1 == 0 && value <= isLength_MAX_SAFE_INTEGER;
}

/* harmony default export */ const lodash_es_isLength = (isLength);

;// ./node_modules/lodash-es/_baseIsTypedArray.js




/** `Object#toString` result references. */
var _baseIsTypedArray_argsTag = '[object Arguments]',
    arrayTag = '[object Array]',
    _baseIsTypedArray_boolTag = '[object Boolean]',
    _baseIsTypedArray_dateTag = '[object Date]',
    _baseIsTypedArray_errorTag = '[object Error]',
    _baseIsTypedArray_funcTag = '[object Function]',
    _baseIsTypedArray_mapTag = '[object Map]',
    _baseIsTypedArray_numberTag = '[object Number]',
    objectTag = '[object Object]',
    _baseIsTypedArray_regexpTag = '[object RegExp]',
    _baseIsTypedArray_setTag = '[object Set]',
    _baseIsTypedArray_stringTag = '[object String]',
    weakMapTag = '[object WeakMap]';

var _baseIsTypedArray_arrayBufferTag = '[object ArrayBuffer]',
    _baseIsTypedArray_dataViewTag = '[object DataView]',
    float32Tag = '[object Float32Array]',
    float64Tag = '[object Float64Array]',
    int8Tag = '[object Int8Array]',
    int16Tag = '[object Int16Array]',
    int32Tag = '[object Int32Array]',
    uint8Tag = '[object Uint8Array]',
    uint8ClampedTag = '[object Uint8ClampedArray]',
    uint16Tag = '[object Uint16Array]',
    uint32Tag = '[object Uint32Array]';

/** Used to identify `toStringTag` values of typed arrays. */
var typedArrayTags = {};
typedArrayTags[float32Tag] = typedArrayTags[float64Tag] =
typedArrayTags[int8Tag] = typedArrayTags[int16Tag] =
typedArrayTags[int32Tag] = typedArrayTags[uint8Tag] =
typedArrayTags[uint8ClampedTag] = typedArrayTags[uint16Tag] =
typedArrayTags[uint32Tag] = true;
typedArrayTags[_baseIsTypedArray_argsTag] = typedArrayTags[arrayTag] =
typedArrayTags[_baseIsTypedArray_arrayBufferTag] = typedArrayTags[_baseIsTypedArray_boolTag] =
typedArrayTags[_baseIsTypedArray_dataViewTag] = typedArrayTags[_baseIsTypedArray_dateTag] =
typedArrayTags[_baseIsTypedArray_errorTag] = typedArrayTags[_baseIsTypedArray_funcTag] =
typedArrayTags[_baseIsTypedArray_mapTag] = typedArrayTags[_baseIsTypedArray_numberTag] =
typedArrayTags[objectTag] = typedArrayTags[_baseIsTypedArray_regexpTag] =
typedArrayTags[_baseIsTypedArray_setTag] = typedArrayTags[_baseIsTypedArray_stringTag] =
typedArrayTags[weakMapTag] = false;

/**
 * The base implementation of `_.isTypedArray` without Node.js optimizations.
 *
 * @private
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is a typed array, else `false`.
 */
function baseIsTypedArray(value) {
  return lodash_es_isObjectLike(value) &&
    lodash_es_isLength(value.length) && !!typedArrayTags[_baseGetTag(value)];
}

/* harmony default export */ const _baseIsTypedArray = (baseIsTypedArray);

;// ./node_modules/lodash-es/_baseUnary.js
/**
 * The base implementation of `_.unary` without support for storing metadata.
 *
 * @private
 * @param {Function} func The function to cap arguments for.
 * @returns {Function} Returns the new capped function.
 */
function baseUnary(func) {
  return function(value) {
    return func(value);
  };
}

/* harmony default export */ const _baseUnary = (baseUnary);

;// ./node_modules/lodash-es/_nodeUtil.js


/** Detect free variable `exports`. */
var _nodeUtil_freeExports = typeof exports == 'object' && exports && !exports.nodeType && exports;

/** Detect free variable `module`. */
var _nodeUtil_freeModule = _nodeUtil_freeExports && typeof module == 'object' && module && !module.nodeType && module;

/** Detect the popular CommonJS extension `module.exports`. */
var _nodeUtil_moduleExports = _nodeUtil_freeModule && _nodeUtil_freeModule.exports === _nodeUtil_freeExports;

/** Detect free variable `process` from Node.js. */
var freeProcess = _nodeUtil_moduleExports && _freeGlobal.process;

/** Used to access faster Node.js helpers. */
var nodeUtil = (function() {
  try {
    // Use `util.types` for Node.js 10+.
    var types = _nodeUtil_freeModule && _nodeUtil_freeModule.require && _nodeUtil_freeModule.require('util').types;

    if (types) {
      return types;
    }

    // Legacy `process.binding('util')` for Node.js < 10.
    return freeProcess && freeProcess.binding && freeProcess.binding('util');
  } catch (e) {}
}());

/* harmony default export */ const _nodeUtil = (nodeUtil);

;// ./node_modules/lodash-es/isTypedArray.js




/* Node.js helper references. */
var nodeIsTypedArray = _nodeUtil && _nodeUtil.isTypedArray;

/**
 * Checks if `value` is classified as a typed array.
 *
 * @static
 * @memberOf _
 * @since 3.0.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is a typed array, else `false`.
 * @example
 *
 * _.isTypedArray(new Uint8Array);
 * // => true
 *
 * _.isTypedArray([]);
 * // => false
 */
var isTypedArray = nodeIsTypedArray ? _baseUnary(nodeIsTypedArray) : _baseIsTypedArray;

/* harmony default export */ const lodash_es_isTypedArray = (isTypedArray);

;// ./node_modules/lodash-es/_arrayLikeKeys.js







/** Used for built-in method references. */
var _arrayLikeKeys_objectProto = Object.prototype;

/** Used to check objects for own properties. */
var _arrayLikeKeys_hasOwnProperty = _arrayLikeKeys_objectProto.hasOwnProperty;

/**
 * Creates an array of the enumerable property names of the array-like `value`.
 *
 * @private
 * @param {*} value The value to query.
 * @param {boolean} inherited Specify returning inherited property names.
 * @returns {Array} Returns the array of property names.
 */
function arrayLikeKeys(value, inherited) {
  var isArr = lodash_es_isArray(value),
      isArg = !isArr && lodash_es_isArguments(value),
      isBuff = !isArr && !isArg && lodash_es_isBuffer(value),
      isType = !isArr && !isArg && !isBuff && lodash_es_isTypedArray(value),
      skipIndexes = isArr || isArg || isBuff || isType,
      result = skipIndexes ? _baseTimes(value.length, String) : [],
      length = result.length;

  for (var key in value) {
    if ((inherited || _arrayLikeKeys_hasOwnProperty.call(value, key)) &&
        !(skipIndexes && (
           // Safari 9 has enumerable `arguments.length` in strict mode.
           key == 'length' ||
           // Node.js 0.10 has enumerable non-index properties on buffers.
           (isBuff && (key == 'offset' || key == 'parent')) ||
           // PhantomJS 2 has enumerable non-index properties on typed arrays.
           (isType && (key == 'buffer' || key == 'byteLength' || key == 'byteOffset')) ||
           // Skip index properties.
           _isIndex(key, length)
        ))) {
      result.push(key);
    }
  }
  return result;
}

/* harmony default export */ const _arrayLikeKeys = (arrayLikeKeys);

;// ./node_modules/lodash-es/_isPrototype.js
/** Used for built-in method references. */
var _isPrototype_objectProto = Object.prototype;

/**
 * Checks if `value` is likely a prototype object.
 *
 * @private
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is a prototype, else `false`.
 */
function isPrototype(value) {
  var Ctor = value && value.constructor,
      proto = (typeof Ctor == 'function' && Ctor.prototype) || _isPrototype_objectProto;

  return value === proto;
}

/* harmony default export */ const _isPrototype = (isPrototype);

;// ./node_modules/lodash-es/_overArg.js
/**
 * Creates a unary function that invokes `func` with its argument transformed.
 *
 * @private
 * @param {Function} func The function to wrap.
 * @param {Function} transform The argument transform.
 * @returns {Function} Returns the new function.
 */
function overArg(func, transform) {
  return function(arg) {
    return func(transform(arg));
  };
}

/* harmony default export */ const _overArg = (overArg);

;// ./node_modules/lodash-es/_nativeKeys.js


/* Built-in method references for those with the same name as other `lodash` methods. */
var nativeKeys = _overArg(Object.keys, Object);

/* harmony default export */ const _nativeKeys = (nativeKeys);

;// ./node_modules/lodash-es/_baseKeys.js



/** Used for built-in method references. */
var _baseKeys_objectProto = Object.prototype;

/** Used to check objects for own properties. */
var _baseKeys_hasOwnProperty = _baseKeys_objectProto.hasOwnProperty;

/**
 * The base implementation of `_.keys` which doesn't treat sparse arrays as dense.
 *
 * @private
 * @param {Object} object The object to query.
 * @returns {Array} Returns the array of property names.
 */
function baseKeys(object) {
  if (!_isPrototype(object)) {
    return _nativeKeys(object);
  }
  var result = [];
  for (var key in Object(object)) {
    if (_baseKeys_hasOwnProperty.call(object, key) && key != 'constructor') {
      result.push(key);
    }
  }
  return result;
}

/* harmony default export */ const _baseKeys = (baseKeys);

;// ./node_modules/lodash-es/isArrayLike.js



/**
 * Checks if `value` is array-like. A value is considered array-like if it's
 * not a function and has a `value.length` that's an integer greater than or
 * equal to `0` and less than or equal to `Number.MAX_SAFE_INTEGER`.
 *
 * @static
 * @memberOf _
 * @since 4.0.0
 * @category Lang
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` is array-like, else `false`.
 * @example
 *
 * _.isArrayLike([1, 2, 3]);
 * // => true
 *
 * _.isArrayLike(document.body.children);
 * // => true
 *
 * _.isArrayLike('abc');
 * // => true
 *
 * _.isArrayLike(_.noop);
 * // => false
 */
function isArrayLike(value) {
  return value != null && lodash_es_isLength(value.length) && !lodash_es_isFunction(value);
}

/* harmony default export */ const lodash_es_isArrayLike = (isArrayLike);

;// ./node_modules/lodash-es/keys.js




/**
 * Creates an array of the own enumerable property names of `object`.
 *
 * **Note:** Non-object values are coerced to objects. See the
 * [ES spec](http://ecma-international.org/ecma-262/7.0/#sec-object.keys)
 * for more details.
 *
 * @static
 * @since 0.1.0
 * @memberOf _
 * @category Object
 * @param {Object} object The object to query.
 * @returns {Array} Returns the array of property names.
 * @example
 *
 * function Foo() {
 *   this.a = 1;
 *   this.b = 2;
 * }
 *
 * Foo.prototype.c = 3;
 *
 * _.keys(new Foo);
 * // => ['a', 'b'] (iteration order is not guaranteed)
 *
 * _.keys('hi');
 * // => ['0', '1']
 */
function keys(object) {
  return lodash_es_isArrayLike(object) ? _arrayLikeKeys(object) : _baseKeys(object);
}

/* harmony default export */ const lodash_es_keys = (keys);

;// ./node_modules/lodash-es/_getAllKeys.js




/**
 * Creates an array of own enumerable property names and symbols of `object`.
 *
 * @private
 * @param {Object} object The object to query.
 * @returns {Array} Returns the array of property names and symbols.
 */
function getAllKeys(object) {
  return _baseGetAllKeys(object, lodash_es_keys, _getSymbols);
}

/* harmony default export */ const _getAllKeys = (getAllKeys);

;// ./node_modules/lodash-es/_equalObjects.js


/** Used to compose bitmasks for value comparisons. */
var _equalObjects_COMPARE_PARTIAL_FLAG = 1;

/** Used for built-in method references. */
var _equalObjects_objectProto = Object.prototype;

/** Used to check objects for own properties. */
var _equalObjects_hasOwnProperty = _equalObjects_objectProto.hasOwnProperty;

/**
 * A specialized version of `baseIsEqualDeep` for objects with support for
 * partial deep comparisons.
 *
 * @private
 * @param {Object} object The object to compare.
 * @param {Object} other The other object to compare.
 * @param {number} bitmask The bitmask flags. See `baseIsEqual` for more details.
 * @param {Function} customizer The function to customize comparisons.
 * @param {Function} equalFunc The function to determine equivalents of values.
 * @param {Object} stack Tracks traversed `object` and `other` objects.
 * @returns {boolean} Returns `true` if the objects are equivalent, else `false`.
 */
function equalObjects(object, other, bitmask, customizer, equalFunc, stack) {
  var isPartial = bitmask & _equalObjects_COMPARE_PARTIAL_FLAG,
      objProps = _getAllKeys(object),
      objLength = objProps.length,
      othProps = _getAllKeys(other),
      othLength = othProps.length;

  if (objLength != othLength && !isPartial) {
    return false;
  }
  var index = objLength;
  while (index--) {
    var key = objProps[index];
    if (!(isPartial ? key in other : _equalObjects_hasOwnProperty.call(other, key))) {
      return false;
    }
  }
  // Check that cyclic values are equal.
  var objStacked = stack.get(object);
  var othStacked = stack.get(other);
  if (objStacked && othStacked) {
    return objStacked == other && othStacked == object;
  }
  var result = true;
  stack.set(object, other);
  stack.set(other, object);

  var skipCtor = isPartial;
  while (++index < objLength) {
    key = objProps[index];
    var objValue = object[key],
        othValue = other[key];

    if (customizer) {
      var compared = isPartial
        ? customizer(othValue, objValue, key, other, object, stack)
        : customizer(objValue, othValue, key, object, other, stack);
    }
    // Recursively compare objects (susceptible to call stack limits).
    if (!(compared === undefined
          ? (objValue === othValue || equalFunc(objValue, othValue, bitmask, customizer, stack))
          : compared
        )) {
      result = false;
      break;
    }
    skipCtor || (skipCtor = key == 'constructor');
  }
  if (result && !skipCtor) {
    var objCtor = object.constructor,
        othCtor = other.constructor;

    // Non `Object` object instances with different constructors are not equal.
    if (objCtor != othCtor &&
        ('constructor' in object && 'constructor' in other) &&
        !(typeof objCtor == 'function' && objCtor instanceof objCtor &&
          typeof othCtor == 'function' && othCtor instanceof othCtor)) {
      result = false;
    }
  }
  stack['delete'](object);
  stack['delete'](other);
  return result;
}

/* harmony default export */ const _equalObjects = (equalObjects);

;// ./node_modules/lodash-es/_DataView.js



/* Built-in method references that are verified to be native. */
var DataView = _getNative(_root, 'DataView');

/* harmony default export */ const _DataView = (DataView);

;// ./node_modules/lodash-es/_Promise.js



/* Built-in method references that are verified to be native. */
var _Promise_Promise = _getNative(_root, 'Promise');

/* harmony default export */ const _Promise = (_Promise_Promise);

;// ./node_modules/lodash-es/_Set.js



/* Built-in method references that are verified to be native. */
var _Set_Set = _getNative(_root, 'Set');

/* harmony default export */ const _Set = (_Set_Set);

;// ./node_modules/lodash-es/_WeakMap.js



/* Built-in method references that are verified to be native. */
var WeakMap = _getNative(_root, 'WeakMap');

/* harmony default export */ const _WeakMap = (WeakMap);

;// ./node_modules/lodash-es/_getTag.js








/** `Object#toString` result references. */
var _getTag_mapTag = '[object Map]',
    _getTag_objectTag = '[object Object]',
    promiseTag = '[object Promise]',
    _getTag_setTag = '[object Set]',
    _getTag_weakMapTag = '[object WeakMap]';

var _getTag_dataViewTag = '[object DataView]';

/** Used to detect maps, sets, and weakmaps. */
var dataViewCtorString = _toSource(_DataView),
    mapCtorString = _toSource(_Map),
    promiseCtorString = _toSource(_Promise),
    setCtorString = _toSource(_Set),
    weakMapCtorString = _toSource(_WeakMap);

/**
 * Gets the `toStringTag` of `value`.
 *
 * @private
 * @param {*} value The value to query.
 * @returns {string} Returns the `toStringTag`.
 */
var getTag = _baseGetTag;

// Fallback for data views, maps, sets, and weak maps in IE 11 and promises in Node.js < 6.
if ((_DataView && getTag(new _DataView(new ArrayBuffer(1))) != _getTag_dataViewTag) ||
    (_Map && getTag(new _Map) != _getTag_mapTag) ||
    (_Promise && getTag(_Promise.resolve()) != promiseTag) ||
    (_Set && getTag(new _Set) != _getTag_setTag) ||
    (_WeakMap && getTag(new _WeakMap) != _getTag_weakMapTag)) {
  getTag = function(value) {
    var result = _baseGetTag(value),
        Ctor = result == _getTag_objectTag ? value.constructor : undefined,
        ctorString = Ctor ? _toSource(Ctor) : '';

    if (ctorString) {
      switch (ctorString) {
        case dataViewCtorString: return _getTag_dataViewTag;
        case mapCtorString: return _getTag_mapTag;
        case promiseCtorString: return promiseTag;
        case setCtorString: return _getTag_setTag;
        case weakMapCtorString: return _getTag_weakMapTag;
      }
    }
    return result;
  };
}

/* harmony default export */ const _getTag = (getTag);

;// ./node_modules/lodash-es/_baseIsEqualDeep.js









/** Used to compose bitmasks for value comparisons. */
var _baseIsEqualDeep_COMPARE_PARTIAL_FLAG = 1;

/** `Object#toString` result references. */
var _baseIsEqualDeep_argsTag = '[object Arguments]',
    _baseIsEqualDeep_arrayTag = '[object Array]',
    _baseIsEqualDeep_objectTag = '[object Object]';

/** Used for built-in method references. */
var _baseIsEqualDeep_objectProto = Object.prototype;

/** Used to check objects for own properties. */
var _baseIsEqualDeep_hasOwnProperty = _baseIsEqualDeep_objectProto.hasOwnProperty;

/**
 * A specialized version of `baseIsEqual` for arrays and objects which performs
 * deep comparisons and tracks traversed objects enabling objects with circular
 * references to be compared.
 *
 * @private
 * @param {Object} object The object to compare.
 * @param {Object} other The other object to compare.
 * @param {number} bitmask The bitmask flags. See `baseIsEqual` for more details.
 * @param {Function} customizer The function to customize comparisons.
 * @param {Function} equalFunc The function to determine equivalents of values.
 * @param {Object} [stack] Tracks traversed `object` and `other` objects.
 * @returns {boolean} Returns `true` if the objects are equivalent, else `false`.
 */
function baseIsEqualDeep(object, other, bitmask, customizer, equalFunc, stack) {
  var objIsArr = lodash_es_isArray(object),
      othIsArr = lodash_es_isArray(other),
      objTag = objIsArr ? _baseIsEqualDeep_arrayTag : _getTag(object),
      othTag = othIsArr ? _baseIsEqualDeep_arrayTag : _getTag(other);

  objTag = objTag == _baseIsEqualDeep_argsTag ? _baseIsEqualDeep_objectTag : objTag;
  othTag = othTag == _baseIsEqualDeep_argsTag ? _baseIsEqualDeep_objectTag : othTag;

  var objIsObj = objTag == _baseIsEqualDeep_objectTag,
      othIsObj = othTag == _baseIsEqualDeep_objectTag,
      isSameTag = objTag == othTag;

  if (isSameTag && lodash_es_isBuffer(object)) {
    if (!lodash_es_isBuffer(other)) {
      return false;
    }
    objIsArr = true;
    objIsObj = false;
  }
  if (isSameTag && !objIsObj) {
    stack || (stack = new _Stack);
    return (objIsArr || lodash_es_isTypedArray(object))
      ? _equalArrays(object, other, bitmask, customizer, equalFunc, stack)
      : _equalByTag(object, other, objTag, bitmask, customizer, equalFunc, stack);
  }
  if (!(bitmask & _baseIsEqualDeep_COMPARE_PARTIAL_FLAG)) {
    var objIsWrapped = objIsObj && _baseIsEqualDeep_hasOwnProperty.call(object, '__wrapped__'),
        othIsWrapped = othIsObj && _baseIsEqualDeep_hasOwnProperty.call(other, '__wrapped__');

    if (objIsWrapped || othIsWrapped) {
      var objUnwrapped = objIsWrapped ? object.value() : object,
          othUnwrapped = othIsWrapped ? other.value() : other;

      stack || (stack = new _Stack);
      return equalFunc(objUnwrapped, othUnwrapped, bitmask, customizer, stack);
    }
  }
  if (!isSameTag) {
    return false;
  }
  stack || (stack = new _Stack);
  return _equalObjects(object, other, bitmask, customizer, equalFunc, stack);
}

/* harmony default export */ const _baseIsEqualDeep = (baseIsEqualDeep);

;// ./node_modules/lodash-es/_baseIsEqual.js



/**
 * The base implementation of `_.isEqual` which supports partial comparisons
 * and tracks traversed objects.
 *
 * @private
 * @param {*} value The value to compare.
 * @param {*} other The other value to compare.
 * @param {boolean} bitmask The bitmask flags.
 *  1 - Unordered comparison
 *  2 - Partial comparison
 * @param {Function} [customizer] The function to customize comparisons.
 * @param {Object} [stack] Tracks traversed `value` and `other` objects.
 * @returns {boolean} Returns `true` if the values are equivalent, else `false`.
 */
function baseIsEqual(value, other, bitmask, customizer, stack) {
  if (value === other) {
    return true;
  }
  if (value == null || other == null || (!lodash_es_isObjectLike(value) && !lodash_es_isObjectLike(other))) {
    return value !== value && other !== other;
  }
  return _baseIsEqualDeep(value, other, bitmask, customizer, baseIsEqual, stack);
}

/* harmony default export */ const _baseIsEqual = (baseIsEqual);

;// ./node_modules/lodash-es/_baseIsMatch.js



/** Used to compose bitmasks for value comparisons. */
var _baseIsMatch_COMPARE_PARTIAL_FLAG = 1,
    _baseIsMatch_COMPARE_UNORDERED_FLAG = 2;

/**
 * The base implementation of `_.isMatch` without support for iteratee shorthands.
 *
 * @private
 * @param {Object} object The object to inspect.
 * @param {Object} source The object of property values to match.
 * @param {Array} matchData The property names, values, and compare flags to match.
 * @param {Function} [customizer] The function to customize comparisons.
 * @returns {boolean} Returns `true` if `object` is a match, else `false`.
 */
function baseIsMatch(object, source, matchData, customizer) {
  var index = matchData.length,
      length = index,
      noCustomizer = !customizer;

  if (object == null) {
    return !length;
  }
  object = Object(object);
  while (index--) {
    var data = matchData[index];
    if ((noCustomizer && data[2])
          ? data[1] !== object[data[0]]
          : !(data[0] in object)
        ) {
      return false;
    }
  }
  while (++index < length) {
    data = matchData[index];
    var key = data[0],
        objValue = object[key],
        srcValue = data[1];

    if (noCustomizer && data[2]) {
      if (objValue === undefined && !(key in object)) {
        return false;
      }
    } else {
      var stack = new _Stack;
      if (customizer) {
        var result = customizer(objValue, srcValue, key, object, source, stack);
      }
      if (!(result === undefined
            ? _baseIsEqual(srcValue, objValue, _baseIsMatch_COMPARE_PARTIAL_FLAG | _baseIsMatch_COMPARE_UNORDERED_FLAG, customizer, stack)
            : result
          )) {
        return false;
      }
    }
  }
  return true;
}

/* harmony default export */ const _baseIsMatch = (baseIsMatch);

;// ./node_modules/lodash-es/_isStrictComparable.js


/**
 * Checks if `value` is suitable for strict equality comparisons, i.e. `===`.
 *
 * @private
 * @param {*} value The value to check.
 * @returns {boolean} Returns `true` if `value` if suitable for strict
 *  equality comparisons, else `false`.
 */
function isStrictComparable(value) {
  return value === value && !lodash_es_isObject(value);
}

/* harmony default export */ const _isStrictComparable = (isStrictComparable);

;// ./node_modules/lodash-es/_getMatchData.js



/**
 * Gets the property names, values, and compare flags of `object`.
 *
 * @private
 * @param {Object} object The object to query.
 * @returns {Array} Returns the match data of `object`.
 */
function getMatchData(object) {
  var result = lodash_es_keys(object),
      length = result.length;

  while (length--) {
    var key = result[length],
        value = object[key];

    result[length] = [key, value, _isStrictComparable(value)];
  }
  return result;
}

/* harmony default export */ const _getMatchData = (getMatchData);

;// ./node_modules/lodash-es/_matchesStrictComparable.js
/**
 * A specialized version of `matchesProperty` for source values suitable
 * for strict equality comparisons, i.e. `===`.
 *
 * @private
 * @param {string} key The key of the property to get.
 * @param {*} srcValue The value to match.
 * @returns {Function} Returns the new spec function.
 */
function matchesStrictComparable(key, srcValue) {
  return function(object) {
    if (object == null) {
      return false;
    }
    return object[key] === srcValue &&
      (srcValue !== undefined || (key in Object(object)));
  };
}

/* harmony default export */ const _matchesStrictComparable = (matchesStrictComparable);

;// ./node_modules/lodash-es/_baseMatches.js




/**
 * The base implementation of `_.matches` which doesn't clone `source`.
 *
 * @private
 * @param {Object} source The object of property values to match.
 * @returns {Function} Returns the new spec function.
 */
function baseMatches(source) {
  var matchData = _getMatchData(source);
  if (matchData.length == 1 && matchData[0][2]) {
    return _matchesStrictComparable(matchData[0][0], matchData[0][1]);
  }
  return function(object) {
    return object === source || _baseIsMatch(object, source, matchData);
  };
}

/* harmony default export */ const _baseMatches = (baseMatches);

;// ./node_modules/lodash-es/get.js


/**
 * Gets the value at `path` of `object`. If the resolved value is
 * `undefined`, the `defaultValue` is returned in its place.
 *
 * @static
 * @memberOf _
 * @since 3.7.0
 * @category Object
 * @param {Object} object The object to query.
 * @param {Array|string} path The path of the property to get.
 * @param {*} [defaultValue] The value returned for `undefined` resolved values.
 * @returns {*} Returns the resolved value.
 * @example
 *
 * var object = { 'a': [{ 'b': { 'c': 3 } }] };
 *
 * _.get(object, 'a[0].b.c');
 * // => 3
 *
 * _.get(object, ['a', '0', 'b', 'c']);
 * // => 3
 *
 * _.get(object, 'a.b.c', 'default');
 * // => 'default'
 */
function get(object, path, defaultValue) {
  var result = object == null ? undefined : _baseGet(object, path);
  return result === undefined ? defaultValue : result;
}

/* harmony default export */ const lodash_es_get = (get);

;// ./node_modules/lodash-es/_baseHasIn.js
/**
 * The base implementation of `_.hasIn` without support for deep paths.
 *
 * @private
 * @param {Object} [object] The object to query.
 * @param {Array|string} key The key to check.
 * @returns {boolean} Returns `true` if `key` exists, else `false`.
 */
function baseHasIn(object, key) {
  return object != null && key in Object(object);
}

/* harmony default export */ const _baseHasIn = (baseHasIn);

;// ./node_modules/lodash-es/_hasPath.js







/**
 * Checks if `path` exists on `object`.
 *
 * @private
 * @param {Object} object The object to query.
 * @param {Array|string} path The path to check.
 * @param {Function} hasFunc The function to check properties.
 * @returns {boolean} Returns `true` if `path` exists, else `false`.
 */
function hasPath(object, path, hasFunc) {
  path = _castPath(path, object);

  var index = -1,
      length = path.length,
      result = false;

  while (++index < length) {
    var key = _toKey(path[index]);
    if (!(result = object != null && hasFunc(object, key))) {
      break;
    }
    object = object[key];
  }
  if (result || ++index != length) {
    return result;
  }
  length = object == null ? 0 : object.length;
  return !!length && lodash_es_isLength(length) && _isIndex(key, length) &&
    (lodash_es_isArray(object) || lodash_es_isArguments(object));
}

/* harmony default export */ const _hasPath = (hasPath);

;// ./node_modules/lodash-es/hasIn.js



/**
 * Checks if `path` is a direct or inherited property of `object`.
 *
 * @static
 * @memberOf _
 * @since 4.0.0
 * @category Object
 * @param {Object} object The object to query.
 * @param {Array|string} path The path to check.
 * @returns {boolean} Returns `true` if `path` exists, else `false`.
 * @example
 *
 * var object = _.create({ 'a': _.create({ 'b': 2 }) });
 *
 * _.hasIn(object, 'a');
 * // => true
 *
 * _.hasIn(object, 'a.b');
 * // => true
 *
 * _.hasIn(object, ['a', 'b']);
 * // => true
 *
 * _.hasIn(object, 'b');
 * // => false
 */
function hasIn(object, path) {
  return object != null && _hasPath(object, path, _baseHasIn);
}

/* harmony default export */ const lodash_es_hasIn = (hasIn);

;// ./node_modules/lodash-es/_baseMatchesProperty.js








/** Used to compose bitmasks for value comparisons. */
var _baseMatchesProperty_COMPARE_PARTIAL_FLAG = 1,
    _baseMatchesProperty_COMPARE_UNORDERED_FLAG = 2;

/**
 * The base implementation of `_.matchesProperty` which doesn't clone `srcValue`.
 *
 * @private
 * @param {string} path The path of the property to get.
 * @param {*} srcValue The value to match.
 * @returns {Function} Returns the new spec function.
 */
function baseMatchesProperty(path, srcValue) {
  if (_isKey(path) && _isStrictComparable(srcValue)) {
    return _matchesStrictComparable(_toKey(path), srcValue);
  }
  return function(object) {
    var objValue = lodash_es_get(object, path);
    return (objValue === undefined && objValue === srcValue)
      ? lodash_es_hasIn(object, path)
      : _baseIsEqual(srcValue, objValue, _baseMatchesProperty_COMPARE_PARTIAL_FLAG | _baseMatchesProperty_COMPARE_UNORDERED_FLAG);
  };
}

/* harmony default export */ const _baseMatchesProperty = (baseMatchesProperty);

;// ./node_modules/lodash-es/identity.js
/**
 * This method returns the first argument it receives.
 *
 * @static
 * @since 0.1.0
 * @memberOf _
 * @category Util
 * @param {*} value Any value.
 * @returns {*} Returns `value`.
 * @example
 *
 * var object = { 'a': 1 };
 *
 * console.log(_.identity(object) === object);
 * // => true
 */
function identity(value) {
  return value;
}

/* harmony default export */ const lodash_es_identity = (identity);

;// ./node_modules/lodash-es/_baseProperty.js
/**
 * The base implementation of `_.property` without support for deep paths.
 *
 * @private
 * @param {string} key The key of the property to get.
 * @returns {Function} Returns the new accessor function.
 */
function baseProperty(key) {
  return function(object) {
    return object == null ? undefined : object[key];
  };
}

/* harmony default export */ const _baseProperty = (baseProperty);

;// ./node_modules/lodash-es/_basePropertyDeep.js


/**
 * A specialized version of `baseProperty` which supports deep paths.
 *
 * @private
 * @param {Array|string} path The path of the property to get.
 * @returns {Function} Returns the new accessor function.
 */
function basePropertyDeep(path) {
  return function(object) {
    return _baseGet(object, path);
  };
}

/* harmony default export */ const _basePropertyDeep = (basePropertyDeep);

;// ./node_modules/lodash-es/property.js





/**
 * Creates a function that returns the value at `path` of a given object.
 *
 * @static
 * @memberOf _
 * @since 2.4.0
 * @category Util
 * @param {Array|string} path The path of the property to get.
 * @returns {Function} Returns the new accessor function.
 * @example
 *
 * var objects = [
 *   { 'a': { 'b': 2 } },
 *   { 'a': { 'b': 1 } }
 * ];
 *
 * _.map(objects, _.property('a.b'));
 * // => [2, 1]
 *
 * _.map(_.sortBy(objects, _.property(['a', 'b'])), 'a.b');
 * // => [1, 2]
 */
function property(path) {
  return _isKey(path) ? _baseProperty(_toKey(path)) : _basePropertyDeep(path);
}

/* harmony default export */ const lodash_es_property = (property);

;// ./node_modules/lodash-es/_baseIteratee.js






/**
 * The base implementation of `_.iteratee`.
 *
 * @private
 * @param {*} [value=_.identity] The value to convert to an iteratee.
 * @returns {Function} Returns the iteratee.
 */
function baseIteratee(value) {
  // Don't store the `typeof` result in a variable to avoid a JIT bug in Safari 9.
  // See https://bugs.webkit.org/show_bug.cgi?id=156034 for more details.
  if (typeof value == 'function') {
    return value;
  }
  if (value == null) {
    return lodash_es_identity;
  }
  if (typeof value == 'object') {
    return lodash_es_isArray(value)
      ? _baseMatchesProperty(value[0], value[1])
      : _baseMatches(value);
  }
  return lodash_es_property(value);
}

/* harmony default export */ const _baseIteratee = (baseIteratee);

;// ./node_modules/lodash-es/_createBaseFor.js
/**
 * Creates a base function for methods like `_.forIn` and `_.forOwn`.
 *
 * @private
 * @param {boolean} [fromRight] Specify iterating from right to left.
 * @returns {Function} Returns the new base function.
 */
function createBaseFor(fromRight) {
  return function(object, iteratee, keysFunc) {
    var index = -1,
        iterable = Object(object),
        props = keysFunc(object),
        length = props.length;

    while (length--) {
      var key = props[fromRight ? length : ++index];
      if (iteratee(iterable[key], key, iterable) === false) {
        break;
      }
    }
    return object;
  };
}

/* harmony default export */ const _createBaseFor = (createBaseFor);

;// ./node_modules/lodash-es/_baseFor.js


/**
 * The base implementation of `baseForOwn` which iterates over `object`
 * properties returned by `keysFunc` and invokes `iteratee` for each property.
 * Iteratee functions may exit iteration early by explicitly returning `false`.
 *
 * @private
 * @param {Object} object The object to iterate over.
 * @param {Function} iteratee The function invoked per iteration.
 * @param {Function} keysFunc The function to get the keys of `object`.
 * @returns {Object} Returns `object`.
 */
var baseFor = _createBaseFor();

/* harmony default export */ const _baseFor = (baseFor);

;// ./node_modules/lodash-es/_baseForOwn.js



/**
 * The base implementation of `_.forOwn` without support for iteratee shorthands.
 *
 * @private
 * @param {Object} object The object to iterate over.
 * @param {Function} iteratee The function invoked per iteration.
 * @returns {Object} Returns `object`.
 */
function baseForOwn(object, iteratee) {
  return object && _baseFor(object, iteratee, lodash_es_keys);
}

/* harmony default export */ const _baseForOwn = (baseForOwn);

;// ./node_modules/lodash-es/_createBaseEach.js


/**
 * Creates a `baseEach` or `baseEachRight` function.
 *
 * @private
 * @param {Function} eachFunc The function to iterate over a collection.
 * @param {boolean} [fromRight] Specify iterating from right to left.
 * @returns {Function} Returns the new base function.
 */
function createBaseEach(eachFunc, fromRight) {
  return function(collection, iteratee) {
    if (collection == null) {
      return collection;
    }
    if (!lodash_es_isArrayLike(collection)) {
      return eachFunc(collection, iteratee);
    }
    var length = collection.length,
        index = fromRight ? length : -1,
        iterable = Object(collection);

    while ((fromRight ? index-- : ++index < length)) {
      if (iteratee(iterable[index], index, iterable) === false) {
        break;
      }
    }
    return collection;
  };
}

/* harmony default export */ const _createBaseEach = (createBaseEach);

;// ./node_modules/lodash-es/_baseEach.js



/**
 * The base implementation of `_.forEach` without support for iteratee shorthands.
 *
 * @private
 * @param {Array|Object} collection The collection to iterate over.
 * @param {Function} iteratee The function invoked per iteration.
 * @returns {Array|Object} Returns `collection`.
 */
var baseEach = _createBaseEach(_baseForOwn);

/* harmony default export */ const _baseEach = (baseEach);

;// ./node_modules/lodash-es/_baseMap.js



/**
 * The base implementation of `_.map` without support for iteratee shorthands.
 *
 * @private
 * @param {Array|Object} collection The collection to iterate over.
 * @param {Function} iteratee The function invoked per iteration.
 * @returns {Array} Returns the new mapped array.
 */
function baseMap(collection, iteratee) {
  var index = -1,
      result = lodash_es_isArrayLike(collection) ? Array(collection.length) : [];

  _baseEach(collection, function(value, key, collection) {
    result[++index] = iteratee(value, key, collection);
  });
  return result;
}

/* harmony default export */ const _baseMap = (baseMap);

;// ./node_modules/lodash-es/_baseSortBy.js
/**
 * The base implementation of `_.sortBy` which uses `comparer` to define the
 * sort order of `array` and replaces criteria objects with their corresponding
 * values.
 *
 * @private
 * @param {Array} array The array to sort.
 * @param {Function} comparer The function to define sort order.
 * @returns {Array} Returns `array`.
 */
function baseSortBy(array, comparer) {
  var length = array.length;

  array.sort(comparer);
  while (length--) {
    array[length] = array[length].value;
  }
  return array;
}

/* harmony default export */ const _baseSortBy = (baseSortBy);

;// ./node_modules/lodash-es/_compareAscending.js


/**
 * Compares values to sort them in ascending order.
 *
 * @private
 * @param {*} value The value to compare.
 * @param {*} other The other value to compare.
 * @returns {number} Returns the sort order indicator for `value`.
 */
function compareAscending(value, other) {
  if (value !== other) {
    var valIsDefined = value !== undefined,
        valIsNull = value === null,
        valIsReflexive = value === value,
        valIsSymbol = lodash_es_isSymbol(value);

    var othIsDefined = other !== undefined,
        othIsNull = other === null,
        othIsReflexive = other === other,
        othIsSymbol = lodash_es_isSymbol(other);

    if ((!othIsNull && !othIsSymbol && !valIsSymbol && value > other) ||
        (valIsSymbol && othIsDefined && othIsReflexive && !othIsNull && !othIsSymbol) ||
        (valIsNull && othIsDefined && othIsReflexive) ||
        (!valIsDefined && othIsReflexive) ||
        !valIsReflexive) {
      return 1;
    }
    if ((!valIsNull && !valIsSymbol && !othIsSymbol && value < other) ||
        (othIsSymbol && valIsDefined && valIsReflexive && !valIsNull && !valIsSymbol) ||
        (othIsNull && valIsDefined && valIsReflexive) ||
        (!othIsDefined && valIsReflexive) ||
        !othIsReflexive) {
      return -1;
    }
  }
  return 0;
}

/* harmony default export */ const _compareAscending = (compareAscending);

;// ./node_modules/lodash-es/_compareMultiple.js


/**
 * Used by `_.orderBy` to compare multiple properties of a value to another
 * and stable sort them.
 *
 * If `orders` is unspecified, all values are sorted in ascending order. Otherwise,
 * specify an order of "desc" for descending or "asc" for ascending sort order
 * of corresponding values.
 *
 * @private
 * @param {Object} object The object to compare.
 * @param {Object} other The other object to compare.
 * @param {boolean[]|string[]} orders The order to sort by for each property.
 * @returns {number} Returns the sort order indicator for `object`.
 */
function compareMultiple(object, other, orders) {
  var index = -1,
      objCriteria = object.criteria,
      othCriteria = other.criteria,
      length = objCriteria.length,
      ordersLength = orders.length;

  while (++index < length) {
    var result = _compareAscending(objCriteria[index], othCriteria[index]);
    if (result) {
      if (index >= ordersLength) {
        return result;
      }
      var order = orders[index];
      return result * (order == 'desc' ? -1 : 1);
    }
  }
  // Fixes an `Array#sort` bug in the JS engine embedded in Adobe applications
  // that causes it, under certain circumstances, to provide the same value for
  // `object` and `other`. See https://github.com/jashkenas/underscore/pull/1247
  // for more details.
  //
  // This also ensures a stable sort in V8 and other engines.
  // See https://bugs.chromium.org/p/v8/issues/detail?id=90 for more details.
  return object.index - other.index;
}

/* harmony default export */ const _compareMultiple = (compareMultiple);

;// ./node_modules/lodash-es/_baseOrderBy.js










/**
 * The base implementation of `_.orderBy` without param guards.
 *
 * @private
 * @param {Array|Object} collection The collection to iterate over.
 * @param {Function[]|Object[]|string[]} iteratees The iteratees to sort by.
 * @param {string[]} orders The sort orders of `iteratees`.
 * @returns {Array} Returns the new sorted array.
 */
function baseOrderBy(collection, iteratees, orders) {
  if (iteratees.length) {
    iteratees = _arrayMap(iteratees, function(iteratee) {
      if (lodash_es_isArray(iteratee)) {
        return function(value) {
          return _baseGet(value, iteratee.length === 1 ? iteratee[0] : iteratee);
        }
      }
      return iteratee;
    });
  } else {
    iteratees = [lodash_es_identity];
  }

  var index = -1;
  iteratees = _arrayMap(iteratees, _baseUnary(_baseIteratee));

  var result = _baseMap(collection, function(value, key, collection) {
    var criteria = _arrayMap(iteratees, function(iteratee) {
      return iteratee(value);
    });
    return { 'criteria': criteria, 'index': ++index, 'value': value };
  });

  return _baseSortBy(result, function(object, other) {
    return _compareMultiple(object, other, orders);
  });
}

/* harmony default export */ const _baseOrderBy = (baseOrderBy);

;// ./node_modules/lodash-es/_apply.js
/**
 * A faster alternative to `Function#apply`, this function invokes `func`
 * with the `this` binding of `thisArg` and the arguments of `args`.
 *
 * @private
 * @param {Function} func The function to invoke.
 * @param {*} thisArg The `this` binding of `func`.
 * @param {Array} args The arguments to invoke `func` with.
 * @returns {*} Returns the result of `func`.
 */
function apply(func, thisArg, args) {
  switch (args.length) {
    case 0: return func.call(thisArg);
    case 1: return func.call(thisArg, args[0]);
    case 2: return func.call(thisArg, args[0], args[1]);
    case 3: return func.call(thisArg, args[0], args[1], args[2]);
  }
  return func.apply(thisArg, args);
}

/* harmony default export */ const _apply = (apply);

;// ./node_modules/lodash-es/_overRest.js


/* Built-in method references for those with the same name as other `lodash` methods. */
var nativeMax = Math.max;

/**
 * A specialized version of `baseRest` which transforms the rest array.
 *
 * @private
 * @param {Function} func The function to apply a rest parameter to.
 * @param {number} [start=func.length-1] The start position of the rest parameter.
 * @param {Function} transform The rest array transform.
 * @returns {Function} Returns the new function.
 */
function overRest(func, start, transform) {
  start = nativeMax(start === undefined ? (func.length - 1) : start, 0);
  return function() {
    var args = arguments,
        index = -1,
        length = nativeMax(args.length - start, 0),
        array = Array(length);

    while (++index < length) {
      array[index] = args[start + index];
    }
    index = -1;
    var otherArgs = Array(start + 1);
    while (++index < start) {
      otherArgs[index] = args[index];
    }
    otherArgs[start] = transform(array);
    return _apply(func, this, otherArgs);
  };
}

/* harmony default export */ const _overRest = (overRest);

;// ./node_modules/lodash-es/constant.js
/**
 * Creates a function that returns `value`.
 *
 * @static
 * @memberOf _
 * @since 2.4.0
 * @category Util
 * @param {*} value The value to return from the new function.
 * @returns {Function} Returns the new constant function.
 * @example
 *
 * var objects = _.times(2, _.constant({ 'a': 1 }));
 *
 * console.log(objects);
 * // => [{ 'a': 1 }, { 'a': 1 }]
 *
 * console.log(objects[0] === objects[1]);
 * // => true
 */
function constant(value) {
  return function() {
    return value;
  };
}

/* harmony default export */ const lodash_es_constant = (constant);

;// ./node_modules/lodash-es/_defineProperty.js


var defineProperty = (function() {
  try {
    var func = _getNative(Object, 'defineProperty');
    func({}, '', {});
    return func;
  } catch (e) {}
}());

/* harmony default export */ const _defineProperty = (defineProperty);

;// ./node_modules/lodash-es/_baseSetToString.js




/**
 * The base implementation of `setToString` without support for hot loop shorting.
 *
 * @private
 * @param {Function} func The function to modify.
 * @param {Function} string The `toString` result.
 * @returns {Function} Returns `func`.
 */
var baseSetToString = !_defineProperty ? lodash_es_identity : function(func, string) {
  return _defineProperty(func, 'toString', {
    'configurable': true,
    'enumerable': false,
    'value': lodash_es_constant(string),
    'writable': true
  });
};

/* harmony default export */ const _baseSetToString = (baseSetToString);

;// ./node_modules/lodash-es/_shortOut.js
/** Used to detect hot functions by number of calls within a span of milliseconds. */
var HOT_COUNT = 800,
    HOT_SPAN = 16;

/* Built-in method references for those with the same name as other `lodash` methods. */
var nativeNow = Date.now;

/**
 * Creates a function that'll short out and invoke `identity` instead
 * of `func` when it's called `HOT_COUNT` or more times in `HOT_SPAN`
 * milliseconds.
 *
 * @private
 * @param {Function} func The function to restrict.
 * @returns {Function} Returns the new shortable function.
 */
function shortOut(func) {
  var count = 0,
      lastCalled = 0;

  return function() {
    var stamp = nativeNow(),
        remaining = HOT_SPAN - (stamp - lastCalled);

    lastCalled = stamp;
    if (remaining > 0) {
      if (++count >= HOT_COUNT) {
        return arguments[0];
      }
    } else {
      count = 0;
    }
    return func.apply(undefined, arguments);
  };
}

/* harmony default export */ const _shortOut = (shortOut);

;// ./node_modules/lodash-es/_setToString.js



/**
 * Sets the `toString` method of `func` to return `string`.
 *
 * @private
 * @param {Function} func The function to modify.
 * @param {Function} string The `toString` result.
 * @returns {Function} Returns `func`.
 */
var setToString = _shortOut(_baseSetToString);

/* harmony default export */ const _setToString = (setToString);

;// ./node_modules/lodash-es/_baseRest.js




/**
 * The base implementation of `_.rest` which doesn't validate or coerce arguments.
 *
 * @private
 * @param {Function} func The function to apply a rest parameter to.
 * @param {number} [start=func.length-1] The start position of the rest parameter.
 * @returns {Function} Returns the new function.
 */
function baseRest(func, start) {
  return _setToString(_overRest(func, start, lodash_es_identity), func + '');
}

/* harmony default export */ const _baseRest = (baseRest);

;// ./node_modules/lodash-es/_isIterateeCall.js





/**
 * Checks if the given arguments are from an iteratee call.
 *
 * @private
 * @param {*} value The potential iteratee value argument.
 * @param {*} index The potential iteratee index or key argument.
 * @param {*} object The potential iteratee object argument.
 * @returns {boolean} Returns `true` if the arguments are from an iteratee call,
 *  else `false`.
 */
function isIterateeCall(value, index, object) {
  if (!lodash_es_isObject(object)) {
    return false;
  }
  var type = typeof index;
  if (type == 'number'
        ? (lodash_es_isArrayLike(object) && _isIndex(index, object.length))
        : (type == 'string' && index in object)
      ) {
    return lodash_es_eq(object[index], value);
  }
  return false;
}

/* harmony default export */ const _isIterateeCall = (isIterateeCall);

;// ./node_modules/lodash-es/sortBy.js





/**
 * Creates an array of elements, sorted in ascending order by the results of
 * running each element in a collection thru each iteratee. This method
 * performs a stable sort, that is, it preserves the original sort order of
 * equal elements. The iteratees are invoked with one argument: (value).
 *
 * @static
 * @memberOf _
 * @since 0.1.0
 * @category Collection
 * @param {Array|Object} collection The collection to iterate over.
 * @param {...(Function|Function[])} [iteratees=[_.identity]]
 *  The iteratees to sort by.
 * @returns {Array} Returns the new sorted array.
 * @example
 *
 * var users = [
 *   { 'user': 'fred',   'age': 48 },
 *   { 'user': 'barney', 'age': 36 },
 *   { 'user': 'fred',   'age': 30 },
 *   { 'user': 'barney', 'age': 34 }
 * ];
 *
 * _.sortBy(users, [function(o) { return o.user; }]);
 * // => objects for [['barney', 36], ['barney', 34], ['fred', 48], ['fred', 30]]
 *
 * _.sortBy(users, ['user', 'age']);
 * // => objects for [['barney', 34], ['barney', 36], ['fred', 30], ['fred', 48]]
 */
var sortBy = _baseRest(function(collection, iteratees) {
  if (collection == null) {
    return [];
  }
  var length = iteratees.length;
  if (length > 1 && _isIterateeCall(collection, iteratees[0], iteratees[1])) {
    iteratees = [];
  } else if (length > 2 && _isIterateeCall(iteratees[0], iteratees[1], iteratees[2])) {
    iteratees = [iteratees[0]];
  }
  return _baseOrderBy(collection, _baseFlatten(iteratees, 1), []);
});

/* harmony default export */ const lodash_es_sortBy = (sortBy);

;// ./app/js/tabUtil.ts
/* unused harmony import specifier */ var ACTIVE_TAB_TIMER_FREEZE_WINDOW_MS;
var __rest = (undefined && undefined.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};






const AVERAGE_TAB_BYTES_SIZE = 600;
function findPositionByURL(savedTabs, url = "") {
    return savedTabs.findIndex((item) => item.url === url && url != null);
}
function findPositionByHostnameAndTitle(savedTabs, url = "", title = "") {
    const hostB = new URL(url).hostname;
    return savedTabs.findIndex((tab) => {
        const hostA = new URL(tab.url || "").hostname;
        return hostA === hostB && tab.title === title;
    });
}
function getURLPositionFilterByWrangleOption(savedTabs, option) {
    if (option === "hostnameAndTitleMatch") {
        return (tab) => findPositionByHostnameAndTitle(savedTabs, tab.url, tab.title);
    }
    else if (option === "exactURLMatch") {
        return (tab) => findPositionByURL(savedTabs, tab.url);
    }
    // `'withDupes'` && default
    return () => -1;
}
// Note: Mutates `storageLocalPersist`! Returns the tabs saved to the corral.
function wrangleTabs(storageLocalPersist, tabs, tabRules) {
    // No tabs, nothing to do
    if (tabs.length === 0)
        return [];
    const maxTabs = settings.get("maxTabs");
    const wrangleOption = settings.get("wrangleOption");
    const findURLPositionByWrangleOption = getURLPositionFilterByWrangleOption(storageLocalPersist.savedTabs, wrangleOption);
    const savedTabs = [];
    const tabIdsToRemove = [];
    for (let i = 0; i < tabs.length; i++) {
        // Set on every tab, saved or not, so undoing a wrangle can match it to its browser session.
        // @ts-expect-error `closedAt` is a TW expando property on tabs
        tabs[i].closedAt = Date.now();
        if (tabRules == null || shouldSaveToCorral(tabs[i], tabRules)) {
            const existingTabPosition = findURLPositionByWrangleOption(tabs[i]);
            if (existingTabPosition > -1) {
                storageLocalPersist.savedTabs.splice(existingTabPosition, 1);
            }
            storageLocalPersist.savedTabs.unshift(tabs[i]);
            savedTabs.push(tabs[i]);
        }
        storageLocalPersist.totalTabsWrangled += 1;
        const tabId = tabs[i].id;
        if (tabId != null) {
            tabIdsToRemove.push(tabId);
        }
    }
    if (tabIdsToRemove.length > 0)
        tabIdsToRemove.forEach(tabId => {
            // * Intentionally not awaiting tab removal! If removal needs to be awaited then this func
            //   must be rewritten to get store values before/after async ops.
            // * Close 1 tab at a time because if an invalid/unclosable tabId is passed in array func
            //   signature then the *whole call* fails and closes nothing. Close all tabs possible.
            //   @see https://github.com/tabwrangler/tabwrangler/issues/597
            void chrome.tabs.remove(tabId);
        });
    // Trim saved tabs to the max allocated by the setting. Browser extension storage is limited and
    // thus cannot allow saved tabs to grow indefinitely.
    if (storageLocalPersist.savedTabs.length - maxTabs > 0) {
        const tabsToTrim = storageLocalPersist.savedTabs.splice(maxTabs);
        console.log("Exceeded maxTabs (%d), trimming older tabs:", maxTabs);
        console.log(tabsToTrim.map(t => t.url));
        storageLocalPersist.savedTabs = storageLocalPersist.savedTabs.splice(0, maxTabs);
    }
    return savedTabs;
}
// Returns the tabs saved to the corral.
async function wrangleTabsAndPersist(tabs, tabRules) {
    if (tabs.length === 0)
        return [];
    const storageLocalPersist = await getStorageLocalPersist();
    const savedTabs = wrangleTabs(storageLocalPersist, tabs, tabRules);
    await chrome.storage.local.set({
        "persist:localStorage": storageLocalPersist
    });
    return savedTabs;
}
/**
 * Restarts the timer of each tab whose stale timeout got shorter than the time it has already been
 * inactive, so a Tab Rules change doesn't close it right away. Other tabs keep their progress.
 */
async function resetTabTimesPastTimeout(prev, next) {
    const [tabs, { tabTimes }] = await Promise.all([chrome.tabs.query({
            windowType: "normal"
        }), chrome.storage.local.get({
            tabTimes: {}
        })]);
    const now = Date.now();
    const tabIds = tabs.flatMap(tab => {
        const tabTime = tabTimes[String(tab.id)];
        const staleAfterMs = getStaleAfterMs(next, tab);
        return tabTime != null && now - tabTime > staleAfterMs && staleAfterMs < getStaleAfterMs(prev, tab) ? [String(tab.id)] : [];
    });
    if (tabIds.length > 0)
        await setTabTimes(tabIds, now);
}
function onNewTab(tab) {
    console.debug("[onNewTab] updating new tab", tab);
    // Track new tab's time to close.
    if (tab.id != null)
        updateLastAccessed(tab.id);
}
async function removeTab(tabId) {
    await incrementTotalTabsRemoved();
    settings.unlockTab(tabId);
    await removeTabTime(String(tabId));
}
async function updateClosedCount(showBadgeCount = settings.get("showBadgeCount")) {
    let text;
    if (showBadgeCount) {
        const localStorage = await getStorageLocalPersist();
        const savedTabsLength = localStorage.savedTabs.length;
        text = savedTabsLength === 0 ? "" : savedTabsLength.toString();
    }
    else {
        text = "";
    }
    chrome.action.setBadgeText({
        text
    });
}
async function updateLastAccessed(tabOrTabId) {
    var _a;
    let tabId;
    if (typeof tabOrTabId !== "number" && typeof tabOrTabId.id !== "number") {
        console.log("Error: `tabOrTabId.id` is not an number", tabOrTabId.id);
        return;
    }
    else if (typeof tabOrTabId === "number") {
        tabId = tabOrTabId;
        await setTabTime(String(tabId), Date.now());
    }
    else {
        tabId = tabOrTabId.id;
        await setTabTime(String(tabId), (_a = tabOrTabId === null || tabOrTabId === void 0 ? void 0 : tabOrTabId.lastAccessed) !== null && _a !== void 0 ? _a : new Date().getTime());
    }
}
function getTabLockStatus(tab, { lockedIds, lockedWindowIds, tabRules }) {
    const rule = findMatchingRule(tab, tabRules);
    if ((rule === null || rule === void 0 ? void 0 : rule.then.action) === "lock")
        return {
            locked: true,
            reason: "rule",
            rule
        };
    if (tab.id != null && lockedIds.indexOf(tab.id) !== -1)
        return {
            locked: true,
            reason: "manual"
        };
    if (lockedWindowIds.indexOf(tab.windowId) !== -1)
        return {
            locked: true,
            reason: "window"
        };
    return {
        locked: false
    };
}
function isTabLocked(tab, options) {
    return getTabLockStatus(tab, options).locked;
}
function makeTabPersistKey(tab) {
    return tab.index == null ? tab.url : `${tab.index}::${tab.url}`;
}
function makeWindowPersistKey(tabs) {
    const keys = tabs.map(makeTabPersistKey).filter((k) => k != null).sort();
    return keys.length > 0 ? keys.join("|") : undefined;
}
/**
 * Returns the ID of the tab whose timer should be frozen: the active tab in the last focused
 * window. If that window is not accessible (e.g. a private window), falls back to the tab with the
 * most time remaining.
 */
function findTabToFreeze(windows, lastFocusedWindowId, tabTimes) {
    var _a, _b, _c, _d;
    const activeTabId = (_c = (_b = (_a = windows.find(win => win.id === lastFocusedWindowId)) === null || _a === void 0 ? void 0 : _a.tabs) === null || _b === void 0 ? void 0 : _b.find(tab => tab.active)) === null || _c === void 0 ? void 0 : _c.id;
    if (activeTabId != null)
        return activeTabId;
    let newestTabId;
    let newestTime = -Infinity;
    for (const win of windows) {
        for (const tab of (_d = win.tabs) !== null && _d !== void 0 ? _d : []) {
            if (tab.id == null)
                continue;
            const time = tabTimes[tab.id];
            if (time != null && time > newestTime) {
                newestTime = time;
                newestTabId = tab.id;
            }
        }
    }
    return newestTabId;
}
function shouldFreezeActiveTabTimer(timeRemainingSeconds) {
    return timeRemainingSeconds >= ACTIVE_TAB_TIMER_FREEZE_WINDOW_MS / 1000;
}
function filterUnlockedTabs(tabs, lockSettings) {
    return tabs.filter(tab => !isTabLocked(tab, lockSettings));
}
function findTabsToCloseCandidates(tabTimes, tabs) {
    const now = Date.now();
    const minTabs = settings.get("minTabs");
    const unlockedTabs = filterUnlockedTabs(tabs, {
        lockedIds: settings.get("lockedIds"),
        lockedWindowIds: settings.get("lockedWindowIds"),
        tabRules: settings.get("tabRules")
    });
    if (unlockedTabs.length - minTabs <= 0)
        return [];
    const candidates = unlockedTabs.filter(tab => {
        const tabTime = tab.id == null ? undefined : tabTimes[tab.id];
        return tabTime != null && tabTime < now - settings.stayOpen(tab);
    });
    candidates.sort((a, b) => {
        if (a.lastAccessed == null || b.lastAccessed == null)
            return 0;
        return a.lastAccessed - b.lastAccessed;
    });
    return candidates.splice(0, unlockedTabs.length - minTabs);
}
/**
 * Tabs "Wrangle Now" would close: ignores time remaining and closes unlocked tabs with the least
 * time remaining until only `minTabs` unlocked tabs are left, respecting `minTabsStrategy`. Tabs
 * that are not closed keep their current time remaining.
 */
function findTabsToWrangleNow(tabTimes, tabs, protectedTabId, _a) {
    var _b;
    var { minTabs, minTabsStrategy } = _a, lockSettings = __rest(_a, ["minTabs", "minTabsStrategy"]);
    const now = Date.now();
    // Each tab's rule sets its own timeout, so the time it goes stale orders tabs by time remaining.
    function staleAt(tab) {
        var _a;
        return ((_a = tabTimes[tab.id]) !== null && _a !== void 0 ? _a : now) + getStaleAfterMs(lockSettings.tabRules, tab);
    }
    function findInGroup(groupTabs) {
        const unlockedTabs = filterUnlockedTabs(groupTabs, lockSettings);
        const excess = unlockedTabs.length - minTabs;
        if (excess <= 0)
            return [];
        return lodash_es_sortBy(unlockedTabs.filter(tab => tab.id != null && tab.id !== protectedTabId), staleAt).slice(0, excess);
    }
    switch (minTabsStrategy) {
        case "allWindows":
            return findInGroup(tabs);
        case "givenWindow":
            {
                const tabsByWindowId = new Map();
                for (const tab of tabs) {
                    const windowTabs = (_b = tabsByWindowId.get(tab.windowId)) !== null && _b !== void 0 ? _b : [];
                    windowTabs.push(tab);
                    tabsByWindowId.set(tab.windowId, windowTabs);
                }
                return Array.from(tabsByWindowId.values()).flatMap(findInGroup);
            }
        default:
            minTabsStrategy;
            return [];
    }
}
function sessionFuzzyMatchesTab(session, tab) {
    // Sessions' `lastModified` is only accurate to the second in Chrome whereas `closedAt` is
    // accurate to the millisecond. Convert to ms if needed.
    const lastModifiedMs = session.lastModified < 10000000000 ? session.lastModified * 1000 : session.lastModified;
    return session.tab != null && (
    // Tabs with no favIcons have the value `undefined`, but once converted into a session the tab
    // has an empty string (`''`) as its favIcon value. Account for that case for "equality".
    session.tab.favIconUrl === tab.favIconUrl || session.tab.favIconUrl === "" && tab.favIconUrl == null) && session.tab.title === tab.title && session.tab.url === tab.url &&
        // Ensure the browser's last modified time is within 1s of Tab Wrangler's close to as a fuzzy,
        // but likely always correct, match.
        // @ts-expect-error `closedAt` is a TW expando property on tabs
        Math.abs(lastModifiedMs - tab.closedAt) < 1000;
}

;// ./app/js/menus.ts




class Menus {
    // Note: intended to be called only once, which is why this function is static. Context menus
    // should be once when the extension is installed.
    static async create() {
        // Failsafe: remove all context menus before creating new ones in case `install` gets called
        // twice. Why does it get called twice? Unknown but have seen it happen and don't want it to
        // break installation.
        await Menus.destroy();
        console.debug("[menus] Creating context menu");
        let contexts;
        if (false) // removed by dead control flow
{}
        else {
            contexts = ["page"];
        }
        chrome.contextMenus.create({
            contexts,
            id: "corralTab",
            title: chrome.i18n.getMessage("contextMenu_corralTab"),
            type: "normal"
        });
        chrome.contextMenus.create({
            contexts,
            id: "separator",
            type: "separator"
        });
        chrome.contextMenus.create({
            contexts,
            id: "lockTab",
            title: chrome.i18n.getMessage("contextMenu_lockTab"),
            type: "checkbox"
        });
        chrome.contextMenus.create({
            contexts,
            id: "lockDomain",
            title: chrome.i18n.getMessage("contextMenu_lockDomain"),
            type: "checkbox"
        });
    }
    static destroy() {
        return new Promise(resolve => {
            console.debug("[menus] Removing context menu");
            chrome.contextMenus.removeAll(resolve);
        });
    }
    constructor() {
        chrome.contextMenus.onClicked.addListener(this.onClicked.bind(this));
    }
    corralTab(_onClickData, tab) {
        if (tab == null)
            return;
        wrangleTabsAndPersist([tab]);
    }
    lockTab(_onClickData, tab) {
        if ((tab === null || tab === void 0 ? void 0 : tab.id) == null)
            return;
        settings.lockTab(tab);
    }
    lockDomain({ wasChecked }, tab) {
        // Tabs don't necessarily have URLs. In those cases there is no domain to lock.
        if ((tab === null || tab === void 0 ? void 0 : tab.url) == null)
            return;
        // If the URL doesn't match our regexp for discovering the domain, do nothing because we have no
        // domain to lock.
        const domain = getDomain(tab.url);
        if (domain == null)
            return;
        const tabRules = settings.get("tabRules");
        settings.set("tabRules", Object.assign(Object.assign({}, tabRules), { rules: wasChecked ? tabRules.rules.filter(rule => !isDomainLockRule(rule, domain)) : [createUrlIncludesRule(domain), ...tabRules.rules] }));
    }
    async onClicked(info, tab) {
        // A click can be what starts the service worker. Without loaded settings, locking a domain
        // would save the default rules over the user's.
        await Promise.all([settings.init(), tabGroupTitles.init()]);
        switch (info.menuItemId) {
            case "corralTab":
                this.corralTab(info, tab);
                break;
            case "lockDomain":
                this.lockDomain(info, tab);
                break;
            case "lockTab":
                this.lockTab(info, tab);
                break;
            default:
                // No-op, no known item was clicked so there is nothing to do.
                break;
        }
    }
    updateContextMenus(tabId) {
        // Sets the title again for each page.
        chrome.tabs.get(tabId, tab => {
            if (tab == null || tab.url == null)
                return;
            const currentDomain = getDomain(tab.url);
            if (currentDomain == null)
                return;
            console.debug("[menus] Updating context menu for tab ID ", tabId);
            chrome.contextMenus.update("lockDomain", {
                checked: settings.get("tabRules").rules.some(rule => isDomainLockRule(rule, currentDomain)),
                title: chrome.i18n.getMessage("contextMenu_lockSpecificDomain", currentDomain) || ""
            });
            chrome.contextMenus.update("lockTab", {
                checked: settings.isTabLocked(tab)
            });
        });
    }
}
function isDomainLockRule(rule, domain) {
    return isUrlIncludesRule(rule) && rule.when[0].value === domain;
}
function getDomain(url) {
    const match = url.match(/[^:]+:\/\/([^/]+)\//);
    return match == null ? null : match[1];
}

;// ./app/js/settings.ts




const defaultLockedIds = [];
const defaultLockedWindowIds = [];
const SETTINGS_DEFAULTS = {
    // Hours of each day Tab Wrangler runs. Outside them it is paused.
    activeHours: ALWAYS_ACTIVE_HOURS,
    // Saved sort order for list of closed tabs. When null, default sort is used (resverse chrono.)
    corralTabSortOrder: null,
    // Create a context menu for accessing Tab Wrangler functionality on click
    createContextMenu: true,
    // wait 1 second before updating an active tab
    debounceOnActivated: true,
    // Superseded by `tabRules`; read only to migrate.
    filterAudio: true,
    // Superseded by `tabRules`; read only to migrate.
    filterGroupedTabs: false,
    // An array of tabids which have been explicitly locked by the user.
    lockedIds: defaultLockedIds,
    // An array of windowids that have been explicitly locked by the user.
    lockedWindowIds: defaultLockedWindowIds,
    // Saved sort order for list of open tabs. When null, default sort is used (tab order)
    lockTabSortOrder: null,
    // Max number of tabs stored before the list starts getting truncated.
    maxTabs: 1000,
    // Stop acting if there are only minTabs tabs open.
    minTabs: 20,
    // Strategy for counting minTabs
    // * "allWindows" - sum tabs across all open browser windows
    // * "givenWindow" (default) - count tabs within any given window
    minTabsStrategy: "givenWindow",
    // Superseded by `tabRules`; read only to migrate.
    minutesInactive: 60,
    // Stop tab timers from counting down while the browser is idle. Requires the "idle" permission.
    pauseWhenIdle: false,
    // Save closed tabs in between browser sessions.
    purgeClosedTabs: false,
    // Superseded by `tabRules`; read only to migrate.
    secondsInactive: 0,
    // When true, shows the number of closed tabs in the list as a badge on the browser icon.
    showBadgeCount: false,
    // Rules deciding which tabs are locked and when the rest become stale. Equivalent to the defaults
    // of the legacy settings they replace.
    tabRules: {
        version: TAB_RULES_VERSION,
        rules: [{
                id: "pinned",
                match: "every",
                when: [{
                        type: "pinned"
                    }],
                then: {
                    action: "lock"
                }
            }, {
                id: "audible",
                match: "every",
                when: [{
                        type: "audible"
                    }],
                then: {
                    action: "lock"
                }
            }, {
                id: "about",
                match: "every",
                when: [{
                        type: "url",
                        op: "includes",
                        value: "about:"
                    }],
                then: {
                    action: "lock"
                }
            }, {
                id: "chrome",
                match: "every",
                when: [{
                        type: "url",
                        op: "includes",
                        value: "chrome://"
                    }],
                then: {
                    action: "lock"
                }
            }, {
                id: "else",
                match: "every",
                when: [],
                then: {
                    action: "stale",
                    afterSeconds: DEFAULT_STALE_AFTER_SECONDS,
                    save: "corral"
                }
            }]
    },
    // Superseded by `tabRules`; read only to migrate.
    whitelist: ["about:", "chrome://"],
    // Allow duplicate entries in the closed/wrangled tabs list
    wrangleOption: "withDupes"
};
const LOCK_TAB_SORT_ORDERS = ["alpha", "chrono", "reverseAlpha", "reverseChrono", "reverseTabOrder", "tabOrder"];
const MIN_TABS_STRATEGIES = ["allWindows", "givenWindow"];
const WRANGLE_OPTIONS = ["exactURLMatch", "hostnameAndTitleMatch", "withDupes"];
function isBoolean(value) {
    return typeof value === "boolean";
}
function isCount(value, min) {
    return typeof value === "number" && Number.isInteger(value) && value >= min;
}
/**
 * How each setting is checked when it comes from outside the extension, like an imported file, or
 * `null` for a setting that is not exported or imported:
 *
 * - `lockedIds` and `lockedWindowIds` are tab and window IDs, which belong to one browser session.
 * - `filterAudio`, `filterGroupedTabs`, `minutesInactive`, `secondsInactive` and `whitelist` are
 *   superseded by `tabRules`, which is exported as the rules in effect.
 *
 * Every setting is listed, so a new one cannot be added without deciding which it is.
 */
const PORTABLE_SETTING_CHECKS = {
    activeHours: isActiveHours,
    corralTabSortOrder: value => value === null || typeof value === "string",
    createContextMenu: isBoolean,
    debounceOnActivated: isBoolean,
    filterAudio: null,
    filterGroupedTabs: null,
    lockedIds: null,
    lockedWindowIds: null,
    lockTabSortOrder: value => value === null || LOCK_TAB_SORT_ORDERS.includes(value),
    maxTabs: value => isCount(value, 1),
    minTabs: value => isCount(value, 0),
    minTabsStrategy: value => MIN_TABS_STRATEGIES.includes(value),
    minutesInactive: null,
    pauseWhenIdle: isBoolean,
    purgeClosedTabs: isBoolean,
    secondsInactive: null,
    showBadgeCount: isBoolean,
    tabRules: isTabRulesConfig,
    whitelist: null,
    wrangleOption: value => WRANGLE_OPTIONS.includes(value)
};
// The settings that are exported and imported.
const PORTABLE_SETTING_KEYS = Object.keys(PORTABLE_SETTING_CHECKS).filter(key => PORTABLE_SETTING_CHECKS[key] != null);
/**
 * Returns a setting from outside the extension as the value to store, or `undefined` when this
 * version cannot use it: a setting it does not have, one that is not portable, or a value it does
 * not recognize, like an option added by a newer version.
 */
function parsePortableSetting(key, value) {
    if (!Object.prototype.hasOwnProperty.call(PORTABLE_SETTING_CHECKS, key))
        return undefined;
    const isValid = PORTABLE_SETTING_CHECKS[key];
    if (isValid == null)
        return undefined;
    // The options page saves number inputs as the strings they hold, so a stored count can be "20".
    const parsed = (key === "maxTabs" || key === "minTabs") && typeof value === "string" && value.trim() !== "" ? Number(value) : value;
    return isValid(parsed) ? parsed : undefined;
}
/**
 * Tab Rules equivalent to the legacy settings stored in sync storage, or null when none are stored
 * and the default rules apply. Legacy settings that were never changed use their defaults.
 */
function buildTabRulesFromStoredLegacySettings(stored) {
    var _a, _b, _c, _d, _e;
    if (LEGACY_RULE_SETTINGS.every(key => stored[key] == null))
        return null;
    return buildTabRulesFromLegacySettings({
        filterAudio: (_a = stored.filterAudio) !== null && _a !== void 0 ? _a : SETTINGS_DEFAULTS.filterAudio,
        filterGroupedTabs: (_b = stored.filterGroupedTabs) !== null && _b !== void 0 ? _b : SETTINGS_DEFAULTS.filterGroupedTabs,
        minutesInactive: (_c = stored.minutesInactive) !== null && _c !== void 0 ? _c : SETTINGS_DEFAULTS.minutesInactive,
        secondsInactive: (_d = stored.secondsInactive) !== null && _d !== void 0 ? _d : SETTINGS_DEFAULTS.secondsInactive,
        whitelist: (_e = stored.whitelist) !== null && _e !== void 0 ? _e : SETTINGS_DEFAULTS.whitelist
    });
}
const LEGACY_RULE_SETTINGS_SET = new Set(LEGACY_RULE_SETTINGS);
// This is a SINGLETON! It is imported both by backgrounnd.ts and by popup.tsx and used in both
// environments.
const Settings = {
    // Keys changed while loading, which the load must not overwrite with its older snapshot. Only set
    // while loading.
    _initChangedKeys: null,
    _initPromise: undefined,
    _listeners: {},
    // Values in sync storage without defaults, which decide where Tab Rules come from.
    _stored: {},
    cache: Object.assign({}, SETTINGS_DEFAULTS),
    // Loads all settings from sync storage into the cache. Later changes, including those made in
    // another extension page, arrive through `_onStorageChanged`.
    init() {
        if (this._initPromise != null)
            return this._initPromise;
        const initChangedKeys = new Set();
        this._initChangedKeys = initChangedKeys;
        this._initPromise = (async () => {
            const items = await chrome.storage.sync.get(Object.keys(SETTINGS_DEFAULTS));
            for (const [key, value] of Object.entries(items)) {
                if (initChangedKeys.has(key))
                    continue;
                Object.assign(this._stored, {
                    [key]: value
                });
                if (key !== "tabRules")
                    Object.assign(this.cache, {
                        [key]: value
                    });
            }
            if (!initChangedKeys.has("tabRules"))
                this.cache.tabRules = this._loadTabRules();
            this._initChangedKeys = null;
        })();
        return this._initPromise;
    },
    _onStorageChanged(changes, areaName) {
        var _a;
        if (areaName !== "sync")
            return;
        const keys = Object.keys(changes).filter((key) => key in SETTINGS_DEFAULTS);
        // `newValue` is undefined when the key was removed from storage.
        for (const key of keys) {
            (_a = this._initChangedKeys) === null || _a === void 0 ? void 0 : _a.add(key);
            const { newValue } = changes[key];
            if (newValue == null)
                delete this._stored[key];
            else
                Object.assign(this._stored, {
                    [key]: newValue
                });
            if (key !== "tabRules")
                Object.assign(this.cache, {
                    [key]: newValue !== null && newValue !== void 0 ? newValue : SETTINGS_DEFAULTS[key]
                });
        }
        // Until Tab Rules are first saved, they follow the legacy settings.
        if (keys.some(key => key === "tabRules" || this._stored.tabRules == null && LEGACY_RULE_SETTINGS_SET.has(key))) {
            this.cache.tabRules = this._loadTabRules();
            if (!keys.includes("tabRules"))
                keys.push("tabRules");
        }
        keys.forEach(key => { var _a; return (_a = this._listeners[key]) === null || _a === void 0 ? void 0 : _a.forEach(l => l()); });
    },
    _loadTabRules() {
        const stored = this._stored.tabRules;
        return stored == null ? this.getLegacyTabRules() : withElseRule(stored);
    },
    // The Tab Rules in effect until they are first saved, by `migrateSync` or by the user.
    getLegacyTabRules() {
        var _a;
        return (_a = buildTabRulesFromStoredLegacySettings(this._stored)) !== null && _a !== void 0 ? _a : SETTINGS_DEFAULTS.tabRules;
    },
    async cleanupLockedIds(tabs) {
        if (this.cache.lockedIds == null)
            return;
        // Remove any tab IDs from the `lockedIds` list that no longer exist so the collection does not
        // grow unbounded. This also ensures tab IDs that are reused are not inadvertently locked.
        const currTabIds = new Set(tabs.map(tab => tab.id));
        const nextLockedIds = this.cache.lockedIds.filter(lockedId => {
            const lockedIdExists = currTabIds.has(lockedId);
            if (!lockedIdExists)
                console.debug(`Locked tab ID ${lockedId} no longer exists; removing from 'lockedIds' list`);
            return lockedIdExists;
        });
        await this.set("lockedIds", nextLockedIds);
    },
    get(key) {
        return this.cache[key];
    },
    getTabLockStatus(tab) {
        // Intentionally excludes `lockedWindowIds` so the UI checkbox reflects individual tab lock
        // state only. Window lock state is passed separately as a prop in the UI.
        return getTabLockStatus(tab, {
            lockedIds: this.get("lockedIds"),
            lockedWindowIds: [],
            tabRules: this.get("tabRules")
        });
    },
    isTabLocked(tab) {
        return this.getTabLockStatus(tab).locked;
    },
    isTabManuallyLockable(tab) {
        const status = this.getTabLockStatus(tab);
        return !status.locked || status.reason === "manual";
    },
    lockTab(tab) {
        if (tab.id == null || tab.id <= 0)
            return Promise.resolve();
        const lockedIds = this.get("lockedIds");
        if (lockedIds.indexOf(tab.id) !== -1)
            return Promise.resolve();
        return this.set("lockedIds", [...lockedIds, tab.id]);
    },
    lockTabs(tabs) {
        const lockedIds = this.get("lockedIds");
        const nextLockedIds = [...lockedIds];
        for (const tab of tabs)
            if (tab.id != null && tab.id > 0 && nextLockedIds.indexOf(tab.id) === -1)
                nextLockedIds.push(tab.id);
        return this.set("lockedIds", nextLockedIds);
    },
    lockWindows(windowIds) {
        const lockedWindowIds = this.get("lockedWindowIds");
        const nextLockedWindowIds = [...lockedWindowIds];
        for (const id of windowIds)
            if (id > 0 && nextLockedWindowIds.indexOf(id) === -1)
                nextLockedWindowIds.push(id);
        return this.set("lockedWindowIds", nextLockedWindowIds);
    },
    lockWindow(windowId) {
        const lockedWindowIds = this.get("lockedWindowIds");
        const nextLockedWindowIds = [...lockedWindowIds];
        if (windowId > 0 && nextLockedWindowIds.indexOf(windowId) === -1) {
            nextLockedWindowIds.push(windowId);
        }
        return this.set("lockedWindowIds", nextLockedWindowIds);
    },
    toggleWindow(windowId) {
        const lockedWindowIds = this.get("lockedWindowIds");
        const index = lockedWindowIds.indexOf(windowId);
        return index === -1 ? this.lockWindow(windowId) : this.unlockWindow(windowId);
    },
    unlockWindow(windowId) {
        const lockedWindowIds = this.get("lockedWindowIds");
        const index = lockedWindowIds.indexOf(windowId);
        if (index === -1)
            return Promise.resolve();
        const nextLockedWindowIds = [...lockedWindowIds];
        nextLockedWindowIds.splice(index, 1);
        console.info(`[unlockWindow] Removed window ID ${windowId}`);
        return this.set("lockedWindowIds", nextLockedWindowIds);
    },
    // Magic setter functions keyed by setting name. When `set` is called for one of these keys,
    // the setter is invoked instead of writing directly to storage.
    _setters: {
        createContextMenu(nextCreateContextMenu) {
            if (nextCreateContextMenu)
                Menus.create();
            else
                Menus.destroy();
            return Settings.setValue("createContextMenu", nextCreateContextMenu);
        },
        maxTabs(maxTabs) {
            const storageQuota = Settings._getStorageQuota();
            const tabsUpperBound = Math.floor(storageQuota / AVERAGE_TAB_BYTES_SIZE);
            if (isNaN(maxTabs) || maxTabs < 1) {
                throw Error(chrome.i18n.getMessage("settings_setmaxTabs_error_invalid") || "Error: settings.setmaxTabs");
            }
            else if (maxTabs > tabsUpperBound) {
                throw Error(chrome.i18n.getMessage("settings_setmaxTabs_error_too_big", [tabsUpperBound.toString(), storageQuota.toString()]) || "Error: settings.setmaxTabs");
            }
            return Settings.setValue("maxTabs", maxTabs);
        },
        minTabs(minTabs) {
            if (isNaN(minTabs) || minTabs < 0) {
                throw Error(chrome.i18n.getMessage("settings_setminTabs_error") || "Error: settings.setminTabs");
            }
            return Settings.setValue("minTabs", minTabs);
        }
    },
    set(key, value) {
        const setter = this._setters[key];
        if (setter != null) {
            return setter(value);
        }
        else {
            return Settings.setValue(key, value);
        }
    },
    _getStorageQuota() {
        const quota = chrome.storage.local.QUOTA_BYTES;
        if (quota === undefined) {
            // Firefox doesn't implement QUOTA_BYTES
            // According to https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/storage/local
            // it'll use the "same storage limits as applied to IndexedDB databases"
            // According to https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria#how_much_data_can_be_stored
            // that should be "10% of the total disk size where the profile of the user is store"
            // But to be conservative, and since that's the documented limit for window.localStorage, we're going to limit it to 5MiB
            return 5 * 1024 * 1024;
        }
        else {
            return quota;
        }
    },
    subscribe(key, listener) {
        let set = this._listeners[key];
        if (set == null) {
            set = new Set();
            this._listeners[key] = set;
        }
        set.add(listener);
        return () => { var _a; return (_a = this._listeners[key]) === null || _a === void 0 ? void 0 : _a.delete(listener); };
    },
    setValue(key, value) {
        var _a, _b;
        (_a = this._initChangedKeys) === null || _a === void 0 ? void 0 : _a.add(key);
        this._stored[key] = value;
        this.cache[key] = key === "tabRules" ? withElseRule(value) : value;
        (_b = this._listeners[key]) === null || _b === void 0 ? void 0 : _b.forEach(l => l());
        return chrome.storage.sync.set({
            [key]: value
        });
    },
    /**
     * Returns the number of milliseconds a tab may stay inactive before it is stale. Without a tab,
     * returns the longest such duration of any rule.
     */
    stayOpen(tab) {
        return getStaleAfterMs(this.get("tabRules"), tab);
    },
    toggleTabs(tabs) {
        return Promise.all(tabs.map(tab => {
            if (tab.id == null)
                return Promise.resolve();
            else if (this.isTabLocked(tab))
                return this.unlockTab(tab.id);
            else
                return this.lockTab(tab);
        }));
    },
    unlockTab(tabId) {
        const lockedIds = this.get("lockedIds");
        const index = lockedIds.indexOf(tabId);
        if (index === -1)
            return Promise.resolve();
        const nextLockedIds = [...lockedIds];
        nextLockedIds.splice(index, 1);
        return this.set("lockedIds", nextLockedIds);
    }
};
// Register when the module loads so a service worker adds it synchronously as required by
// Chrome's [service worker documentation][0].
// [0]: https://developer.chrome.com/docs/extensions/get-started/tutorial/service-worker-events
chrome.storage.onChanged.addListener((changes, areaName) => {
    Settings._onStorageChanged(changes, areaName);
});
/* harmony default export */ const settings = (Settings);

;// ./app/js/actions/localStorageActions.ts
/* unused harmony import specifier */ var localStorageActions_serializeTab;
/* unused harmony import specifier */ var ASYNC_LOCK;
/* unused harmony import specifier */ var localStorageActions_getStorageLocalPersist;




function removeAllSavedTabs() {
    return storage_ASYNC_LOCK.acquire("persist:localStorage", async () => {
        const localStorage = await getStorageLocalPersist();
        await chrome.storage.local.set({
            "persist:localStorage": Object.assign(Object.assign({}, localStorage), { savedTabs: [] })
        });
    });
}
function removeSavedTabs(tabs) {
    return ASYNC_LOCK.acquire("persist:localStorage", async () => {
        const localStorage = await localStorageActions_getStorageLocalPersist();
        const removedTabsSet = new Set(tabs.map(localStorageActions_serializeTab));
        // * Remove any tabs that are not in the action's array of tabs.
        const nextSavedTabs = localStorage.savedTabs.filter(tab => !removedTabsSet.has(localStorageActions_serializeTab(tab)));
        await chrome.storage.local.set({
            "persist:localStorage": Object.assign(Object.assign({}, localStorage), { savedTabs: nextSavedTabs })
        });
    });
}
function insertSavedTabsAt(tabsWithIndices) {
    return ASYNC_LOCK.acquire("persist:localStorage", async () => {
        const localStorage = await localStorageActions_getStorageLocalPersist();
        const savedTabs = [...localStorage.savedTabs];
        // Sort by index ascending so insertions don't affect subsequent indices
        const sorted = [...tabsWithIndices].sort((a, b) => a.index - b.index);
        // Insert each tab at its original index
        sorted.forEach(({ tab, index }) => {
            // Clamp index to valid range in case array has changed
            const insertAt = Math.min(index, savedTabs.length);
            savedTabs.splice(insertAt, 0, tab);
        });
        await chrome.storage.local.set({
            "persist:localStorage": Object.assign(Object.assign({}, localStorage), { savedTabs })
        });
    });
}
function setSavedTabs(savedTabs) {
    return ASYNC_LOCK.acquire("persist:localStorage", async () => {
        const localStorage = await localStorageActions_getStorageLocalPersist();
        await chrome.storage.local.set({
            "persist:localStorage": Object.assign(Object.assign({}, localStorage), { savedTabs })
        });
    });
}
function addSavedTabs(tabs) {
    return ASYNC_LOCK.acquire("persist:localStorage", async () => {
        const localStorage = await localStorageActions_getStorageLocalPersist();
        const existingTabsSet = new Set(localStorage.savedTabs.map(localStorageActions_serializeTab));
        // Only add tabs that don't already exist
        const tabsToAdd = tabs.filter(tab => !existingTabsSet.has(localStorageActions_serializeTab(tab)));
        await chrome.storage.local.set({
            "persist:localStorage": Object.assign(Object.assign({}, localStorage), { savedTabs: [...localStorage.savedTabs, ...tabsToAdd] })
        });
    });
}
function openTabs(tabs) {
    return Promise.all(tabs.map(tab => chrome.tabs.create({
        active: false,
        url: tab.url
    })));
}
function setTabTime(tabId, tabTime) {
    return storage_ASYNC_LOCK.acquire("local.tabTimes", async () => {
        const { tabTimes } = await chrome.storage.local.get({
            tabTimes: {}
        });
        await chrome.storage.local.set({
            tabTimes: Object.assign(Object.assign({}, tabTimes), { [tabId]: tabTime })
        });
    });
}
function shiftTabTimes(pausedAtMs) {
    return storage_ASYNC_LOCK.acquire("local.tabTimes", async () => {
        const { tabTimes } = await chrome.storage.local.get({
            tabTimes: {}
        });
        const now = Date.now();
        const deltaMs = now - pausedAtMs;
        const shifted = {};
        const minShiftedTimeMs = now - settings.stayOpen();
        for (const [tabId, tabTimeMs] of Object.entries(tabTimes)) {
            // Timers do not count down while paused: a tab resumes with the time it had remaining when
            // paused, and a tab activated during the pause resumes with a full timer.
            const shiftedTimeMs = Math.min(tabTimeMs, pausedAtMs) + deltaMs;
            // Clamp new tabTimes to `stayOpen` setting in case the setting changed while paused
            shifted[tabId] = Math.max(shiftedTimeMs, minShiftedTimeMs);
        }
        console.debug(`[shiftTabTimes] Shifted tabTimes by ${deltaMs}ms pause`);
        await chrome.storage.local.set({
            tabTimes: shifted
        });
    });
}
function setTabTimes(tabIds, tabTime) {
    return storage_ASYNC_LOCK.acquire("local.tabTimes", async () => {
        const { tabTimes } = await chrome.storage.local.get({
            tabTimes: {}
        });
        tabIds.forEach(tabId => {
            tabTimes[tabId] = tabTime;
        });
        await chrome.storage.local.set({
            tabTimes
        });
    });
}
function incrementTotalTabsRemoved() {
    return storage_ASYNC_LOCK.acquire("persist:localStorage", async () => {
        const localStorage = await getStorageLocalPersist();
        await chrome.storage.local.set({
            "persist:localStorage": Object.assign(Object.assign({}, localStorage), { totalTabsRemoved: localStorage.totalTabsRemoved + 1 })
        });
    });
}
function removeTabTime(tabId) {
    return storage_ASYNC_LOCK.acquire("local.tabTimes", async () => {
        const { tabTimes } = await chrome.storage.local.get({
            tabTimes: {}
        });
        delete tabTimes[tabId];
        await chrome.storage.local.set({
            tabTimes
        });
    });
}
async function unwrangleTabs(sessionTabs) {
    await storage_ASYNC_LOCK.acquire("persist:localStorage", async () => {
        const localStorage = await getStorageLocalPersist();
        const installDate = localStorage.installDate;
        let countableTabsUnwrangled = 0;
        sessionTabs.forEach(sessionTab => {
            // Count only those tabs closed after install date because users who upgrade will not have
            // an accurate count of all tabs closed. The updaters' install dates will be the date of
            // the upgrade, after which point TW will keep an accurate count of closed tabs.
            // @ts-expect-error `closedAt` is a TW expando property on tabs
            if (sessionTab.tab.closedAt >= installDate)
                countableTabsUnwrangled++;
        });
        const removedTabsSet = new Set(sessionTabs.map(sessionTab => serializeTab(sessionTab.tab)));
        // * Remove any tabs that are not in the action's array of tabs.
        const nextSavedTabs = localStorage.savedTabs.filter(tab => !removedTabsSet.has(serializeTab(tab)));
        const totalTabsUnwrangled = localStorage.totalTabsUnwrangled;
        await chrome.storage.local.set({
            "persist:localStorage": Object.assign(Object.assign({}, localStorage), { savedTabs: nextSavedTabs, totalTabsUnwrangled: totalTabsUnwrangled + countableTabsUnwrangled })
        });
    });
    const { browserStartedAt } = await chrome.storage.local.get("browserStartedAt");
    await Promise.all(sessionTabs.map(async (sessionTab) => {
        const restoredTab = await restoreSessionTab(sessionTab);
        if (restoredTab != null)
            await regroupRestoredTab(restoredTab, getRestorableGroupId(sessionTab.tab, browserStartedAt));
    }));
}
async function restoreSessionTab(sessionTab) {
    var _a, _b;
    const sessionId = (_b = (_a = sessionTab.session) === null || _a === void 0 ? void 0 : _a.tab) === null || _b === void 0 ? void 0 : _b.sessionId;
    if (sessionId != null) {
        try {
            const restoredSession = await chrome.sessions.restore(sessionId);
            return restoredSession.tab;
        }
        catch (error) {
            // The session list the popup matched against can be stale, e.g. the browser already
            // restored that session, so the ID is no longer valid
            console.log(`[restoreSessionTab] Failed to restore session ${sessionId}, opening URL`, error);
        }
    }
    return chrome.tabs.create({
        active: false,
        pinned: sessionTab.tab.pinned,
        url: sessionTab.tab.url
    });
}
async function regroupRestoredTab(restoredTab, groupId) {
    if (chrome.tabGroups == null || restoredTab.id == null || groupId == null ||
        // The browser's own session restore may have already put the tab back in a group
        restoredTab.groupId != null && restoredTab.groupId >= 0)
        return;
    try {
        await chrome.tabGroups.get(groupId);
    }
    catch (_a) {
        // The group no longer exists, e.g. it was closed or emptied when its last tab was wrangled
        return;
    }
    try {
        await chrome.tabs.group({
            groupId,
            tabIds: restoredTab.id
        });
        console.info(`[regroupRestoredTab] Added tab ${restoredTab.id} to group ${groupId}`);
    }
    catch (error) {
        console.log(`[regroupRestoredTab] Failed to add tab to group ${groupId}`, error);
    }
}

// EXTERNAL MODULE: ./node_modules/async-lock/index.js
var async_lock = __webpack_require__(8465);
var async_lock_default = /*#__PURE__*/__webpack_require__.n(async_lock);
// EXTERNAL MODULE: ./node_modules/react/index.js
var react = __webpack_require__(6540);
;// ./app/js/storage.ts
/* unused harmony import specifier */ var _c;
/* unused harmony import specifier */ var storage_shiftTabTimes;
/* unused harmony import specifier */ var storage_setTabTime;
/* unused harmony import specifier */ var storage_SETTINGS_DEFAULTS;
/* unused harmony import specifier */ var useQuery;
/* unused harmony import specifier */ var useQueryClient;
/* unused harmony import specifier */ var storage_getStorageSyncPersist;
/* unused harmony import specifier */ var useEffect;
var storage_rest = (undefined && undefined.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};









/* Give an (arbitrary) maxExecutionTime to ensure no dead locks occur. Throwing an error is better
 * than a permanent deadlock. */
const storage_ASYNC_LOCK = new (async_lock_default())({
    maxExecutionTime: 5000
});
const STORAGE_LOCAL_VERSION = 1;
async function migrateLocal() {
    const { storageVersion } = await chrome.storage.local.get("storageVersion");
    // New installation or migrating from unversioned -> versioned
    if (storageVersion == null) {
        // Move `tabTimes` from legacy "redux-persist" object into a root key so it can be read/written
        // without having to read the entirety of stored tabs.
        await storage_ASYNC_LOCK.acquire(["local.tabTimes", "persist:localStorage"], async () => {
            let nextTabTimes;
            const data = await chrome.storage.local.get("persist:localStorage");
            const persistLocalStorage = data["persist:localStorage"];
            if (persistLocalStorage != null && "tabTimes" in persistLocalStorage) {
                nextTabTimes = persistLocalStorage.tabTimes;
                delete persistLocalStorage.tabTimes;
                await chrome.storage.local.set({
                    "persist:localStorage": persistLocalStorage
                });
            }
            else {
                nextTabTimes = {};
            }
            await chrome.storage.local.set({
                storageVersion: STORAGE_LOCAL_VERSION,
                tabTimes: nextTabTimes
            });
        });
        console.debug("[migrateLocal]: Migrated to version 1");
    }
}
/**
 * Migrates settings in sync storage. Each step detects whether it already ran from the synced data
 * itself rather than a version marker in local storage, so a second device updating later cannot
 * overwrite what the first device migrated and the user has since edited.
 */
async function migrateSync() {
    var _a;
    // Replaces `filterAudio`, `filterGroupedTabs`, `minutesInactive`, `secondsInactive`, and
    // `whitelist` with `tabRules`. The legacy settings are left in place so downgrading keeps working.
    const _b = await chrome.storage.sync.get([...LEGACY_RULE_SETTINGS, "tabRules"]), { tabRules } = _b, stored = storage_rest(_b, ["tabRules"]);
    if (tabRules != null)
        return;
    // New installs, and users who never changed the legacy settings, store nothing and get the
    // default rules from `settings`. On a new device, synced legacy settings may not have arrived
    // yet, and storing the defaults would keep them from ever being migrated.
    const nextTabRules = buildTabRulesFromStoredLegacySettings(stored);
    if (nextTabRules == null)
        return;
    // A long whitelist can produce rules over the sync quota for one item. Writing them would
    // reject, so leave `settings` deriving them from the legacy settings instead.
    const bytes = new TextEncoder().encode(`tabRules${JSON.stringify(nextTabRules)}`).length;
    if (bytes > ((_a = chrome.storage.sync.QUOTA_BYTES_PER_ITEM) !== null && _a !== void 0 ? _a : 8192)) {
        console.warn(`[migrateSync]: Tab Rules (${bytes} bytes) exceed the sync quota; not migrating`);
        return;
    }
    await chrome.storage.sync.set({
        tabRules: nextTabRules
    });
    console.debug("[migrateSync]: Migrated legacy settings to Tab Rules");
}
function mutateStorageSyncPersist({ key, value }) {
    return storage_ASYNC_LOCK.acquire("persist:settings", async () => {
        const data = await chrome.storage.sync.get({
            "persist:settings": {}
        });
        return chrome.storage.sync.set({
            "persist:settings": Object.assign(Object.assign({}, data["persist:settings"]), { [key]: value })
        });
    });
}
/**
 * Records when the browser became idle. Once it is no longer idle, shifts tab times so time spent
 * idle does not count against them (same as unpausing).
 */
async function setIdle(idle) {
    const { idleAt } = await chrome.storage.local.get({
        idleAt: null
    });
    if (idle && idleAt == null) {
        await chrome.storage.local.set({
            idleAt: Date.now()
        });
    }
    else if (!idle && idleAt != null) {
        await shiftTabTimes(idleAt);
        await chrome.storage.local.remove("idleAt");
    }
}
const CLOCK_STATE_DEFAULTS = {
    clockCheckedAt: null,
    idleAt: null,
    pausedAt: null
};
/**
 * Returns `tabTime` shifted so time outside active hours until `untilMs` does not count against it,
 * starting from `clockCheckedAt` or the tab's own time if later. Time after a pause or idle period
 * began is left to the end of that period, which excludes all of it.
 */
function excludeInactiveHours(tabTime, untilMs, clock, paused, activeHours) {
    if (clock.clockCheckedAt == null)
        return tabTime;
    let endMs = untilMs;
    if (paused && clock.pausedAt != null)
        endMs = Math.min(endMs, clock.pausedAt);
    if (clock.idleAt != null)
        endMs = Math.min(endMs, clock.idleAt);
    return tabTime + inactiveMs(Math.max(tabTime, clock.clockCheckedAt), endMs, activeHours);
}
/**
 * Shifts tab times so time outside active hours does not count against them. Outside active hours
 * this waits until they begin again, or a pause or idle period starts, so countdowns stay where
 * they were when active hours ended.
 */
function excludeTimeOutsideActiveHours() {
    return shiftTabTimesForActiveHours(settings.get("activeHours"), true);
}
/**
 * Excludes time outside the active hours that were in effect until now. Must run when they change,
 * before anything measures the time since `clockCheckedAt` against the new ones.
 */
function onActiveHoursChanged(previousActiveHours) {
    return shiftTabTimesForActiveHours(previousActiveHours, false);
}
// Takes `activeHours` rather than reading it once the lock is acquired because a queued call must
// use the active hours from when it was made: they may have changed while it waited.
function shiftTabTimesForActiveHours(activeHours, waitForActiveHours) {
    return storage_ASYNC_LOCK.acquire("local.tabTimes", async () => {
        const now = Date.now();
        const [clock, { paused }] = await Promise.all([chrome.storage.local.get(CLOCK_STATE_DEFAULTS), getStorageSyncPersist()]);
        if (waitForActiveHours && clock.clockCheckedAt != null && !paused && clock.idleAt == null && !isWithinActiveHours(now, activeHours))
            return;
        // Each tab's interval lies within the one since `clockCheckedAt`, so when that has no time
        // outside active hours, neither does any tab's.
        if (clock.clockCheckedAt == null || excludeInactiveHours(clock.clockCheckedAt, now, clock, paused, activeHours) === clock.clockCheckedAt) {
            await chrome.storage.local.set({
                clockCheckedAt: now
            });
            return;
        }
        // Shift the times kept by persist key too: they are only refreshed while Tab Wrangler runs, and
        // a browser restart measures them from the new `clockCheckedAt`.
        const { tabTimes, tabTimesByPersistKey } = await chrome.storage.local.get({
            tabTimes: {},
            tabTimesByPersistKey: {}
        });
        const shift = (times) => Object.fromEntries(Object.entries(times).map(([key, time]) => [key, excludeInactiveHours(time, now, clock, paused, activeHours)]));
        await chrome.storage.local.set({
            clockCheckedAt: now,
            tabTimes: shift(tabTimes),
            tabTimesByPersistKey: shift(tabTimesByPersistKey)
        });
    });
}
async function pauseExtension() {
    // Pausing is user activity, so end any idle period now. Otherwise the idle period would overlap
    // the pause and tab times would be shifted for both.
    await setIdle(false);
    await Promise.all([mutateStorageSyncPersist({
            key: "paused",
            value: true
        }), chrome.storage.local.set({
            pausedAt: Date.now()
        })]);
}
async function unpauseExtension() {
    const { pausedAt } = await chrome.storage.local.get({
        pausedAt: null
    });
    // Shift all tab times so time spent paused does not count against tab times. For example, if a
    // tab had 1 min remaining, extension paused for 45sec, tab should still have 1min on resume.
    if (pausedAt != null)
        await storage_shiftTabTimes(pausedAt);
    await Promise.all([mutateStorageSyncPersist({
            key: "paused",
            value: false
        }), chrome.storage.local.remove("pausedAt")]);
}
function lockTabId(tabId) {
    return storage_ASYNC_LOCK.acquire("persist:settings", async () => {
        const { lockedIds } = await chrome.storage.sync.get({
            lockedIds: []
        });
        if (tabId > 0 && lockedIds.indexOf(tabId) === -1) {
            lockedIds.push(tabId);
            await chrome.storage.sync.set({
                lockedIds
            });
        }
    });
}
async function unlockTabId(tabId) {
    await storage_ASYNC_LOCK.acquire("persist:settings", async () => {
        const { lockedIds } = await chrome.storage.sync.get({
            lockedIds: []
        });
        if (lockedIds.indexOf(tabId) !== -1) {
            lockedIds.splice(lockedIds.indexOf(tabId), 1);
            await chrome.storage.sync.set({
                lockedIds
            });
        }
    });
    // Reset tab time so the freshly-unlocked tab is not immediately wrangled.
    await storage_setTabTime(String(tabId), Date.now());
}
function lockWindowId(windowId) {
    return storage_ASYNC_LOCK.acquire("persist:settings", async () => {
        const { lockedWindowIds } = await chrome.storage.sync.get({
            lockedWindowIds: []
        });
        if (windowId > 0 && lockedWindowIds.indexOf(windowId) === -1) {
            lockedWindowIds.push(windowId);
            await chrome.storage.sync.set({
                lockedWindowIds
            });
        }
    });
}
function unlockWindowId(windowId) {
    return storage_ASYNC_LOCK.acquire("persist:settings", async () => {
        const { lockedWindowIds } = await chrome.storage.sync.get({
            lockedWindowIds: []
        });
        const index = lockedWindowIds.indexOf(windowId);
        if (index !== -1) {
            lockedWindowIds.splice(index, 1);
            await chrome.storage.sync.set({
                lockedWindowIds
            });
        }
    });
}
const STORAGE_LOCAL_PERSIST_QUERY_KEY = ["storageLocalQuery", {
        type: "persist"
    }];
function useStorageLocalPersistQuery() {
    const $ = _c(4);
    const queryClient = useQueryClient();
    let t0;
    let t1;
    if ($[0] !== queryClient) {
        t0 = () => {
            const handleChanged = function handleChanged(changes, areaName) {
                if (areaName === "local" && "persist:localStorage" in changes) {
                    queryClient.invalidateQueries({
                        queryKey: STORAGE_LOCAL_PERSIST_QUERY_KEY
                    });
                }
            };
            chrome.storage.onChanged.addListener(handleChanged);
            return () => {
                chrome.storage.onChanged.removeListener(handleChanged);
            };
        };
        t1 = [queryClient];
        $[0] = queryClient;
        $[1] = t0;
        $[2] = t1;
    }
    else {
        t0 = $[1];
        t1 = $[2];
    }
    useEffect(t0, t1);
    let t2;
    if ($[3] === Symbol.for("react.memo_cache_sentinel")) {
        t2 = {
            queryFn: _temp,
            queryKey: STORAGE_LOCAL_PERSIST_QUERY_KEY
        };
        $[3] = t2;
    }
    else {
        t2 = $[3];
    }
    return useQuery(t2);
}
async function _temp() {
    const data = await chrome.storage.local.get({
        "persist:localStorage": {}
    });
    return data["persist:localStorage"];
}
const STORAGE_SYNC_PERSIST_QUERY_KEY = ["storageSyncQuery", {
        type: "persist"
    }];
function useStorageSyncPersistQuery() {
    const $ = _c(4);
    const queryClient = useQueryClient();
    let t0;
    let t1;
    if ($[0] !== queryClient) {
        t0 = () => {
            const handleChanged = function handleChanged(changes, areaName) {
                if (areaName === "sync" && "persist:settings" in changes) {
                    queryClient.invalidateQueries({
                        queryKey: STORAGE_SYNC_PERSIST_QUERY_KEY
                    });
                }
            };
            chrome.storage.onChanged.addListener(handleChanged);
            return () => chrome.storage.onChanged.removeListener(handleChanged);
        };
        t1 = [queryClient];
        $[0] = queryClient;
        $[1] = t0;
        $[2] = t1;
    }
    else {
        t0 = $[1];
        t1 = $[2];
    }
    useEffect(t0, t1);
    let t2;
    if ($[3] === Symbol.for("react.memo_cache_sentinel")) {
        t2 = {
            queryFn: storage_getStorageSyncPersist,
            queryKey: STORAGE_SYNC_PERSIST_QUERY_KEY
        };
        $[3] = t2;
    }
    else {
        t2 = $[3];
    }
    return useQuery(t2);
}
const STORAGE_SYNC_QUERY_KEY = (/* unused pure expression or super */ null && (["storageSyncQuery"]));
function useStorageSyncQuery() {
    const $ = _c(4);
    const queryClient = useQueryClient();
    let t0;
    let t1;
    if ($[0] !== queryClient) {
        t0 = () => {
            const handleChanged = function handleChanged(_changes, areaName) {
                if (areaName === "sync") {
                    queryClient.invalidateQueries({
                        queryKey: STORAGE_SYNC_QUERY_KEY
                    });
                }
            };
            chrome.storage.onChanged.addListener(handleChanged);
            return () => chrome.storage.onChanged.removeListener(handleChanged);
        };
        t1 = [queryClient];
        $[0] = queryClient;
        $[1] = t0;
        $[2] = t1;
    }
    else {
        t0 = $[1];
        t1 = $[2];
    }
    useEffect(t0, t1);
    let t2;
    if ($[3] === Symbol.for("react.memo_cache_sentinel")) {
        t2 = {
            queryFn: _temp2,
            queryKey: ["storageSyncQuery"]
        };
        $[3] = t2;
    }
    else {
        t2 = $[3];
    }
    return useQuery(t2);
}
function _temp2() {
    return chrome.storage.sync.get(storage_SETTINGS_DEFAULTS);
}

;// ./app/js/constants.ts
const CHECK_TO_CLOSE_INTERVAL_MS = 5000;
/**
 * When the active tab in the last-focused window is within this many seconds of auto-closing,
 * no "frozen" message is shown because the tab may auto-close. This is a heuristic based on the
 * `checkTcClose` interval.
 */
const constants_ACTIVE_TAB_TIMER_FREEZE_WINDOW_MS = CHECK_TO_CLOSE_INTERVAL_MS * 2;
const IDLE_PERMISSIONS = {
    permissions: ["idle"]
};

;// ./app/js/commands.ts


async function lockUnlockActiveTab() {
    const tabs = await chrome.tabs.query({
        active: true,
        currentWindow: true
    });
    settings.toggleTabs(tabs);
}
async function lockUnlockCurrentWindow() {
    const currentWindow = await chrome.windows.getCurrent();
    if (currentWindow.id == null)
        return;
    settings.toggleWindow(currentWindow.id);
}
async function wrangleActiveTab() {
    const tabs = await chrome.tabs.query({
        active: true,
        currentWindow: true
    });
    await wrangleTabsAndPersist(tabs);
}
// Returns the closed tabs and which of them were saved to the corral.
async function wrangleNow() {
    const [tabs, [activeTab], { tabTimes }] = await Promise.all([chrome.tabs.query({}), chrome.tabs.query({
            active: true,
            lastFocusedWindow: true
        }), chrome.storage.local.get({
            tabTimes: {}
        })]);
    const tabRules = settings.get("tabRules");
    const tabsToWrangle = findTabsToWrangleNow(tabTimes, tabs, activeTab === null || activeTab === void 0 ? void 0 : activeTab.id, {
        lockedIds: settings.get("lockedIds"),
        lockedWindowIds: settings.get("lockedWindowIds"),
        minTabs: settings.get("minTabs"),
        minTabsStrategy: settings.get("minTabsStrategy"),
        tabRules
    });
    const savedTabs = await wrangleTabsAndPersist(tabsToWrangle, tabRules);
    return {
        savedTabs,
        tabs: tabsToWrangle
    };
}
async function wrangleOtherTabs() {
    const tabs = await chrome.tabs.query({
        currentWindow: true
    });
    const activeTab = tabs.find(tab => tab.active);
    if ((activeTab === null || activeTab === void 0 ? void 0 : activeTab.id) == null)
        return;
    const tabsToWrangle = tabs.filter(t => t.id !== activeTab.id);
    await wrangleTabsAndPersist(tabsToWrangle);
}
async function wrangleTabsToRight() {
    const tabs = await chrome.tabs.query({
        currentWindow: true
    });
    const activeTab = tabs.find(tab => tab.active);
    if ((activeTab === null || activeTab === void 0 ? void 0 : activeTab.id) == null)
        return;
    const tabsToWrangle = tabs.filter(t => t.index > activeTab.index);
    await wrangleTabsAndPersist(tabsToWrangle);
}

;// ./node_modules/lodash-es/now.js


/**
 * Gets the timestamp of the number of milliseconds that have elapsed since
 * the Unix epoch (1 January 1970 00:00:00 UTC).
 *
 * @static
 * @memberOf _
 * @since 2.4.0
 * @category Date
 * @returns {number} Returns the timestamp.
 * @example
 *
 * _.defer(function(stamp) {
 *   console.log(_.now() - stamp);
 * }, _.now());
 * // => Logs the number of milliseconds it took for the deferred invocation.
 */
var now = function() {
  return _root.Date.now();
};

/* harmony default export */ const lodash_es_now = (now);

;// ./node_modules/lodash-es/_trimmedEndIndex.js
/** Used to match a single whitespace character. */
var reWhitespace = /\s/;

/**
 * Used by `_.trim` and `_.trimEnd` to get the index of the last non-whitespace
 * character of `string`.
 *
 * @private
 * @param {string} string The string to inspect.
 * @returns {number} Returns the index of the last non-whitespace character.
 */
function trimmedEndIndex(string) {
  var index = string.length;

  while (index-- && reWhitespace.test(string.charAt(index))) {}
  return index;
}

/* harmony default export */ const _trimmedEndIndex = (trimmedEndIndex);

;// ./node_modules/lodash-es/_baseTrim.js


/** Used to match leading whitespace. */
var reTrimStart = /^\s+/;

/**
 * The base implementation of `_.trim`.
 *
 * @private
 * @param {string} string The string to trim.
 * @returns {string} Returns the trimmed string.
 */
function baseTrim(string) {
  return string
    ? string.slice(0, _trimmedEndIndex(string) + 1).replace(reTrimStart, '')
    : string;
}

/* harmony default export */ const _baseTrim = (baseTrim);

;// ./node_modules/lodash-es/toNumber.js




/** Used as references for various `Number` constants. */
var NAN = 0 / 0;

/** Used to detect bad signed hexadecimal string values. */
var reIsBadHex = /^[-+]0x[0-9a-f]+$/i;

/** Used to detect binary string values. */
var reIsBinary = /^0b[01]+$/i;

/** Used to detect octal string values. */
var reIsOctal = /^0o[0-7]+$/i;

/** Built-in method references without a dependency on `root`. */
var freeParseInt = parseInt;

/**
 * Converts `value` to a number.
 *
 * @static
 * @memberOf _
 * @since 4.0.0
 * @category Lang
 * @param {*} value The value to process.
 * @returns {number} Returns the number.
 * @example
 *
 * _.toNumber(3.2);
 * // => 3.2
 *
 * _.toNumber(Number.MIN_VALUE);
 * // => 5e-324
 *
 * _.toNumber(Infinity);
 * // => Infinity
 *
 * _.toNumber('3.2');
 * // => 3.2
 */
function toNumber(value) {
  if (typeof value == 'number') {
    return value;
  }
  if (lodash_es_isSymbol(value)) {
    return NAN;
  }
  if (lodash_es_isObject(value)) {
    var other = typeof value.valueOf == 'function' ? value.valueOf() : value;
    value = lodash_es_isObject(other) ? (other + '') : other;
  }
  if (typeof value != 'string') {
    return value === 0 ? value : +value;
  }
  value = _baseTrim(value);
  var isBinary = reIsBinary.test(value);
  return (isBinary || reIsOctal.test(value))
    ? freeParseInt(value.slice(2), isBinary ? 2 : 8)
    : (reIsBadHex.test(value) ? NAN : +value);
}

/* harmony default export */ const lodash_es_toNumber = (toNumber);

;// ./node_modules/lodash-es/debounce.js




/** Error message constants. */
var debounce_FUNC_ERROR_TEXT = 'Expected a function';

/* Built-in method references for those with the same name as other `lodash` methods. */
var debounce_nativeMax = Math.max,
    nativeMin = Math.min;

/**
 * Creates a debounced function that delays invoking `func` until after `wait`
 * milliseconds have elapsed since the last time the debounced function was
 * invoked. The debounced function comes with a `cancel` method to cancel
 * delayed `func` invocations and a `flush` method to immediately invoke them.
 * Provide `options` to indicate whether `func` should be invoked on the
 * leading and/or trailing edge of the `wait` timeout. The `func` is invoked
 * with the last arguments provided to the debounced function. Subsequent
 * calls to the debounced function return the result of the last `func`
 * invocation.
 *
 * **Note:** If `leading` and `trailing` options are `true`, `func` is
 * invoked on the trailing edge of the timeout only if the debounced function
 * is invoked more than once during the `wait` timeout.
 *
 * If `wait` is `0` and `leading` is `false`, `func` invocation is deferred
 * until to the next tick, similar to `setTimeout` with a timeout of `0`.
 *
 * See [David Corbacho's article](https://css-tricks.com/debouncing-throttling-explained-examples/)
 * for details over the differences between `_.debounce` and `_.throttle`.
 *
 * @static
 * @memberOf _
 * @since 0.1.0
 * @category Function
 * @param {Function} func The function to debounce.
 * @param {number} [wait=0] The number of milliseconds to delay.
 * @param {Object} [options={}] The options object.
 * @param {boolean} [options.leading=false]
 *  Specify invoking on the leading edge of the timeout.
 * @param {number} [options.maxWait]
 *  The maximum time `func` is allowed to be delayed before it's invoked.
 * @param {boolean} [options.trailing=true]
 *  Specify invoking on the trailing edge of the timeout.
 * @returns {Function} Returns the new debounced function.
 * @example
 *
 * // Avoid costly calculations while the window size is in flux.
 * jQuery(window).on('resize', _.debounce(calculateLayout, 150));
 *
 * // Invoke `sendMail` when clicked, debouncing subsequent calls.
 * jQuery(element).on('click', _.debounce(sendMail, 300, {
 *   'leading': true,
 *   'trailing': false
 * }));
 *
 * // Ensure `batchLog` is invoked once after 1 second of debounced calls.
 * var debounced = _.debounce(batchLog, 250, { 'maxWait': 1000 });
 * var source = new EventSource('/stream');
 * jQuery(source).on('message', debounced);
 *
 * // Cancel the trailing debounced invocation.
 * jQuery(window).on('popstate', debounced.cancel);
 */
function debounce(func, wait, options) {
  var lastArgs,
      lastThis,
      maxWait,
      result,
      timerId,
      lastCallTime,
      lastInvokeTime = 0,
      leading = false,
      maxing = false,
      trailing = true;

  if (typeof func != 'function') {
    throw new TypeError(debounce_FUNC_ERROR_TEXT);
  }
  wait = lodash_es_toNumber(wait) || 0;
  if (lodash_es_isObject(options)) {
    leading = !!options.leading;
    maxing = 'maxWait' in options;
    maxWait = maxing ? debounce_nativeMax(lodash_es_toNumber(options.maxWait) || 0, wait) : maxWait;
    trailing = 'trailing' in options ? !!options.trailing : trailing;
  }

  function invokeFunc(time) {
    var args = lastArgs,
        thisArg = lastThis;

    lastArgs = lastThis = undefined;
    lastInvokeTime = time;
    result = func.apply(thisArg, args);
    return result;
  }

  function leadingEdge(time) {
    // Reset any `maxWait` timer.
    lastInvokeTime = time;
    // Start the timer for the trailing edge.
    timerId = setTimeout(timerExpired, wait);
    // Invoke the leading edge.
    return leading ? invokeFunc(time) : result;
  }

  function remainingWait(time) {
    var timeSinceLastCall = time - lastCallTime,
        timeSinceLastInvoke = time - lastInvokeTime,
        timeWaiting = wait - timeSinceLastCall;

    return maxing
      ? nativeMin(timeWaiting, maxWait - timeSinceLastInvoke)
      : timeWaiting;
  }

  function shouldInvoke(time) {
    var timeSinceLastCall = time - lastCallTime,
        timeSinceLastInvoke = time - lastInvokeTime;

    // Either this is the first call, activity has stopped and we're at the
    // trailing edge, the system time has gone backwards and we're treating
    // it as the trailing edge, or we've hit the `maxWait` limit.
    return (lastCallTime === undefined || (timeSinceLastCall >= wait) ||
      (timeSinceLastCall < 0) || (maxing && timeSinceLastInvoke >= maxWait));
  }

  function timerExpired() {
    var time = lodash_es_now();
    if (shouldInvoke(time)) {
      return trailingEdge(time);
    }
    // Restart the timer.
    timerId = setTimeout(timerExpired, remainingWait(time));
  }

  function trailingEdge(time) {
    timerId = undefined;

    // Only invoke if we have `lastArgs` which means `func` has been
    // debounced at least once.
    if (trailing && lastArgs) {
      return invokeFunc(time);
    }
    lastArgs = lastThis = undefined;
    return result;
  }

  function cancel() {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
    lastInvokeTime = 0;
    lastArgs = lastCallTime = lastThis = timerId = undefined;
  }

  function flush() {
    return timerId === undefined ? result : trailingEdge(lodash_es_now());
  }

  function debounced() {
    var time = lodash_es_now(),
        isInvoking = shouldInvoke(time);

    lastArgs = arguments;
    lastThis = this;
    lastCallTime = time;

    if (isInvoking) {
      if (timerId === undefined) {
        return leadingEdge(lastCallTime);
      }
      if (maxing) {
        // Handle invocations in a tight loop.
        clearTimeout(timerId);
        timerId = setTimeout(timerExpired, wait);
        return invokeFunc(lastCallTime);
      }
    }
    if (timerId === undefined) {
      timerId = setTimeout(timerExpired, wait);
    }
    return result;
  }
  debounced.cancel = cancel;
  debounced.flush = flush;
  return debounced;
}

/* harmony default export */ const lodash_es_debounce = (debounce);

;// ./app/background.ts
var background_rest = (undefined && undefined.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};












const menus = new Menus();
// Flag to prevent onNewTab from resetting tab times during startup. Chrome fires tabs.onCreated
// for restored tabs on restart, which would reset their countdowns before the startup migration can
// preserve them.
let startupComplete = false;
// Resolves once the browser has finished restoring tabs from the previous session. During
// restoration, Chrome fires tabs.onCreated for each restored tab. We wait up to 5s for the first
// event to arrive; if none arrives, there is nothing to restore. Once restoration starts, we
// debounce: the promise resolves 1s after the last onCreated event. The events only signal timing;
// a tab the user opens in this window looks the same as a restored one, so startup queries tabs
// afterward instead of trusting the events' tabs.
const TABS_RESTORED_FIRST_EVENT_MS = 5000;
const TABS_RESTORED_DEBOUNCE_MS = 1000;
let resolveTabsRestored;
const tabsRestoredPromise = new Promise(resolve => {
    resolveTabsRestored = resolve;
});
let tabsRestoredTimeout = setTimeout(() => resolveTabsRestored(), TABS_RESTORED_FIRST_EVENT_MS);
const ICON_LOCKED_PATH = "img/icon-locked.png";
const ICON_PATH = "img/icon.png";
const ICON_PAUSED_PATH = "img/icon-paused.png";
let updateIconGeneration = 0;
async function updateIcon(tab) {
    const generation = ++updateIconGeneration;
    const storageSyncPersist = await getStorageSyncPersist();
    // Ignore any but the most recent callback.
    if (generation !== updateIconGeneration)
        return;
    if (storageSyncPersist.paused || !isWithinActiveHours(Date.now(), settings.get("activeHours"))) {
        await chrome.action.setIcon({
            path: ICON_PAUSED_PATH
        });
        return;
    }
    // Use the provided tab, or fall back to the active tab in the last focused window.
    let activeTab = tab;
    if (activeTab == null) {
        [activeTab] = await chrome.tabs.query({
            active: true,
            lastFocusedWindow: true
        });
        if (generation !== updateIconGeneration)
            return;
    }
    const lockOptions = {
        lockedIds: settings.get("lockedIds"),
        lockedWindowIds: settings.get("lockedWindowIds"),
        tabRules: settings.get("tabRules")
    };
    await chrome.action.setIcon({
        path: activeTab != null && isTabLocked(activeTab, lockOptions) ? ICON_LOCKED_PATH : ICON_PATH
    });
}
const debouncedUpdateLastAccessed = lodash_es_debounce(updateLastAccessed, 1000);
chrome.runtime.onInstalled.addListener(async () => {
    // Without a known start time, conservatively treat every saved tab's group as stale
    const { browserStartedAt } = await chrome.storage.local.get("browserStartedAt");
    if (browserStartedAt == null)
        await chrome.storage.local.set({
            browserStartedAt: Date.now()
        });
    await settings.init();
    if (settings.get("createContextMenu"))
        Menus.create();
    migrateLocal();
    migrateSync();
});
chrome.runtime.onStartup.addListener(async () => {
    await chrome.storage.local.set({
        browserStartedAt: Date.now()
    });
});
let onActivatedGeneration = 0;
chrome.tabs.onActivated.addListener(async function onActivated(tabInfo) {
    const generation = ++onActivatedGeneration;
    await Promise.all([settings.init(), tabGroupTitles.init()]);
    // *Always* update last accessed because onActivated always matters for each tab
    if (settings.get("debounceOnActivated"))
        debouncedUpdateLastAccessed(tabInfo.tabId);
    else
        updateLastAccessed(tabInfo.tabId);
    // Ignore any but the most recent callback.
    if (generation !== onActivatedGeneration)
        return;
    if (settings.get("createContextMenu"))
        menus.updateContextMenus(tabInfo.tabId);
    const tab = await chrome.tabs.get(tabInfo.tabId);
    // Ignore any but the most recent callback.
    if (generation !== onActivatedGeneration)
        return;
    updateIcon(tab);
});
chrome.tabs.onCreated.addListener((tab) => {
    if (!startupComplete) {
        // During startup, the first event switches from the 5s first-event timeout to a 1s debounce;
        // each subsequent event resets that debounce. Startup's migration gives these tabs their times.
        if (tabsRestoredTimeout != null)
            clearTimeout(tabsRestoredTimeout);
        tabsRestoredTimeout = setTimeout(() => resolveTabsRestored(), TABS_RESTORED_DEBOUNCE_MS);
    }
    else {
        onNewTab(tab);
    }
});
chrome.tabs.onRemoved.addListener(removeTab);
chrome.tabs.onReplaced.addListener(function replaceTab(addedTabId, removedTabId) {
    storage_ASYNC_LOCK.acquire(["local.tabTimes", "persist:settings"], async () => {
        // Read from both storage areas in parallel (they are independent).
        const [{ lockedIds }, { tabTimes }] = await Promise.all([chrome.storage.sync.get({
                lockedIds: []
            }), chrome.storage.local.get({
                tabTimes: {}
            })]);
        // Replace tab ID in array of locked IDs if the removed tab was locked
        if (lockedIds.indexOf(removedTabId) !== -1) {
            lockedIds.splice(lockedIds.indexOf(removedTabId), 1, addedTabId);
            await chrome.storage.sync.set({
                lockedIds
            });
            console.debug("[onReplaced] Re-locked tab: removedId, addedId", removedTabId, addedTabId);
        }
        // Replace tab ID in object of tab times keeping the same time remaining for the added tab ID
        tabTimes[addedTabId] = tabTimes[removedTabId];
        delete tabTimes[removedTabId];
        await chrome.storage.local.set({
            tabTimes
        });
        console.debug("[onReplaced] Replaced tab time: removedId, addedId", removedTabId, addedTabId);
    });
});
chrome.tabs.onUpdated.addListener((_tabId, _changeInfo, tab) => {
    if (tab.active)
        updateIcon(tab);
});
// Clean up locked window IDs when windows are closed.
chrome.windows.onRemoved.addListener((windowId) => {
    settings.unlockWindow(windowId);
});
chrome.commands.onCommand.addListener(async (command) => {
    // A command can be what starts the service worker, before startup has loaded settings.
    await Promise.all([settings.init(), tabGroupTitles.init()]);
    switch (command) {
        case "lock-unlock-active-tab":
            await lockUnlockActiveTab();
            break;
        case "lock-unlock-current-window":
            await lockUnlockCurrentWindow();
            break;
        case "wrangle-active-tab":
            await wrangleActiveTab();
            break;
        case "wrangle-other-tabs":
            await wrangleOtherTabs();
            break;
        case "wrangle-tabs-to-right":
            await wrangleTabsToRight();
            break;
        case "wrangle-now":
            await wrangleNow();
            break;
        default:
            console.warn(`[onCommand]: Received unhandled command "${command}"`);
            break;
    }
});
// Before Tab Rules are first saved, the rules in effect are derived from the legacy settings. So a
// migration that saves them changes no timeouts.
async function onTabRulesChanged({ newValue, oldValue }) {
    await settings.init();
    await resetTabTimesPastTimeout(oldValue !== null && oldValue !== void 0 ? oldValue : settings.getLegacyTabRules(), newValue !== null && newValue !== void 0 ? newValue : settings.getLegacyTabRules());
}
chrome.storage.onChanged.addListener((changes, areaName) => {
    var _a, _b, _c, _d;
    switch (areaName) {
        case "local":
            {
                updateClosedCount();
                break;
            }
        case "sync":
            {
                if (changes.activeHours != null)
                    onActiveHoursChanged((_a = changes.activeHours.oldValue) !== null && _a !== void 0 ? _a : ALWAYS_ACTIVE_HOURS);
                if (changes.tabRules != null)
                    onTabRulesChanged(changes.tabRules);
                if (changes["persist:settings"]) {
                    if (((_b = changes["persist:settings"]) === null || _b === void 0 ? void 0 : _b.newValue.paused) !== ((_d = (_c = changes["persist:settings"]) === null || _c === void 0 ? void 0 : _c.oldValue) === null || _d === void 0 ? void 0 : _d.paused)) {
                        updateIcon();
                    }
                }
                if (changes.activeHours || changes.lockedIds || changes.lockedWindowIds || changes.tabRules) {
                    updateIcon();
                }
                if (changes.showBadgeCount) {
                    updateClosedCount(changes.showBadgeCount.newValue);
                }
                break;
            }
    }
});
// Seconds without input before the browser reports it is idle. Matches Chrome's default for
// `chrome.idle.onStateChanged`.
const IDLE_DETECTION_INTERVAL_S = 60;
async function isIdle() {
    if (!settings.get("pauseWhenIdle"))
        return false;
    if (!(await chrome.permissions.contains(IDLE_PERMISSIONS)))
        return false;
    // Callback form because `queryState` only returns a Promise in Chrome 116+
    const state = await new Promise(resolve => {
        chrome.idle.queryState(IDLE_DETECTION_INTERVAL_S, resolve);
    });
    return state !== "active";
}
let wasWithinActiveHours;
let checkToCloseTimeout;
function scheduleCheckToClose() {
    if (checkToCloseTimeout != null)
        clearTimeout(checkToCloseTimeout);
    checkToCloseTimeout = setTimeout(checkToClose, CHECK_TO_CLOSE_INTERVAL_MS);
}
async function checkToClose() {
    const startTime = Date.now();
    try {
        const storageSyncPersist = await getStorageSyncPersist();
        // Before the idle check, so time outside active hours is excluded even when the first check
        // after a long sleep finds the screen locked.
        await excludeTimeOutsideActiveHours();
        const withinActiveHours = isWithinActiveHours(Date.now(), settings.get("activeHours"));
        if (withinActiveHours !== wasWithinActiveHours) {
            wasWithinActiveHours = withinActiveHours;
            updateIcon();
        }
        // Extension is paused, no work needs to be done.
        if (storageSyncPersist.paused)
            return;
        const idle = await isIdle();
        await setIdle(idle);
        if (idle)
            return;
        const tabsToClose = await storage_ASYNC_LOCK.acquire("local.tabTimes", async () => {
            const [lastFocusedWindow, allWindows, { tabTimes }] = await Promise.all([
                // "last focused“ must be queried separately because "last focused" is not a property of
                // `Window`, only whether it is *currently* focused
                chrome.windows.getLastFocused(), chrome.windows.getAll({
                    populate: true
                }), chrome.storage.local.get({
                    tabTimes: {}
                })
            ]);
            const allTabs = allWindows.flatMap(win => { var _a; return (_a = win.tabs) !== null && _a !== void 0 ? _a : []; });
            const lockedIds = new Set(settings.get("lockedIds"));
            const lockedWindowIds = new Set(settings.get("lockedWindowIds"));
            const updatedAt = Date.now();
            // Update active tab in last focused window to make sure it does not get closed.
            const tabIdToFreeze = findTabToFreeze(allWindows, lastFocusedWindow.id, tabTimes);
            if (tabIdToFreeze != null)
                tabTimes[String(tabIdToFreeze)] = updatedAt;
            // Refresh tabs locked by a rule so they get a full timer once the rule stops matching, like
            // when audio stops or a tab is unpinned.
            const tabRules = settings.get("tabRules");
            allTabs.forEach(tab => {
                var _a;
                if (((_a = getTabOutcome(tab, tabRules)) === null || _a === void 0 ? void 0 : _a.action) === "lock")
                    tabTimes[String(tab.id)] = updatedAt;
            });
            // Outside active hours nothing closes, but the persist keys below are still stored so locks
            // and tab times survive a browser restart.
            let candidateTabs = [];
            const minTabsStrategy = settings.get("minTabsStrategy");
            if (withinActiveHours) {
                switch (minTabsStrategy) {
                    case "allWindows":
                        // * "allWindows" - sum tabs across all open browser windows
                        candidateTabs = findTabsToCloseCandidates(tabTimes, allTabs);
                        break;
                    case "givenWindow":
                        // * "givenWindow" (default) - count tabs within any given window
                        candidateTabs = allWindows.flatMap(win => win.tabs == null ? [] : findTabsToCloseCandidates(tabTimes, win.tabs));
                        break;
                    default:
                        minTabsStrategy;
                }
            }
            // Populate and cull `tabTimes` before storing again.
            // * Tab was missing from the object? the `tabs.query` will return it and its time will be
            //   populated
            // * Tab no longer exists? reducing `tabs.query` will not yield that dead tab ID and it will
            //   not exist in resulting `nextTabTimes`
            const nextTabTimes = {};
            const nextTabTimesByPersistKey = {};
            const lockedTabPersistKeys = [];
            for (const tab of allTabs) {
                if (tab.id == null)
                    continue;
                const time = tabTimes[tab.id] || updatedAt;
                nextTabTimes[tab.id] = time;
                // Store by persist key so countdowns survive browser restart (tab IDs change).
                const tabPersistKey = makeTabPersistKey(tab);
                if (tabPersistKey != null) {
                    nextTabTimesByPersistKey[tabPersistKey] = time;
                    if (lockedIds.has(tab.id))
                        lockedTabPersistKeys.push(tabPersistKey);
                }
            }
            const lockedWindowPersistKeys = [];
            for (const win of allWindows) {
                if (win.id != null && lockedWindowIds.has(win.id) && win.tabs != null) {
                    const key = makeWindowPersistKey(win.tabs);
                    if (key != null)
                        lockedWindowPersistKeys.push(key);
                }
            }
            await chrome.storage.local.set({
                lockedTabPersistKeys,
                lockedWindowPersistKeys,
                tabTimes: nextTabTimes,
                tabTimesByPersistKey: nextTabTimesByPersistKey
            });
            return candidateTabs;
        });
        if (tabsToClose.length > 0) {
            await storage_ASYNC_LOCK.acquire("persist:localStorage", async () => {
                const storageLocalPersist = await getStorageLocalPersist();
                wrangleTabs(storageLocalPersist, tabsToClose, settings.get("tabRules"));
                await chrome.storage.local.set({
                    "persist:localStorage": storageLocalPersist
                });
            });
        }
    }
    catch (error) {
        console.error("[checkToClose]", error);
    }
    finally {
        const elapsedTime = Date.now() - startTime;
        if (elapsedTime > CHECK_TO_CLOSE_INTERVAL_MS)
            console.warn(`[checkToClose] Took longer than maxExecutionTime: ${elapsedTime}ms`);
        // Record the last time the browser was seen running so startup can correctly compute the
        // offline gap to apply to migrated tab timestamps.
        chrome.storage.local.set({
            lastSeenAt: Date.now()
        });
        scheduleCheckToClose();
    }
}
/**
 * Migrates tab and window data using fingerprinting (not 100% accurate) because tab and window IDs
 * can be lost across browser restarts.
 * @returns Tabs and window IDs that should be re-locked
 */
async function migratePersistedData(tabs) {
    return await storage_ASYNC_LOCK.acquire("local.tabTimes", async () => {
        const now = Date.now();
        const [windows, _a, { paused }] = await Promise.all([chrome.windows.getAll({
                populate: true
            }), chrome.storage.local.get(Object.assign(Object.assign({}, CLOCK_STATE_DEFAULTS), { lastSeenAt: null, lockedTabPersistKeys: [], lockedWindowPersistKeys: [], tabTimes: {}, tabTimesByPersistKey: {} })), getStorageSyncPersist()]), { lastSeenAt, lockedTabPersistKeys, lockedWindowPersistKeys, tabTimes, tabTimesByPersistKey } = _a, clock = background_rest(_a, ["lastSeenAt", "lockedTabPersistKeys", "lockedWindowPersistKeys", "tabTimes", "tabTimesByPersistKey"]);
        // Exclude time outside active hours since the last check, which a long sleep can make days.
        // For tabs restored after a browser restart, only until the browser closed: the offline gap
        // excludes the rest.
        const activeHours = settings.get("activeHours");
        // Time the browser was closed. Applied to migrated timestamps so that offline time
        // is not counted against a tab's countdown. Not applied when timers were paused (manually or
        // by idle) as the browser closed: resuming them excludes everything since they paused, which
        // includes the offline time.
        const wasIdleOrPaused = clock.idleAt != null || paused && clock.pausedAt != null;
        const offlineGap = lastSeenAt == null || wasIdleOrPaused ? 0 : Math.max(0, now - lastSeenAt);
        let migratedLockedIds = 0;
        let migratedTabTimes = 0;
        const lockedTabPersistKeySet = new Set(lockedTabPersistKeys);
        const tabsToRelock = [];
        const nextTabTimes = {};
        const nextTabTimesByPersistKey = {};
        const nextLockedTabPersistKeys = [];
        for (const tab of tabs) {
            if (tab.id == null)
                continue;
            let tabTime;
            const tabPersistKey = makeTabPersistKey(tab);
            if (tabTimes[tab.id] != null) {
                // Tab ID still exists in storage (no restart, or same ID reused).
                tabTime = excludeInactiveHours(tabTimes[tab.id], now, clock, paused, activeHours);
            }
            else if (tabPersistKey != null && tabTimesByPersistKey[tabPersistKey] != null) {
                // Tab ID changed (browser restart) - look up by persist key and shift the timestamp
                // forward by the offline gap so time spent with the browser closed is not counted.
                tabTime = excludeInactiveHours(tabTimesByPersistKey[tabPersistKey], lastSeenAt !== null && lastSeenAt !== void 0 ? lastSeenAt : now, clock, paused, activeHours) + offlineGap;
                migratedTabTimes++;
            }
            else {
                tabTime = now;
            }
            if (tabPersistKey != null && lockedTabPersistKeySet.has(tabPersistKey)) {
                tabsToRelock.push(tab);
                nextLockedTabPersistKeys.push(tabPersistKey);
                migratedLockedIds++;
            }
            nextTabTimes[tab.id] = tabTime;
            if (tabPersistKey != null)
                nextTabTimesByPersistKey[tabPersistKey] = tabTime;
        }
        const windowIdsToRelock = [];
        const nextLockedWindowPersistKeys = [];
        const lockedWindowPersistKeySet = new Set(lockedWindowPersistKeys);
        let migratedLockedWindowIds = 0;
        for (const window of windows) {
            if (window.id == null || window.tabs == null)
                continue;
            const key = makeWindowPersistKey(window.tabs);
            if (key != null && lockedWindowPersistKeySet.has(key)) {
                windowIdsToRelock.push(window.id);
                nextLockedWindowPersistKeys.push(key);
                migratedLockedWindowIds++;
            }
        }
        await chrome.storage.local.set({
            clockCheckedAt: now,
            lastSeenAt: now,
            lockedTabPersistKeys: nextLockedTabPersistKeys,
            lockedWindowPersistKeys: nextLockedWindowPersistKeys,
            tabTimes: nextTabTimes,
            tabTimesByPersistKey: nextTabTimesByPersistKey
        });
        console.debug(`[startup] Migrated tabTimes:${migratedTabTimes} / lockedIds:${migratedLockedIds} / lockedWindowIds:${migratedLockedWindowIds}`);
        return {
            tabsToRelock,
            windowIdsToRelock
        };
    });
}
async function startup() {
    await Promise.all([
        // Wait for browser to finish restoring tabs from the previous session before migrating data.
        tabsRestoredPromise, settings.init(), tabGroupTitles.init()
    ]);
    await Promise.all([updateIcon(), updateClosedCount()]);
    if (settings.get("purgeClosedTabs") !== false)
        await removeAllSavedTabs();
    const allTabs = await chrome.tabs.query({});
    await settings.cleanupLockedIds(allTabs);
    // Runs on every startup rather than detecting a browser restart: tabs whose IDs survived (a
    // service worker or extension restart) keep their stored data, and only tabs with new IDs (a
    // browser restart) are matched by persist key.
    const { tabsToRelock, windowIdsToRelock } = await migratePersistedData(allTabs);
    await Promise.all([settings.lockTabs(tabsToRelock), settings.lockWindows(windowIdsToRelock)]);
    startupComplete = true;
    scheduleCheckToClose();
}
// Keep the [service worker (Chrome) / background script (Firefox)] alive so background can check
// for tabs to close frequently.
// Self-contained workaround for https://crbug.com/1316588 (Apache License)
// Source: https://bugs.chromium.org/p/chromium/issues/detail?id=1316588#c99
let lastAlarm = 0;
(async function lostEventsWatchdog() {
    let quietCount = 0;
    // eslint-disable-next-line no-constant-condition
    while (true) {
        await new Promise(resolve => setTimeout(resolve, 65000));
        const now = Date.now();
        const age = now - lastAlarm;
        console.debug(lastAlarm === 0 ? `[lostEventsWatchdog]: first alarm` : `[lostEventsWatchdog]: last alarm ${age / 1000}s ago`);
        if (age < 95000) {
            quietCount = 0; // alarm still works.
        }
        else if (++quietCount >= 3) {
            console.warn("[lostEventsWatchdog]: reloading!");
            return chrome.runtime.reload();
        }
        else {
            chrome.alarms.create(`lostEventsWatchdog/${now}`, {
                delayInMinutes: 0.5
            });
        }
    }
})();
chrome.alarms.onAlarm.addListener(() => lastAlarm = Date.now());
async function handleUnwrangleTabs(sessionTabs, sendResponse) {
    try {
        await unwrangleTabs(sessionTabs);
        sendResponse({
            ok: true
        });
    }
    catch (error) {
        console.log("[runtime.onMessage]: Failed to unwrangle tabs", error);
        sendResponse({
            error: String(error),
            ok: false
        });
    }
}
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message === "reload") {
        console.warn("[runtime.onMessage]: Manual reload");
        chrome.runtime.reload();
        return true;
    }
    else if (typeof message === "object" && message.type === "unwrangleTabs") {
        handleUnwrangleTabs(message.sessionTabs, sendResponse);
        // Keeps the message channel open until `sendResponse` is called asynchronously
        return true;
    }
    else
        return false;
});
startup();

/******/ })()
;