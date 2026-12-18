"""Check the two-week public dataset before publishing."""
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlparse
import json
import re

base = Path(__file__).parent / 'docs'
text = (base/'data.json').read_text()
assert not re.search(r'file:|/Users/|/private/|localhost|github_pat_|ghp_', text)
d = json.loads(text)
current, preview = map(date.fromisoformat, d['weeks'])
assert current.weekday() == 0 and preview == current + timedelta(days=7)
assert current <= date.fromisoformat(d['updated']) < preview
domains = ['jumbo.com', 'lidl.nl', 'aldi.nl', 'ah.nl', 'amazingoriental.com', 'nettorama.nl']
def languages(value):
    assert isinstance(value, list) and len(value)==3 and all(isinstance(s,str) and s.strip() for s in value), value
    assert not re.search('[一-鿿]', ''.join(value[1:])), value
def field(value):
    if isinstance(value, list):
        languages(value)
    else:
        assert isinstance(value,str) and not re.search('[一-鿿]',value), value

languages(d['preview'])
rows = d['rows']
images = set()
for key,r in rows.items():
    for k in ('name','terms'):
        if k != 'terms' or any(r[k]): languages(r[k])
    for k in ('unit','old','pack'):
        field(r[k])
    start,end=map(date.fromisoformat,[r['start'],r['end']])
    assert start<=end and end>=current and start<preview+timedelta(days=7),key
    assert r['shop'] in range(6) and r['cat'] in range(6)
    assert r['passId'] in (0,{0:1,1:2,3:3}.get(r['shop'],0))
    url=urlparse(r['url'])
    domain=domains[r['shop']]
    assert url.scheme=='https' and (url.hostname==domain or url.hostname.endswith('.'+domain) or url.hostname=='view.publitas.com'),url
    img=r['img']
    assert re.fullmatch(r'[\w.-]+\.(jpg|jpeg|png|webp|avif)',img)
    assert (base/'img'/img).stat().st_size>100
    images.add(img)
for group in d['groups']:
    languages(group['note'])
    languages(group['name'])
    assert group['kind'] in range(3) and group['unit'] in ('kg','L','pc','loaf','')
    assert len({rows[i[0]]['shop'] for i in group['items']})>=2
    for i in group['items']:
        key,q,price,name,pack=(i+[None]*3)[:5]
        if q is not None and group['kind']!=2:
            assert group['unit'] and q>=0 and (q or price)
            assert (price or float(rows[key]['price'].lstrip('约')))>0
        if name: languages(name)
        if pack: field(pack)
for start in d['weeks']:
    end=(date.fromisoformat(start)+timedelta(days=6)).isoformat()
    print(start,sum(r['start']<=end and r['end']>=start for r in rows.values()),'deals')
print(len(rows),'offers,',len(images),'images,',len(d['groups']),'comparison groups')
