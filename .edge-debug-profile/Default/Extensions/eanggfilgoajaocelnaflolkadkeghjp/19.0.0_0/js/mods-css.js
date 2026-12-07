// MD3: the CSS of the CSS-only mods, a content script `$mods.runtime` registers on their sites (`document_start`, top
//   frame), so it applies with "Allow user scripts" off too. Over the list the runtime keeps in storage
//   (`[{ sources, css }]`, `sources`: `$mods.sources`): while the url matches, a mod's CSS in a <style> of its own;
//   off the pattern after an in-page navigation, the <style> goes. The JS wrapper's `modRuntime` does the same for a JS
//   mod's CSS; a static file can't share its code
;(async () => {
  // `$task.triggers.visit.side`
  const side = url => String(url || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('#')[0]
  const { 'mods.css': mods = [] } = await chrome.storage.local.get('mods.css')
  const styles = mods.map(({ sources, css }) => ({
    patterns: sources.map(source => new RegExp(source)),
    style: Object.assign(document.createElement('style'), { textContent: css }),
  }))
  const apply = () => styles.forEach(({ patterns, style }) => {
    if (!patterns.some(pattern => pattern.test(side(location.href)))) return style.remove()
    if (!style.isConnected) document.documentElement.append(style)
  })
  apply()
  globalThis.navigation?.addEventListener('navigatesuccess', apply)
})()
