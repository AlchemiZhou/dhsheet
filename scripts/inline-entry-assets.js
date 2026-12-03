const { readFileSync, writeFileSync } = require('node:fs')
const { join, resolve } = require('node:path')
const { gzipSync } = require('node:zlib')
const { parse } = require('acorn')

// The home page must boot even when GitHub Pages subresource requests stall.
// Keep other routes and lazy imports as ordinary Next.js assets.
function inlineEntryAssets(outDir) {
  const entry = join(outDir, 'index.html')
  let html = readFileSync(entry, 'utf8')
  const inlined = new Set()
  const startup = []
  let scripts = 0
  let styles = 0

  function asset(url) {
    if (url.startsWith('//')) return
    if (!url.startsWith('/') && !url.startsWith('./')) return
    const index = url.indexOf('_next/static/')
    if (index < 0) return
    const file = resolve(outDir, url.slice(index).split(/[?#]/)[0])
    if (!file.startsWith(resolve(outDir, '_next/static') + '/')) {
      throw new Error('Invalid startup asset path: ' + url)
    }
    return readFileSync(file, 'utf8')
  }

  // React hydrates stylesheet URLs from its embedded route data. Rewrite that
  // data too so hydration reuses the embedded link instead of requesting CSS again.
  for (const tag of html.match(/<link\b[^>]*\brel="stylesheet"[^>]*>/g) || []) {
    const url = tag.match(/\bhref="([^"]+)"/)?.[1]
    if (!url) continue
    let css = asset(url)
    if (css === undefined) continue
    // A data URL has no directory of its own. Preserve any font/image paths.
    css = css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (token, quote, target) => {
      if (/^(?:[a-z]+:|\/|#)/i.test(target)) return token
      const resolved = new URL(target.trim(), new URL(url, 'https://dhsheet.invalid/'))
      return 'url("' + (url.startsWith('./') ? '.' : '') + resolved.pathname + resolved.search + resolved.hash + '")'
    })
    const encoded = 'data:text/css;base64,' + Buffer.from(css).toString('base64')
    html = html.split(url).join(encoded)
    inlined.add(encoded)
    styles++
  }
  html = html.replace(/<script\b([^>]*?)\bsrc="([^"]+)"([^>]*)>\s*<\/script>/g, (tag, before, url, after) => {
    const code = asset(url)
    if (code === undefined) return tag
    inlined.add(url)
    scripts++
    const attributes = (before + after).replace(/\b(?:async|defer)(?:="[^"]*")?/g, '')
    // HTML's raw-text parser treats these sequences specially, even in a JS string.
    const escaped = code.replace(/<(?=\/script\b|script\b|!--)/gi, '\\u003c')
    parse(escaped, { ecmaVersion: 2019, sourceType: 'script' })
    startup.push('<script' + attributes + ' data-startup-asset="' + url + '">' + escaped +
      '\n;if(document.currentScript)document.currentScript.setAttribute("data-startup-loaded","true");\n</script>')
    return ''
  })
  html = html.replace(/<link\b[^>]*\brel="(?:preload|modulepreload)"[^>]*>/g, tag => {
    const url = tag.match(/\bhref="([^"]+)"/)?.[1]
    return inlined.has(url) ? '' : tag
  })
  if (!scripts || !styles || !html.includes('</body>')) throw new Error('Home startup assets were not found')
  // Render the existing loading screen before transferring the application code.
  html = html.replace('</body>', () => startup.join('') + '</body>')
  writeFileSync(entry, html)
  return { scripts, styles, gzipBytes: gzipSync(html).length }
}

if (require.main === module) {
  console.log('Self-contained home startup:', inlineEntryAssets(join(process.cwd(), 'out')))
}
module.exports = { inlineEntryAssets }
