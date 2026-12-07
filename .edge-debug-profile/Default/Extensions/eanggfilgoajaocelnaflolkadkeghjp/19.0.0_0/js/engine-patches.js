// MD11a: HARPA's automation patches, a MAIN-world content script bg registers in every page and frame at
//   `document_start` ($engine.patches), so it runs before the page's own scripts and needs no stripped CSP. It installs
//   nothing until the injector (`engine-injector.js`, cs.js) hands an automation page (not a user's tab) its config on
//   <html>'s `data-hrp-patches`, before or after this file runs: it then patches the page, once per document. Also the
//   idle watcher's network hook (MD11b, below)
;(() => {
  const HANDOFF = 'data-hrp-patches'
  let patched = false

  const patch = config => {
    // save original visibilityState getter
    const getVisibilityState = document
      .__lookupGetter__('visibilityState')
      .bind(document)

    // patch navigator properties
    const patchNavigator = () => {
      if (!config.navigator) return
      for (const key in config.navigator) {
        if (navigator[key] === config.navigator[key]) continue
        const keyProp = {
          get () {
            return config.navigator[key]
          },
        }
        try {
          Object.defineProperty(navigator, key, keyProp)
        } catch (e) {
          globalThis.navigator = Object.create(navigator, { [key]: keyProp })
        }
      }
    }

    // silences errors from defineProperty
    const defineProperty = (target, key, opts) => {
      try {
        Object.defineProperty(target, key, opts)
      } catch {}
    }

    // inserts <style/> with the given css
    const insertStyle = textContent => {
      const style = document.createElement('style')
      style.textContent = textContent
      const root = document.querySelector('__hrp__')
      root.append(style)
    }

    // patch functions dictionary
    const patches = {
      // store console on window
      'patch-console' () {
        window.log = console.log
      },

      // force content-visibility to visible
      'no-content-visibility' () {
        const style = '* { content-visibility: visible !important; }'
        insertStyle(style)
      },

      // force transitions to visible
      'no-transitions' () {
        const style =
          'body, body * {' +
          ' transition-duration: 0s !important;' +
          ' transition-delay: 0s !important;' +
          ' animation-duration: 0s !important;' +
          ' animation-delay: 0s !important; }'
        insertStyle(style)
      },

      // disabled window.prompt
      'no-prompt' () {
        window.prompt = () => {}
      },

      // deny browser notification
      'no-notification' () {
        if (!('Notification' in window)) return
        defineProperty(window.Notification, 'permission', {
          get () {
            return 'denied'
          },
        })
        defineProperty(window.Notification, 'requestPermission', {
          value: callback => {
            if (callback) callback('denied')
            return Promise.resolve('denied')
          },
        })
      },

      // disable hidden visibility state
      'force-visible' () {
        // prevent hidden
        const blockEvent = e => {
          e.preventDefault()
          e.stopPropagation()
          e.stopImmediatePropagation()
        }
        const getter = (value = false) => ({
          get () {
            return value
          },
        })
        // visibility state property -> visible
        defineProperty(document, 'visibilityState', getter('visible'))
        // hidden property -> false
        defineProperty(document, 'hidden', getter(false))
        defineProperty(document, 'webkitHidden', getter(false))
        // document focus property -> true
        document.__proto__.hasFocus = () => true
        // document / window blur event -> block
        document.addEventListener('blur', blockEvent, true)
        window.addEventListener('blur', blockEvent, true)
        window.addEventListener('pagehide', blockEvent, true)

        window.addEventListener('load', () => {
          document.body.focus({ preventScroll: true })
          document.dispatchEvent(new Event('visibilitychange'))
        })
      },

      // force a requestAnimationFrame polyfill
      'shim-raf' () {
        let lastTime = 0
        window.requestAnimationFrame = callback => {
          const now = window.performance.now()
          const nextTime = Math.max(lastTime + 16, now)
          return setTimeout(() => {
            callback((lastTime = nextTime))
          }, nextTime - now)
        }
        window.cancelAnimationFrame = id => clearTimeout(id)
      },

      // disabled body.requestFullscreen function
      'no-request-fullscreen' () {
        window.addEventListener('DOMContentLoaded', () => {
          document.body.requestFullscreen = () => {}
        })
      },

      // forces intersection observer to be called when the page is hidden
      'patch-intersection-observer' () {
        if (getVisibilityState() === 'visible') return

        let pageHidden = true
        document.addEventListener('visibilitychange', () => {
          pageHidden = getVisibilityState() === 'hidden'
        })

        window.IntersectionObserver = class extends IntersectionObserver {
          constructor (...args) {
            super(...args)
            this._cb = args[0].bind(this)
            this._timer = null
            this._entries = []
            this._viewport = {
              x: 0,
              y: 0,
              top: 0,
              left: 0,
              right: window.innerWidth,
              width: window.innerWidth,
              bottom: Math.max(2100, window.innerHeight),
              height: Math.max(2100, window.innerHeight),
            }
          }
          observe (target) {
            if (!pageHidden) {
              return super.observe(...arguments)
            }

            // accumulate entries
            const rect = target.getBoundingClientRect()
            this._entries.push({
              time: 1000,
              target: target,
              rootBounds: this._viewport,
              intersectionRect: rect,
              boundingClientRect: rect,
              isVisible: true,
              intersectionRatio: 1,
              isIntersecting:
                rect.left < this._viewport.right &&
                rect.right > this._viewport.left &&
                rect.top < this._viewport.bottom &&
                rect.bottom > this._viewport.top,
            })

            // call callback with debounce
            clearTimeout(this._timer)
            this._timer = setTimeout(() => {
              this._cb(this._entries, this)
              this._entries = []
            }, 500)
          }
          unobserve () {
            if (pageHidden) return
            return super.unobserve(...arguments)
          }
        }
      },
    }

    const applyPatches = patchNames => {
      for (const name of patchNames) {
        const patch = patches[name]
        if (!patch) continue
        patch()
      }
    }

    patchNavigator()
    applyPatches(config.beforeLoad)
    window.onload = () => applyPatches(config.afterLoad)
  }

  const take = () => {
    const json = document.documentElement?.getAttribute(HANDOFF)
    if (!json) return
    document.documentElement.removeAttribute(HANDOFF)
    let config = null
    try {
      config = JSON.parse(json)
    } catch {}
    if (!config || patched) return
    patched = true
    patch(config)
  }

  document.addEventListener(HANDOFF, take)
  take()

  // the idle watcher's network hook (MD11b): the page's own fetch and XHR, which only this world sees. Dormant (the
  //   site's fetch stays native) until the watcher (`engine-idle-watcher.js`) turns it on for this document, as the
  //   in-page watcher once wrapped them on connect; then each request reports itself as `+<id> <url>` and its end as
  //   `-<id>`, string details of `hrp-net` events. An id starts with this copy's own prefix: after an extension
  //   update a page can hold two copies, both on
  const NET = 'hrp-net'
  const NET_ON = 'hrp-net-on'
  const copy = Math.random().toString(36).slice(2, 8)
  let netId = 0
  const report = detail => document.dispatchEvent(new CustomEvent(NET, { detail }))
  // a request's url as text; one whose `toString` throws reads empty, the page's own call throws as it would
  const urlOf = resource => {
    try {
      return String(resource?.url ?? resource)
    } catch {
      return ''
    }
  }

  const hookNetwork = () => {
    document.removeEventListener(NET_ON, hookNetwork)
    const { open, send } = XMLHttpRequest.prototype
    const urls = new WeakMap()
    XMLHttpRequest.prototype.open = function (...args) {
      urls.set(this, urlOf(args[1]))
      return open.apply(this, args)
    }
    XMLHttpRequest.prototype.send = function (...args) {
      const id = `${copy}.${++netId}`
      const end = () => report(`-${id}`)
      report(`+${id} ${urls.get(this)}`)
      this.addEventListener('loadend', end, { once: true })
      try {
        return send.apply(this, args)
      } catch (e) {
        end() // never sent: no loadend
        throw e
      }
    }

    const fetch = window.fetch
    // a promise of its own: a rejection the page leaves unhandled still reaches its `unhandledrejection`
    window.fetch = function (...args) {
      const response = fetch.apply(this, args)
      const id = `${copy}.${++netId}`
      report(`+${id} ${urlOf(args[0])}`)
      return response.finally(() => report(`-${id}`))
    }
  }

  document.addEventListener(NET_ON, hookNetwork)
})()
