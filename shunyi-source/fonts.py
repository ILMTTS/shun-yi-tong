"""Create a compact, local Traditional Chinese font for the generated pages."""
import argparse, re, json, html
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'shun-yi-tong'
parser=argparse.ArgumentParser()
parser.add_argument('--extra',action='append',type=Path,default=[])
args=parser.parse_args()
src=ROOT/'launch-final'/'assets'/'fonts'/'NotoSerifTC-VF.ttf'
if not src.exists():src=Path(__file__).with_name('NotoSerifTC-VF.ttf')
s=html.unescape(''.join(p.read_text('utf-8') for folder in [OUT,*args.extra] for p in folder.rglob('*') if p.suffix in {'.html','.js','.json','.css'}))
font=TTFont(src)
points=set(map(ord,s))|set(range(32,127))|set(map(ord,'　·・〜——…「」《》【】、。？（）＄ HK$%/＋＊×：．！？；，﹒１２３４５６７８９０香港港幣元起優惠開張結緣查詢來電服務物品所有資料歡迎聯絡我們已加入你的清單複製按鈕移除了瀏覽網頁手機可能不支援儲存'))
available=set(font.getBestCmap());print('Outside TC subset (e.g. simplified input aliases):', sorted(chr(i)for i in points-available if i>=32))
options=subset.Options();options.layout_features=['kern','liga','palt','locl','calt','mark','mkmk','rlig']
options.name_IDs=['*'];options.name_languages=['*']
sub=subset.Subsetter(options=options);sub.populate(unicodes=sorted(points&available));sub.subset(font)
font=instantiateVariableFont(font,{'wght':(350,400,800)},inplace=True)
font.flavor='woff2';dest=OUT/'assets'/'fonts'/'ming.woff2';font.save(dest)
print('Saved',len(points&available),'glyphs,',dest.stat().st_size,'bytes.')
