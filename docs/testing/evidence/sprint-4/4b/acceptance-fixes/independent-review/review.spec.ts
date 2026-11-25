import {test,expect} from '../../frontend/node_modules/@playwright/test';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {seed,openReview,selectAnchor,fillCompletePlan,fillObservation,local,date,get,post,headers,completePlan,workflowBody,ref} from '../../frontend/tests/stage4b-fixtures';
import {nativeZoomWindow} from '../../frontend/tests/native-zoom';
const file=(s:string)=>path.join(__dirname,s);
test('independent case, separate approvals, progress, reconsideration, outage and history',async({page})=>{
  const x=await seed(page,{binary:true}),p=await openReview(page,x.c.id);
  const decisions=page.getByRole('region',{name:'Decision commitments',exact:true});
  await decisions.getByText('Compare options and freeze commitments',{exact:true}).click();
  await decisions.getByRole('button',{name:new RegExp('Inspect comparison · '+x.comparison.id)}).click();
  const choice=decisions.getByRole('form',{name:'Record explicit user choice'});
  await choice.getByLabel('Your explicit option').selectOption('Expand');
  await choice.getByLabel('Why you chose this option').fill('Review team explicitly chooses Expand for a fictional trial');
  const selectionResponse=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/selections'));
  await choice.getByRole('button',{name:'Record user selection'}).click();
  const selected=(await (await selectionResponse).json()).record;
  await selectAnchor(p,selected.id);
  const draft=p.getByRole('form',{name:'Draft SMART roadmap',exact:true});
  await fillCompletePlan(draft);
  await draft.getByLabel('Roadmap title').fill('Independent training exercise');
  await draft.getByLabel('Roadmap review date (local)').fill(local(date(-1)));
  await draft.getByRole('button',{name:'Save roadmap draft'}).press('Enter');
  await expect(p.getByRole('alert')).toContainText('Roadmap review');await expect(p.getByRole('alert')).toBeFocused();
  await expect(draft.getByLabel('Roadmap title')).toHaveValue('Independent training exercise');
  await expect(draft.getByLabel('Named accountable owner')).toHaveValue('Fictional Ada');
  await draft.getByLabel('Roadmap review date (local)').fill(local(date(4)));
  await draft.getByRole('button',{name:'Save roadmap draft'}).press('Enter');
  const conf=p.getByRole('form',{name:'Confirm roadmap risks and chosen option'});
  const checks=conf.getByRole('checkbox');await expect(checks.nth(0)).not.toBeChecked();await expect(checks.nth(1)).not.toBeChecked();
  await expect(p.getByRole('form',{name:'Approve confirmed roadmap'})).toHaveCount(0);
  await checks.nth(0).press('Space');await checks.nth(1).press('Space');
  await conf.getByLabel('Risk confirmation reason').fill('Acknowledged fictional risks for chosen Expand');
  await conf.getByRole('button').press('Enter');
  const approve=p.getByRole('form',{name:'Approve confirmed roadmap'});
  await approve.getByLabel('Roadmap approval reason').fill('Authorize this exact rehearsal');
  const approvalPromise=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/actions'));
  await approve.getByRole('button').press('Enter');
  const approval=(await (await approvalPromise).json()).record;
  await expect(p.getByText('Current roadmap status: approved.',{exact:true})).toBeVisible();
  await p.getByText('Current roadmap status: approved.',{exact:true}).scrollIntoViewIfNeeded();
  await page.screenshot({path:file('approved.png')});
  const check=p.getByRole('form',{name:'Milestone check-in',exact:true});
  const instant=date(0.005);await post(page,'/api/__test__/clock/'+x.c.id,{instant},200);
  await check.getByLabel('Approved milestone').selectOption('pilot');
  await check.getByLabel('Progress status').selectOption('in_progress');
  await check.getByLabel('Explicit check-in decision').selectOption('revise');
  await check.getByLabel('Check-in event time (local)').fill(local(instant));await check.getByLabel('Check-in data available at (local)').fill(local(instant));
  await check.getByLabel('Progress note').fill('Revisit the fictional staffing assumption');
  await check.getByLabel('Warning indicators observed (or explicit none)').fill('Fixture delay');
  await check.getByLabel('Implementation deviations (or explicit none)',{exact:true}).fill('Fixture staffing');
  await check.getByLabel('Check-in reason').fill('Manual review of new information');
  await check.getByRole('button').press('Enter');await expect(p.getByText(/explicit decision revise/)).toBeVisible();
  const reconsider=p.getByRole('form',{name:'Request decision reconsideration'});
  await reconsider.getByLabel('Reconsideration reason').fill('Pause this fictional plan');
  await reconsider.getByRole('button').press('Enter');
  await expect(p.getByRole('form',{name:'Milestone check-in'})).toHaveCount(0);
  await p.getByRole('button',{name:new RegExp('Inspect roadmap action · '+approval.id)}).click();
  await expect(p.getByText(/Explicit action: approve/)).toBeVisible();
  const article=p.getByRole('article',{name:'Saved Stage 4B record'});
  const history=await article.innerText();await article.scrollIntoViewIfNeeded();await article.getByText(/Current roadmap status:/).scrollIntoViewIfNeeded();await page.screenshot({path:file('approval-history.png')});
  await selectAnchor(p,selected.id);
  const offersPausedDraft=await p.getByRole('form',{name:'Draft SMART roadmap'}).isVisible();
  if(offersPausedDraft){
    await draft.getByLabel('Roadmap title').fill('Planning while paused');
    await draft.getByLabel('Roadmap review date (local)').fill(local(date(2)));await draft.getByLabel('Roadmap save reason').fill('Review paused-state draft affordance');await draft.getByRole('checkbox').check();
    const response=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/roadmaps'));await draft.getByRole('button',{name:'Save roadmap draft'}).click();
    expect((await response).status()).toBe(409);await expect(p.getByRole('alert')).toBeVisible();await p.getByRole('alert').scrollIntoViewIfNeeded();await page.screenshot({path:file('paused-choice-409.png')});
  }
  const refresh=p.getByRole('button',{name:'Retry / refresh roadmap and outcomes'});await refresh.click();
  await selectAnchor(p,x.forecasts[0].id);
  const form=p.getByRole('form',{name:'Append forecast observation'});
  await fillObservation(form,{state:'not_yet_due',event:instant,available:instant});await form.getByRole('button',{name:'Append observation',exact:true}).click();
  await expect(p.getByText(/State not yet due; value not observed/)).toBeVisible();
  await post(page,'/api/__test__/clock/'+x.c.id,{instant:new Date(Date.parse(x.forecasts[0].target_end)+86400000).toISOString()},200);
  await refresh.click();
  const overdue=p.getByRole('article').filter({has:page.getByRole('heading',{name:/not yet due/i})}).filter({hasText:'overdue_missing'});
  await expect(overdue).toBeVisible();await overdue.scrollIntoViewIfNeeded();await page.screenshot({path:file('overdue.png')});
  const readUrl=new RegExp('/api/cases/'+x.c.id+'/review(?:\\?|$)');
  await page.route(readUrl,r=>r.fulfill({status:503,json:{detail:'Independent fixture outage'}}),{times:1});
  await refresh.click();await expect(p.getByRole('alert')).toBeVisible();await expect(p.getByRole('article')).toHaveCount(0);
  await refresh.click();await expect(p.getByRole('alert')).toHaveCount(0);await expect(overdue).toBeVisible();
  let arrived!:()=>void, release!:()=>void;
  const waiting=new Promise<void>(a=>arrived=a), resume=new Promise<void>(a=>release=a);
  await page.route(readUrl,async r=>{const answer=await r.fetch();arrived();await resume;await r.fulfill({response:answer}).catch(()=>{});},{times:1});
  await refresh.click();await waiting;await page.getByLabel('Demo session').selectOption('viewer');release();
  const summary=p.getByText('Plan the chosen option and review outcomes',{exact:true});
  if(await summary.evaluate(el=>!el.closest('details')?.open)) await summary.click();
  await expect(p.getByText(/Read-only viewer session/)).toBeVisible();
  await expect(p.locator('form')).toHaveCount(0);await page.setViewportSize({width:320,height:800});
  await overdue.getByRole('button').first().focus();await page.keyboard.press('Tab');const narrow=await page.evaluate(()=>({width:innerWidth,content:document.documentElement.scrollWidth,focused:document.activeElement?.textContent}));
  expect(narrow.content).toBe(320);await page.screenshot({path:file('viewer-320.png')});
  const z=await nativeZoomWindow('http://127.0.0.1:15194/?view=cases&case='+x.c.id);
  try{const panel=z.page.getByRole('region',{name:'Confirmed roadmaps and outcome review'});await panel.getByText('Plan the chosen option and review outcomes',{exact:true}).click();await expect(panel.getByRole('heading',{name:/not yet due/i})).toBeVisible();await panel.getByRole('button',{name:/Inspect exact forecast/}).focus();const zoom=await z.page.evaluate(()=>({width:innerWidth,content:document.documentElement.scrollWidth,dpr:devicePixelRatio}));expect(zoom.content).toBe(640);await z.page.screenshot({path:file('native200.png')});
  writeFileSync(file('browser-observations.json'),JSON.stringify({case:x.c.id,option:selected.option,recommendation:x.comparison.data.recommended_option,approval:approval.id,history,offersPausedDraft,narrow,zoom,factor:z.factor,overdue:await overdue.innerText()},null,2));}finally{await z.context.close()}
});

