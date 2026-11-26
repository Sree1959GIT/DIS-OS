"""Fresh fictional API worked examples; literal independent arithmetic expectations."""
import json
from dataclasses import replace
from datetime import datetime,timedelta
from pathlib import Path
from fastapi.testclient import TestClient
from dis_os.api import create_app
from dis_os.evaluation_store import InMemoryEvaluations
from tests import test_stage4c as h
from tests.test_stage4b import forecast,observe,observation,reference,setup
from tests.test_case_workflows import headers
services,clock=h.configured.__wrapped__(h.environment.__wrapped__())
store=InMemoryEvaluations(services.reviews,services.audit)
proof={'provenance':'Fresh26 November2026 implementation verification, disposable TestClient and fictional clock; fixture constructors reused, no regression test functions run as oracles. Expected answers are literal independent arithmetic. Not human/provider/outcome evidence.'}
with TestClient(create_app(replace(services,evaluations=store)),base_url='http://localhost',client=('127.0.0.1',51002)) as c:
 base,selection,_=setup(c)
 binary=[forecast(c,base,selection,p,'probability') for p in ('0.8','0.3')]
 continuous=[forecast(c,base,selection,p) for p in ('100','80')]
 clock.value=datetime.fromisoformat(binary[0]['target_end'])+timedelta(days=2)
 for f,y in zip(binary+continuous,('1','0','90','100'),strict=True):observe(c,base,observation(f,y))
 path=base+'/evaluations'
 reports=[]
 for label,forecasts,constant in [('binary',binary,'0.5'),('continuous',continuous,'95')]:
  ds=h.post(c,path+'/datasets',{'title':label+' frozen fictional inputs','forecasts':[reference(f) for f in forecasts]})
  rb=h.post(c,path+'/rubrics',{'title':'Declared fixture rubric','adequacy_statement':'Only2 pairs; no real sampling inference'})
  split=h.post(c,path+'/splits',{'dataset':h.ref(ds),'development_end':(datetime.fromisoformat(binary[0]['issued_at'])-timedelta(days=2)).isoformat(),'final_start':(datetime.fromisoformat(binary[0]['issued_at'])-timedelta(days=1)).isoformat(),'as_of':clock().isoformat(),'baseline':'constant','constant':constant})
  config=h.post(c,path+'/configurations',{'title':label+' Quick candidate','default_depth':'quick'})
  report=h.post(c,path+'/reports',{'dataset':h.ref(ds),'rubric':h.ref(rb),'split':h.ref(split),'configuration':h.ref(config)})
  d=report['record']['data'];score=d['final_scores']['groups'][0];baseline=d['final_baseline_scores']['groups'][0]
  assert d['final_scores']['scored']==2 and d['default_path_gate']=='blocked'
  if label=='binary':assert score['brier']=='0.065000' and baseline['brier']=='0.250000'
  else:assert score['mae']=='15.000000' and score['rmse']=='15.811388' and baseline['mae']==baseline['rmse']=='5.000000'
  reports.append({'dataset':ds,'split':split,'report':report,'independent_expected':{'brier':'0.065000','baseline_brier':'0.250000'} if label=='binary' else {'mae':'15.000000','rmse':'15.811388','baseline_mae_rmse':'5.000000'}})
 proof['worked_examples']=reports
 pair=h.post(c,path+'/pairs',{'report':h.ref(report),'seed':17},'demo-steward')
 assert pair['record'] is None and all(s not in json.dumps(pair) for s in ('retrieval_first_fixture','decision_memory_fixture','assignment_nonce','"seed"'))
 proof['blinded_public_response']=pair
 activation=h.release(c,path,config,report)
 team=c.post(base+'/council/teams',headers=headers(),json={'expected_case_version':1,'reason':'Fresh API demo-default proof'}).json()
 assert team['adaptive']['depth']=='quick' and team['producing_configuration']['configuration']==h.ref(config)
 proof['demo_activation']=activation;proof['future_proposal']=team

 operations={
  'datasets':{'title':'Denied data','forecasts':[]},
  'rubrics':{'title':'Denied rubric','adequacy_statement':'Fixture'},
  'splits':{'dataset':h.ref(ds),'development_end':(clock()-timedelta(days=4)).isoformat(),'final_start':(clock()-timedelta(days=2)).isoformat(),'as_of':clock().isoformat()},
  'configurations':{'title':'Denied config'},
  'reports':{'dataset':h.ref(ds),'rubric':h.ref(rb),'split':h.ref(split),'configuration':h.ref(config)},
  'pairs':{'report':h.ref(report),'seed':19},
  'ratings':{'pair':h.ref(pair),'response_id':pair['pair']['responses'][0]['id'],'material_claims':0,'unsupported_claims':0,'citations':0,'valid_citations':0,'claims_needing_citations':0,'cited_claims':0,'freshness_checks':0,'fresh_citations':0,'context_relevance':0,'abstained':True,'note':'Fictional'},
  'unblindings':{'pair':h.ref(pair)},
  'activations':{'configuration':h.ref(config),'report':h.ref(report),'expected_active':activation['summary']['id'],'approved':True},
 }
 roles={'datasets':('analyst','steward'),'rubrics':('analyst','steward'),'splits':('analyst','steward'),'configurations':('analyst','steward'),'reports':('analyst','steward'),'pairs':('steward',),'ratings':('analyst',),'unblindings':('steward','auditor'),'activations':('steward',)}
 denials=[]
 before=(dict(store._records),dict(store._keys),dict(store._active))
 for operation,payload in operations.items():
  for role in ('analyst','steward','auditor','viewer'):
   if role in roles[operation]:continue
   r=c.post(path+'/'+operation,headers=headers('demo-'+role),json=h.body(**payload))
   assert r.status_code==403,(operation,role,r.status_code)
   denials.append({'operation':operation,'role':role,'status':r.status_code})
 assert (store._records,store._keys,store._active)==before
 for token in ('foreign-analyst','elsewhere-analyst'):
  r=c.get(path+'/records/'+report['summary']['id'],headers=headers(token))
  assert r.status_code==404 and 'Net workshop' not in r.text
  denials.append({'operation':'direct report read','role':token,'status':r.status_code})
 proof['fresh_authorization_probes']=denials
 proof['rejected_mutation_state']='PASS: every disallowed-role request left evaluation records, request keys and active pointer unchanged; legitimate denial audit retained.'
 proof['audit_events']=c.get(base+'/audit',headers=headers('demo-steward')).json()
 proof['assertions']='PASS: independent scores, exact final denominators, constant baselines, private assignment withholding, blocked real release and actual future Quick schedule/pin.'
Path('.cache/stage4c-20261126/worked-examples.json').write_text(json.dumps(proof,indent=2)+'\n',encoding='utf8')
print(proof['assertions'])
