"""Review-only composition. No change to application sources or founder processes."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/'backend/src'))
from dataclasses import replace
from datetime import datetime, timezone, timedelta
from uuid import UUID, uuid4
from fastapi import Body
from dis_os.api import create_app, Services
from dis_os.adapters import DemoIdentity
from dis_os.seed import seed_adapters
from dis_os.contracts import Principal, Role
from dis_os.case_store import InMemoryCases
from dis_os.quant_store import InMemoryQuantitative
from dis_os.council_store import InMemoryCouncil
from dis_os.decision_store import InMemoryDecisions
from dis_os.council_provider import SimulatedSpecialists
from dis_os.council_contracts import Specialist, ProviderReply
from dis_os.case_contracts import CaseMemory

offset=timedelta()
def clock(): return datetime.now(timezone.utc)+offset
identity,registry,audit=seed_adapters(clock())
sessions=dict(identity._sessions)
for prefix,tenant,workspace in [('foreign',2,20),('elsewhere',1,11)]:
 for i,role in enumerate(Role):
  sessions[f'{prefix}-{role.value}']=Principal(subject_id=UUID(int=900+i),tenant_id=UUID(int=tenant),workspace_id=UUID(int=workspace),role=role)
identity=DemoIdentity(sessions)
cases=InMemoryCases(audit); quant=InMemoryQuantitative(cases,audit); council=InMemoryCouncil(cases,quant,audit); decisions=InMemoryDecisions(council,audit)
requests=[]; replies=[]
class Observed(SimulatedSpecialists):
 async def execute(self,request,cancellation):
  requests.append(request.model_dump(mode='json'))
  reply=await super().execute(request,cancellation)
  if request.member.specialist==Specialist.LIBRARIAN and request.case and request.case.title.startswith('ELIGIBILITY FIXTURE'):
   e=request.evidence[0].excerpt.record
   payload={**reply.payload,'claims':[{'id':'review-quotation','statement':e.excerpt,'citations':[{'record_id':str(e.id),'version':e.version}]}]}
   reply=ProviderReply(payload=payload)
  replies.append({'run_id':str(request.run_id),'round':request.round_number,'role':request.member.specialist.value,'payload':reply.payload})
  return reply
app=create_app(Services(identity,registry,audit,clock,cases,quant,council,Observed(),decisions))

@app.get('/__review__/observations')
def observations():
 return {'requests':requests,'replies':replies,'offset_seconds':offset.total_seconds()}

@app.post('/__review__/clock')
def advance(data:dict=Body(...)):
 global offset
 offset=timedelta(seconds=data['seconds'])
 return {'now':clock().isoformat()}

@app.post('/__review__/eligible')
def eligible(data:dict=Body(...)):
 # Artificial positive policy fixture, not a promotion workflow or real evidence.
 actor=identity.authenticate('demo-steward'); case_id=UUID(data['case_id'])
 ids=[UUID(data['source_id']),UUID(data['excerpt_id'])]
 for n,rid in enumerate(ids):
  old=cases.memory(actor,case_id,rid); d=old.model_dump()
  d.update(version=old.version+1,lifecycle='canonical',authority='authoritative',evidence_strength='documented',
   source={'kind':'human','reference':'review:fictional-positive-policy-fixture','title':'Artificial policy fixture'},
   consent={**old.consent.model_dump(),'basis':'user_supplied','reference':'Fictional isolated policy test only'},
   approval={'approved_by':actor.subject_id,'policy_version':'business-1.1','approved_at':clock(),'case_id':case_id,'record_id':rid,'record_version':old.version+1})
  if n: d['source_record']={'record_id':ids[0],'version':2}
  record=CaseMemory.model_validate(d)
  from dis_os.case_service import CaseService
  event=CaseService(cases,audit,clock).event(actor,'lifecycle_changed',case_id,rid,record.version,'Artificial read-policy fixture only')
  cases.save_memory(actor,record,event)
 return {'source_version':2,'excerpt_version':2}
