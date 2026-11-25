"""Independent functional probes. Seed helpers provide inputs only. All application calls use ASGI HTTP."""
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from datetime import timedelta,datetime
from fractions import Fraction
from math import sqrt
from pathlib import Path
import json
from uuid import uuid4,UUID
from fastapi.testclient import TestClient
from dis_os.api import create_app
from dis_os.contracts import Role
from tests.test_case_workflows import headers,environment
from tests.test_stage4a import prepared,freeze,choose
from tests.test_stage4b import configured,plan_data,forecast,observation,reference as ref
from tests.conftest import NOW
services,clock=configured.__wrapped__(environment.__wrapped__())
datafile=Path(__file__).with_name('api-observations.json')
logs={}
def mark(k,v):
    logs[k]=v
    datafile.write_text(json.dumps(logs,indent=2,default=str),encoding='utf8')
def stamp(h):return (NOW+timedelta(hours=h)).isoformat()
def uid():return str(uuid4())
with TestClient(create_app(services),base_url='http://localhost',client=('127.0.0.1',51000)) as c:
    case,run=prepared(c,'quick')
    comparison,_=freeze(c,case,run)
    base='/api/cases/'+str(case.id)
    def get(url,role='demo-analyst'):
        res=c.get(base+url,headers=headers(role));assert res.status_code==200,(url,res.status_code,res.text);return res.json()
    def body(**kwargs):
        v=get('/review')
        return dict(expected_case_version=v['case_version'],expected_revision=v['revision'],reason='Independent fictional acceptance',idempotency_key=uid())|kwargs
    def send(url,data,status=None,role='demo-analyst'):
        res=c.post(base+url,json=data,headers=headers(role))
        if status is not None: assert res.status_code==status,(url,res.status_code,res.text[:900],status)
        return res
    def mutate(url,status=None,**kwargs):return send(url,body(**kwargs),status)
    def action(p,a,status=None,**kwargs):return mutate('/roadmaps/'+p['id']+'/actions',status,action=a,risk_hash=p['risk_hash'],**kwargs)
    def detail(r):return get('/review/records/'+r['id'])
    def obs(f,val,state='observed',status=201,**kwargs):return mutate('/observations',status,data=observation(f,val,state,**kwargs))
    mark('before_selection',mutate('/roadmaps',404,selection=ref(comparison['record']),data=plan_data()).json())
    sel=choose(c,case,comparison)['record']
    assert sel['option']!=comparison['record']['data']['recommended_option']
    def draft(d,st=201,**extra):return mutate('/roadmaps',st,selection=ref(sel),data=d,**extra)
    structure={}
    for label in ('unknown_dependency','cycle','end_before_start','unmatched_resource','naive_deadline','invalid_timezone'):
        d=plan_data();m=d['milestones'][0]
        if label=='cycle':
            n=deepcopy(m);n['key']='second';m['dependencies']=['second'];n['dependencies']=['pilot'];m['start_at']=n['start_at']=None;d['milestones'].append(n)
        elif label=='unknown_dependency':m['dependencies']=['absent']
        elif label=='end_before_start':m['start_at']=stamp(10);m['deadline']=stamp(9)
        elif label=='unmatched_resource':m['resources'][0]['unit']='items'
        elif label=='naive_deadline':m['deadline']='2026-11-15T09:00:00'
        else:m['timezone']='UTC+19:00'
        resp=draft(d,422);structure[label]=resp.status_code
    bad=plan_data();bad['milestones'][0].update(owner=None,acceptance={})
    bad['resources'][0]['quantity']=None
    partial=draft(bad).json();p0=partial['record']
    structure['unknowns']=partial['missing_information']
    action(p0,'confirm',422,acknowledged_risks=True,confirmed_option=sel['option'])
    d=plan_data(); m=d['milestones'][0];m['start_at']=stamp(1);m['deadline']=stamp(2)
    n=deepcopy(m);n.update(key='release',dependencies=['pilot'],start_at=stamp(3),deadline=stamp(7));d['milestones'].append(n)
    d['risk'].update(added_risks='Manual receiving delay',removed_risks='Manual review closed procurement concern')
    race=body(selection=ref(sel),data=d,previous_plan=ref(p0));url='/roadmaps'
    with ThreadPoolExecutor(2) as pool:
        rs=list(pool.map(lambda b:send(url,b),[race,race|{'idempotency_key':uid()}]))
    assert sorted(r.status_code for r in rs)==[201,409]
    winner=next(r for r in rs if r.status_code==201);p=winner.json()['record']
    replay=send(url,json.loads(winner.request.content),201).json()['record'];assert replay==p
    mark('structure_race_and_delta',structure|{'race':sorted(r.status_code for r in rs),'replayed':p['id'],'delta':p['risk_delta']})
    action(p,'approve',422)
    action(p,'confirm',422,acknowledged_risks=False,confirmed_option=sel['option'])
    action(p,'confirm',422,acknowledged_risks=True,confirmed_option=case.options[0])
    mutate('/roadmaps/'+p['id']+'/actions',409,action='confirm',risk_hash=p0['risk_hash'],confirmed_option=sel['option'],acknowledged_risks=True)
    co=action(p,'confirm',201,acknowledged_risks=True,confirmed_option=sel['option']).json()['record']
    ap=action(p,'approve',201,confirmation=ref(co)).json()['record']
    assert co['plan']==ref(p)==ap['plan'] and ap['selection']==ref(sel) and co['risk_hash']==ap['risk_hash']==p['risk_hash']
    clock.value=NOW+timedelta(hours=6)
    def check(k,h,st=None):
        return mutate('/roadmaps/'+p['id']+'/check-ins',st,data=dict(milestone=k,status='completed',decision='proceed',measurement='1',measurement_unit='reports',event_time=stamp(h),available_at=stamp(h),note='Manual fixture',warnings='Timing exception',deviations='Fictional delay'))
    check('release',4,422)
    first=check('pilot',5,201).json()['record']
    second=check('release',4)
    mark('dependency_chronology',{'parent':first['data'],'parent_late':first['late'],'dependent_status':second.status_code,'dependent':second.json().get('record',{}).get('data'),'entry':stamp(6)})
    d2=deepcopy(d);d2['risk']['removed_risks']='Receiving delay resolved';d2['resources'][0]['quantity']='10';d2['milestones'][1]['owner']='Fictional Morgan'
    d2['milestones'][0]['deadline']=stamp(8)
    d2['milestones'][1].update(start_at=stamp(9),deadline=stamp(10))
    p2=draft(d2,previous_plan=ref(p)).json()['record']
    old=detail(ap);assert old['record']==ap and old['current_status']=='superseded' and not old['currently_approved']
    action(p2,'approve',422,confirmation=ref(co));check('pilot',5,409)
    co2=action(p2,'confirm',201,acknowledged_risks=True,confirmed_option=sel['option']).json()['record']
    ap2=action(p2,'approve',201,confirmation=ref(co2)).json()['record']
    rec=action(p2,'reconsider',201).json()['record']
    assert detail(ap2)['record']==ap2
    mark('historical_vs_current',{'approval_event':ap2['action'],'after_amendment':old['historical_status'],'after_reconsideration':detail(ap2)['historical_status'],'current':detail(ap2)['current_status'],'earlier_plan':p['id'],'new_plan':p2['id']})
    draft(d2,409,previous_plan=ref(p2))
    assert get('/commitments/'+sel['id'])['record']==sel and get('/commitments/'+comparison['record']['id'])['record']==comparison['record']
    newer=choose(c,case,comparison,reason='Independent explicit re-selection')['record']
    assert newer['previous_selection']==ref(sel);sel=newer
    # A new selection permits a fresh plan; independently check renewal at exact review boundary.
    short=plan_data();short['review_at']=stamp(8)
    sp=draft(short).json()['record'];sc=action(sp,'confirm',201,acknowledged_risks=True,confirmed_option=sel['option']).json()['record'];action(sp,'approve',201,confirmation=ref(sc))
    clock.value=NOW+timedelta(hours=8)
    renew=draft(plan_data(),409,previous_plan=ref(sp));mark('review_boundary',{'current':detail(sp)['current_status'],'renewal':renew.json(),'new_root_status':draft(plan_data(),409).status_code,'same_selection':sel['id']})
    # New forecasts on exact matching windows with independently specified oracles.
    F={}
    def issue(key,point,unit,**kwargs):
        F[key]=forecast(c,base,sel,point,unit,**kwargs);return F[key]
    for key,pred in [('zero','0'),('one','1'),('quarter','0.25'),('missing','0.7'),('censored','0.6'),('overdue','0.2'),('absent','0.55')]:
        issue(key,pred,'probability')
    for key,pred in [('small','-3'),('identical','4'),('extreme','-1000000000000')]:
        issue(key,pred,'count',metric='Extreme inclusive units' if key=='extreme' else 'Manual pieces')
    issue('alternative','0.4','probability',option=case.options[0])
    f=F['quarter'];route='/selections/'+sel['id']+'/forecasts'
    revision=dict(expected_case_version=1,expected_selection_version=1,previous_forecast=ref(f),data=f['data']|{'point':'0.75'},reason='Explicit revised fictional probability',idempotency_key=uid())
    assert send(route,revision|{'issued_at':NOW.isoformat()},422)
    assert send(route,revision|{'data':revision['data']|{'target_start':stamp(-1)}},422)
    clock.value+=timedelta(minutes=18)
    F['revision']=send(route,revision,201).json()['record']
    assert F['revision']['issued_at']>f['issued_at'] and get('/commitments/'+f['id'])['record']==f
    assert c.put(base+'/commitments/'+f['id'],headers=headers(),json={}).status_code==405
    zero=get('/review')['outcomes'];assert zero['abstained'] and zero['groups']==[] and zero['scored']==0
    t=clock.value.isoformat();nd=obs(F['overdue'],None,'not_yet_due',event_time=t,available_at=t).json()['record']
    obs(f,'1',status=422);obs(F['alternative'],'1',status=422)
    end=datetime.fromisoformat(f['target_end']);clock.value=end+timedelta(days=3)
    for key,val in [('zero','0'),('one','0'),('small','5'),('identical','4'),('extreme','1000000000000'),('revision','1')]:
        obs(F[key],val,available_at=(end+timedelta(days=1)).isoformat())
    inc={}
    for k,v in [('metric','other'),('population','distinct'),('context',{'unit':'count','horizon_months':2}),('target_start',stamp(60)),('event_time',(clock.value+timedelta(seconds=1)).isoformat()),('target_end',(end-timedelta(hours=1)).isoformat())]:
        change={k:v}
        if k=='event_time':change['available_at']=v
        inc[k]=obs(f,'1',status=422,**change).status_code
    obs(F['missing'],None,'missing');obs(F['censored'],None,'censored')
    original=obs(f,'0').json()['record']
    update=body(data=observation(f,'1',supersedes=ref(original)))
    corrected=send('/observations',update,201).json()['record']
    assert send('/observations',update,201).json()['record']==corrected
    obs(f,'1',status=409,supersedes=ref(original))
    assert detail(original)['record']==original and get('/commitments/'+f['id'])['record']==f
    result=get('/review')['outcomes'];groups=result['groups']
    def group(metric,cohort='original'):return next(g for g in groups if g['metric']==metric and g['cohort']==cohort)
    brier=sum((Fraction(p)-y)**2 for p,y in [('0',0),('1',0),('0.25',1)])/3
    B=group(f['data']['metric']);assert (B['brier'],B['denominator'])==(f'{float(brier):.6f}',3)
    G=group('Manual pieces');assert (G['mae'],G['rmse'],G['denominator'])==('4.000000',f'{sqrt((8**2+0**2)/2):.6f}',2)
    assert group('Extreme inclusive units')['rmse']=='2000000000000.000000'
    assert group(f['data']['metric'],'revised')['brier']=='0.062500'
    revmap={v['id']:k for k,v in F.items()};rows={revmap[r['forecast']['record_id']]:r for r in result['rows']}
    assert {k for k,r in rows.items() if r['scored']}=={'zero','one','quarter','small','identical','extreme','revision'} and (result['scored'],result['excluded'])==(7,5)
    assert rows['quarter']['observation']==ref(corrected)
    mark('scoring',{'computed_brier':str(brier),'groups':groups,'rows':rows,'zero_denominator':zero['groups'],'rejected_matches':inc})
    # Documented principal matrix with separate in-process fixture memberships.
    history=[p,co,ap,first,original,corrected]
    other, _=prepared(c,'quick')
    matrix={}
    for role in ('demo-analyst','demo-steward','demo-viewer','demo-auditor','foreign-analyst','elsewhere-steward'):
        codes=[c.get(base+'/review/records/'+r['id'],headers=headers(role)).status_code for r in history]
        codes += [c.get(base+'/commitments/'+f['id'],headers=headers(role)).status_code,c.get(base+'/review',headers=headers(role)).status_code]
        matrix[role]=codes;assert set(codes)==({404} if role.startswith(('foreign','elsewhere')) else {200}),(role,codes)
    cross=[c.get('/api/cases/'+str(other.id)+'/review/records/'+r['id'],headers=headers()).status_code for r in history]
    assert set(cross)=={404}
    for role in ('demo-viewer','demo-auditor','foreign-analyst','elsewhere-analyst'):
        st=404 if role.startswith(('foreign','elsewhere')) else 403
        urls=[('/roadmaps',body(selection=ref(sel),data=plan_data())),('/roadmaps/'+p['id']+'/actions',body(action='confirm',risk_hash=p['risk_hash'])),('/roadmaps/'+p['id']+'/actions',body(action='approve',risk_hash=p['risk_hash'])),('/roadmaps/'+p['id']+'/check-ins',body(data=first['data'])),('/observations',update),(route,revision)]
        for url,payload in urls:send(url,payload,st,role)
    events=get('/audit','demo-steward');forids=[p,co,ap,first,corrected,original,rec]
    for r in forids:
        e=next(e for e in events if e['id']==r['audit_event_ids'][0]);assert (e['actor_id'],e['resource_id'],e['resource_version'],e['reason'],e['occurred_at'],e['outcome'])==(r['owner_id'],r['id'],1,r['reason'],r['freshness']['created_at'],'allowed')
    denial=next(e for e in events if e['reason']=='Approval requires the exact current confirmation')
    mark('scope_audit',{'read_matrix':matrix,'other_case':cross,'write_checks':24,'success_audit_records_matched':len(forids),'approval_denial':denial})
    # Only synthetic adapter fixture contents changed, equivalent to future ACL administration.
    rid=UUID(corrected['id']);stored=services.reviews._records[rid];services.reviews._records[rid]=stored.model_copy(update={'allowed_roles':tuple(role for role in stored.allowed_roles if role!=Role.VIEWER)})
    red=get('/review','demo-viewer')['outcomes'];rr=next(r for r in red['rows'] if r['forecast']==ref(f));assert rr['state']=='withheld' and rr['point'] is None and rr['observation'] is None
    assert next(g for g in red['groups'] if g['method']=='brier' and g['cohort']=='original')['denominator']==2
    assert c.get(base+'/review/records/'+corrected['id'],headers=headers('demo-viewer')).status_code==404
    assert get('/review/records/'+corrected['id'])['record']['id']==corrected['id']
    mark('current_restriction',{'visible_before':B['denominator'],'visible_after':2,'redacted_row':rr,'exact_latest_denied':404})
print('Independent probe sections completed:', ', '.join(logs))


