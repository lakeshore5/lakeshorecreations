"""Export auditable claims and the current keyword-to-page map from authored data."""
import csv
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / 'reports'
authority = json.loads((ROOT/'data/authority-content.json').read_text())
strategy = json.loads((ROOT/'data/seo-strategy.json').read_text())

def write(name, rows):
    with (REPORTS/name).open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)

uses = {key: [] for key in authority['sources']}
claims = []
for kind in ('builders', 'projects'):
    for name, record in authority[kind].items():
        url = kind+'/'+name.lower()+'.html'
        for section in record['sections']:
            for source in section['sources']:
                uses[source].append(url)
            claims.append({'page': url, 'section': section['heading'], 'published_summary': section['text'],
                           'source_ids': ' | '.join(section['sources']),
                           'source_urls': ' | '.join(authority['sources'][s]['url'] for s in section['sources'])})
write('authority-claims.csv', claims)
write('authority-sources.csv', [{'source_id': key, **s, 'used_on': ' | '.join(sorted(set(uses[key])))}
                               for key, s in authority['sources'].items()])
write('authority-keyword-map.csv', [{'url':'https://mythosbuilds.com/'+s['url'], 'primary_intent':s['intent'],
    'primary_keyword':s['primary'], 'supporting_terms':' | '.join(s['secondary']), 'title':s['title'],
    'description':s['description'], 'h1':s['h1'], 'internal_links':' | '.join(s['internalLinks']),
    'page_role':s['cannibalization'], 'verification':s['verificationNeeded'],
    'search_volume':'Not measured', 'ranking':'Not measured'} for s in strategy])
print(f'Exported {len(claims)} sourced summaries, {len(uses)} evidence records and {len(strategy)} page targets.')
names = json.loads((ROOT/'data/project-title-evidence.json').read_text())
write('authority-project-names.csv', [{**record, 'research_urls':' | '.join(record['research_urls']),
    'images':' | '.join(record['images'])} for record in names.values()])
