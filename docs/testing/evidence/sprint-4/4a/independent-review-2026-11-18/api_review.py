"""Independent HTTP adversarial review; expected answers specified here, not app helpers."""
import concurrent.futures, copy, hashlib, json, time, urllib.request, urllib.error
from datetime import datetime, timezone, timedelta
from pathlib import Path
from uuid import uuid4
ROOT=Path(__file__).parent; URL='http://127.0.0.1:18140'; events=[]; findings=[]
def date(days=0): return (datetime.now(timezone.utc)+timedelta(days=days)).isoformat()
def call(method,path,data=None,role='demo-analyst'):
 req=urllib.request.Request(URL+path,data=json.dumps(data).encode() if data is not None else None,method=method,headers={'Authorization':'Bearer '+role,'Content-Type':'application/json'})
 try:
  with urllib.request.urlopen(req,timeout=25) as r: status=r.status; obj=json.load(r)
 except urllib.error.HTTPError as r: status=r.code; obj=json.load(r)
 events.append({'method':method,'path':path,'role':role,'status':status,'response':obj})
 return status,obj
def need(status,obj,expected):
 assert status==expected,(status,expected,obj)
 return obj
def post(path,data,expected=201,role='demo-analyst'): return need(*call('POST',path,data,role),expected)
def get(path,role='demo-analyst'): return need(*call('GET',path,role=role),200)
def case(options=None,title='Independent workshop review',access='internal'):
 return post('/api/cases',{'title':title,'question':'Which fictional workshop option should receive the explicitly assumed capacity?','options':options or ['Keep workshop','Extend workshop'],'constraints':['Fictional capacity only'],'access_class':access})
def config(depth='quick',**fields):
 return {'depth':depth,'rounds':{'quick':1,'standard':2,'deep':3}[depth],'limits':{'duration_ms':15000 if depth=='deep' else 10000},**fields}
def propose(c,adaptive=None,**fields):
 return post(f"/api/cases/{c['id']}/council/teams",{'expected_case_version':c['version'],'adaptive':adaptive or config(),'reason':'Independent exact snapshot proposal',**fields})
def revise(c,p,**fields):
 data={k:p[k] for k in ['members','limits','adaptive']};data.update(expected_version=p['version'],reason='Independent team amendment',**fields)
 return call('PUT',f"/api/cases/{c['id']}/council/teams/{p['id']}",data)
def start(c,p,**fields):
 return call('POST',f"/api/cases/{c['id']}/council/teams/{p['id']}/runs",{'expected_team_version':p['version'],'approved':True,'idempotency_key':str(uuid4()),'reason':'Explicit independent approval',**fields})
def done(c,rid):
 for _ in range(160):
  v=get(f"/api/cases/{c['id']}/council/runs/{rid}")
  if v['run']['status'] not in ['queued','running','cancelling']: return v
  time.sleep(.08)
 raise AssertionError('run not terminal')
def run(c,adaptive=None,**fields):
 p=propose(c,adaptive,**fields);v=need(*start(c,p),202);return done(c,v['run']['id'])
def assessment(option):
 return {'option':option,'feasibility':'unknown','feasibility_reason':'Capacity not independently established','resources':'Unknown staff availability','dependencies':'Supplier approval missing','qualitative_risks':'User judgment: equipment might fail','quantitative_limitations':'No measured probability supplied','mitigation':'Request capacity inspection','mitigation_cost':{'status':'not_estimable','explanation':'No quote supplied'},'residual_risks':'Inspection may not remove equipment risk','missing_information':'Capacity and supplier cost'}
def comparison(c,r,**overrides):
 return {'expected_case_version':c['version'],'council_run_id':r['run']['id'],'reason':'Freeze independent fictional comparison','idempotency_key':str(uuid4()),'data':{'objective':'Maintain fictional workshop capacity','options':[assessment(o) for o in c['options']],'recommended_option':c['options'][0],'recommendation_reason':'Explicit user preference under missing inputs','dissent':'Extending may be preferable if capacity evidence arrives','uncertainty':'Unassessed, no measured confidence','leading_indicators':['Supplier response'],'review_at':date(6),'change_triggers':['Capacity evidence changes'],'assumptions':[{'name':'Capacity','value':'Unknown','unit':'qualitative'}],'acknowledged_illustrative':True},**overrides}
def freeze(c,r,**fields): return post(f"/api/cases/{c['id']}/comparisons",comparison(c,r,**fields))
def choose(c,cmp,option=None):
 return post(f"/api/cases/{c['id']}/comparisons/{cmp['summary']['id']}/selections",{'expected_case_version':c['version'],'expected_comparison_version':1,'option':option or c['options'][1],'reason':'Founder demo actor explicitly prefers different option','idempotency_key':str(uuid4())})
def forecast_data(option,**fields):
 return {'option':option,'status':'not_estimable','metric':'Fictional usable units per month','population':'Workshop X only','direction':'increase','context':{'unit':'count','horizon_months':1},'target_start':date(1),'method':'not_estimable','method_version':'review-manual-1','assumptions':[{'name':'Capacity','value':'Unknown','unit':'count'}],'uncertainty':'No defensible interval','invalidation_conditions':'Changed workshop scope','review_at':date(5),'change_triggers':'Supplier evidence arrives','not_estimable_reason':'Capacity baseline missing','evidence_plan':'Obtain reviewed capacity measurements','evidence_plan_owner':'Fictional operator','acknowledged_illustrative':True,**fields}
