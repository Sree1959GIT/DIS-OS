from common import *
from decimal import Decimal
from math import sqrt
c,store,s,clock=setup()
with c:
 p=make(c);case=DecisionCase.model_validate(c.get(p,headers=headers()).json()['case'])
 def time(day):clock.value=NOW+timedelta(days=day)
 def choose_at(day):
    time(day);team=propose(c,case.id,adaptive=a.adaptive('quick'));run=finished(c,case.id,start(c,case.id,team)['run']['id'])
    data=a.comparison_data(case.options);data['review_at']=instant(day+5);cmp,_=a.freeze(c,case,run,data=data)
    return a.choose(c,case,cmp)['record']
 def f(sel,day,point,unit='count',offset=1,metric='Pieces'):
    return b.forecast(c,p,sel,str(point),unit,metric=metric,target_start=instant(day+offset),baseline_as_of=instant(day),review_at=instant(day+3))
 def obs(fr,y,**kw):return b.observe(c,p,b.observation(fr,str(y),**kw))['record']
 sel=choose_at(0);dev=f(sel,0,22);late=f(sel,0,33);over=f(sel,0,66,offset=60)
 time(35);d0=obs(dev,40)
 sel=choose_at(45);val=f(sel,45,75);missing=f(sel,45,61,metric='Untallied')
 bin1=f(sel,45,'0.75','probability',metric='Pass');bin2=f(sel,45,'0.5','probability',metric='Pass')
 time(46)
 revised_payload=dict(expected_selection_version=1,expected_case_version=1,previous_forecast=ref(val),data={**val['data'],'point':'73','target_start':instant(47),'review_at':instant(50)},reason='Fresh issued estimate',idempotency_key=key())
 revised=c.post(p+'/selections/'+sel['id']+'/forecasts',headers=headers(),json=revised_payload);assert revised.status_code==201,revised.text;rev=revised.json()['record']
 time(72);d1=obs(dev,44,supersedes=ref(d0))
 time(82);obs(val,80);obs(rev,77);obs(bin1,1);obs(bin2,0)
 sel=choose_at(95);fin=f(sel,95,79);time(101);back=obs(late,999)
 time(132);last=obs(fin,67)
 ds,ru,_,cf,_=setup_eval(c,p,asof=132,forecasts=[dev,late,over,val,rev,missing,fin])
 def run(ds,baseline='last_observed',end=41,final=90,embargo=0,**changes):
    sp=call(c,p,'splits',dataset=ref(ds),development_end=instant(end),final_start=instant(final),as_of=instant(132),embargo_hours=embargo,baseline=baseline,**changes)
    return call(c,p,'reports',bind(ds,ru,sp,cf))
 report=run(ds);data=report['data'];orig={o['forecast']['record_id']:o for o in data['origins']}
 for fr,prior,point in [(val,d0,'40'),(rev,d0,'40'),(fin,d1,'44')]:
    o=orig[fr['id']];assert o['training_observations']==[ref(prior)] and o['point']==point
 assert ref(over) in orig[val['id']]['purged']
 assert all(ref(back) not in x['training_observations'] for x in data['origins'])
 rows=data['forecast_scores']['rows'];assert {r['forecast']['record_id'] for r in rows if r['scored']}=={val['id'],rev['id'],fin['id']}
 groups={g['cohort']:g for g in data['forecast_scores']['groups']};assert (groups['original']['n'],groups['original']['mae'],groups['original']['rmse'])==(2,'8.500000',format(sqrt((25+144)/2),'.6f'))
 assert groups['revised']['n']==1 and groups['revised']['mae']=='4.000000'
 assert data['forecast_scores']['excluded']==1 and next(r for r in rows if not r['scored'])['state']=='missing'
 embargo=run(ds,embargo=480);assert next(o for o in embargo['data']['origins'] if o['forecast']==ref(val))['point'] is None
 both=call(c,p,'datasets',title='Binary with no eligible development history',forecasts=[ref(bin1),ref(bin2)])
 binary=run(both,'constant',constant='0.5');bg=binary['data']['forecast_scores']['groups'][0];assert bg['brier']==format(((.75-1)**2+.5**2)/2,'.6f') and bg['n']==2
 nohistory=run(both,'past_base_rate');assert nohistory['data']['baseline_scores']['abstained'] and not nohistory['data']['baseline_scores']['groups']
 perfect=call(c,p,'datasets',title='Exact zero baseline',forecasts=[ref(fin)]);z=run(perfect,'constant',constant='67');assert z['data']['baseline_scores']['groups'][0]['rmse']=='0.000000'
 bad=call(c,p,'splits',dataset=ref(both),development_end=instant(40),final_start=instant(90),as_of=instant(132),baseline='last_observed',status=422)
 future=call(c,p,'splits',dataset=ref(ds),development_end=instant(40),final_start=instant(90),as_of=instant(133),status=422)
 newer=obs(fin,71,supersedes=ref(last));newds=call(c,p,'datasets',title='Later dataset',forecasts=[ref(fin)]);changed=run(newds,'constant',constant='67')
 newru=call(c,p,'rubrics',title='Changed protocol',adequacy_statement='Independent changed fixture');newcf=call(c,p,'configurations',title='Changed configuration')
 assert read(c,p,report).json()['record']==report
 save('chronology',dict(ids={k:v['id'] for k,v in locals().copy().items() if k in ('dev','late','over','val','rev','missing','fin','d0','d1','back')},origins=data['origins'],rows=rows,scores=data['forecast_scores']['groups'],after=changed['data']['forecast_scores']['groups'],binary=bg,zero=z['data']['baseline_scores']['groups'],undefined_baseline=nohistory['data']['baseline_scores'],embargo_origins=embargo['data']['origins'],incompatible=bad,future=future,immutable=True))
 print('chronology and arithmetic saved')
 historical_split=call(c,p,'splits',dataset=ref(ds),development_end=instant(39),final_start=instant(41),as_of=instant(42),baseline='last_observed')
 cutoff_report=call(c,p,'reports',bind(ds,ru,historical_split,cf))
 future_lineage=[o for o in cutoff_report['data']['origins'] if o['forecast']==ref(fin)]
 assert future_lineage == [] and d1['id'] not in str(cutoff_report['data'])
 save('post-cutoff-origin',dict(report=cutoff_report['id'],split_as_of=instant(42),later_forecast_issued=fin['issued_at'],later_correction_entered=d1['freshness']['created_at'],correction=ref(d1),future_origin=future_lineage,scored=cutoff_report['data']['forecast_scores']['scored']))
 print('PASS: excluded future origin and post-cutoff references are absent')
 # Historical information cutoff is explicitly earlier than this case change.
 time(133);marker='Which trial won? HINDSIGHT-MARKER-719'
 updated=c.put(p,headers=headers(),json={'title':case.title,'question':marker,'options':list(case.options),'constraints':list(case.constraints),'expected_version':1,'reason':'Fictional later case wording'})
 assert updated.status_code==200,updated.text
 nd,nr,ns,nc,np=setup_eval(c,p,version=2,asof=40)
 pair=call(c,p,'pairs',role='demo-steward',report=ref(np),seed=719,expected_case_version=2)
 assert marker not in str(pair)
 saved=store._records[UUID(pair['summary']['id'])].data
 assert saved.case_snapshot.version==1 and saved.input_snapshot.case==saved.case_snapshot
 assert marker not in saved.input_snapshot.model_dump_json()
 for later in (fin,back,d1):assert later['id'] not in saved.input_snapshot.model_dump_json()
 save('cutoff',dict(cutoff=ns['data']['as_of'],later_case_updated_at=updated.json()['updated_at'],dataset=nd['id'],pair=pair['pair'],stored_cutoff=store._records[UUID(pair['summary']['id'])].data.information_cutoff,input_snapshot=saved.input_snapshot.model_dump(mode='json'),nested_later_ids_absent=True,observed='Both arms retain authorized case v1 at cutoff; later wording excluded'))
 print('PASS: both arms use the authorized cutoff case snapshot')



 # Independently revoke only the older case revision after the pair exists.
 versions=s.cases._cases[case.id]
 s.cases._cases[case.id]=(versions[0].model_copy(update={'allowed_roles':(Role.ANALYST,)}),versions[1])
 denied=c.get(p+'/evaluations/records/'+pair['summary']['id'],headers=headers('demo-steward'))
 assert denied.status_code==404 and marker not in denied.text
 assert c.get(p+'/evaluations/records/'+pair['summary']['id'],headers=headers()).status_code==200
 save('historical-case-revocation',dict(steward_status=denied.status_code,analyst_status=200,later_dataset_case_version=nd['data']['case_snapshot']['version'],pair_case_version=saved.case_snapshot.version,original_snapshot_retained=store._records[UUID(pair['summary']['id'])].data==saved))

 # New independent recheck assertions beyond replayed chronology.
 for field in ['forecast_scores','baseline_scores','final_scores','final_baseline_scores']:
  if field in data:
   scores=data[field]
   assert scores['total_visible_forecasts']==scores['scored']+scores['excluded']==len(scores['rows'])
 # Compare exact asymmetric pair IDs; no baseline imputation.
 actual_ids={x['forecast']['record_id'] for x in data['forecast_scores']['rows']}
 baseline_ids={x['forecast']['record_id'] for x in data['baseline_scores']['rows']}
 assert actual_ids==baseline_ids
 # Independently revoke a later correction held in the captured dataset.
 original_case=s.cases._cases[case.id]
 s.cases._cases[case.id]=versions
 correction=s.reviews._records[UUID(d1['id'])]
 s.reviews._records[correction.id]=correction.model_copy(update={'allowed_roles':(Role.ANALYST,)})
 denied=read(c,p,cutoff_report,'demo-steward')
 assert denied.status_code==404 and d1['id'] not in denied.text
 assert read(c,p,cutoff_report).status_code==200
 save('correction-revocation',dict(status=denied.status_code,body=denied.json(),authorized_read=200,stored_report_unchanged=store._records[UUID(cutoff_report['id'])].model_dump(mode='json')==cutoff_report))
 s.reviews._records[correction.id]=correction
 s.cases._cases[case.id]=original_case
 # Removing cutoff history must not silently substitute captured v2.
 s.cases._cases[case.id]=(versions[1],)
 r=call(c,p,'pairs',role='demo-steward',report=ref(np),seed=765,expected_case_version=2,status=None)
 assert r.status_code==422,r.text
 assert 'No authorized case snapshot' in r.text
 save('new-independent-checks',dict(counts_reconcile=True,candidate_ids=sorted(actual_ids),baseline_ids=sorted(baseline_ids),missing_history_status=r.status_code,missing_history_detail=r.json()))
