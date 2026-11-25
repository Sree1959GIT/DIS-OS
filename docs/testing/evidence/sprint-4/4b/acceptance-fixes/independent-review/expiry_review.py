from dataclasses import replace
from datetime import datetime,timedelta
from pathlib import Path
from uuid import UUID
import json
from fastapi.testclient import TestClient
from dis_os.api import create_app
from dis_os.case_contracts import CaseMemory,CaseApproval
from dis_os.council_provider import SimulatedSpecialists
from dis_os.council_contracts import ProviderReply,Specialist
from tests.test_case_workflows import environment,headers,new_case,new_source,new_excerpt
from tests.test_stage4b import configured,approved,forecast,observation,observe
from tests.test_stage4a import freeze,choose,adaptive
from tests.test_council import propose,start,finished
from tests.test_council_acceptance_fixes import scope
class QuoteFixture(SimulatedSpecialists):
    async def execute(self,req,cancel):
        reply=await super().execute(req,cancel)
        if req.member.specialist!=Specialist.LIBRARIAN:return reply
        record=req.evidence[0].excerpt.record
        return ProviderReply(payload=reply.payload|{'claims':[{'id':'review-fixture-quotation','statement':record.excerpt,'citations':[{'record_id':str(record.id),'version':record.version}]}]})
s,clock=configured.__wrapped__(environment.__wrapped__());s=replace(s,specialist_provider=QuoteFixture())
from dis_os.case_service import CaseService
service=CaseService(s.cases,s.audit,clock)
steward=s.identity.authenticate('demo-steward')
cutoff=clock()+timedelta(days=42)
with TestClient(create_app(s),base_url='http://localhost',client=('127.0.0.1',53411)) as c:
    case=new_case(c);source=new_source(c,case);excerpt=new_excerpt(c,case,source)
    for rec in (source.record,excerpt.record):
        d=rec.model_dump();d['freshness'].update(review_at=cutoff,expires_at=cutoff+timedelta(days=1))
        d.update(version=2,lifecycle='canonical',authority='authoritative',evidence_strength='documented',
                 source=dict(kind='human',reference='unit:isolated-policy',title='Independent positive policy control'),
                 consent=dict(basis='user_supplied',purpose='Local in-process policy control',reference='fictional',recorded_at=clock(),actor_id=steward.subject_id),
                 approval=CaseApproval(case_id=case.id,record_id=rec.id,record_version=2,approved_by=steward.subject_id,approved_at=clock(),policy_version='business-1.1'))
        if rec.record_type=='excerpt': d['source_record']=dict(record_id=source.record.id,version=2)
        row=CaseMemory.model_validate(d);s.cases.save_memory(steward,row,service.event(steward,'lifecycle_changed',case.id,row.id,2,'Isolated positive control'))
    team=propose(c,case.id,evidence=[{'record_id':str(excerpt.record.id),'version':2}],adaptive=adaptive('quick',preparation_units=2048,risk_units=4096,verification_units=4096))
    run=finished(c,case.id,start(c,case.id,team)['run']['id']);cmp,_=freeze(c,case,run);sel=choose(c,case,cmp)['record']
    path='/api/cases/'+str(case.id);approval=approved(c,path,sel);p=approval['plan'];f=forecast(c,path,sel,'14','count')
    clock.value=datetime.fromisoformat(f['target_end'])+timedelta(hours=1)
    o=observe(c,path,observation(f,'18'))['record']
    def get(url):
        res=c.get(path+url,headers=headers('demo-viewer'));assert res.status_code==200;return res.json()
    before=get('/review')['outcomes'];assert before['scored']==1 and before['groups'][0]['mae']=='4.000000'
    clock.value=cutoff
    after=get('/review')['outcomes'];assert after['abstained'] and after['groups']==[] and after['rows'][0]['state']=='withheld'
    views={}
    for name,r in [('plan',p),('approval',approval['record']),('observation',o)]:
        v=get('/review/records/'+r['id'])
        assert v['record'] is None and v['plan'] is None and v['selection'] is None and v['parent']['historical_execution']=='passed'
        if name!='observation':assert v['historical_status']=='approved' and v['current_status']=='withheld' and not v['currently_approved']
        views[name]={'historic':v['historical_status'],'current':v['current_status'],'content_released':v['record'] is not None}
    assert s.reviews.get(steward,case.id,UUID(o['id'])).model_dump(mode='json')==o
    Path(__file__).with_name('eligibility.json').write_text(json.dumps({'fixture':'isolated positive non-demo policy metadata on fictional text, manually seeded in memory','cutoff':cutoff.isoformat(),'scored_before':before['scored'],'mae_before':before['groups'][0]['mae'],'after':after,'views':views,'original_unchanged':True},indent=2))
print('Resolved pair now withheld at source review boundary; stored observation unchanged.')