def forecast(c,s,data,**fields):
 return call('POST',f"/api/cases/{c['id']}/selections/{s['summary']['id']}/forecasts",{'expected_case_version':c['version'],'expected_selection_version':1,'data':data,'reason':'Freeze explicit forecast, never backdate','idempotency_key':str(uuid4()),**fields})
def update(c,**fields):
 data={k:c[k] for k in ['title','question','options','constraints','access_class']}; data.update(expected_version=c['version'],reason='Independent case revision',**fields)
 return need(*call('PUT',f"/api/cases/{c['id']}",data),200)
summary={}
try:
 # Actual schedule and executed dispatch, not only simulator status strings.
 rounds=[]
 for depth,count in [('quick',1),('standard',2),('deep',3)]:
  c=case(title='Depth '+depth);v=run(c,config(depth));r=v['run'];assert r['status']=='completed',v
  scheduled=[(p['round_number'],role) for p in r['team']['schedule']['phases'] for role in p['specialists']]
  observed=get('/__review__/observations');dispatched=[(p['round_number'],p['member']['specialist']) for p in observed['requests'] if p['run_id']==r['id']]
  assert sorted(scheduled)==sorted(dispatched)
  assert len(r['round_results'])==count and r['team']['schedule']['provider_time_estimate_ms'] is None and r['team']['schedule']['provider_cost_estimate_microusd'] is None
  duplicates= count>1 and all(x['outputs']==r['round_results'][0]['outputs'] and x['advisor']==r['round_results'][0]['advisor'] for x in r['round_results'][1:])
  rounds.append({'depth':depth,'rounds':count,'dispatches':len(dispatched),'units':r['token_units'],'all_outputs_identical_between_rounds':duplicates,'run_id':r['id']})
 summary['depth_actual_execution']=rounds
 c=case();path=f"/api/cases/{c['id']}/council/teams"
 for bad in [config('quick',rounds=2),config('standard',rounds=3),config('deep',rounds=4),config('deep',limits={'duration_ms':10000}),config('quick',characteristics={'neutral_supplied_sources_only':False})]:
  assert call('POST',path,{'expected_case_version':1,'adaptive':bad,'reason':'Invalid config'})[0]==422
 p=propose(c,config('quick'));assert all(p['adaptive']['characteristics'][x]=='unknown' for x in ['impact','uncertainty','domain_sme','adversarial','geopolitical'])
 for required in ['risk_advocate','verifier','advisor']:
  assert revise(c,p,members=[m for m in p['members'] if m['specialist']!=required])[0]==422
 bad=copy.deepcopy(p['members']);bad[0]['limits']['token_units']=4097;assert revise(c,p,members=bad)[0]==422
 bad=copy.deepcopy(p['members']);bad[0]['tools']=['execute_shell'];assert revise(c,p,members=bad)[0]==422
 extra=copy.deepcopy(p['members'][1]);extra['specialist']='domain_sme';assert revise(c,p,members=p['members']+[extra])[0]==422
 assert start(c,p,adaptive=config('deep'))[0]==422
 with concurrent.futures.ThreadPoolExecutor(2) as pool: edits=list(pool.map(lambda _:revise(c,p),range(2)))
 assert sorted(x[0] for x in edits)==[200,409];p2=next(x[1] for x in edits if x[0]==200);assert start(c,p)[0]==409
 key=str(uuid4())
 with concurrent.futures.ThreadPoolExecutor(2) as pool: starts=list(pool.map(lambda _:start(c,p2,idempotency_key=key),range(2)))
 assert [x[0] for x in starts]==[202,202] and starts[0][1]['run']['id']==starts[1][1]['run']['id']
 assert start(c,p2)[0]==409 and start(c,p2,idempotency_key=key,reason='Changed reason')[0]==409
 r=done(c,starts[0][1]['run']['id']);assert r['run']['team']==p2
 assert revise(c,p2)[0]==409
 summary['approval_concurrency']='Concurrent edits 200/409; duplicate same-key starts one run; stale/extra/unapproved mutations rejected'
 # Exact recommendation, divergent selection, immutable forecast and option identity.
 c=case();r=run(c);cmp=freeze(c,r);sel=choose(c,cmp)
 assert sel['record']['option']!=cmp['record']['data']['recommended_option'] and sel['comparison']['data']['dissent']==cmp['record']['data']['dissent']
 f=need(*forecast(c,sel,forecast_data(c['options'][1])),201)
 estimable=forecast_data(c['options'][1],status='estimable',method='explicit_user_estimate',point='15',baseline='10',baseline_as_of=date(-1),not_estimable_reason=None,evidence_plan=None,evidence_plan_owner=None)
 num=need(*forecast(c,sel,estimable),201);assert num['record']['data']['point']=='15'
 original={x['summary']['id']:x['record'] for x in [cmp,sel,f,num]}
 for mutate in [{'target_start':date(-1)},{'baseline_as_of':date(1)},{'review_at':date(80)},{'context':{'unit':'currency','horizon_months':1}},{'context':{'unit':'probability','horizon_months':1},'point':'1.2'},{'point':None},{'forecast_kind':'causal_effect'},{'method':'automatic_model'},{'point':'NaN'}]:
  assert forecast(c,sel,{**estimable,**mutate})[0]==422
 assert forecast(c,sel,estimable,issued_at=date(-30))[0]==422
 assert forecast(c,sel,estimable,tenant_id=str(uuid4()))[0]==422
 assert forecast(c,sel,forecast_data(c['options'][1],point='99'))[0]==422
 for method in ['PUT','PATCH','DELETE']: assert call(method,f"/api/cases/{c['id']}/commitments/{f['summary']['id']}",{})[0]==405
 c2=update(c,options=list(reversed(c['options'])))
 c3=update(c2,options=['Renamed workshop'])
 for rid,record in original.items(): assert get(f"/api/cases/{c['id']}/commitments/{rid}")['record']==record
 assert forecast(c3,sel,estimable)[0]==409
 summary['history']={'case_id':c['id'],'old_case_version':1,'new_case_version':3,'exact_original_records_equal':True,'comparison_id':cmp['summary']['id'],'selection_id':sel['summary']['id'],'numeric_forecast_id':num['summary']['id']}
 # Accepted case options that cannot complete the commitment workflow.
 bad_options=[]
 for options in [['Same label','Same label'],[f'Alternative {i}' for i in range(21)]]:
  bc=case(options);br=run(bc);status,body=call('POST',f"/api/cases/{bc['id']}/comparisons",comparison(bc,br))
  bad_options.append({'case_options':options,'case_accepted':True,'comparison_status':status,'error':body,'case_id':bc['id'],'run_id':br['run']['id']})
 summary['uncommittable_options']=bad_options
 # Every applicable read/write scope, including direct forecast IDs and restricted aggregate.
 ac=case();ar=run(ac);cp=freeze(ac,ar);ss=choose(ac,cp);ff=need(*forecast(ac,ss,forecast_data(ac['options'][1])),201);other=case()
 for role in ['demo-viewer','demo-auditor']:
  assert get(f"/api/cases/{ac['id']}/commitments/{ff['summary']['id']}",role)['record']
  assert call('POST',f"/api/cases/{ac['id']}/comparisons",comparison(ac,ar),role)[0]==403
  assert forecast(ac,ss,forecast_data(ac['options'][1]))[0]==201
  assert call('POST',f"/api/cases/{ac['id']}/selections/{ss['summary']['id']}/forecasts",{'expected_case_version':1,'expected_selection_version':1,'data':forecast_data(ac['options'][1]),'reason':'Attempt forbidden write','idempotency_key':str(uuid4())},role)[0]==403
 for role in ['foreign-analyst','elsewhere-analyst','foreign-viewer','elsewhere-viewer']:
  assert call('GET',f"/api/cases/{ac['id']}/commitments",role=role)[0]==404
  assert call('GET',f"/api/cases/{ac['id']}/commitments/{ff['summary']['id']}",role=role)[0]==404
  assert call('GET',f"/api/cases/{ac['id']}/council/runs/{ar['run']['id']}",role=role)[0]==404
 assert call('GET',f"/api/cases/{other['id']}/commitments/{ff['summary']['id']}")[0]==404
 assert call('PUT',f"/api/cases/{ac['id']}",{**{k:ac[k] for k in ['title','question','options','constraints']},'access_class':'restricted','expected_version':1,'reason':'Attempt ACL revision'})[0]==422
 restricted=case(access='restricted'); restricted_run=run(restricted); restricted_comparison=freeze(restricted,restricted_run)
 assert call('GET',f"/api/cases/{restricted['id']}/commitments/{restricted_comparison['summary']['id']}",role='demo-viewer')[0]==404
 summary['scope']='Foreign tenant/workspace/case, Viewer/Auditor writes and restricted historical case denied; case ACL changes themselves rejected'
 # Explicit retries are bounded and charged across actual attempts.
 rc=case();rp=propose(rc,config());members=copy.deepcopy(rp['members']);b=next(m for m in members if m['specialist']=='business_analyst');b['simulation']='transient_once';b['limits']['retries']=1
 rp=need(*revise(rc,rp,members=members),200);rr=done(rc,need(*start(rc,rp),202)['run']['id']);assert rr['run']['status']=='completed' and rr['run']['token_units']==8192
 summary['retry']={'units':rr['run']['token_units'],'business_attempts':next(a['attempts'] for a in rr['run']['activities'] if a['specialist']=='business_analyst')}
 # Save fixtures for independent browser paths; API never substitutes for browser entry.
 (ROOT/'api-summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
 print(json.dumps(summary,indent=2))
except Exception as e:
 (ROOT/'api-partial.json').write_text(json.dumps(summary,indent=2),encoding='utf-8');raise
finally:
 (ROOT/'api-observations.json').write_text(json.dumps(events,indent=2),encoding='utf-8')
