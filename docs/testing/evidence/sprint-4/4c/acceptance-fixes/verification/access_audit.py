from common import *
c,store,s,k=setup()
with c:
 p=make(c);ds,ru,sp,cf,rp=setup_eval(c,p)
 pair=call(c,p,'pairs',role='demo-steward',report=ref(rp),seed=11);pref=ref(pair['summary'])
 vals={'pair':pref,'response_id':pair['pair']['responses'][0]['id'],'material_claims':1,'unsupported_claims':0,'citations':1,'valid_citations':1,'claims_needing_citations':1,'cited_claims':1,'freshness_checks':1,'fresh_citations':1,'context_relevance':4,'abstained':False,'note':'Fictional independent review'}
 release=dict(report=ref(rp),configuration=ref(cf),approved=True,expected_active=None)
 matrix={'datasets':({'title':'Cedar scope check'},('analyst','steward')),'rubrics':({'title':'Cedar scope rubric','adequacy_statement':'No real evidence'},('analyst','steward')),'splits':({'dataset':ref(ds),'development_end':instant(-20),'final_start':instant(-10),'as_of':instant(0)},('analyst','steward')),'configurations':({'title':'Cedar scope candidate'},('analyst','steward')),'reports':(bind(ds,ru,sp,cf),('analyst','steward')),'pairs':({'report':ref(rp),'seed':881},('steward',)),'ratings':(vals,('analyst',)),'unblindings':({'pair':pref},('steward','auditor')),'activations':(release,('steward',))}
 before=(len(store._records),len(store._keys),dict(store._active));rows=[]
 for op,(data,allowed) in matrix.items():
    for role in ('analyst','steward','auditor','viewer'):
        if role in allowed:continue
        code=call(c,p,op,data,'demo-'+role,None).status_code;assert code==403
        rows.append((op,'demo-'+role,code))
    for scope in ('foreign','elsewhere'):
        actor=scope+'-'+allowed[0];r=call(c,p,op,data,actor,None);assert r.status_code==404
        rows.append((op,actor,r.status_code))
 assert before==(len(store._records),len(store._keys),dict(store._active))
 intent=req(**release);url=p+'/evaluations/activations';orig=s.audit.append
 def fail_at(action):
    def writer(event):
       if event.action==action:raise OSError('Isolated simulated audit sink refusal')
       orig(event)
    return writer
 # Return actual HTTP error statuses on this disposable app instance.
 transport=TestClient(c.app,base_url='http://localhost',client=('127.0.0.1',52675),raise_server_exceptions=False)
 def send():return transport.post(url,headers=headers('demo-steward'),json=intent)
 s.audit.append=fail_at('evaluation_written')
 try:r=send()
 finally:s.audit.append=orig
 assert r.status_code==500 and before==(len(store._records),len(store._keys),dict(store._active))
 s.audit.append=fail_at('evaluation_read')
 try:afterread=send()
 finally:s.audit.append=orig
 assert afterread.status_code==500 and before==(len(store._records),len(store._keys),dict(store._active))
 retry=send();assert retry.status_code==201
 committed={'records_delta':len(store._records)-before[0],'keys_delta':len(store._keys)-before[1],'active':str(next(iter(store._active.values())))}
 assert committed['records_delta']==committed['keys_delta']==1
 written=[ev.model_dump(mode='json') for ev in s.audit.read(s.identity.authenticate('demo-auditor')) if str(ev.resource_id)==committed['active'] and ev.action=='evaluation_written']
 assert len(written)==1
 s.audit.append=fail_at('evaluation_read')
 try:replay_fault=send()
 finally:s.audit.append=orig
 assert replay_fault.status_code==503 and 'already committed' in replay_fault.json()['detail']
 assert len(store._records)-before[0]==1 and len(store._keys)-before[1]==1
 save('committed-retry-fault',dict(status=replay_fault.status_code,detail=replay_fault.json(),same_key_after_recovery=send().status_code))
 cid=UUID(p.split('/')[-1]);saved=propose(c,cid);k.value=NOW+timedelta(days=8)
 r=c.post(p+'/council/teams/'+saved['id']+'/runs',headers=headers(),json=dict(expected_team_version=saved['version'],approved=True,reason='New start after report review date',idempotency_key=key()));assert r.status_code==422
 save('access-audit',dict(scope_matrix=rows,rejected_without_business_state_change=True,before_commit_audit_refusal=500,before_commit_state_unchanged=True,after_commit_read_audit_refusal=afterread.status_code,after_response_audit_failure={'records_delta':0,'keys_delta':0,'active':None},committed_after_recovery=committed,same_key_retry=retry.status_code,write_events=written,stale_team_denied=r.json()))
 print(len(rows),'scope checks; separately injected pre/post-commit audit faults; stale saved-team start')

