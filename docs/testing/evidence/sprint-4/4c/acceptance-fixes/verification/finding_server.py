from common import *
import uvicorn
def launch():
 c,store,s,k=setup()
 with c:
    p=make(c);k.value=NOW+timedelta(days=9)
    question='March-only notebook says Clay won the fictional trial'
    body=dict(title='Fictional Cedar review',question=question,options=['Mica','Clay'],constraints=['Fictional review only'],expected_version=1,reason='Recorded after the cutoff')
    assert c.put(p,headers=headers(),json=body).status_code==200
    ds,ru,sp,cf,rp=setup_eval(c,p,version=2,asof=0)
    def create(op,role='demo-analyst',**kw):return call(c,p,op,role=role,expected_case_version=2,**kw)
    for _ in range(26):
        pair=create('pairs','demo-steward',report=ref(rp),seed=9831)
        for response,(u,d,v,n) in zip(pair['pair']['responses'],[(20,31,1,11),(17,31,21,110)]):
            create('ratings',pair=ref(pair['summary']),response_id=response['id'],material_claims=d,unsupported_claims=u,citations=n,valid_citations=v,claims_needing_citations=d,cited_claims=d,freshness_checks=n,fresh_citations=v,context_relevance=3,abstained=False,note='Independent boundary annotation')
        un=create('unblindings','demo-auditor',pair=ref(pair['summary']))
        if un['data']['mapping'][0]=='retrieval_first_fixture':break
    assert un['data']['mapping'][0]=='retrieval_first_fixture'
    # Third case: two real issued fictional forecasts, two observed outcomes, unavailable baseline.
    p3=make(c);case=DecisionCase.model_validate(c.get(p3,headers=headers()).json()['case'])
    t=propose(c,case.id,adaptive=a.adaptive('quick'));run=finished(c,case.id,start(c,case.id,t)['run']['id'])
    data=a.comparison_data(case.options);data['review_at']=instant(16);cmp,_=a.freeze(c,case,run,data=data);sel=a.choose(c,case,cmp)['record']
    fs=[b.forecast(c,p3,sel,pt,target_start=instant(10),baseline_as_of=instant(9),review_at=instant(14)) for pt in ('31','47')]
    k.value=NOW+timedelta(days=50)
    for f,value in zip(fs,['41','49']): b.observe(c,p3,b.observation(f,value))
    _,_,_,_,m=setup_eval(c,p3,asof=50,forecasts=fs)
    p2=make(c);d2,r2,s2,cf2,rp2=setup_eval(c,p2,asof=50)
    act=call(c,p2,'activations',role='demo-steward',configuration=ref(cf2),report=ref(rp2),expected_active=None,approved=True)
    _,_,_,replacement,replacement_report=setup_eval(c,p2,asof=50)
    old=store._records[UUID(d2['id'])];store._records[old.id]=old.model_copy(update={'allowed_roles':(Role.ANALYST,)})
    save('screens-fixtures',dict(path=p,pair=pair['summary']['id'],unblind=un['id'],cutoff=sp['data']['as_of'],last_edit=ds['data']['case_snapshot']['updated_at'],path2=p2,replacement=replacement['id'],release_report=replacement_report['id'],path3=p3,missing_report=m['id'],missing_data=m['data']['baseline_scores'],origins=m['data']['origins']))
 uvicorn.run(create_app(replace(s,evaluations=store)),host='127.0.0.1',port=25744)
if __name__=='__main__':launch()


