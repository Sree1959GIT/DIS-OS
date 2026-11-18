from pathlib import Path
exec(compile(Path(__file__).with_name('api_review.py').read_text(encoding='utf-8').split('summary={}')[0],__file__,'exec'))
summary={}
try:
 c=case(title='Versioned numeric and synthetic provenance');base=f"/api/cases/{c['id']}"
 source=post(base+'/sources',{'title':'Fictional supplier note','reference':'synthetic:review-supplier','kind':'synthetic','consent_reference':'Fictional data only','review_at':date(3),'expires_at':date(5)})['record']
 e=post(base+'/excerpts',{'title':'Review excerpt','source_record':{'record_id':source['id'],'version':1},'excerpt':'FICTIONAL REVIEW ORIGINAL37, not measured capacity','locator':'paragraph1'})['record']
 unit={'unit':'count','horizon_months':2};spec={'engine':'monte_carlo','model':'independent_sum','context':unit,'variables':[{'name':'Toy constant','distribution':'uniform','low':{'value':'37','context':unit},'high':{'value':'37','context':unit},'coefficient':'1'}],'samples':100,'seed':761}
 data={'title':'Independent constant37 input','assumption_statement':'Uniform37 to37 is an explicit fictional assumption, not measured capacity','assumptions_acknowledged':True,'specification':spec,'evidence':[{'record_id':e['id'],'version':1}]}
 qi=post(base+'/quantitative-inputs',data);calc=post(base+'/calculations',{'input':{'record_id':qi['id'],'version':1},'reason':'Independent constant oracle'})
 metric=next(m for m in calc['output']['metrics'] if m['name']=='p50');assert metric['value']=='37.000000' and metric['unit']=='count'
 r=run(c,config('quick',preparation_units=3072,risk_units=4096,verification_units=4096),evidence=[{'record_id':e['id'],'version':1}],calculations=[{'record_id':calc['id'],'version':1}]);assert r['run']['status']=='completed',r
 body=comparison(c,r);saved={'calculation':{'record_id':calc['id'],'version':1},'metric':'p50','value':'37.000000','unit':'count','applicability':'Conditional toy capacity under explicit constant assumption; not event probability'}
 body['data']['options'][0]['quantitative_risks']=[saved]
 cp=post(base+'/comparisons',body);sel=choose(c,cp)
 fd=forecast_data(c['options'][1],status='estimable',method='saved_calculation',point='37.000000',baseline='30',baseline_as_of=date(-1),context=unit,calculation=saved,not_estimable_reason=None,evidence_plan=None,evidence_plan_owner=None)
 fr=need(*forecast(c,sel,fd),201);before=fr['record'];assert before['data']['point']=='37.000000'
 for change in [{'context':{'unit':'count','horizon_months':1}},{'context':{'unit':'currency','currency':'USD','horizon_months':2}},{'point':'38'},{'calculation':{**saved,'value':'0.7','unit':'probability'}},{'calculation':{**saved,'calculation':{'record_id':str(uuid4()),'version':1}}}]:
  assert forecast(c,sel,{**fd,**change})[0]==422
 invalid_cost=comparison(c,r);invalid_cost['data']['options'][0]['mitigation_cost']={'status':'user_estimate','value':'-5','context':{'unit':'currency','currency':'USD','horizon_months':1},'explanation':'Negative cost should fail'}
 assert call('POST',base+'/comparisons',invalid_cost)[0]==422
 invalid_risk=comparison(c,r);invalid_risk['data']['options'][0]['quantitative_risks']=[{**saved,'unit':'probability','value':'0.95'}];assert call('POST',base+'/comparisons',invalid_risk)[0]==422
 need(*call('PUT',base+'/memory/'+e['id'],{'expected_version':1,'reason':'Explicit fictional excerpt revision','title':e['title'],'excerpt':'FICTIONAL NEW99, not observed capacity','locator':'paragraph2'}),200)
 newdata={**data,'evidence':[{'record_id':e['id'],'version':2}],'specification':{**spec,'variables':[{**spec['variables'][0],'low':{'value':'99','context':unit},'high':{'value':'99','context':unit}}]},'expected_version':1,'reason':'Explicit changed versioned inputs'}
 need(*call('PUT',base+'/quantitative-inputs/'+qi['id'],newdata),200);newcalc=post(base+'/calculations',{'input':{'record_id':qi['id'],'version':2},'reason':'New calculation never replaces old'});assert next(m for m in newcalc['output']['metrics'] if m['name']=='p50')['value']=='99.000000'
 update(c,options=['New label','Different option'])
 after=get(base+'/commitments/'+fr['summary']['id']);assert after['record']==before and after['comparison']['snapshot']['evidence'][0]['excerpt']['record']['version']==1
 summary['numeric_history']={'case_id':c['id'],'forecast_id':fr['summary']['id'],'original_point':'37.000000','new_calculation_point':'99.000000','record_exactly_unchanged':True,'original_case':1,'original_input':1,'original_excerpt':1,'saved_calculation':calc['id']}
 # Restricted source in a generally readable case must restrict the aggregate itself.
 ac=case();bs=f"/api/cases/{ac['id']}";so=post(bs+'/sources',{'title':'Restricted fictional note','reference':'synthetic:restricted','kind':'synthetic','consent_reference':'Fictional','review_at':date(3),'expires_at':date(4),'access_class':'restricted'})['record'];ex=post(bs+'/excerpts',{'title':'Restricted excerpt','source_record':{'record_id':so['id'],'version':1},'excerpt':'FICTIONAL RESTRICTED CONTENT','locator':'section1','access_class':'restricted'})['record']
 rr=run(ac,config('quick',preparation_units=3072,risk_units=4096,verification_units=4096),evidence=[{'record_id':ex['id'],'version':1}]);cc=freeze(ac,rr)
 assert get(bs+'/commitments','demo-viewer')==[];assert call('GET',bs+'/commitments/'+cc['summary']['id'],role='demo-viewer')[0]==404
 assert 'viewer' not in cc['record']['allowed_roles'];summary['restricted_aggregate']='Viewer sees the case, but no restricted council/commitment content or summary'
 # Direct simulator hostile output reaches the real verifier; inspect rejection and no released content.
 sc=case();sp=propose(sc,config('quick'));members=copy.deepcopy(sp['members']);next(m for m in members if m['specialist']=='business_analyst')['simulation']='unlineaged_number';sp=need(*revise(sc,sp,members=members),200);bad=done(sc,need(*start(sc,sp),202)['run']['id']);assert bad['run']['status']=='blocked' and bad['run']['advisor'] is None and not bad['run']['outputs'];assert call('POST',f"/api/cases/{sc['id']}/comparisons",comparison(sc,bad))[0]==422;summary['verification']='Actual server rejects unlineaged provider number; no Advisor or commitment released'
 # Positive policy fixture + clock boundary. Never a shipped promotion or real evidence.
 pc=case(title='ELIGIBILITY FIXTURE artificial quote');pb=f"/api/cases/{pc['id']}";ps=post(pb+'/sources',{'title':'Artificial positive source','reference':'review:artificial','kind':'human','consent_reference':'Fictional policy fixture','review_at':date(1),'expires_at':date(2)})['record'];pe=post(pb+'/excerpts',{'title':'Artificial exact quotation','source_record':{'record_id':ps['id'],'version':1},'excerpt':'FICTIONAL POSITIVE POLICY QUOTATION','locator':'paragraph1'})['record']
 need(*call('POST','/__review__/eligible',{'case_id':pc['id'],'source_id':ps['id'],'excerpt_id':pe['id']}),200)
 pr=run(pc,config('quick',preparation_units=3072,risk_units=4096,verification_units=4096),evidence=[{'record_id':pe['id'],'version':2}]);assert pr['disclosure_allowed'],pr
 cm=freeze(pc,pr);original=cm['record'];need(*call('POST','/__review__/clock',{'seconds':86401}),200);wv=get(pb+'/commitments/'+cm['summary']['id']);assert wv['historical_execution']=='passed' and wv['current_content_eligibility']=='withheld' and wv['record'] is None and wv['comparison'] is None
 need(*call('POST','/__review__/clock',{'seconds':0}),200);assert get(pb+'/commitments/'+cm['summary']['id'])['record']==original
 summary['current_eligibility']={'case_id':pc['id'],'comparison_id':cm['summary']['id'],'run_id':pr['run']['id'],'fixture_only':True,'original_pass_then_withheld_without_history_mutation':True}
 print(json.dumps(summary,indent=2))
finally:
 (ROOT/'additional-summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8');(ROOT/'additional-observations.json').write_text(json.dumps(events,indent=2),encoding='utf-8')
