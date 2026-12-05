"""Validate generated pages, local links, metadata, JSON-LD, and the image sitemap."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse, unquote
import json
import re
from html import unescape
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://' + (ROOT / 'CNAME').read_text().strip()
SOCIAL_URLS = {p['url'] for p in json.loads((ROOT / 'data/social-profiles.json').read_text())}

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.url = ORIGIN + '/' + path.relative_to(ROOT).as_posix()
        self.base = self.url
        self.links = []
        self.metadata = {}
        self.canonicals = []
        self.ids = set()
        self.h1s = 0
        self.titles = []
        self.schema = []
        self.scripts = []
        self.images = []
        self.galleries = []
        self.collect = None
        self.buffer = ''
        self.feed(path.read_text())

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'):
            assert a['id'] not in self.ids, f'Duplicate id {a["id"]} in {self.path}'
            self.ids.add(a['id'])
        if tag == 'base':
            self.base = urljoin(self.url, a['href'])
        if tag == 'h1': self.h1s += 1
        if tag == 'meta': self.metadata[a.get('name') or a.get('property')] = a.get('content')
        if tag == 'link' and a.get('rel') == 'canonical': self.canonicals.append(a['href'])
        if tag in ('a', 'img', 'script', 'link'):
            ref = a.get('src') or a.get('href')
            if ref: self.links.append(ref)
        for src in a.get('srcset', a.get('imagesrcset', '')).split(','):
            if src.strip(): self.links.append(src.strip().split()[0])
        if tag == 'img':
            assert 'alt' in a, f'Missing alt in {self.path}'
            self.images.append(a)
        if tag == 'title': self.collect = 'title'; self.buffer = ''
        if tag == 'script' and 'src' not in a:
            self.collect = a.get('type', 'javascript'); self.buffer = ''

    def handle_data(self, text):
        if self.collect: self.buffer += text

    def handle_endtag(self, tag):
        if tag == 'title' and self.collect == 'title': self.titles.append(self.buffer); self.collect = None
        if tag == 'script' and self.collect:
            if self.collect == 'application/ld+json': self.schema.append(json.loads(self.buffer))
            elif self.collect == 'application/json': self.galleries.extend(json.loads(self.buffer))
            else: self.scripts.append(self.buffer)
            self.collect = None

pages = {p: Page(p) for p in list(ROOT.glob('*.html')) + list((ROOT/'builders').glob('*.html')) + list((ROOT/'projects').glob('*.html'))}

def check_local(url):
    parsed = urlparse(url)
    if parsed.scheme not in ('https', 'http') or parsed.netloc != urlparse(ORIGIN).netloc: return
    relative = unquote(parsed.path).lstrip('/') or 'index.html'
    path = ROOT / relative
    assert path.exists(), f'Broken local URL: {url}'
    # macOS can hide case mismatches that break on the production host.
    current = ROOT
    for part in Path(relative).parts:
        assert part in {p.name for p in current.iterdir()}, f'Case mismatch: {url}'
        current /= part
    if parsed.fragment and path in pages:
        assert unquote(parsed.fragment) in pages[path].ids, f'Missing anchor: {url}'

titles, descriptions = set(), set()
for path, page in pages.items():
    assert page.h1s == 1, f'Expected one H1 in {path}'
    assert len(page.titles) == 1 and page.titles[0] not in titles, f'Duplicate/missing title: {path}'
    titles.add(page.titles[0])
    description = page.metadata.get('description')
    assert description and description not in descriptions, f'Duplicate/missing description: {path}'
    descriptions.add(description)
    assert 'keywords' not in page.metadata, f'Deprecated keywords tag: {path}'
    assert len(page.canonicals) == 1
    canonical = ORIGIN + ('/' if path.name == 'index.html' else '/' + path.relative_to(ROOT).as_posix())
    assert page.canonicals[0] == canonical, f'Incorrect canonical: {path}'
    assert page.metadata.get('og:url') == canonical
    assert page.metadata.get('twitter:card') == 'summary_large_image'
    assert page.metadata.get('twitter:site') == '@MC_MythosBuilds'
    check_local(page.metadata['og:image'])
    assert len(page.schema) == 1
    graph = page.schema[0]
    assert graph['@context'] == 'https://schema.org'
    nodes = graph['@graph']
    organization = next(n for n in nodes if n.get('@type') == 'Organization')
    assert organization['name'] == 'Mythos Creations' and organization['alternateName'] == 'Mythos Builds'
    assert set(organization['sameAs']) == SOCIAL_URLS
    if 'noindex' not in page.metadata['robots']:
        assert SOCIAL_URLS <= set(page.links), f'Missing official social links: {path}'
    owner = next(n for n in nodes if n.get('name') == 'lakeshore5')
    assert owner['jobTitle'] == 'Owner' and 'https://lakeshore5.com' in owner['sameAs']
    lead = next(n for n in nodes if n.get('name') == 'creeper5777')
    assert 'award-winning Architectural Designer' in lead['description']
    for ref in page.links: check_local(urljoin(page.base, ref))
    for script in page.scripts:
        subprocess.run(['node', '--check'], input=script, text=True, check=True, capture_output=True)

for folder in ['shared', 'assets/js', 'scripts']:
    for script in (ROOT/folder).glob('*.js'):
        subprocess.run(['node','--check',str(script)], check=True, capture_output=True)
    for script in (ROOT/folder).glob('*.cjs'):
        subprocess.run(['node','--check',str(script)], check=True, capture_output=True)

ns = {'s':'http://www.sitemaps.org/schemas/sitemap/0.9', 'i':'http://www.google.com/schemas/sitemap-image/1.1'}
sitemap = ET.parse(ROOT/'sitemap.xml')
urls = [n.text for n in sitemap.findall('s:url/s:loc', ns)]
expected = {ORIGIN+'/'+p['url'] for p in json.loads((ROOT/'data/seo-pages.json').read_text())}
assert set(urls) == expected and len(urls) == len(expected)
for url in urls:
    check_local(url)
    page = pages[ROOT / (urlparse(url).path.lstrip('/') or 'index.html')]
    assert 'noindex' not in page.metadata['robots']
images = {n.text for n in sitemap.findall('s:url/i:image/i:loc', ns)}
for url in images: check_local(url)
active_images = {ORIGIN+'/'+p.relative_to(ROOT).as_posix().replace(' ', '%20') for p in (ROOT/'builds').rglob('*.webp')}
assert active_images <= images, 'Some portfolio images are missing from sitemap'
assert f'Sitemap: {ORIGIN}/sitemap.xml' in (ROOT/'robots.txt').read_text()
strategy = json.loads((ROOT/'data/seo-strategy.json').read_text())
captions = json.loads((ROOT/'data/image-descriptions.json').read_text())
projects = json.loads((ROOT/'data/projects.json').read_text())
semantics = json.loads((ROOT/'data/project-semantics.json').read_text())
assert {ORIGIN+'/'+p['url'] for p in strategy} == expected
assert len({p['primary'].lower() for p in strategy}) == len(strategy), 'Competing primary targets'
assert set(captions) == {p.relative_to(ROOT).as_posix() for p in (ROOT/'builds').rglob('*.webp')}
assert len(set(captions.values())) == len(captions), 'Duplicate image descriptions'
assert set(semantics) == {p['id'] for p in projects}
for plan in strategy:
    page = pages[ROOT/(plan['url'] or 'index.html')]
    assert 3 <= len(plan['secondary']) <= 8
    assert page.titles == [plan['title']] and page.metadata['description'] == plan['description']
    h1 = re.search(r'<h1\b[^>]*>(.*?)</h1>', page.path.read_text(), re.S)[1]
    assert unescape(re.sub('<[^>]+>', '', h1)) == plan['h1']
    for img in page.images:
        key = unquote(img.get('src',''))
        if key in captions and img.get('class') != 'site-hero-image':
            assert img['alt'] == captions[key], f'Wrong image description in {page.path}: {key}'
    for gallery in page.galleries:
        assert len(gallery['images']) == len(gallery['alts'])
        assert gallery['alts'] == [captions['builds/'+gallery['folder']+'/'+f] for f in gallery['images']]
    for graph in page.schema:
        for node in graph['@graph']:
            if node.get('@type') == 'Person' and node['name'] in ('Lixjum','cashewnoot123'):
                assert 'sameAs' not in node, 'Shared studio is not a person identity alias'
print(f'PASS: {len(pages)} public HTML pages; unique metadata; local links and images; JSON-LD relationships; JavaScript syntax; {len(urls)} sitemap URLs covering all {len(active_images)} portfolio images.')
print(f'PASS: {len(strategy)} distinct search targets; {len(semantics)} project records; complete authored alt text in HTML, schema sources and gallery data.')