test('native zoom focused forecast history with visible rendering',async({page})=>{
 const a=await seed(page,{binary:true}), z=await nativeZoomWindow('http://127.0.0.1:15194/?view=cases&case='+a.c.id);
 try{
 const p=z.page.getByRole('region',{name:'Confirmed roadmaps and outcome review'});
 const disclosure=p.getByText('Plan the chosen option and review outcomes',{exact:true});await disclosure.focus();await z.page.keyboard.press('Enter');
 const inspect=p.getByRole('button',{name:'Inspect exact forecast '+a.forecasts[0].id});
 await inspect.focus();await z.page.keyboard.press('Enter');
 const current=p.getByRole('article',{name:'Authorized exact decision context'});await expect(current).toContainText('Pilot event occurs by target end');
 const hist=current.locator('summary').first();await hist.focus();await z.page.keyboard.press('Space');await expect(hist).toBeFocused();
 await hist.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await z.page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const geometry=await hist.evaluate(el=>({width:innerWidth,content:document.documentElement.scrollWidth,top:el.getBoundingClientRect().top,viewport:innerHeight,focus:el===document.activeElement,open:el.closest('details')?.open,dpr:devicePixelRatio}));
 expect(geometry.width).toBe(640);expect(geometry.content).toBe(640);expect(geometry.open).toBe(true);expect(geometry.top).toBeGreaterThanOrEqual(0);expect(geometry.top).toBeLessThan(geometry.viewport);
 const session=await z.context.newCDPSession(z.page);const shot=await session.send('Page.captureScreenshot',{captureBeyondViewport:false,fromSurface:true});
 writeFileSync(file('native200-history.png'),Buffer.from(shot.data,'base64'));
 writeFileSync(file('native200-geometry.json'),JSON.stringify({factor:z.factor,geometry,forecast:a.forecasts[0].id},null,2));
 }finally{await z.context.close()}
});

