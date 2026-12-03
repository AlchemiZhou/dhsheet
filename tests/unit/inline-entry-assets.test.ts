import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import vm from 'node:vm'
import { afterEach, describe, expect, it } from 'vitest'

const { inlineEntryAssets } = require('../../scripts/inline-entry-assets.js')
const fixtures: string[] = []

function fixture(prefix = '/dhsheet/') {
  const root = mkdtempSync(join(tmpdir(), 'startup-assets-'))
  fixtures.push(root)
  mkdirSync(join(root, '_next/static/chunks'), { recursive: true })
  mkdirSync(join(root, '_next/static/css'), { recursive: true })
  writeFileSync(join(root, '_next/static/chunks/main.js'), 'window.order=["</script> <!-- <script> $&"];')
  writeFileSync(join(root, '_next/static/chunks/runtime.js'), 'window.order.push("ready");')
  writeFileSync(join(root, '_next/static/css/main.css'), '@font-face{src:url("../media/ink.woff2")}body{color:red}')
  const css = prefix + '_next/static/css/main.css'
  const main = prefix + '_next/static/chunks/main.js'
  const runtime = prefix + '_next/static/chunks/runtime.js'
  const markup = '<html><head><link rel="stylesheet" href="' + css + '" data-precedence="next">' +
    '<link rel="preload" as="script" href="' + runtime + '">' +
    '<script src="' + main + '" async=""></script>' +
    '<script src="https://metrics.example/count.js" async></script></head><body>' +
    '<script>window.routeStyle="' + css + '";</script>' +
    '<script src="' + runtime + '" async=""></script></body></html>'
  writeFileSync(join(root, 'index.html'), markup)
  return { root, markup }
}

afterEach(() => {
  for (const root of fixtures.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('home startup without asset downloads', () => {
  it.each(['/dhsheet/', './'])('embeds startup scripts and hydrated styles for %s', prefix => {
    const { root } = fixture(prefix)
    expect(inlineEntryAssets(root)).toMatchObject({ scripts: 2, styles: 1 })
    const doc = document.implementation.createHTMLDocument()
    doc.documentElement.innerHTML = readFileSync(join(root, 'index.html'), 'utf8')
    const scripts = Array.from(doc.querySelectorAll<HTMLScriptElement>('script'))
    expect(scripts.filter(script => script.hasAttribute('src')).map(script => script.src)).toEqual(['https://metrics.example/count.js'])
    expect(doc.querySelector('link[rel=preload]')).toBeNull()
    const state: { order?: string[]; routeStyle?: string } = {}
    for (const script of scripts.filter(script => !script.hasAttribute('src'))) {
      expect(script.hasAttribute('async')).toBe(false)
      vm.runInNewContext(script.textContent!, { window: state, document: { currentScript: script } })
    }
    expect(state.order).toEqual(['</script> <!-- <script> $&', 'ready'])
    const style = doc.querySelector('link[rel=stylesheet]')!.getAttribute('href')!
    expect(style).toBe(state.routeStyle)
    const css = Buffer.from(style.split(',')[1], 'base64').toString()
    expect(css).toContain('body{color:red}')
    expect(css).toContain(prefix === './' ? './_next/static/media/ink.woff2' : '/dhsheet/_next/static/media/ink.woff2')
    expect(doc.querySelectorAll('[data-startup-loaded=true]')).toHaveLength(2)
  })

  it('fails the build if a startup dependency is missing, retaining the original entry', () => {
    const { root, markup } = fixture()
    rmSync(join(root, '_next/static/chunks/runtime.js'))
    expect(() => inlineEntryAssets(root)).toThrow()
    expect(readFileSync(join(root, 'index.html'), 'utf8')).toBe(markup)
  })

  it('fails if the page structure changes and no startup dependencies are found', () => {
    const { root } = fixture()
    writeFileSync(join(root, 'index.html'), '<html><body>empty</body></html>')
    expect(() => inlineEntryAssets(root)).toThrow('Home startup assets were not found')
  })
})
