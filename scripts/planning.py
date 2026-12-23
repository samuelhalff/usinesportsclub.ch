"""Lecture locale via le connecteur déjà autorisé. Seul le résultat de l'outil fait foi."""
from datetime import datetime,timedelta,timezone
from zoneinfo import ZoneInfo
import json,os,subprocess,pathlib,sys
today=datetime.now(ZoneInfo('Europe/Zurich')).date()
end=today+timedelta(days=6)
tool='mcp__claude_ai_Usinesportsclub_MCP__planning_club'
prompt=f'Via ToolSearch puis {tool}, lis les créneaux du {today} au {end} inclus, sans filtre, pour les horaires du site. Aucun autre outil. Ne recopie pas les données, réponds OK si fait.'
env=dict(os.environ,CLAUDE_CONFIG_DIR=os.path.expanduser('~/.claude'))
result=subprocess.run(['claude','-p','--model','claude-opus-5-6','--output-format','stream-json','--verbose','--max-turns','5','--no-session-persistence','--allowedTools','ToolSearch,'+tool,'--',prompt],capture_output=True,env=env,timeout=100,check=True)
ids=set()
rows=None
for line in result.stdout.splitlines():
 d=json.loads(line)
 for c in d.get('message',{}).get('content',[]):
  if not isinstance(c,dict):continue
  if c.get('name')==tool and c['input']==dict(du=str(today),au=str(end)):ids.add(c['id'])
  if c.get('tool_use_id') in ids and not c.get('is_error'):
   rows=json.loads(c['content'][0]['text'])
if not isinstance(rows,list):raise SystemExit('Flux non vérifié')
allowed=json.loads(pathlib.Path('integration/app/public-activities.json').read_text())
import re
def instant(t):return datetime.fromisoformat(t.replace('Z','+00:00')).astimezone(timezone.utc)
names=json.loads(pathlib.Path('integration/app/public-first-names.json').read_text())
sessions=[]
for r in rows:
 label=re.sub(r' (30|45|60|90) min$','',r['activite'])
 if label not in allowed:continue
 start,stop=instant(r['debut']),instant(r['fin'])
 if not today<=start.astimezone(ZoneInfo('Europe/Zurich')).date()<=end or not 0<(stop-start).total_seconds()<=10800:raise ValueError('Horaire inattendu')
 first=(r.get('coach') or '').strip().split(' ')[0]
 sessions.append(dict(instructor=first if first in names else None,name=r['activite'],slug=allowed[label],start=start.isoformat(),end=stop.isoformat()))
if not sessions:raise SystemExit('Aucune séance vérifiée')
out=pathlib.Path('public/planning.json')
tmp=out.with_suffix('.tmp')
tmp.write_text(json.dumps(dict(updated=datetime.now(timezone.utc).isoformat(),sessions=sessions)))
tmp.replace(out)
print(len(sessions),'séances retenues sur',len(rows),today,end)
