import json,time,urllib.request,urllib.error
from pathlib import Path
from uuid import uuid4
R=Path(__file__).parent;BASE='http://127.0.0.1:18230';results=[]
def call(method,path,data=None,identity='demo-analyst'):
    h={'Content-Type':'application/json'}
    if identity:h['Authorization']='Bearer '+identity
    req=urllib.request.Request(BASE+path,method=method,data=None if data is None else json.dumps(data).encode(),headers=h)
    try:
        with urllib.request.urlopen(req) as r:code=r.status;body=json.load(r)
    except urllib.error.HTTPError as e:code=e.code;body=json.load(e)
    return code,body
def ctl(**changes):
    c=json.loads((R/'control.json').read_text());c.update(changes);(R/'control.json').write_text(json.dumps(c))
obs=json.loads((R/'api-observations.json').read_text());history=next(o['response'] for o in obs if o['label']=='historical exact nested snapshot');case_id=history['run']['case_id'];calc=history['run']['team']['snapshot']['calculations'][0]
code,workspace=call('GET',f'/api/cases/{case_id}');assert code==200
ctl(clock_seconds=0,default={'mode':'valid'})
code,team=call('POST',f'/api/cases/{case_id}/council/teams',{'expected_case_version':workspace['case']['version'],'evidence':[],'calculations':[{'record_id':calc['id'],'version':1}],'reason':'Select only calculation, not direct evidence'});assert code==201
code,run=call('POST',f'/api/cases/{case_id}/council/teams/{team["id"]}/runs',{'expected_team_version':1,'approved':True,'idempotency_key':str(uuid4()),'reason':'Independent transitive domain check'});assert code==202
for _ in range(100):
    _,v=call('GET',f'/api/cases/{case_id}/council/runs/{run["run"]["id"]}')
    if v['run']['status'] not in ('queued','running'):break
    time.sleep(.03)
events=[json.loads(l) for l in (R/'provider-events.jsonl').read_text().splitlines()]
request=next(e['input'] for e in events if e['event']=='start' and e['run']==run['run']['id'] and e['role']=='quantitative_analyst')
results.append({'check':'calculation-only selection exposes canonical evidence to Quantitative Analyst','request':request,'run_status':v['run']['status']})
assert not request['evidence'] and request['calculations'][0]['evidence_snapshots'][0]['excerpt']['record']['domain']=='canonical_evidence'
_,other=call('POST','/api/cases',{'title':'Independent extra scope case','question':'No cross-case calculation allowed','options':['A','B'],'constraints':[]})
code,body=call('POST',f'/api/cases/{other["id"]}/council/teams',{'expected_case_version':1,'calculations':[{'record_id':calc['id'],'version':1}],'reason':'Cross-case calculation attempt'});assert code==404;results.append({'check':'cross-case calculation','status':code,'response':body})
for method in ('PUT','DELETE'):
    code,body=call(method,f'/api/cases/{case_id}/council/runs/{run["run"]["id"]}',{})
    assert code==405;results.append({'check':'terminal HTTP mutation '+method,'status':code})
code,_=call('GET',f'/api/cases/{case_id}/council/runs/{run["run"]["id"]}',identity=None);assert code==401
ctl(default={'mode':'valid','delay':.5})
_,p=call('POST',f'/api/cases/{other["id"]}/council/teams',{'expected_case_version':1,'reason':'Independent total timeout'})
_,p=call('PUT',f'/api/cases/{other["id"]}/council/teams/{p["id"]}',{'expected_version':1,'members':p['members'],'limits':{**p['limits'],'duration_ms':100},'reason':'Lower total deadline to 100 ms'})
_,rr=call('POST',f'/api/cases/{other["id"]}/council/teams/{p["id"]}/runs',{'expected_team_version':2,'approved':True,'idempotency_key':str(uuid4()),'reason':'User-approved 100 ms total deadline'})
time.sleep(.2);_,vv=call('GET',f'/api/cases/{other["id"]}/council/runs/{rr["run"]["id"]}');assert vv['run']['status']=='timed_out'
results.append({'check':'whole-run timeout after accepted dispatch','response':vv})
ctl(default={'mode':'valid'},clock_seconds=0)
(R/'extra-api-observations.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
summary=json.loads((R/'api-summary.json').read_text());summary['historical_run']=history['run']['id'];(R/'api-summary.json').write_text(json.dumps(summary,indent=2))
print(json.dumps({'extra_checks':len(results),'domain_leak_confirmed':True,'whole_run_timeout':'timed_out','terminal_put_delete':405,'anonymous_read':401,'cross_case_calculation':404}))
