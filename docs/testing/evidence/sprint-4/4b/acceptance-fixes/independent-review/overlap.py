"""New acceptance scenario: overlapping windows, changing membership at cutoffs."""
from datetime import datetime,timedelta
from pathlib import Path
import json
from fastapi.testclient import TestClient
from dis_os.api import create_app
from tests.conftest import NOW
from tests.test_case_workflows import environment,headers
from tests.test_stage4b import configured,setup,forecast,observe,observation,reference
svc,clock=configured.__wrapped__(environment.__wrapped__())
with TestClient(create_app(svc),base_url='http://localhost',client=('127.0.0.1',53518)) as c:
    path,choice,_=setup(c)
    a=forecast(c,path,choice,'1','probability')
    b=forecast(c,path,choice,'0','probability',target_start=(NOW+timedelta(days=4)).isoformat())
    snapshots={}
    def stage(label,expected,expected_score=None):
        body=c.get(path+'/review',headers=headers()).json()['outcomes']
        actual={row['forecast']['record_id'] for row in body['rows'] if row['scored']}
        assert actual==set(expected) and body['scored']==len(expected) and body['excluded']==2-len(expected)
        assert body['abstained']==(not expected)
        assert [(g['denominator'],g['brier']) for g in body['groups']]==([(len(expected),expected_score)] if expected else [])
        snapshots[label]={'as_of':clock().isoformat(),'rows':body['rows'],'groups':body['groups']}
    def entry(f,value,state='observed',prior=None):
        fields={'supersedes':reference(prior)} if prior else {}
        return observe(c,path,observation(f,value,state,**fields))['record']
    stage('issued',[])
    clock.value=datetime.fromisoformat(a['target_end'])
    assert datetime.fromisoformat(b['data']['target_start']) < clock() < datetime.fromisoformat(b['target_end'])
    y=entry(a,'1');stage('first closes exactly',[a['id']],'0.000000')
    clock.value=datetime.fromisoformat(b['target_end'])+timedelta(seconds=1)
    z=entry(b,'0');stage('second closes',[a['id'],b['id']],'0.000000')
    w=entry(a,None,'censored',y);stage('one withdrawn',[b['id']],'0.000000')
    v=entry(b,None,'missing',z);stage('both withdrawn',[])
    last=entry(a,'0','observed',w);stage('one corrected back',[a['id']],'1.000000')
    for r in (y,z,w,v,last):
        assert c.get(path+'/review/records/'+r['id'],headers=headers()).json()['record']==r
    Path(__file__).with_name('overlap.json').write_text(json.dumps(snapshots,indent=2))
print('Six chronological score memberships and five exact historical observations verified.')
