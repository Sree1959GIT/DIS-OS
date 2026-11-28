from common import *
from fractions import Fraction
from concurrent.futures import ThreadPoolExecutor
results={}
c,store,s,clock=setup()
with c:
 p=make(c); ds,ru,sp,cf,rp=setup_eval(c,p)
 # Independent counts around each exact threshold. Mapping inspected only after ratings.
 rows=[]
 for delta in (-1,0,1):
  pair=call(c,p,'pairs',role='demo-steward',report=ref(rp),seed=4567)
  arms=store._records[UUID(pair['summary']['id'])].data.arms
  count_by_arm={'retrieval_first_fixture':(2000,3100,10,100),'decision_memory_fixture':(1700-delta,3100,20+delta,100)}
  counts=[count_by_arm[arm] for arm in arms]
  for response,(u,d,v,n) in zip(pair['pair']['responses'],counts):
   call(c,p,'ratings',pair=ref(pair['summary']),response_id=response['id'],material_claims=d,unsupported_claims=u,citations=n,valid_citations=v,claims_needing_citations=d,cited_claims=d,freshness_checks=n,fresh_citations=v,context_relevance=3,abstained=False,note='Fresh independent integer-count oracle')
  un=call(c,p,'unblindings',role='demo-auditor',pair=ref(pair['summary']))
  mapped=dict(zip(un['data']['mapping'],counts));bu,bd,bv,bn=mapped['retrieval_first_fixture'];cu,cd,cv,cn=mapped['decision_memory_fixture']
  reduction=(Fraction(bu,bd)-Fraction(cu,cd))/Fraction(bu,bd);gain=Fraction(cv,cn)-Fraction(bv,bn)
  rows.append({'delta':delta,'counts':counts,'mapping':un['data']['mapping'],'reduction':str(reduction),'gain':str(gain),'data':un['data']})
  gates=un['data']['gates']; text=str(gates)
  # Find by metric name, independent oracle never consumes displayed numeric values.
  for g in gates:
   if 'unsupported' in g['name']:assert g['state']==('passed' if reduction>=Fraction(3,20) else 'failed'),g
   if 'precision' in g['name']:assert g['state']==('passed' if gain>=Fraction(1,10) else 'failed'),g
 results['thresholds']=rows
 # Revocation, cursor privilege, null/stale CAS, explicit approval, concurrent replacement.
 act=call(c,p,'activations',role='demo-steward',configuration=ref(cf),report=ref(rp),expected_active=None,approved=True)
 nd,nr,ns,nc,np=setup_eval(c,p)
 old=store._records[UUID(ds['id'])];store._records[old.id]=old.model_copy(update={'allowed_roles':(Role.ANALYST,)})
 ws=c.get(p+'/evaluations',headers=headers('demo-steward')).json()
 assert ws['active'] is None and ws['activation_cursor']==ref(act)
 assert set(ws['activation_cursor'])=={'record_id','version'}
 assert read(c,p,rp,'demo-steward').status_code==404
 for role in ['demo-viewer','demo-analyst','demo-auditor']:
  assert c.get(p+'/evaluations',headers=headers(role)).json()['activation_cursor'] is None
 body=req(configuration=ref(nc),report=ref(np),expected_active=act['id'],approved=True)
 url=p+'/evaluations/activations'
 def send(body,role='demo-steward'):return c.post(url,headers=headers(role),json=body)
 negatives=[]
 for patch,role,code in [({'expected_active':None},'demo-steward',409),({'expected_active':key()},'demo-steward',409),({'approved':False},'demo-steward',422),({'expected_case_version':2},'demo-steward',409),({},'demo-analyst',403),({},'foreign-steward',404),({'target':'real_default'},'demo-steward',422)]:
  r=send(body|patch|{'idempotency_key':key()},role);assert r.status_code==code,(patch,r.status_code,r.text);negatives.append([patch,role,code])
 with ThreadPoolExecutor(2) as pool: rr=list(pool.map(send,[body,body|{'idempotency_key':key()}]))
 assert sorted(r.status_code for r in rr)==[201,409]
 winner=next(r for r in rr if r.status_code==201).json()['record']
 results['recovery']={'workspace':ws,'negatives':negatives,'race':[r.status_code for r in rr],'winner':winner['id']}
 # Each mandatory audit boundary, fresh key, then truthful committed replay.
 body=req(configuration=ref(nc),report=ref(np),expected_active=winner['id'],approved=True)
 tc=TestClient(c.app,base_url='http://localhost',client=('127.0.0.1',52688),raise_server_exceptions=False)
 def submit():return tc.post(url,headers=headers('demo-steward'),json=body)
 def state():return (len(store._records),len(store._keys),dict(store._active))
 original=s.audit.append; before=state();faults=[]
 for action in ['evaluation_read','evaluation_written']:
  def failing(e):
   if e.action==action:raise OSError('Fresh isolated mandatory audit fault')
   original(e)
  s.audit.append=failing
  try:r=submit()
  finally:s.audit.append=original
  assert r.status_code==500 and state()==before
  faults.append([action,r.status_code,'unchanged'])
 accepted=submit();assert accepted.status_code==201; committed=state()
 def read_fail(e):
  if e.action=='evaluation_read':raise OSError('Fresh postcommit inspection fault')
  original(e)
 s.audit.append=read_fail
 try:r=submit()
 finally:s.audit.append=original
 assert r.status_code==503 and 'already committed' in r.text and state()==committed
 replay=submit();assert replay.status_code==201 and replay.json()['record']['id']==accepted.json()['record']['id'] and state()==committed
 results['audit']={'faults':faults,'postcommit':r.json(),'retry':replay.status_code,'record_delta':committed[0]-before[0],'key_delta':committed[1]-before[1]}
save('fresh-probes',results)
print('PASS independent thresholds, revoked recovery, races and audit boundaries')
