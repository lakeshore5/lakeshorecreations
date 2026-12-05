"""Rebuild the evidence-led keyword CSVs from authored data and generated HTML."""
import csv,json,re
from pathlib import Path
from html.parser import HTMLParser
ROOT=Path(__file__).resolve().parent.parent
HOST='https://mythosbuilds.com/'
def read(p):return json.loads((ROOT/p).read_text())
def output(name,rows):
 with (ROOT/'reports'/name).open('w',newline='') as f:
  writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
def join(v):return ' | '.join(v)
def normal(s):return re.sub(r'[^a-z0-9]+',' ',s.lower()).strip()
class SearchText(HTMLParser):
 def __init__(self):super().__init__();self.skip=0;self.text=[];self.alts=[];self.meta=[]
 def handle_starttag(self,t,a):
  a=dict(a)
  if t in ('script','style'):self.skip+=1
  if t=='meta' and a.get('name')=='description':self.meta.append(a['content'])
  if t=='img':self.alts.append(a.get('alt',''))
 def handle_endtag(self,t):
  if t in ('script','style'):self.skip=max(0,self.skip-1)
 def handle_data(self,d):
  if not self.skip:self.text.append(d)
pages=read('data/seo-strategy.json');projects=read('data/projects.json');semantics=read('data/project-semantics.json');captions=read('data/image-descriptions.json')
byurl={p['url']:p for p in pages};rendered={}
for p in pages:
 parser=SearchText();parser.feed((ROOT/(p['url'] or 'index.html')).read_text());rendered[p['url']]=parser
names=['lakeshore5','creeper5777','Lixjum','cashewnoot123','InfinityBuilds','magik','Jetblade3000','Dampu','nitm','donut_ish']
def project_url(p):return 'projects/'+p['id']+'.html' if len(p['images'])>1 else 'portfolio.html#'+{'immersiveWorlds':'immersive-worlds','organics':'organics','miscBuilds':'showcase'}[p['category']]
candidates=read('data/seo-keyword-candidates.json')
for p in pages:
 for keyword in [p['primary']]+p['secondary']+p['longTail']:
  candidates.append({'keyword':keyword,'category':'Page strategy','source':'data/seo-strategy.json','target':p['url'],'evidence':join(p['entities'])})
for p in projects:
 s=semantics[p['id']]
 for term in [p['name'],p['name']+' Minecraft',p['name']+' Minecraft build',p['name']+' Minecraft gallery']+s['keywords']:
  candidates.append({'keyword':term,'category':'Project-specific discovery','source':'Visual inspection of active portfolio assets','target':project_url(p),'evidence':join(s['evidence'])})
 for builder in s['builderAssociations']:
  candidates.append({'keyword':builder+' '+p['name'],'category':'Builder and project association','source':'Existing folder and portfolio mapping','target':'builders/'+builder.lower()+'.html','evidence':join(s['evidence'])})
# Additional subjects visible in builder-only images, without creating thin project pages.
for name,terms in {'Jetblade3000':['Minecraft rocky canyon terrain','Minecraft jagged mountain landscape','Minecraft alien landscape'], 'Dampu':['Athion Minecraft palace','Minecraft turquoise palace domes','Minecraft red cliff palace'], 'nitm':['Minecraft misty forest railway','Minecraft hilltop tower landscape'], 'magik':['Minecraft character sculpture portfolio','Minecraft voxel portrait artist'], 'donut_ish':['Minecraft coastal stone arches','Minecraft golden island palace'], 'creeper5777':['published award-winning Architectural Designer','creeper5777 Architectural Lead'], 'Lixjum':['Lixjum Everfall Studios'], 'cashewnoot123':['cashewnoot123 Everfall Studios']}.items():
 for t in terms:candidates.append({'keyword':t,'category':'Additional visual or identity discovery','source':'Inspected assets / user-supplied identity','target':'builders/'+name.lower()+'.html','evidence':'Authored captions and existing builder profile links'})
# Every phrase has one preferred owner; additional uses are supporting, not competing landing pages.
def target_for(c):
 if 'target' in c:return c['target']
 k=c['keyword'].lower();section=c.get('section',0)
 for name in names:
  if name.lower() in k:return 'builders/'+name.lower()+'.html'
 if 'kolanii' in k:return 'projects/kolanii-project.html'
 if 'yuanhua' in k:return 'projects/yuanhua-pagoda.html'
 if re.search(r'commission|hire|services|pricing| cost|paid |contractor|freelance',k):return 'contact.html'
 if re.search(r'pagoda|chinese|japanese|asian',k):return 'projects/yuanhua-pagoda.html'
 if re.search(r'gothic|cathedral|church',k):return 'projects/solitary-cathedral.html'
 if re.search(r'classical|baroque|renaissance|royal palace',k):return 'projects/palais-lumiere.html'
 if re.search(r'castle|fortress|kingdom',k):return 'projects/skull-castle.html'
 if re.search(r'terrain|mountain|terraform|worldpainter|worldmachine|gaea',k):return 'builders/jetblade3000.html'
 if re.search(r'sculpture|voxel art|organic',k):return 'builders/magik.html'
 if re.search(r'futuristic|modern city',k):return 'projects/futurex-station.html'
 if re.search(r'floating island',k):return 'projects/christmas-2231.html'
 if re.search(r'spawn',k):return 'portfolio.html#immersive-worlds'
 if section in (2,5,6,7,10,14) or re.search(r'portfolio|gallery|showcase|inspiration|examples',k):return 'portfolio.html'
 if section==8:return 'contact.html'
 if section==9:return 'contact.html' if re.search(r'creator|youtuber|stream|video production|event|branded',k) else 'portfolio.html#immersive-worlds'
 if section==3:return 'builders.html' if re.search(r'builders|professionals',k) else ''
 if section==13:return 'builders.html' if 'find' in k else ''
 return ''