test('draft ownership across denied recheck, outage retry and late response after case change',async({page})=>{
 const a=await seed(page), b=await seed(page);
 const p=await openReview(page,a.c.id);await selectAnchor(p,a.selection.id);
 const f=p.getByRole('form',{name:'Draft SMART roadmap',exact:true}),label='Review-only unsaved A marker';
 async function fillMarker(){await f.getByLabel('Roadmap title').fill(label);await f.getByLabel('Roadmap review date (local)').fill(local(date(-1)));await f.getByLabel('Roadmap save reason').fill('Page-local draft only');await f.getByRole('checkbox').check()}
 await fillMarker();
 const recheck=new RegExp('/api/cases/'+a.c.id+'/review\\?');
 await page.route(recheck,r=>r.fulfill({status:403,json:{detail:'Review fixture explicitly denied access'}}),{times:1});
 await f.getByRole('button',{name:'Save roadmap draft'}).press('Enter');
 await expect(p.getByRole('alert')).toBeVisible();await expect(f).toHaveCount(0);await expect(p.getByRole('article')).toHaveCount(0);
 await p.getByRole('button',{name:/Retry \/ refresh/}).click();await selectAnchor(p,a.selection.id);
 await expect(f.getByLabel('Roadmap title')).not.toHaveValue(label);await fillMarker();
 await page.route(recheck,r=>r.fulfill({status:503,json:{detail:'Review fixture temporarily unavailable'}}),{times:1});
 await f.getByRole('button',{name:'Save roadmap draft'}).press('Enter');
 await expect(p.getByRole('alert')).toBeVisible();await expect(f).toHaveCount(0);
 await p.getByRole('button',{name:/Retry \/ refresh/}).click();await selectAnchor(p,a.selection.id);await expect(f.getByLabel('Roadmap title')).not.toHaveValue(label);
 await fillMarker();
 let release!:()=>void,got!:()=>void,done!:()=>void;const hold=new Promise<void>(r=>release=r),arrived=new Promise<void>(r=>got=r),settled=new Promise<void>(r=>done=r);
 await page.route(recheck,async r=>{const own=await r.fetch();got();await hold;try{await r.fulfill({response:own})}catch{}finally{done()}},{times:1});
 await f.getByRole('button',{name:'Save roadmap draft'}).press('Enter');await arrived;
 const newp=await openReview(page,b.c.id,'viewer');await expect(newp.getByText(/Read-only viewer session/)).toBeVisible();release();await settled;
 await expect(newp.locator('form')).toHaveCount(0);expect(await page.locator('input,textarea').evaluateAll(xs=>xs.map(x=>(x as HTMLInputElement).value))).not.toContain(label);
 await expect(newp.getByRole('alert')).toHaveCount(0);
 await expect(newp.getByRole('button',{name:'Inspect exact forecast '+b.forecasts[0].id})).toBeVisible();
 await expect(newp.getByRole('button',{name:'Inspect exact forecast '+a.forecasts[0].id})).toHaveCount(0);
 writeFileSync(file('draft-recovery.json'),JSON.stringify({case_a:a.c.id,case_b:b.c.id,denied_recheck_cleared:true,outage_cleared:true,retry_new_form:true,late_a_settled_after_viewer_b:true,viewer_mutation_forms:0}));
});

