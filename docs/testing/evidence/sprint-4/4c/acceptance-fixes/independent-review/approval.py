from common import *
c,store,s,k=setup()
with c:
 p=make(c);cid=UUID(p.split('/')[-1]);ds,ru,sp,cf,rp=setup_eval(c,p);call(c,p,'activations',role='demo-steward',report=ref(rp),configuration=ref(cf),approved=True,expected_active=None)
 t=propose(c,cid);url=p+'/council/teams/'+t['id']
 limits=dict(t['limits'],duration_ms=6300)
 body=dict(expected_version=t['version'],members=t['members'],adaptive={**t['adaptive'],'limits':limits},limits=limits,reason='Explicitly reduce duration for this exact team')
 r=c.put(url,headers=headers(),json=body);assert r.status_code==200,r.text;updated=r.json()
 def issue(version,approved,**other):return c.post(url+'/runs',headers=headers(),json=dict(expected_team_version=version,approved=approved,idempotency_key=key(),reason='Explicit review',**other))
 stale=issue(t['version'],True);unapproved=issue(updated['version'],False);forged=issue(updated['version'],True,limits={'duration_ms':15000})
 assert (stale.status_code,unapproved.status_code,forged.status_code)==(409,422,422)
 accepted=issue(updated['version'],True);assert accepted.status_code==202;r=finished(c,cid,accepted.json()['run']['id'])['run']
 assert r['team']['version']==updated['version'] and r['team']['limits']==limits
 save('approval',dict(stale=stale.status_code,not_approved=unapproved.status_code,request_override=forged.status_code,current_start=accepted.status_code,frozen_limits=r['team']['limits'],producing_limits=r['team']['producing_configuration']['limits'],run_status=r['status']))
 print('approval bound to edited 6300ms team')

