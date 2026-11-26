from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from datetime import datetime,timedelta,timezone
from uuid import UUID,uuid4
import json
from fastapi.testclient import TestClient
from dis_os.api import create_app
from dis_os.contracts import Role
from tests.test_case_workflows import environment,headers
from tests.test_stage4b import configured,setup,plan_data,mutation,reference as ref,forecast,observation,observe
from tests.conftest import NOW
svc,clock=configured.__wrapped__(environment.__wrapped__())
report={}
def save():Path(__file__).with_name('api-results.json').write_text(json.dumps(report,indent=2,default=str),encoding='utf-8')
def state():
 return ({str(k):v.model_dump_json() for k,v in svc.reviews._records.items()},dict(svc.reviews._keys),dict(svc.reviews._revisions))
with TestClient(create_app(svc),base_url='http://localhost',client=('127.0.0.1',53512)) as c:
 path,sel,_=setup(c)
 def post(url,extra,expected=None):
  r=c.post(path+url,headers=headers(),json=mutation(c,path,**extra))
  if expected:assert r.status_code==expected,(r.status_code,r.text)
  return r
 data=plan_data();m=data['milestones'][0];m.update(start_at=NOW.isoformat(),deadline=(NOW+timedelta(hours=1)).isoformat())
 data['milestones'].append({**m,'key':'dependent','dependencies':['pilot'],'start_at':(NOW+timedelta(hours=1)).isoformat(),'deadline':(NOW+timedelta(days=1)).isoformat()})
 p=post('/roadmaps',{'selection':ref(sel),'data':data},201).json()['record'];actions='/roadmaps/'+p['id']+'/actions'
 def act(a,**extra):return post(actions,{'action':a,'risk_hash':p['risk_hash'],**extra})
 denied=act('approve');assert denied.status_code==422
 event=svc.audit._events[-1];assert (str(event.resource_id),event.resource_version,event.outcome)==(p['id'],1,'denied')
 report['denial_audit']={'authorized':event.model_dump(mode='json')}
 foreign=c.post(path+actions,headers=headers('foreign-analyst'),json=mutation(c,path,action='approve',risk_hash=p['risk_hash']))
 assert foreign.status_code==404
 foreign_event=svc.audit._events[-1];assert foreign_event.resource_id is None and foreign_event.case_id is None
 report['denial_audit']['inaccessible']=foreign_event.model_dump(mode='json')
 co=act('confirm',acknowledged_risks=True,confirmed_option=sel['option']).json()['record']
 ap=act('approve',confirmation=ref(co)).json()['record']
 clock.value=NOW+timedelta(hours=7)
 checkurl='/roadmaps/'+p['id']+'/check-ins'
 def values(key,hour,**more):
  return dict(milestone=key,status='completed',decision='proceed',measurement='1',measurement_unit='reports',event_time=(NOW+timedelta(hours=hour)).isoformat(),available_at=clock().isoformat(),note='Fresh independent fictional entry',warnings='Late entry',deviations='None') | more
 prerequisite=post(checkurl,{'data':values('pilot',3)},201).json()['record']
 before=state();bad=post(checkurl,{'data':values('dependent',2)},422);assert state()==before
 equal=(NOW+timedelta(hours=3)).astimezone(timezone(timedelta(hours=5,minutes=30))).isoformat()
 dep=post(checkurl,{'data':values('dependent',3,event_time=equal)},201).json()['record']
 assert datetime.fromisoformat(dep['data']['event_time'])==datetime.fromisoformat(prerequisite['data']['event_time'])
 later=post(checkurl,{'data':values('dependent',4)},201).json()['record']
 before=state()
 correction=post(checkurl,{'data':values('pilot',5,corrects=ref(prerequisite))},422);assert state()==before
 invalid=post(checkurl,{'data':values('pilot',3,status='blocked')},422);assert state()==before
 # Competing stale-revision dependent writes must accept only one.
 request=mutation(c,path,data=values('dependent',4))
 with ThreadPoolExecutor(2) as pool:
  results=list(pool.map(lambda body:c.post(path+checkurl,headers=headers(),json=body),[request,request|{'idempotency_key':str(uuid4())}]))
 assert sorted(r.status_code for r in results)==[201,409]
 assert c.get(path+'/review/records/'+prerequisite['id'],headers=headers()).json()['record']==prerequisite
 report['chronology']={'earlier':bad.status_code,'equal_offset':equal,'saved_equal':dep['data']['event_time'],'later':later['data']['event_time'],'entry':later['freshness']['created_at'],'invalidating_correction':correction.status_code,'withdrawal':invalid.status_code,'rejected_state_unchanged':True,'concurrent':sorted(r.status_code for r in results)}
 # Each malformed action may add denial audit, never business state or idempotency.
 cases=[{'confirmation':ref(p)},{'confirmation':{'record_id':str(uuid4()),'version':1}},{'acknowledged_risks':True},{'confirmed_option':sel['option']}]
 outcome=[]
 for fields in cases:
  payload=mutation(c,path,action='reconsider',risk_hash=p['risk_hash'],**fields)
  before=state();audit=len(svc.audit._events)
  r=c.post(path+actions,headers=headers(),json=payload);assert r.status_code==422
  assert state()==before
  delta=svc.audit._events[audit:];assert len(delta)==1 and delta[0].action=='access_denied'
  outcome.append({'fields':fields,'status':r.status_code,'audit_actions':[e.action for e in delta]})
 corrected=payload|{'acknowledged_risks':False,'confirmed_option':None,'confirmation':None}
 accepted=c.post(path+actions,headers=headers(),json=corrected);assert accepted.status_code==201
 replay=c.post(path+actions,headers=headers(),json=corrected);assert replay.status_code==201 and replay.json()['record']==accepted.json()['record']
 hist=c.get(path+'/review/records/'+ap['id'],headers=headers()).json()
 assert hist['record']==ap and hist['historical_status']=='approved' and hist['current_status']=='reconsideration_requested' and not hist['currently_approved']
 report['reconsideration']={'malformed':outcome,'corrected_same_key':201,'exact_replay':201,'historical':hist['historical_status'],'current':hist['current_status']}
 save()
 # Fresh case for long correction chain with older optional references.
 clock.value=NOW
 path,sel,_=setup(c)
 p=post('/roadmaps',{'selection':ref(sel),'data':plan_data()},201).json()['record'];actions='/roadmaps/'+p['id']+'/actions'
 co=act('confirm',acknowledged_risks=True,confirmed_option=sel['option']).json()['record'];act('approve',confirmation=ref(co))
 f=forecast(c,path,sel,'12')
 clock.value=NOW+timedelta(hours=2)
 ck=post('/roadmaps/'+p['id']+'/check-ins',{'data':values('pilot',2,status='in_progress')},201).json()['record']
 clock.value=datetime.fromisoformat(f['target_end'])+timedelta(days=2)
 chain=[]
 for value in ['10','11','13','14']:
  more={'supersedes':ref(chain[-1])} if chain else {'checkin':ref(ck)}
  chain.append(observe(c,path,observation(f,value,**more))['record'])
 baseline={r['id']:c.get(path+'/review/records/'+r['id'],headers=headers()).json()['record'] for r in [p,ck,*chain]}
 beforeview=c.get(path+'/review',headers=headers('demo-viewer')).json()['outcomes'];assert beforeview['scored']==1
 restrictions=[]
 for target in [p,ck]:
  original=svc.reviews._records[UUID(target['id'])]
  svc.reviews._records[original.id]=original.model_copy(update={'allowed_roles':tuple(r for r in original.allowed_roles if r!=Role.VIEWER)})
  latest=c.get(path+'/review/records/'+chain[-1]['id'],headers=headers('demo-viewer'))
  assert latest.status_code==404 and latest.json()=={'detail':'Review record not found'}
  view=c.get(path+'/review',headers=headers('demo-viewer')).json()
  assert view['outcomes']['groups']==[] and view['outcomes']['scored']==0
  row=view['outcomes']['rows'][0];assert row['state']=='withheld' and row['metric'] is None and row['outcome'] is None and row['observation'] is None
  assert not any(h['id'] in [r['id'] for r in chain] for h in view['history'])
  assert c.get(path+'/review/records/'+chain[-1]['id'],headers=headers()).json()['record']==chain[-1]
  restrictions.append({'target_kind':original.kind,'exact_status':latest.status_code,'error':latest.json(),'rows':view['outcomes']['rows'],'denominator_groups':view['outcomes']['groups']})
  svc.reviews._records[original.id]=original
  for r in [p,ck,*chain]:assert c.get(path+'/review/records/'+r['id'],headers=headers()).json()['record']==baseline[r['id']]
 report['historical_authorization']={'chain_length':len(chain),'before_denominator':beforeview['groups'][0]['denominator'],'restrictions':restrictions,'originals_preserved':True}
 save()
 # Race a prerequisite correction against a conflicting dependent completion.
 clock.value=NOW
 path,sel,_=setup(c)
 p=post('/roadmaps',{'selection':ref(sel),'data':data},201).json()['record'];actions='/roadmaps/'+p['id']+'/actions'
 co=act('confirm',acknowledged_risks=True,confirmed_option=sel['option']).json()['record'];act('approve',confirmation=ref(co))
 clock.value=NOW+timedelta(hours=7)
 prior=post('/roadmaps/'+p['id']+'/check-ins',{'data':values('pilot',3)},201).json()['record']
 raceurl=path+'/roadmaps/'+p['id']+'/check-ins'
 shared=mutation(c,path,data=values('dependent',4))
 competing=shared|{'idempotency_key':str(uuid4()),'data':values('pilot',5,corrects=ref(prior))}
 with ThreadPoolExecutor(2) as pool:
  r=list(pool.map(lambda body:c.post(raceurl,headers=headers(),json=body),[shared,competing]))
 assert sorted(x.status_code for x in r)==[201,409]
 # Rebase the loser on current state: the chronology guard must reject it.
 loser=shared if r[0].status_code==409 else competing
 rebased=mutation(c,path,data=loser['data'])
 before=state();no=c.post(raceurl,headers=headers(),json=rebased);assert no.status_code==422 and state()==before
 report['concurrent_cross_milestone']={'statuses':sorted(x.status_code for x in r),'rebased_loser':no.status_code,'rejection_atomic':True}
 save()

print('Fresh API recheck completed')


