import json
from dataclasses import replace
from uuid import UUID
from pathlib import Path
from fastapi.testclient import TestClient
from dis_os.api import create_app
from dis_os.evaluation_store import InMemoryEvaluations
from tests import test_stage4c as h
from tests.test_council import propose,start,finished
from tests.test_case_workflows import headers
services,clock=h.configured.__wrapped__(h.environment.__wrapped__())
store=InMemoryEvaluations(services.reviews,services.audit)
proof={'provenance':'Fresh fictional TestClient API check after4c-1.1 correction; explicit caps and independently enumerated expected schedules; no live provider or real business evidence.','tiers':[]}
with TestClient(create_app(replace(services,evaluations=store)),base_url='http://localhost',client=('127.0.0.1',51004)) as c:
 path=h.create_case(c);dataset,rubric,split,_,_=h.artifacts(c,path)
 bad=h.body(title='Explicit Deep budget',default_depth='deep')
 before=(dict(store._records),dict(store._keys),dict(store._active))
 r=c.post(path+'/configurations',headers=headers(),json=bad)
 assert r.status_code==422 and (store._records,store._keys,store._active)==before
 proof['implicit_deep_rejection']={'status':r.status_code,'detail':r.json()['detail'],'records_keys_pointer_unchanged':True}
 active=None;case_id=UUID(path.removesuffix('/evaluations').split('/')[-1])
 for depth,duration,rounds,timeout,units in [('quick',10000,1,4000,7424),('standard',10000,2,10000,19456),('deep',15000,3,15000,29184)]:
  limits={'duration_ms':duration,'token_units':32768,'cost_microusd':40000,'concurrency':2}
  config=h.post(c,path+'/configurations',{'title':'Frozen '+depth+' work limits','default_depth':depth,'limits':limits})
  report=h.post(c,path+'/reports',{'dataset':h.ref(dataset),'rubric':h.ref(rubric),'split':h.ref(split),'configuration':h.ref(config)})
  activation=h.release(c,path,config,report,active);active=activation['summary']['id']
  team=propose(c,case_id);run=finished(c,case_id,start(c,case_id,team)['run']['id'])
  assert team['adaptive']['rounds']==rounds and team['limits']==team['producing_configuration']['limits']==limits
  assert team['schedule']['scheduled_timeout_ms']==timeout and team['schedule']['maximum_simulated_units']==units
  assert run['run']['status']=='completed' and len(run['run']['round_results'])==rounds
  assert run['run']['team']['producing_configuration']==team['producing_configuration']
  proof['tiers'].append({'configuration':config['record'],'report':h.ref(report),'report_producing_versions':report['record']['data']['producing_versions'],'real_default_gate':report['record']['data']['default_path_gate'],'activation':h.ref(activation),'team_id':team['id'],'team_limits':team['limits'],'producing_pin':team['producing_configuration'],'schedule':team['schedule'],'run_id':run['run']['id'],'run_status':run['run']['status'],'completed_rounds':len(run['run']['round_results']),'run_producing_pin':run['run']['team']['producing_configuration'],'independent_expected':{'rounds':rounds,'scheduled_timeout_ms':timeout,'simulated_units':units}})
 # Same rejected request key is available after the user explicitly corrects its cap.
 bad['limits']={'duration_ms':15000,'token_units':32768,'cost_microusd':40000,'concurrency':2}
 corrected=c.post(path+'/configurations',headers=headers(),json=bad)
 assert corrected.status_code==201
 proof['corrected_same_key_status']=corrected.status_code
 proof['unchanged_historical_configurations']=all(c.get(path+'/records/'+r['configuration']['id'],headers=headers()).json()['record']==r['configuration'] for r in proof['tiers'])
 assert proof['unchanged_historical_configurations']
 proof['result']='PASS: all admitted default tiers execute exact pinned limits/rounds, implicit growth rejected atomically, corrected retry succeeds and previous configurations remain unchanged.'
Path('.cache/stage4c-configuration-bounds/after.json').write_text(json.dumps(proof,indent=2)+'\n',encoding='utf8')
print(proof['result'])
