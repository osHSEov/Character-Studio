import { readFileSync as read, writeFileSync } from 'node:fs'
const html = read('dist/index.html', 'utf8')
const script = read('dist/demo.js', 'utf8').replaceAll(/<\/script/gi, '<\\/script')
if (!html.includes('./demo.js')) throw Error('Unexpected Vite output')
writeFileSync(
  'Iskorka.html',
  html
    .replace(/<script [^>]*src="\.\/demo.js"><\/script>/, '')
    .replace('</body>', () => '<script type="module">' + script + '</script></body>'),
)