test('chronology of dependent work, historical pair and final observation in browser',async({page})=>{
  const x=await seed(page), d=completePlan();
  const first=d.milestones![0];first.deadline=date(.01);first.start_at=date(-.01);
  d.milestones=[first,{...first,key:'shipment',dependencies:['pilot'],start_at:date(.02),deadline:date(.8)}];
  const plan=(await post(page,x.base+'/roadmaps',await workflowBody(page,x.base,{selection:ref(x.selection),data:d}))).record;
  const actions=x.base+'/roadmaps/'+plan.id+'/actions';
  const confirmation=(await post(page,actions,await workflowBody(page,x.base,{action:'confirm',risk_hash:plan.risk_hash,acknowledged_risks:true,confirmed_option:x.selection.option}))).record;
  await post(page,actions,await workflowBody(page,x.base,{action:'approve',risk_hash:plan.risk_hash,confirmation:ref(confirmation)}));
  await post(page,'/api/__test__/clock/'+x.c.id,{instant:date(.1)},200);
  const p=await openReview(page,x.c.id);
  await p.getByRole('button',{name:new RegExp('Inspect roadmap · '+plan.id)}).click();
  const events=[];
  for(const [key,ago] of [['pilot',.08],['shipment',.05]] as const){
    const f=p.getByRole('form',{name:'Milestone check-in',exact:true}),t=date(ago);
    await f.getByLabel('Approved milestone').selectOption(key);await f.getByLabel('Progress status').selectOption('completed');await f.getByLabel('Explicit check-in decision').selectOption('proceed');await f.getByLabel('Measured acceptance value').fill('1');
    await f.getByLabel('Check-in event time (local)').fill(local(t));await f.getByLabel('Check-in data available at (local)').fill(local(t));
    await f.getByLabel('Progress note').fill(key==='pilot'?'Fictional prerequisite completed late':'Fictional dependent reported earlier than prerequisite');await f.getByLabel('Warning indicators observed (or explicit none)').fill('Compare event times');
    await f.getByLabel('Implementation deviations (or explicit none)',{exact:true}).fill('Late fictional pilot');await f.getByLabel('Check-in reason').fill('Record reported completion time');
    const submit=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/check-ins'));await f.getByRole('button').click();const accepted=await submit;expect(accepted.status()).toBe(201);
    const saved=(await accepted.json()).record;events.push({key,id:saved.id,event:saved.data.event_time,entered:saved.freshness.created_at,late:saved.late});
    const description=p.getByText(new RegExp('Milestone '+key+': completed;'));await expect(description).toBeVisible();await description.scrollIntoViewIfNeeded();
    await page.screenshot({path:file('completed-'+key+'.png')});
  }
  expect(Date.parse(events[1].event)).toBeLessThan(Date.parse(events[0].event));
  const forecast=x.forecasts[0],end=forecast.target_end;
  await post(page,'/api/__test__/clock/'+x.c.id,{instant:new Date(Date.parse(end)+2*86400000).toISOString()},200);
  await selectAnchor(p,forecast.id);
  const form=p.getByRole('form',{name:'Append forecast observation'});await fillObservation(form,{state:'observed',value:'94',event:end,available:new Date(Date.parse(end)+86400000).toISOString()});
  await form.getByRole('button',{name:'Append observation',exact:true}).press('Enter');
  const score=p.getByText(/MAE=6.000000; RMSE=6.000000/);await expect(score).toBeVisible();
  await score.scrollIntoViewIfNeeded();await page.screenshot({path:file('continuous-score.png')});
  writeFileSync(file('browser-chronology.json'),JSON.stringify({case:x.c.id,plan:plan.id,events,forecast:forecast.id,score:await score.innerText()},null,2));
});



