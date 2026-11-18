from pathlib import Path
exec(compile(Path(__file__).with_name('api_review.py').read_text(encoding='utf-8').split('summary={}')[0],__file__,'exec'))
summary={}
try:
 extra=json.loads((ROOT/'additional-summary.json').read_text(encoding='utf-8'));nc=get('/api/cases/'+extra['numeric_history']['case_id'])['case'];old=extra['numeric_history']['saved_calculation'];cf=get(f"/api/cases/{nc['id']}/calculations/{old}")
 ref=cf['input_snapshot']['data']['evidence'][0]
 optional=run(nc,config('quick',preparation_units=3072,risk_units=4096,verification_units=4096,characteristics={'domain_sme':'requested','adversarial':'requested','geopolitical':'requested'}),evidence=[ref],calculations=[{'record_id':old,'version':1}]);assert optional['run']['status']=='completed',optional
 ob=get('/__review__/observations');payloads=[x for x in ob['requests'] if x['run_id']==optional['run']['id']]
 assert {'domain_sme','adversarial_reviewer','geopolitical_analyst'} <= {x['member']['specialist'] for x in payloads}
 quant=next(x for x in payloads if x['member']['specialist']=='quantitative_analyst');geo=next(x for x in payloads if x['member']['specialist']=='geopolitical_analyst');advisor=next(x for x in payloads if x['member']['specialist']=='advisor')
 assert not quant['evidence'] and 'FICTIONAL REVIEW ORIGINAL37' not in json.dumps(quant)
 assert not geo['calculations'] and 'quantitative_lineage' not in json.dumps(geo)
 assert advisor['case'] is None and not advisor['evidence'] and not advisor['calculations']
 summary['optional_payloads']={'roles':len(payloads),'quant_excludes_evidence_text':True,'geo_excludes_quantitative_domain':True,'advisor_no_direct_records':True,'run_id':optional['run']['id']}
 c=case();p=propose(c,config('quick'));m=copy.deepcopy(p['members']);next(x for x in m if x['specialist']=='business_analyst')['simulation']='fail';p=need(*revise(c,p,members=m),200);partial=done(c,need(*start(c,p),202)['run']['id']);assert partial['run']['status']=='partial' and partial['execution_verification_status']=='passed';cc=freeze(c,partial);assert cc['record']['council_status']=='partial' and cc['record']['coverage_limitations']==['Round 1: business_analyst failed'];summary['partial']='Failed optional role is retained explicitly in commitment coverage'
 c=case();p=propose(c,config('quick'));members=copy.deepcopy(p['members']);[x.update(simulation='slow') for x in members];p=need(*revise(c,p,members=members),200);started=need(*start(c,p),202);rid=started['run']['id'];time.sleep(.1);cur=get(f"/api/cases/{c['id']}/council/runs/{rid}");cancel=post(f"/api/cases/{c['id']}/council/runs/{rid}/cancel",{'expected_control_version':cur['run']['control_version'],'reason':'Independent cancellation keeps accepted writes'},200)
 assert cancel['run']['status']=='cancelled' and not cancel['disclosure_allowed'] and cancel['execution_verification_status']!='passed';p2=propose(c,config('quick'),previous_run_id=rid);r2=done(c,need(*start(c,p2),202)['run']['id']);time.sleep(.9);after=get(f"/api/cases/{c['id']}/council/runs/{rid}");assert after['run']==cancel['run'] and r2['run']['previous_run_id']==rid;summary['cancellation']='No pass/unverified release; amended rerun linked; late cancelled work does not rewrite old run'
 tc=case();timed=run(tc,config('quick',attempt_timeout_ms=50));assert timed['run']['status']=='timed_out' and timed['execution_verification_status']=='not_started' and timed['run']['advisor'] is None;summary['timeout']='Actual50ms limit times out normal120ms simulated attempt before verification, with no pass'
 # Actual provider invocation sampling during two concurrently accepted slow runs.
 active=[]
 for _ in range(3):
  bc=case();bp=propose(bc,config('quick'));members=copy.deepcopy(bp['members']);[x.update(simulation='slow') for x in members];bp=need(*revise(bc,bp,members=members),200);active.append((bc,bp))
 starts=[start(*x) for x in active];assert [x[0] for x in starts]==[202,202,409]
 ids={starts[0][1]['run']['id'],starts[1][1]['run']['id']};peak=0
 for _ in range(100):
  ob=get('/__review__/observations');n=sum(x['run_id'] in ids for x in ob['requests'])-sum(x['run_id'] in ids for x in ob['replies']);peak=max(peak,n)
  if len([x for x in ob['replies'] if x['run_id'] in ids])==8:break
  time.sleep(.06)
 assert peak==2;assert all(done(c,st[1]['run']['id'])['run']['status']=='completed' for (c,_),st in zip(active,starts) if st[0]==202);summary['active_bounds']={'accepted':2,'third_status':409,'peak_observed_provider_calls':peak}
 # Atomic duplicate comparison acceptance and actual actor/reason/audit binding.
 c=case();r=run(c);body=comparison(c,r)
 with concurrent.futures.ThreadPoolExecutor(2) as pool:both=list(pool.map(lambda _:call('POST',f"/api/cases/{c['id']}/comparisons",body),range(2)))
 assert [x[0] for x in both]==[201,201] and both[0][1]['summary']['id']==both[1][1]['summary']['id'];cp=both[0][1];s=choose(c,cp);aud=get(f"/api/cases/{c['id']}/audit",'demo-steward')
 for record,action in [(cp['record'],'comparison_committed'),(s['record'],'decision_selected')]:
  ev=[e for e in aud if e['id'] in record['audit_event_ids']];assert len(ev)==1 and ev[0]['action']==action and ev[0]['actor_id']==record['owner_id'] and ev[0]['reason']==record['reason'] and ev[0]['resource_version']==1 and ev[0]['occurred_at']==record['freshness']['created_at']
 assert cp['record']['data']['dissent']==body['data']['dissent'] and cp['record']['data']['uncertainty']==body['data']['uncertainty']
 summary['assembly_audit']='Duplicate concurrent comparison requests one immutable record; exact user dissent/unknowns and actor/reason/time/version retained'
 print(json.dumps(summary,indent=2))
finally:
 (ROOT/'execution-summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8');(ROOT/'execution-observations.json').write_text(json.dumps(events,indent=2),encoding='utf-8')
