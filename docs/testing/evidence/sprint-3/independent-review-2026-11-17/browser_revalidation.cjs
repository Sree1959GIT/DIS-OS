const fs=require('node:fs/promises'),path=require('node:path');
const {chromium,expect}=require('C:/DIS-OS/frontend/node_modules/@playwright/test');
const ROOT=__dirname,URL='http://127.0.0.1:15230';
(async()=>{
 const previous=JSON.parse(await fs.readFile(path.join(ROOT,'browser-observations-part1.json'),'utf8'));
 const f=JSON.parse(await fs.readFile(path.join(ROOT,'stale-ui-fixture.json'),'utf8'));const summary={};
 async function ctl(changes){let c=JSON.parse(await fs.readFile(path.join(ROOT,'control.json'),'utf8'));await fs.writeFile(path.join(ROOT,'control.json'),JSON.stringify({...c,...changes}));}
 const browser=await chromium.launch({headless:true});
 try{
 const context=await browser.newContext({viewport:{width:1280,height:900}});const page=await context.newPage();await context.tracing.start({screenshots:true,snapshots:true});
 async function shot(name,locator){await locator.screenshot({path:path.join(ROOT,name+'.png')});}
 await ctl({clock_seconds:0});await page.goto(URL+`/?view=cases&case=${f.case_id}`);
 const panel=page.getByRole('region',{name:'Specialist council',exact:true});await panel.getByRole('button',{name:new RegExp(f.run_id)}).click();let run=panel.getByRole('article',{name:'Council run'});
 const claim=()=>run.locator('.council-analysis').last().getByText('Fictional unit fixture: option A has declared capacity.',{exact:false});
 await expect(claim()).toBeVisible();await shot('07a-original-eligible-quotation',run);
 await ctl({clock_seconds:86400});const response=await page.request.get(`${URL}/api/cases/${f.case_id}/council/runs/${f.run_id}`,{headers:{Authorization:'Bearer demo-analyst'}});summary.stale_api=await response.json();
 await panel.getByRole('button',{name:'Retry / refresh council history'}).click();await expect(panel.getByRole('button',{name:'Retry / refresh council history'})).toBeVisible();
 summary.after_refresh={claim_still_visible:await claim().isVisible(),original_passed_heading:await run.getByRole('heading',{name:'Server verification: passed'}).isVisible(),backend_disclosure_allowed:summary.stale_api.disclosure_allowed,current_verification:summary.stale_api.current_verification};await shot('07-stale-refresh-still-displays-fact',run);
 await panel.getByRole('button',{name:new RegExp(f.run_id)}).click();run=panel.getByRole('article',{name:'Council run'});
 summary.after_reopen={original_passed_heading:await run.getByRole('heading',{name:'Server verification: passed'}).isVisible(),withholding_notice:await run.getByText('Current policy withholds analysis; original history is retained.',{exact:true}).isVisible(),advisor_absent:await run.getByText('Advisor output unavailable until all mandatory verification boundaries pass.',{exact:true}).isVisible()};await shot('08-current-blocked-but-original-passed',run);
 await ctl({clock_seconds:0});let failOnce=true;await page.route('**/council/runs',async route=>{if(failOnce&&route.request().method()==='GET'){await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({detail:'Independent temporary review outage'})});}else await route.continue();});
 await page.goto(previous.case_url);await expect(panel.getByRole('alert')).toContainText('Independent temporary review outage');failOnce=false;await panel.getByRole('button',{name:'Retry / refresh council history'}).click();await expect(panel.getByRole('button',{name:/Inspect completed run/}).first()).toBeVisible();summary.recovery={history_loaded:true,alert_after_success:await panel.getByRole('alert').allTextContents()};await shot('09-successful-retry-retains-alert',panel);
 await context.tracing.stop({path:path.join(ROOT,'revalidation-trace.zip')});await fs.writeFile(path.join(ROOT,'browser-revalidation.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
