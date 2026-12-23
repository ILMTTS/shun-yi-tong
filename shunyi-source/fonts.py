"""Build the Traditional Chinese web font or check a built site with --check."""
import argparse
import html
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
parser = argparse.ArgumentParser()
parser.add_argument('--site', type=Path, default=ROOT / 'shun-yi-tong')
parser.add_argument('--extra', action='append', type=Path, default=[])
parser.add_argument('--check', action='store_true', help='Check the built pages without regenerating the font')
args = parser.parse_args()
site = args.site
dest = site / 'assets/fonts/ming.woff2'
if not (site / 'index.html').exists():
    parser.error('Build the site first or specify the output directory with --site.')

# The separate /catalog/ microsite uses its own CSS and fonts.
pages = [p for p in site.rglob('*.html') if 'catalog' not in p.relative_to(site).parts]
def chars(files):
    result = set()
    for path in files:
        result.update(html.unescape(path.read_text(encoding='utf-8')))
    return result

content = chars(pages + [SOURCE / 'catalog.json'])
han = re.compile(r'[\u3400-\u9fff\uf900-\ufaff\U00020000-\U000323af]')
required = {ord(c) for c in content if han.fullmatch(c)}

def verify(path):
    with TTFont(path) as built:
        missing = required - set(built.getBestCmap())
        if missing:
            raise SystemExit('Missing Chinese characters: ' + ''.join(map(chr, sorted(missing))))
        print(f'{path}: {len(pages)} pages, {len(required)} distinct Han characters, 0 missing.')

if args.check:
    verify(dest)
    raise SystemExit(0)

src = ROOT / 'launch-final/assets/fonts/NotoSerifTC-VF.ttf'
if not src.exists():
    src = SOURCE / 'NotoSerifTC-VF.ttf'
font = TTFont(src, recalcTimestamp=False)
# UI strings appear after interaction. Skip the foreign-language dictionaries,
# whose Traditional Chinese keys are already in the catalogue and source pages.
content.update(chars([SOURCE / 'render.mjs']))
assets = site / 'assets'
content.update(chars(p for p in assets.rglob('*')
                     if p.suffix in {'.js', '.json', '.css'} and p.name not in {'translations.js', 'store-words.js'}))
for folder in args.extra:
    content.update(chars(p for p in folder.rglob('*') if p.suffix in {'.html', '.js', '.json', '.css'}))
content.update('　·・〜——…「」《》【】、。？（）＄ HK$%/＋＊×：．！？；，﹒１２３４５６７８９０香港港幣元起優惠開張結緣查詢來電服務物品所有資料歡迎聯絡我們已加入你的清單複製按鈕移除了瀏覽網頁手機可能不支援儲存')
points = set(map(ord, content)) | set(range(32, 127))
if dest.exists():
    with TTFont(dest) as previous:
        points.update(previous.getBestCmap())
available = set(font.getBestCmap())
if required - available:
    raise SystemExit('Characters absent from the original font: ' + ''.join(map(chr, sorted(required - available))))
options = subset.Options()
options.layout_features = ['kern', 'liga', 'palt', 'locl', 'calt', 'mark', 'mkmk', 'rlig']
options.name_IDs = ['*']
options.name_languages = ['*']
sub = subset.Subsetter(options=options)
sub.populate(unicodes=sorted(points & available))
sub.subset(font)
instantiateVariableFont(font, {'wght': (350, 400, 800)}, inplace=True)
font.flavor = 'woff2'
static = SOURCE / 'static/assets/fonts/ming.woff2'
static.parent.mkdir(parents=True, exist_ok=True)
font.save(static)
verify(static)
dest.parent.mkdir(parents=True, exist_ok=True)
dest.write_bytes(static.read_bytes())
print('Saved', len(points & available), 'codepoints,', dest.stat().st_size, 'bytes.')
