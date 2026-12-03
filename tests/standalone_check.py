"""Check that the double-click edition contains every asset and app element."""
from html.parser import HTMLParser
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.external_assets = []
        self.scripts = []
        self.in_script = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        if tag == 'script':
            self.in_script = True
            if 'src' in attrs:
                self.external_assets.append(attrs['src'])
        if tag == 'link' and attrs.get('rel') == 'stylesheet':
            self.external_assets.append(attrs['href'])

    def handle_data(self, data):
        if self.in_script:
            self.scripts.append(data)

    def handle_endtag(self, tag):
        if tag == 'script':
            self.in_script = False


html = (ROOT / '拾回.html').read_text(encoding='utf-8')
page = Page()
page.feed(html)
assert len(page.ids) == len(set(page.ids)), 'Repeated HTML ID'
assert not page.external_assets, page.external_assets
app = (ROOT / 'dist/app.js').read_text(encoding='utf-8')
ids = set(re.findall(r"\$\('([^']+)'\)", app))
assert ids <= set(page.ids), ids - set(page.ids)
assert html.index('<script>') > html.index('id="toast"'), 'Inline scripts run before the DOM exists'
assert len(page.scripts) == 3, 'Missing inline source script'
for script, name in zip(page.scripts, ['search.js', 'library.js', 'app.js']):
    assert script == (ROOT / 'dist' / name).read_text(encoding='utf-8'), name + ' is out of date'
print('PASS: standalone assets, bootstrap order, current scripts and all app element references')
