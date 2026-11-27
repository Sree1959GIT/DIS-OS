from common import *
from fractions import Fraction
c,store,s,k=setup()
with c:
 p=make(c);case=DecisionCase.model_validate(c.get(p,headers=headers()).json()['case'])
 def sel(day):
    k.value=NOW+timedelta(days=day);t=propose(c,case.id,adaptive=a.adaptive('quick'));r=finished(c,case.id,start(c,case.id,t)['run']['id'])
    d=a.comparison_data(case.options);d['review_at']=instant(day+6);cmp,_=a.freeze(c,case,r,data=d)
    return a.choose(c,case,cmp)['record']
 s0=sel(0)
 dev=[b.forecast(c,p,s0,pt,'probability',metric='Fictional batch passes') for pt in ['0.1','0.5','0.9']]
 money=b.forecast(c,p,s0,'88','currency',context={'unit':'currency','currency':'EUR','horizon_months':1})
 count=b.forecast(c,p,s0,'88')
 k.value=NOW+timedelta(days=35)
 for f,v in zip(dev,['0','1','1']):b.observe(c,p,b.observation(f,v))
 s40=sel(40)
 final=b.forecast(c,p,s40,'0.25','probability',metric='Fictional batch passes',target_start=instant(41),baseline_as_of=instant(40),review_at=instant(47))
 k.value=NOW+timedelta(days=75)
 b.observe(c,p,b.observation(final,'1'))
 ds=call(c,p,'datasets',title='Development base rate',forecasts=[ref(f) for f in dev+[final]])
 ru=call(c,p,'rubrics',title='Fictional descriptive comparison',adequacy_statement='No real sample adequacy')
 cf=call(c,p,'configurations',title='Base rate demo')
 window=dict(development_end=instant(39),final_start=instant(40),as_of=instant(75))
 sp=call(c,p,'splits',dataset=ref(ds),**window,baseline='past_base_rate')
 rp=call(c,p,'reports',bind(ds,ru,sp,cf));last=rp['data']['origins'][-1];assert len(last['training_observations'])==3 and last['point']=='0.666666666667'
 got=rp['data']['final_baseline_scores']['groups'][0];expected=(1-Fraction(2,3))**2;assert got['n']==1 and got['brier']==format(expected,'.6f')
 mixed=call(c,p,'datasets',title='Incompatible units',forecasts=[ref(money),ref(count)])
 bad=call(c,p,'splits',dataset=ref(mixed),**window,baseline='constant',constant='88',status=422)
 save('baseline',dict(exact_baseline=str(Fraction(2,3)),expected_brier=str(expected),observed=got,origin=last,incompatible_constant=bad))
 print('independent binary base rate and mixed units checked')

