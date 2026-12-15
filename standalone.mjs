import { readFileSync, writeFileSync } from 'node:fs'
const load = (p) => readFileSync('dist' + p, 'utf8')
const html = load('/index.html')
const css = load(html.match(/href="\.?(\/assets\/[^"]+\.css)"/)[1])
let js = load(html.match(/src="\.?(\/assets\/[^"]+\.js)"/)[1])
for (const file of ['jam', 'cat', 'logo']) {
  const src = '/' + file + '.svg'
  js = js.replaceAll(
    '.' + src,
    'data:image/svg+xml;base64,' + Buffer.from(load(src)).toString('base64'),
  )
}
const out = html
  .replace(/<link [^>]*>/g, '')
  .replace(
    /<script [^>]*><\/script>/,
    () =>
      '<style>' +
      css +
      '</style><script type="module">' +
      js.replaceAll('</script', '<\\/script') +
      '</script>',
  )
  .replace(
    '</body>',
    () =>
      '<template id="licenses">' +
      load('/licenses.txt').replaceAll('<', '&lt;') +
      '</template></body>',
  )
writeFileSync('Keyflow.html', out)
