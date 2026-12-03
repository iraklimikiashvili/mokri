from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET
class Page(HTMLParser):
 def __init__(self):
  super().__init__(); self.tags=[]; self.ids=[]; self.refs=[]
 def handle_starttag(self, tag, attrs):
  a=dict(attrs); self.tags.append((tag,a))
  if 'id' in a:self.ids.append(a['id'])
  for k in ('href','src'):
   if k in a and tag in ('a','link','script'):self.refs.append(a[k])
for lang in ('ka','en','ru'):
 for name in ('index','individuals','business','about','contact'):
  p=Path('' if lang=='ka' else lang)/(name+'.html')
  parser=Page();parser.feed(p.read_text(encoding='utf-8'));tags=parser.tags
  assert ('html',{'lang':lang}) in tags,p
  assert sum(t=='main' for t,a in tags)==1 and sum(t=='h1' for t,a in tags)==1,p
  assert len(parser.ids)==len(set(parser.ids)),p
  assert sum(t=='link' and 'hreflang' in a and a.get('rel')=='alternate' for t,a in tags)==4,p
  assert any(t=='meta' and a.get('name')=='description' for t,a in tags),p
  assert not any(t=='style' or 'style' in a or 'data-lang' in a or t=='script' and 'src' not in a for t,a in tags),p
  for ref in parser.refs:
   u=urlsplit(ref)
   if u.scheme or u.netloc:continue
   if not u.path:
    if u.fragment:assert u.fragment in parser.ids,(p,ref)
    continue
   assert (p.parent/unquote(u.path)).exists(),(p,ref)
root=ET.parse('sitemap.xml').getroot()
assert len(root)==15
print('15 pages: static structure, sitemap and local links OK')
