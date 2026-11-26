import {test,expect} from '../../frontend/node_modules/@playwright/test';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {seed,seedApproved,openReview,inspectPlan,selectAnchor,date,local,post,get,ref,workflowBody,headers} from '../../frontend/tests/stage4b-fixtures';
const out=(n:string)=>path.join(__dirname,n);
test('fresh pause during editing and historical access revocations',async({page})=>{
 const x=await seed(page),plan=await seedApproved(page,x),p=await openReview(page,x.c.id);
 await inspectPlan(p,plan.id);
 const old=(await get(page,x.base+'/review')).history.filter((r:any)=>r.kind==='roadmap_action').at(-1);
 await p.getByRole('button',{name:'Amend roadmap as a new revision'}).click();
 const edit=p.getByRole('form',{name:'Amend roadmap',exact:true});
 await edit.getByLabel('Roadmap title').fill('PRIVATE unsaved amendment');
 await edit.getByLabel('Roadmap save reason').fill('Independent fresh edit');await edit.getByRole('checkbox').check();
 await post(page,x.base+'/roadmaps/'+plan.id+'/actions',await workflowBody(page,x.base,{action:'reconsider',risk_hash:plan.risk_hash}));
 const rejected=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/roadmaps'));
 await edit.getByRole('button',{name:'Save amended draft'}).click();
 expect((await rejected).status()).toBe(409);await expect(edit).toHaveCount(0);
 await expect(p.getByRole('alert')).toContainText('Workflow changed');
 await p.getByRole('alert').scrollIntoViewIfNeeded();await page.screenshot({path:out('pause-during-edit.png')});
 await p.getByRole('button',{name:'Retry / refresh roadmap and outcomes'}).click();await selectAnchor(p,x.selection.id);
 await expect(p.getByText(/Planning paused/)).toBeVisible();await expect(p.getByRole('form',{name:'Draft SMART roadmap'})).toHaveCount(0);
 await p.getByRole('button',{name:'Inspect existing roadmap'}).click();
 await p.getByRole('button',{name:new RegExp('Inspect roadmap action · '+old.id)}).click();
 await expect(p.getByText(/Historical status for this immutable revision: approved/)).toBeVisible();
 await expect(p.getByText(/Currently approved: no/)).toBeVisible();await p.getByText(/Historical status for this immutable revision/).scrollIntoViewIfNeeded();await page.screenshot({path:out('historical-approval.png')});
 const y=await seed(page),py=await seedApproved(page,y),instant=date(.01);
 await post(page,'/api/__test__/clock/'+y.c.id,{instant},200);
 const ck=(await post(page,y.base+'/roadmaps/'+py.id+'/check-ins',await workflowBody(page,y.base,{data:{milestone:'pilot',status:'in_progress',decision:'hold',event_time:instant,available_at:instant,note:'Protected ancestor check-in',warnings:'None',deviations:'None'}}))).record;
 const f=y.forecasts[0],end=f.target_end;
 // Current boundary heading changes at exactly the horizon, preserving stored observation.
 const pending=(await post(page,y.base+'/observations',await workflowBody(page,y.base,{data:{forecast:ref(f),state:'not_yet_due',metric:f.data.metric,population:f.data.population,context:f.data.context,target_start:f.data.target_start,target_end:end,event_time:instant,available_at:instant,value:null,source_reference:'synthetic:recheck',explanation:'Window not closed',external_changes:'None',implementation_deviations:'None',acknowledged_illustrative:true}}))).record;
 await post(page,'/api/__test__/clock/'+y.c.id,{instant:end},200);
 const q=await openReview(page,y.c.id);await expect(q.getByRole('heading',{name:/Accepted pilot reports · overdue missing/})).toBeVisible();
 expect((await get(page,y.base+'/review/records/'+pending.id)).record.data.state).toBe('not_yet_due');
 let prev=pending;const chain=[];
 for(const value of ['10','13','16']){
 const saved=(await post(page,y.base+'/observations',await workflowBody(page,y.base,{data:{forecast:ref(f),state:'observed',metric:f.data.metric,population:f.data.population,context:f.data.context,target_start:f.data.target_start,target_end:end,event_time:end,available_at:end,value,source_reference:'synthetic:recheck',explanation:'PRIVATE correction chain marker',external_changes:'None',implementation_deviations:'None',acknowledged_illustrative:true,supersedes:ref(prev),checkin:chain.length===0?ref(ck):null}}))).record;chain.push(saved);prev=saved;
 }
 const viewer=await openReview(page,y.c.id,'viewer');
 const latest=chain.at(-1);
 async function inspectLatest(){await viewer.getByRole('button',{name:new RegExp('Inspect outcome observation · '+latest.id)}).click();await expect(viewer.getByText(/PRIVATE correction chain marker/)).toBeVisible();}
 await inspectLatest();await expect(viewer.getByText(/n=1; denominator=1/)).toBeVisible();
 const restrictions=[];
 for(const target of [py,ck]){
 await post(page,'/api/__review__/restriction/'+target.id,{},200);
 await viewer.getByRole('button',{name:'Retry / refresh roadmap and outcomes'}).click();
 await expect(viewer.getByRole('heading',{name:'Content withheld · withheld'})).toBeVisible();
 await expect(viewer.getByText(/PRIVATE correction chain marker/)).toHaveCount(0);
 await expect(viewer.getByText(/n=1; denominator=1/)).toHaveCount(0);
 await expect(viewer.getByRole('button',{name:new RegExp('Inspect outcome observation · '+latest.id)})).toHaveCount(0);
 const status=await page.request.get(y.base+'/review/records/'+latest.id,{headers:{Authorization:'Bearer demo-viewer'}});
 expect(status.status()).toBe(404);
 await viewer.getByRole('heading',{name:'Content withheld · withheld'}).scrollIntoViewIfNeeded();
 await page.screenshot({path:out('withheld-'+target.kind+'.png')});
 restrictions.push({target:target.kind,status:status.status()});
 await post(page,'/api/__review__/restriction/'+target.id+'?restore=true',{},200);
 await viewer.getByRole('button',{name:'Retry / refresh roadmap and outcomes'}).click();await inspectLatest();
 }
 expect((await get(page,y.base+'/review/records/'+latest.id)).record).toEqual(latest);
 writeFileSync(out('browser-proof.json'),JSON.stringify({case_paused:x.c.id,pause_edit_409:true,draft_cleared:true,history_original_approved:true,case_restricted:y.c.id,chain_length:chain.length,restrictions,restored_original_equal:true,boundary:end},null,2));
});

