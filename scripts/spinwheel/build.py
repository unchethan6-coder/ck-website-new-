# -*- coding: utf-8 -*-
"""Turn the supplied CK-Christmas-Wheel.html design into the live page
(public/spinwheel/index.html + assets/):

    python3 scripts/spinwheel/build.py <CK-Christmas-Wheel.html> public/spinwheel


embedded images and fonts become files, and the demo script becomes the
client of /api/spinwheel. Markup and styles are otherwise unchanged."""
import re, base64, hashlib, os, sys
src_path, out_dir = sys.argv[1], sys.argv[2]
html = open(src_path, encoding='utf-8').read()
os.makedirs(os.path.join(out_dir, 'assets'), exist_ok=True)
ext = {'image/webp': 'webp', 'image/svg+xml': 'svg', 'font/woff2': 'woff2', 'image/png': 'png'}

def extract(m):
    data = base64.b64decode(m.group(2))
    name = hashlib.sha1(data).hexdigest()[:10] + '.' + ext[m.group(1)]
    open(os.path.join(out_dir, 'assets', name), 'wb').write(data)
    return '/spinwheel/assets/' + name
html = re.sub(r'data:([a-z/+0-9.-]+);base64,([A-Za-z0-9+/=]+)', extract, html)

def sub(old, new, count=1):
    global html
    assert old in html, old[:80]
    html = html.replace(old, new, count)

sub('data-mode="preview"', 'data-mode="live"')
sub('placeholder="Enter a test email address"', 'placeholder="Enter your email address"')
sub(' <button class="demo" id="demoBtn" type="button">Demo · No real prizes</button>\n', '')
sub("// Edit this file to change demo rewards, campaign dates or the spin limit.\n// The eight lines below run clockwise from the pointer. They are sample outcomes.",
    "// Wedge labels, clockwise from the pointer. Results, odds, codes and limits are\n// decided on the server (lib/spinwheel/config.ts), whose SECTORS must match this order.")

start = html.index('<script>\n/* Local design preview.')
end = html.index('</script>', start) + len('</script>')
live = open(os.path.join(os.path.dirname(__file__), 'wheel_client.js'), encoding='utf-8').read()
html = html[:start] + '<script>\n' + live + '\n</script>' + html[end:]
open(os.path.join(out_dir, 'index.html'), 'w', encoding='utf-8').write(html)
print('ok', len(html), sorted(os.listdir(os.path.join(out_dir, 'assets'))))