needs=[
 (r'worldpainter|worldmachine|gaea','Production tool use has not been verified.'),
 (r'\b(roman|greek|victorian|renaissance|baroque|islamic|byzantine|ancient|chinese|japanese|historical)\b','Specific civilization, period or cultural classification requires project documentation; broader visual descriptions used.'),
 (r'\b(rpg|mmorpg|minigame|pvp|survival|smp|parkour|roleplay|dungeon|bedrock|java edition|adventure map|open world|multiplayer|playable)\b','Gameplay mode, compatibility or technical deliverables are not established by renders or filenames.'),
 (r'marketplace','A builder’s personal contributor history does not establish team Marketplace services or official partnership.'),
 (r'pricing|\bcost\b|freelance|contractor','No price list, employment model or contractual terms verified.'),
 (r'\bbest\b|master builders|masterpieces','Subjective superiority claim needs independent substantiation; not published.'),
 (r'creator collaborations|kolanii minecraft world|youtuber build team|twitch|branded experiences|event maps|event build team|server development|minecraft development team','Specific client relationship or service capability needs public documentation.'),
 (r'custom biomes|hub commissions|lobby commissions|lobby design|server hubs|hub builds|lobby builds','Specific service or functioning map type needs project documentation.')]
records={}
for c in candidates:
 key=normal(c['keyword'])
 if key in records:
  records[key]['sources']=join(dict.fromkeys(records[key]['sources'].split(' | ')+[c['source']]))
  continue
 target=target_for(c);url=target.split('#')[0];page=byurl[url];k=c['keyword'].lower()
 reason=next((reason for pattern,reason in needs if re.search(pattern,k)),None)
 loc=[]
 if not reason:
  parser=rendered[url]
  for label,strings in [('title',[page['title']]),('meta description',parser.meta),('visible text',parser.text),('image alt',parser.alts)]:
   if any(' '+key+' ' in ' '+normal(s)+' ' for s in strings):loc.append(label)
 status='requires verification' if reason else 'implemented phrase' if loc else 'supported topic opportunity'
 evidence=c.get('evidence') or ('Existing contact/About service copy; project scope confirmed per inquiry.' if url=='contact.html' else join(page['entities']))
 records[key]={'keyword':c['keyword'],'category':c['category'],'search_intent':page['intent'],'relevance':'conditional' if reason else 'high' if c.get('section') in (1,2,3,4,11,12) or loc else 'specific/supporting','target_url':HOST+target,'implementation_status':status,'implementation_location':join(loc),'evidence':evidence,'verification_or_next_step':reason or ('Covered naturally by this page’s topic; exact phrase is not forced into copy.' if not loc else 'Keep current wording; monitor actual Search Console queries after deployment.'),'sources':c['source'],'search_volume':'','keyword_difficulty':'','metrics_note':'No reliable quantitative keyword dataset available; no estimates invented.'}
output('SEO-KEYWORD-DATABASE.csv',list(records.values()))
page_rows=[]
for p in pages:
 owned=[r for r in records.values() if r['target_url'].split('#')[0]==HOST+p['url']]
 page_rows.append({'url':HOST+p['url'],'primary_keyword':p['primary'],'secondary_keywords':join(p['secondary']),'long_tail_opportunities':join(p['longTail']),'search_intent':p['intent'],'title':p['title'],'title_characters':len(p['title']),'meta_description':p['description'],'description_characters':len(p['description']),'h1':p['h1'],'builder_associations':join(x for x in p['entities'] if x in names),'project_associations':join(x for x in p['entities'] if any(x==q['name'] for q in projects)),'internal_link_opportunities':join(HOST+x for x in p['internalLinks']),'image_seo':p['imageOpportunity'],'structured_data':'Organization; WebSite; Person; '+('ProfilePage; CollectionPage; ImageObject; BreadcrumbList' if p['url'].startswith('builders/') else 'WebPage; CreativeWork; ImageObject; BreadcrumbList' if p['url'].startswith('projects/') else 'ContactPage' if p['url']=='contact.html' else 'CollectionPage' if p['url'] in ['portfolio.html','builders.html'] else 'WebPage'),'implemented_phrases':join(r['keyword'] for r in owned if r['implementation_status']=='implemented phrase'),'requires_verification':p['verificationNeeded']+' '+join(r['keyword'] for r in owned if r['implementation_status']=='requires verification'),'cannibalization':p['cannibalization']})
output('seo-keywords.csv',page_rows)
output('seo-project-inventory.csv',[{'project':p['name'],'target_url':HOST+project_url(p),'builder_associations':join(semantics[p['id']]['builderAssociations']),'description':semantics[p['id']]['description'],'topics':join(semantics[p['id']]['keywords']),'evidence':join(semantics[p['id']]['evidence']),'verification_needed':semantics[p['id']]['verificationNeeded']} for p in projects])
output('seo-image-inventory.csv',[{'image':path,'alt':alt,'inspection':'Visual review of active portfolio image','project':next((p['name'] for p in projects if path=='builds/'+p['folder']+'/'+p['mainImage'] or path in ['builds/'+p['folder']+'/'+f for f in p['images']]),'Builder portfolio only'),'filename_policy':'Original URL preserved; no rename or recompression.'} for path,alt in captions.items()])
from collections import Counter
print(json.dumps({'pages':len(page_rows),'projects':len(projects),'images':len(captions),'keywords':len(records),'statuses':dict(Counter(r['implementation_status'] for r in records.values()))},indent=2))
