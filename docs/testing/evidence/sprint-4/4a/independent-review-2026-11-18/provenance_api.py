from pathlib import Path
exec(compile(Path(__file__).with_name('api_review.py').read_text(encoding='utf-8').split('summary={}')[0],__file__,'exec'))
summary={}
try:
 extra=json.loads((ROOT/'additional-summary.json').read_text(encoding='utf-8'));c=get('/api/cases/'+extra['numeric_history']['case_id'])['case'];base=f"/api/cases/{c['id']}";calc=get(base+'/calculations/'+extra['numeric_history']['saved_calculation']);evidence=calc['input_snapshot']['data']['evidence'][0];ex=get(base+'/memory/'+evidence['record_id'])['record']
 assert ex['version']==2
 assert call('POST',base+'/claims',{'text':ex['excerpt'],'kind':'factual','evidence':[{'record_id':ex['id'],'version':2}]})[0]==422
 post(base+'/claims',{'text':'Explicit fictional capacity assumption','kind':'assumption','evidence':[{'record_id':ex['id'],'version':2}]})
 p=propose(c,config('quick',preparation_units=3072,risk_units=4096,verification_units=4096),evidence=[{'record_id':ex['id'],'version':2}]);members=copy.deepcopy(p['members']);next(m for m in members if m['specialist']=='evidence_librarian')['simulation']='synthetic_claim';p=need(*revise(c,p,members=members),200);v=done(c,need(*start(c,p),202)['run']['id']);assert v['run']['status']=='blocked' and v['run']['advisor'] is None and not v['disclosure_allowed'];codes=[i['code'] for i in v['run']['verification']['issues']];assert 'ineligible_evidence' in codes
 summary['synthetic_prohibition']={'factual_claim_status':422,'run_status':'blocked','issue_codes':codes,'advisor_released':False}
 p=propose(c,config('quick',preparation_units=3072,risk_units=4096,verification_units=4096),evidence=[{'record_id':ex['id'],'version':2}]);assert start(c,p,evidence=[{'record_id':ex['id'],'version':3}])[0]==422
 v=need(*start(c,p),202);need(*call('PUT',base+'/memory/'+ex['id'],{'expected_version':2,'title':ex['title'],'excerpt':'FICTIONAL THIRD VERSION DURING RUN','locator':'paragraph3','reason':'Independent change while approved run is executing'}),200);v=done(c,v['run']['id']);assert v['run']['status']=='completed' and v['run']['team']['snapshot']['evidence'][0]['excerpt']['record']['version']==2
 summary['input_snapshot_after_approval']={'latest_excerpt':3,'approved_captured_excerpt':2,'extra_start_evidence_rejected':422,'original_snapshot_not_mutated':True}
 print(json.dumps(summary,indent=2))
finally:
 (ROOT/'provenance-summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8');(ROOT/'provenance-observations.json').write_text(json.dumps(events,indent=2),encoding='utf-8')
