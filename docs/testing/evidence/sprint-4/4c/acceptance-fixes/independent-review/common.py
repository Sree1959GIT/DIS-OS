from pathlib import Path
import sys, json
from uuid import uuid4, UUID
from dataclasses import replace
from datetime import timedelta
from fastapi.testclient import TestClient
from tests import test_stage4a as a, test_stage4b as b
from tests.test_council import propose, start, finished
from tests.test_case_workflows import headers
from tests.conftest import NOW
from dis_os.api import create_app
from dis_os.evaluation_store import InMemoryEvaluations
from dis_os.case_contracts import DecisionCase
from dis_os.contracts import Role
here=Path(__file__).resolve().parent
def save(name,data): (here/(name+'.json')).write_text(json.dumps(data,indent=2,default=str),encoding='utf-8')
def instant(day): return (NOW+timedelta(days=day)).isoformat()
def setup():
    s,k=b.configured.__wrapped__(b.environment.__wrapped__()); store=InMemoryEvaluations(s.reviews,s.audit)
    c=TestClient(create_app(replace(s,evaluations=store)),base_url='http://localhost',client=('127.0.0.1',52670))
    return c,store,s,k
def make(c):
    payload=dict(title='Fictional cedar fibre trials',question='How should we test the two coatings?',options=['Mica','Clay'],constraints=['Fictional review only'])
    r=c.post('/api/cases',json=payload,headers=headers()); assert r.status_code==201,r.text
    return '/api/cases/'+r.json()['id']
def key():return str(uuid4())
def ref(x):return {'record_id':x['id'],'version':x['version']}
def req(**vals):return {'expected_case_version':1,'reason':'Independent fictional review','idempotency_key':key(),**vals}
def call(c,base,op,vals={},role='demo-analyst',status=201,**kw):
    r=c.post(base+'/evaluations/'+op,headers=headers(role),json=req(**(vals|kw)))
    if status is None:return r
    assert r.status_code==status,(op,r.status_code,r.text[:900])
    return r.json().get('record') if status==201 and op!='pairs' else r.json()
def read(c,base,rec,role='demo-analyst'):
    return c.get(base+'/evaluations/records/'+rec['id'],headers=headers(role))
def bind(ds,ru,sp,cf):return dict(dataset=ref(ds),rubric=ref(ru),split=ref(sp),configuration=ref(cf))
def setup_eval(c,path,version=1,asof=0,forecasts=()):
    kw=dict(expected_case_version=version)
    ds=call(c,path,'datasets',title='Cedar cohort',forecasts=[ref(x) for x in forecasts],**kw)
    ru=call(c,path,'rubrics',title='Fictional protocol',adequacy_statement='No human data; descriptive only',**kw)
    sp=call(c,path,'splits',dataset=ref(ds),development_end=instant(-25),final_start=instant(-12),as_of=instant(asof),**kw)
    cf=call(c,path,'configurations',title='Cedar quick',default_depth='quick',**kw)
    rp=call(c,path,'reports',bind(ds,ru,sp,cf),**kw)
    return ds,ru,sp,cf,rp

