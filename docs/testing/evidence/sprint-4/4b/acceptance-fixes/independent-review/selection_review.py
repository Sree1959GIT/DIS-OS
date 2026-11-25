from copy import deepcopy
import json
from uuid import uuid4
from pathlib import Path
from fastapi.testclient import TestClient
from dis_os.api import create_app
from tests.test_case_workflows import environment,headers
from tests.test_stage4b import configured,plan_data,approved,mutation,reference
from tests.test_stage4a import prepared,choose,freeze
s,clock=configured.__wrapped__(environment.__wrapped__())
with TestClient(create_app(s),base_url='http://localhost',client=('127.0.0.1',51815)) as c:
    case,run=prepared(c,'quick');base='/api/cases/'+str(case.id);cmp,_=freeze(c,case,run);sel=choose(c,case,cmp)['record']
    d=plan_data();one=d['milestones'][0];one.update(start_at='2026-11-13T20:00:00+05:30',deadline='2026-11-14T01:00:00+05:30',timezone='UTC+05:30')
    two=deepcopy(one);two.update(key='receipt',dependencies=['pilot'],start_at='2026-11-13T19:20:00Z',deadline='2026-11-14T03:00:00Z',timezone='UTC')
    d['milestones'].append(two)
    clock_conflict=c.post(base+'/roadmaps',headers=headers(),json=mutation(c,base,selection=reference(sel),data=d))
    assert clock_conflict.status_code==422 and 'dependency deadline' in clock_conflict.text
    app=approved(c,base,sel);original=app['record'];plan=app['plan']
    other=choose(c,case,cmp,option=case.options[0],reason='Independent change after actual approval')['record']
    read=c.get(base+'/review/records/'+original['id'],headers=headers()).json()
    assert read['historical_status']=='approved' and read['current_status']=='stale' and read['record']==original and not read['currently_approved']
    assert other['previous_selection']==reference(sel)
    blocked=c.post(base+'/roadmaps/'+plan['id']+'/check-ins',headers=headers(),json=mutation(c,base,data=dict(milestone='pilot',status='in_progress',decision='hold',event_time=clock().isoformat(),available_at=clock().isoformat(),note='Recorded after choice changed',warnings='Test',deviations='None')))
    assert blocked.status_code==409
    Path(__file__).with_name('selection-timezone.json').write_text(json.dumps({'offset_dependency_conflict':clock_conflict.status_code,'old_option':sel['option'],'new_option':other['option'],'original_approval':original['id'],'old_status':read['historical_status'],'present_status':read['current_status'],'checkin_refused':blocked.status_code},indent=2))
print('Offset date comparison and fresh choice invalidation verified.')


