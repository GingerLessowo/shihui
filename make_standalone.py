"""Create a browser-openable single file from the static Site sources."""
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / 'dist/index.html').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="style.css">',
                    '<style>' + (root / 'dist/style.css').read_text(encoding='utf-8') + '</style>')
scripts = []
for filename in ['search.js', 'library.js', 'app.js']:
    tag = '<script defer src="' + filename + '"></script>'
    assert tag in html, 'Missing source script: ' + filename
    source = (root / 'dist' / filename).read_text(encoding='utf-8')
    assert '</script' not in source.lower(), 'Inline script requires escaping'
    html = html.replace(tag, '')
    scripts.append('<script>' + source + '</script>')
html = html.replace('</body>', '\n'.join(scripts) + '\n</body>')
output = root / '拾回.html'
output.write_text(html, encoding='utf-8')
print(output)