test('independent cancellation during a held eligibility refresh',async({page})=>{
 const c=await post(page,'/api/cases',{title:'Fresh cancellation recheck',question:'Which fictional plan?',options:['A','B'],constraints:['Fictional only']});
 const base='/api/cases/'+c.id+'/council';
 let team=await post(page,base+'/teams',{expected_case_version:1,reason:'Fresh bounded simulated review'});
 const update=await page.request.put(base+'/teams/'+team.id,{headers,data:{expected_version:team.version,members:team.members.map((m:any)=>({...m,simulation:'slow'})),limits:team.limits,adaptive:team.adaptive,reason:'Give user time to cancel fictional work'}});
 expect(update.status(),await update.text()).toBe(200);team=await update.json();
 await page.goto('/?view=cases&case='+c.id);
 const p=page.getByRole('region',{name:'Specialist council',exact:true});
 await p.getByRole('button',{name:'Inspect team v'+team.version+' · '+team.id}).click();
 await p.getByLabel('I approve this saved team, bounds and exact snapshot').check();
 await p.getByLabel('Execution reason',{exact:true}).fill('Start a bounded cancellation fixture');
 const start=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/runs'));
 await p.getByRole('button',{name:'Approve and run simulated council',exact:true}).click();
 const view=await (await start).json();const runId=view.run.id;
 const run=p.getByRole('article',{name:'Council run'}),cancel=run.getByRole('button',{name:'Cancel further work'});
 await run.getByLabel('Cancellation reason').fill('Cancel during a held access check');
 const before=await cancel.boundingBox();
 let release!:()=>void,arrived!:()=>void,settled!:()=>void;
 const hold=new Promise<void>(r=>release=r),ready=new Promise<void>(r=>arrived=r),done=new Promise<void>(r=>settled=r);
 await page.route('**'+base+'/runs/'+runId,async route=>{if(route.request().method()!=='GET'){await route.continue();return} const response=await route.fetch();arrived();await hold;try{await route.fulfill({response})}catch{}finally{settled()}},{times:1});
 await ready;
 try {
 const during=await cancel.boundingBox();expect(Math.abs(during!.y-before!.y)).toBeLessThanOrEqual(1);
 await expect(p.getByRole('heading',{name:/Team v/})).not.toBeVisible();await expect(cancel).toBeEnabled();
 await expect(run.getByText('Checking current access and eligibility; analysis is withheld.')).toBeVisible();
 await cancel.scrollIntoViewIfNeeded();await page.screenshot({path:out('cancel-during-check.png')});
 const cancellation=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/cancel'));
 await cancel.click();expect((await cancellation).status()).toBe(200);
 release();await done;
 await expect(run.getByText('Run status: cancelled',{exact:true})).toBeVisible();
 await expect(run.getByText(/Advisor output unavailable/)).toBeVisible();
 await page.screenshot({path:out('cancelled-after-late-response.png')});
 writeFileSync(out('cancel-proof.json'),JSON.stringify({case:c.id,run:runId,before,during,delta:Math.abs(during!.y-before!.y),cancel_status:200,late_response_did_not_restore_running:true,pending_team_hidden:true},null,2));
 }finally{release()}
});


