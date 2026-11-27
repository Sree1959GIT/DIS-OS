from common import *
from fractions import Fraction as F
from concurrent.futures import ThreadPoolExecutor
c,store,s,clock=setup()
with c:
 p=make(c);other=make(c);ds,ru,sp,cf,rp=setup_eval(c,p)
 def status(op,vals,role='demo-steward'):return call(c,p,op,vals,role,status=None).status_code
 def gateset(n1,n2,tag):
    pair=call(c,p,'pairs',role='demo-steward',report=ref(rp),seed=5521)
    pref=ref(pair['summary']);pair_id=pref['record_id'];responses=pair['pair']['responses'];pre=read(c,p,pair['summary'])
    assert pre.json()['pair']==pair['pair'] and pre.json()['record'] is None
    assert all(k not in pre.text for k in ('assignment_nonce','retrieval_first_fixture','decision_memory_fixture','"seed"'))
    assert status('unblindings',dict(pair=pref))==422
    assert status('unblindings',dict(pair=pref),'demo-analyst')==403
    for row,n in zip(responses,(n1,n2)):
        m,u,t,v=n
        vals=dict(pair=pref,response_id=row['id'],material_claims=m,unsupported_claims=u,citations=t,valid_citations=v,claims_needing_citations=m,cited_claims=m,freshness_checks=t,fresh_citations=v,abstained=False,context_relevance=3,note='Independent fictional counts')
        rating=call(c,p,'ratings',vals);assert status('ratings',vals,'demo-analyst')==409
    un=call(c,p,'unblindings',role='demo-auditor',pair=pref)
    assert read(c,p,un).status_code==404
    mapping=un['data']['mapping'];base,cand=(n1,n2) if mapping[0].startswith('retrieval') else (n2,n1)
    def expected(b,k):
        m,u,t,v=b;mm,uu,tt,vv=k
        unsupported='blocked' if not m or not u or not mm else ('passed' if (F(u,m)-F(uu,mm))/F(u,m)>=F(15,100) else 'failed')
        precision='blocked' if not t or not tt or F(v,t)>F(9,10) else ('passed' if F(vv,tt)-F(v,t)>=F(1,10) else 'failed')
        return [unsupported,precision,'blocked']
    return dict(tag=tag,id=un['id'],mapping=mapping,baseline=base,candidate=cand,expected=expected(base,cand),actual=[g['state'] for g in un['data']['gates']],stable=pre.json()['pair']==pair['pair'])
 rows=[]
 for i in range(26):
    row=gateset((31,20,11,1),(31,17,110,21),'exact thresholds')
    rows.append(row)
    if row['baseline'][1]==20:break
 assert rows[-1]['baseline'][1]==20
 assert rows[-1]['actual']==rows[-1]['expected']
 for n1,n2,tag in [((10,0,10,10),(10,0,10,10),'zero and ceiling'),((0,0,0,0),(0,0,0,0),'undefined'),((10,4,10,6),(10,3,10,8),'interior thresholds')]: rows.append(gateset(n1,n2,tag))
 save('gates',rows)
 print('exact-threshold row',[(r['expected'],r['actual']) for r in rows if r['baseline'][1]==20])
 clock.value=NOW
 # Check shape, feasibility and exact team approvals. Historical run retained across CAS and rollback.
 bounds=[]
 for vals,expected in [({'duration_ms':14999},422),({'duration_ms':15001},422),({'duration_ms':'15000'},422),({'duration_ms':15000,'token_units':20000},422),({'duration_ms':15000,'cost_microusd':25000},422),({'duration_ms':15000,'concurrency':3},422),({'duration_ms':15000},201)]:
    before=(len(store._keys),len(store._records),dict(store._active))
    r=call(c,p,'configurations',title='Independently capped Deep',default_depth='deep',limits=vals,status=None);assert r.status_code==expected,r.text
    if expected!=201:assert before==(len(store._keys),len(store._records),dict(store._active))
    else:cf2=r.json()['record']
    bounds.append((vals,r.status_code,r.json().get('detail')))
 rp2=call(c,p,'reports',bind(ds,ru,sp,cf2));otherds,oru,osp,oc,orr=setup_eval(c,other)
 def rel(cf,rp,active=None,**kw):return dict(configuration=ref(cf),report=ref(rp),expected_active=active,approved=True)|kw
 wrong=[(rel(cf,rp,approved=False),422),(rel(cf2,rp),422),(rel(cf,rp,target='real_default'),422),(rel(cf,orr),404),(rel(cf,rp,report={'record_id':key(),'version':1}),404)]
 for vals,expectcode in wrong:assert status('activations',vals)==expectcode
 assert status('configurations',dict(title='Unregistered',model_reference='mock-live-123'))==422
 first=req(**rel(cf,rp));first['reason']='Cedar unique authorization'
 def send(payload):return c.post(p+'/evaluations/activations',headers=headers('demo-steward'),json=payload)
 with ThreadPoolExecutor(2) as pool:rr=list(pool.map(send,[first,first]))
 assert [r.status_code for r in rr]==[201,201] and rr[0].json()['summary']==rr[1].json()['summary']
 one=rr[0].json()['record'];cid=UUID(p.split('/')[-1]);t=propose(c,cid);run=finished(c,cid,start(c,cid,t)['run']['id'])['run']
 payloads=[req(**rel(cf2,rp2,one['id'])),req(**rel(cf,rp,one['id']))]
 with ThreadPoolExecutor(2) as pool:rr=list(pool.map(send,payloads))
 assert sorted(r.status_code for r in rr)==[201,409];current=next(r.json()['record']['id'] for r in rr if r.status_code==201)
 if next(r.json()['record']['data']['configuration'] for r in rr if r.status_code==201)!=ref(cf2):current=call(c,p,'activations',rel(cf2,rp2,current),'demo-steward')['id']
 deep=propose(c,cid);assert deep['limits']==cf2['data']['limits'] and deep['adaptive']['rounds']==3
 explicit=propose(c,cid,adaptive=a.adaptive('quick',limits={'duration_ms':5000}));assert explicit['limits']['duration_ms']==5000
 mismatched=c.put(p+'/council/teams/'+deep['id'],headers=headers(),json=dict(expected_version=deep['version'],reason='Conflict test',members=deep['members'],adaptive=deep['adaptive'],limits=explicit['limits']))
 assert mismatched.status_code==422
 started=finished(c,cid,start(c,cid,deep)['run']['id'])['run'];assert started['team']['limits']==cf2['data']['limits']
 before=(len(store._records),len(store._keys),dict(store._active))
 badroll=rel(cf2,rp2,current,rollback_to=ref(one));assert status('activations',badroll)==422 and before==(len(store._records),len(store._keys),dict(store._active))
 rollback=call(c,p,'activations',rel(cf,rp,current,rollback_to=ref(one)),'demo-steward')
 historical=c.get(p+'/council/runs/'+started['id'],headers=headers()).json()['run']
 assert historical['team']['producing_configuration']==deep['producing_configuration']
 audit=c.get(p+'/audit',headers=headers('demo-auditor')).json()
 au=[e for e in audit if e['action']=='evaluation_written' and e['resource_id']==one['id']]
 assert len(au)==1 and au[0]['resource_version']==1 and au[0]['id']==one['audit_event_ids'][0] and au[0]['reason']==first['reason']
 denied={}
 for role in ('demo-viewer','demo-auditor','foreign-analyst','elsewhere-analyst'):
    code=status('datasets',dict(title='Read-only check'),role);assert code in (403,404);denied[role]=code
 for role in ('demo-viewer','demo-analyst','demo-auditor'):assert status('activations',rel(cf,rp,rollback['id']),role)==403
 targets=[ds,rp,one,rollback,{'id':rows[0]['id']}]
 targets.append({'id':read(c,p,targets[-1],'demo-auditor').json()['record']['data']['pair']['record_id']})
 for r in targets:
    for role in ('foreign-analyst','elsewhere-analyst'):assert read(c,p,r,role).status_code==404
    assert read(c,other,r).status_code==404
 # Create wholly independent alternative evaluation. Then simulate revocation of the active parent.
 ds3,ru3,sp3,cf3,rp3=setup_eval(c,p)
 frozen=store._records[UUID(ds['id'])];store._records[frozen.id]=frozen.model_copy(update={'allowed_roles':(Role.ANALYST,)})
 who='demo-steward';w=c.get(p+'/evaluations',headers=headers(who)).json();assert w['active'] is None and w['activation_cursor']['record_id']==rollback['id']
 for rec in targets:assert read(c,p,rec,who).status_code==404
 assert read(c,p,rp3,who).status_code==200 and read(c,p,rp).json()['record']==rp
 revoked=status('activations',rel(cf,rp,rollback['id']));ui_recovery=status('activations',rel(cf3,rp3,w['activation_cursor']['record_id']));assert (revoked,ui_recovery)==(404,201)
 recovered={'id':str(store.active(s.identity.authenticate(who),UUID(p.split('/')[-1])))}
 clock.value+=timedelta(days=8);stale=status('activations',rel(cf3,rp3,recovered['id']));assert stale==422
 save('release',dict(bounds=bounds,duplicate=one['id'],race=[r.status_code for r in rr],first_audit=au,old_run_pin=historical['team']['producing_configuration'],overrides=explicit['limits'],mismatched=mismatched.status_code,atomic_rollback_rejection=True,rollback=rollback['id'],revoked=revoked,stale=stale,visible_active_after_revocation=w['active'],recovery_cursor_after_revocation=w['activation_cursor'],recovery_from_visible_workspace=ui_recovery,recovered_activation=recovered['id'],foreign_ids_checked=len(targets),denials=denied))
 print('release, scope and recovery saved')

