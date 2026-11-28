import asyncio,json,time,sys
from pathlib import Path
from dataclasses import replace
from fastapi.testclient import TestClient
from dis_os.api import create_app
from dis_os.council_contracts import Specialist
from tests.test_council_acceptance_fixes import BoundaryProvider
from tests.test_case_workflows import environment,headers,new_case
from tests.test_council import propose,start,finished

out=[]
for preceding_delay in [0,0.15]:
 services,_=environment.__wrapped__()
 class Instrumented(BoundaryProvider):
  def __init__(self):
   super().__init__(Specialist.VERIFIER,0.5);self.events=[]
  async def execute(self,request,cancellation):
   self.events.append({'role':request.member.specialist.value,'entered':time.monotonic()})
   if request.member.specialist==Specialist.RISK and preceding_delay:await asyncio.sleep(preceding_delay)
   return await super().execute(request,cancellation)
 provider=Instrumented()
 with TestClient(create_app(replace(services,specialist_provider=provider)),base_url='http://localhost',client=('127.0.0.1',51178)) as c:
  case=new_case(c);team=propose(c,case.id)
  r=c.put(f'/api/cases/{case.id}/council/teams/{team["id"]}',headers=headers(),json={'expected_version':1,'members':team['members'],'limits':{**team['limits'],'duration_ms':100},'reason':'Bounded diagnostic, unchanged100ms budget'})
  assert r.status_code==200
  view=finished(c,case.id,start(c,case.id,r.json())['run']['id'])
  record=view['run'];assert record['status']=='timed_out' and not record['outputs'] and not view['disclosure_allowed']
  if preceding_delay:assert record['verification_status']=='not_started' and not any(e['role']=='verifier' for e in provider.events)
  out.append({'preceding_risk_delay':preceding_delay,'total_budget_ms':100,'record':record,'events':provider.events,'released':view['disclosure_allowed']})
Path('.cache/ui-discovery-20261128/deadline-diagnostic.json').write_text(json.dumps(out,indent=2))
print([(x['preceding_risk_delay'],x['record']['status'],x['record']['verification_status']) for x in out])
