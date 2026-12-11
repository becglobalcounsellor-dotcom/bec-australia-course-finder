"""Assemble verified 2027 Bachelor/Master listings of at least two years."""
import csv,json,re,os,collections
from pathlib import Path
ROOT=Path(__file__).parent
SRC=ROOT/'data'
PARTNERS=['Adelaide University','Charles Darwin University','Charles Sturt University','Curtin University','Deakin University','Federation University Australia','James Cook University','Murdoch University','Queensland University of Technology','Southern Cross University','Swinburne University of Technology','The University of Notre Dame Australia','The University of Queensland','The University of Western Australia','University of Canberra','University of Tasmania','University of Wollongong','Victoria University','Western Sydney University']

def qualifies(level,duration):
 if level not in ('Bachelor','Master'):return False
 s=duration.lower().replace('–','-').replace('—','-').strip()
 if not s or s=='not found':return False
 # The shortest published option must be at least two years. A shorter
 # full-time route cannot be made eligible by a longer part-time route.
 first=s.split(';')[0]
 if 'full-time' in s and 'full-time' not in first:first=s.split('full-time')[0]+'full-time'
 nums=[float(v) for v in re.findall(r'(?<!\d)(?:\d+\.\d+|\d+)(?!\d)',first)]
 if 'month' in first:
  return bool(nums) and min(nums)>=24
 if not nums or max(nums)>10:return False
 return min(nums)>=2

def legacy_level(name):
 if name.startswith('Bachelor ' ) or name.startswith('Bachelor of '):return 'Bachelor'
 if name.startswith('Master ') or name.startswith('Master of ') or name.startswith('International Master '):return 'Master'
 return ''
excluded_universities={'The University of Western Australia','The University of Queensland'}
legacy=json.loads((SRC/'legacy-catalogue.json').read_text())
files=sorted(SRC.glob('[0-1][0-9]_*.csv'))
imported_names=set()
download_links=[]
for file in files:
 with file.open(encoding='utf-8-sig',newline='') as f:
  names={x['university'] for x in csv.DictReader(f)}
  imported_names.update(names)
  if names:download_links.append([sorted(names)[0],f'data/{file.stem}_eligible.csv'])
rows=[r for r in legacy if r[1] not in imported_names and r[1] not in excluded_universities and qualifies(legacy_level(r[0]),r[8])]
downloads=ROOT/'public'/'data';downloads.mkdir(exist_ok=True)
for file in files:
 with file.open(encoding='utf-8-sig',newline='') as f: data=list(csv.DictReader(f))
 eligible=[x for x in data if qualifies(x['level'],x['duration'])]
 with (downloads/(file.stem+'_eligible.csv')).open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(data[0]));w.writeheader();w.writerows(eligible)
 for x in eligible:
  if x['university'] in excluded_universities or not qualifies(x['level'],x['duration']):continue
  amount=x['international_tuition_aud']
  fees=[(x['course_name'],float(amount))] if re.fullmatch(r'\d+(?:\.\d+)?',amount) else []
  if amount=='39800 (low cost) / 44800 (high cost)':
   fees=[(x['course_name']+' (low-cost research area)',39800),(x['course_name']+' (high-cost research area)',44800)]
  if not fees:fees=[(x['course_name'],0)]
  for course,fee in fees:
   campus=x['campus']
   campuses=[c.strip() for c in campus.split(';')] if ';' in campus else [campus]
   # These VU courses move campus after year one and must remain one listing.
   if x['university']=='Victoria University' and '(later years)' in campus:
    campuses=[campus]
   if campus=='Curtin Perth, Curtin Kalgoorlie':campuses=['Curtin Perth','Curtin Kalgoorlie']
   if campus=='Kelvin Grove / Gardens Point':campuses=['Kelvin Grove','Gardens Point']
   for location in campuses:
    if location.lower()=='online':continue
    state=x['state']
    if state=='NSW; WA':state='NSW' if location=='Sydney' else 'WA'
    rows.append([course,x['university'],state,location,x['intakes'],fee,x['fee_period'] if x['fee_period']!='Not found' else '',x['english_requirement'] if x['english_requirement']!='Not found' else '',x['duration'],x['cricos_code'] if x['cricos_code']!='Not found' else '',x['course_url'],x['fee_source_url'] if x['fee_source_url']!='Not found' else x['course_url']])
# A campus or study-area variant is a separate listing. Remove exact duplicates only.
rows=list({json.dumps(r,ensure_ascii=False):r for r in rows}.values())
(SRC/'finder-catalogue.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
(ROOT/'public'/'catalogue.js').write_text('const partners='+json.dumps(PARTNERS,ensure_ascii=False,separators=(',',':'))+';\nconst downloads='+json.dumps(download_links,ensure_ascii=False,separators=(',',':'))+';\nconst rows='+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+';\n')
print('eligible',len(rows),'by university',dict(collections.Counter(r[1] for r in rows)))
