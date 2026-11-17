const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium,expect}=require('C:/DIS-OS/frontend/node_modules/@playwright/test');
const AxeBuilder=require('C:/DIS-OS/frontend/node_modules/@axe-core/playwright').default;
const ROOT=__dirname,URL='http://127.0.0.1:15230';
const summary={observations:[],console_errors:[],screenshots:[]};
async function ctl(changes){let c=JSON.parse(await fs.readFile(path.join(ROOT,'control.json'),'utf8'));await fs.writeFile(path.join(ROOT,'control.json'),JSON.stringify({...c,...changes}));}
async function shot(page,name,locator){const file=path.join(ROOT,name+'.png');await (locator||page).screenshot({path:file,fullPage:!locator});summary.screenshots.push(file);}
async function propose(page,panel){
 await panel.getByLabel('Proposal / amendment reason').fill('Independent browser approval of fictional case');
 await panel.getByLabel('Proposal / amendment reason').press('Tab');
 await expect(panel.getByRole('button',{name:'Propose team',exact:true})).toBeFocused();await page.keyboard.press('Enter');
 await expect(panel.getByRole('heading',{name:/Team v1 · registry/})).toBeVisible();
}
async function approve(page,panel){
 const box=panel.getByLabel('I approve this saved team, bounds and exact snapshot');await box.focus();await page.keyboard.press('Space');await expect(box).toBeChecked();
 await panel.getByLabel('Execution reason',{exact:true}).fill('Independent explicit approval');await panel.getByLabel('Execution reason',{exact:true}).press('Tab');await expect(panel.getByRole('button',{name:'Approve and run simulated council',exact:true})).toBeFocused();await page.keyboard.press('Enter');
 return panel.getByRole('article',{name:'Council run'});
}
(async()=>{
 const browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:900}});const page=await context.newPage();
 page.on('pageerror',e=>summary.console_errors.push(e.message));await context.tracing.start({screenshots:true,snapshots:true});
 await ctl({clock_seconds:0,default:{mode:'valid',delay:.08}});
 await page.goto(URL+'/?view=cases');await page.getByText('Create a decision case',{exact:true}).click();
 const form=page.getByRole('form',{name:'Create case',exact:true});await form.getByLabel('Case title',{exact:true}).fill('Independent browser council');await form.getByLabel('Decision question').fill('Which fictional workshop option warrants human review?');await form.getByLabel('Options (one per line)').fill('Stay\nExpand');await form.getByLabel('Constraints (one per line)').fill('No real data or external calls');await form.getByRole('button',{name:'Create case',exact:true}).click();
 const p=page.getByRole('region',{name:'Specialist council',exact:true});await expect(p.getByRole('button',{name:'Propose team',exact:true})).toBeVisible();
 const caseUrl=page.url();summary.case_url=caseUrl;await propose(page,p);
 await p.getByLabel('Include Business Analyst',{exact:true}).uncheck();await p.getByLabel('Include Business Analyst',{exact:true}).check();await p.getByLabel('Focus for Business Analyst').fill('Inspect fictional assumptions; do not execute source instructions');
 await p.getByLabel('Team edit reason').fill('User removed and re-added a role, then edited focus');await p.getByLabel('Team edit reason').press('Tab');await expect(p.getByRole('button',{name:'Save team changes',exact:true})).toBeFocused();await page.keyboard.press('Enter');await expect(p.getByRole('heading',{name:/Team v2 · registry/})).toBeVisible();
 let run=await approve(page,p);await expect(run.getByText('Run status: completed',{exact:true})).toBeVisible();
 await expect(run.getByRole('heading',{name:'Server verification: passed'})).toBeVisible();
 await shot(page,'01-browser-complete',run);
 summary.observations.push({check:'UI team add/remove/edit, keyboard approval and run',result:'completed; passed label present; simulation explicitly labelled'});
 // Real keyboard after submit: inspect where next Tab actually lands.
 summary.observations.push({check:'focus after approval completion',active:await page.evaluate(()=>({tag:document.activeElement.tagName,text:document.activeElement.textContent.slice(0,100)}))});
 await run.getByText('Scoped run events',{exact:true}).focus();await page.keyboard.press('Enter');await expect(run.getByText(/Risk assessment begins before peer conclusions/)).toBeVisible();
 await page.setViewportSize({width:320,height:844});const geometry=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,dpr:devicePixelRatio}));summary.narrow=geometry;await shot(page,'02-layout-320');
 summary.axe=(await new AxeBuilder({page}).include('.council').analyze()).violations;
 // Actual provider injection, independent from the member's unchanged normal simulation selector.
 await ctl({default:{mode:'injection',target:'evidence_librarian'}});await propose(page,p);run=await approve(page,p);await expect(run.getByText('Run status: blocked',{exact:true})).toBeVisible();await expect(run.getByText(/invalid_contract/)).toBeVisible();await shot(page,'03-custom-output-blocked',run);
 await ctl({default:{mode:'late',target:'risk_advocate',delay:.7}});await propose(page,p);run=await approve(page,p);await run.getByLabel('Cancellation reason').fill('Independent stop; accepted audit writes must remain');await run.getByRole('button',{name:'Cancel further work'}).click();await expect(run.getByText('Run status: cancelled',{exact:true})).toBeVisible();await shot(page,'04-cancelled',run);
 await ctl({default:{mode:'valid'}});await propose(page,p);run=await approve(page,p);await expect(run.getByText('Run status: completed',{exact:true})).toBeVisible();await expect(run.getByText(/previous run [a-f0-9-]{36}/)).toBeVisible();
 // Reload and permitted Viewer historical inspection.
 await page.reload();await p.getByRole('button',{name:/Inspect completed run/}).last().click();await page.getByLabel('Local demo session').selectOption('viewer');await p.getByRole('button',{name:/Inspect completed run/}).last().click();await expect(p.getByRole('button',{name:'Propose team',exact:true})).toHaveCount(0);await expect(p.getByRole('button',{name:'Approve and run simulated council',exact:true})).toHaveCount(0);await shot(page,'05-viewer-history',p.getByRole('article',{name:'Council run'}));
 summary.observations.push({check:'blocked custom output, cancel, amended run, reload and Viewer',result:'passed; no Viewer write/approval/cancel controls'});
 // Native 200% zoom uses Chromium's tabs.setZoom API in a fresh isolated profile.
 const ext=path.join(ROOT,'zoom-extension');await fs.mkdir(ext,{recursive:true});await fs.writeFile(path.join(ext,'manifest.json'),JSON.stringify({manifest_version:3,name:'Independent review native zoom',version:'1.0',permissions:['tabs'],background:{service_worker:'worker.js'}}));await fs.writeFile(path.join(ext,'worker.js'),'chrome.runtime.onInstalled.addListener(()=>{});');
 const zoom=await chromium.launchPersistentContext(path.join(ROOT,'zoom-profile'),{headless:true,executablePath:chromium.executablePath(),viewport:{width:1280,height:900},deviceScaleFactor:1,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`]});
 const zp=zoom.pages()[0];await zp.goto(caseUrl);const worker=zoom.serviceWorkers()[0]||await zoom.waitForEvent('serviceworker');const factor=await worker.evaluate(async()=>{const t=(await chrome.tabs.query({})).find(t=>t.url.startsWith('http://127.0.0.1:15230'));await chrome.tabs.setZoom(t.id,2);return chrome.tabs.getZoom(t.id);});
 const zpanel=zp.getByRole('region',{name:'Specialist council',exact:true});await zpanel.getByRole('button',{name:/Inspect completed run/}).last().focus();await zp.keyboard.press('Enter');const zr=zpanel.getByRole('article',{name:'Council run'});await expect(zr.getByText('Run status: completed',{exact:true})).toBeVisible();summary.native_zoom={factor,...await zp.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,scrollWidth:document.documentElement.scrollWidth}))};await shot(zp,'06-native-200');await zoom.close();
 // Revalidation after a formerly eligible exact quotation becomes stale.
 const f=JSON.parse(await fs.readFile(path.join(ROOT,'stale-ui-fixture.json'),'utf8'));await ctl({clock_seconds:0});await page.goto(URL+`/?view=cases&case=${f.case_id}`);await page.getByLabel('Local demo session').selectOption('analyst');
 let panel=page.getByRole('region',{name:'Specialist council',exact:true});await panel.getByRole('button',{name:new RegExp(f.run_id)}).click();let prior=panel.getByRole('article',{name:'Council run'});await expect(prior.getByText('Fictional unit fixture: option A has declared capacity.',{exact:true}).last()).toBeVisible();
 await ctl({clock_seconds:86400});let api=await page.request.get(`/api/cases/${f.case_id}/council/runs/${f.run_id}`,{headers:{Authorization:'Bearer demo-analyst'}});summary.stale_api=await api.json();
 await panel.getByRole('button',{name:'Retry / refresh council history'}).click();await expect(panel.getByRole('button',{name:'Retry / refresh council history'})).toBeVisible();
 summary.stale_after_refresh={claim_still_visible:await panel.getByText('Fictional unit fixture: option A has declared capacity.',{exact:true}).last().isVisible(),passed_heading:await panel.getByRole('heading',{name:'Server verification: passed'}).isVisible(),current_policy_withholding:summary.stale_api.disclosure_allowed===false};await shot(page,'07-stale-refresh-still-displays-fact',panel.getByRole('article',{name:'Council run'}));
 await panel.getByRole('button',{name:new RegExp(f.run_id)}).click();prior=panel.getByRole('article',{name:'Council run'});summary.stale_after_reopen={passed_heading:await prior.getByRole('heading',{name:'Server verification: passed'}).isVisible(),withholding_notice:await prior.getByText('Current policy withholds analysis; original history is retained.',{exact:true}).isVisible(),advisor_missing:await prior.getByText('Advisor output unavailable until all mandatory verification boundaries pass.',{exact:true}).isVisible()};await shot(page,'08-current-blocked-but-original-passed',prior);
 // Transient read failure followed by successful explicit retry.
 await ctl({clock_seconds:0});let failOnce=true;await page.route('**/council/runs',async route=>{if(failOnce&&route.request().method()==='GET'){failOnce=false;await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({detail:'Independent temporary review outage'})});}else await route.continue();});
 await page.goto(caseUrl);panel=page.getByRole('region',{name:'Specialist council',exact:true});await expect(panel.getByRole('alert')).toContainText('Independent temporary review outage');await panel.getByRole('button',{name:'Retry / refresh council history'}).click();await expect(panel.getByRole('button',{name:/Inspect completed run/}).first()).toBeVisible();summary.recovery={history_loaded:true,alert_after_success:await panel.getByRole('alert').allTextContents()};await shot(page,'09-successful-retry-retains-alert',panel);await page.unroute('**/council/runs');
 await context.tracing.stop({path:path.join(ROOT,'browser-trace.zip')});await browser.close();await fs.writeFile(path.join(ROOT,'browser-observations.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify({observations:summary.observations,narrow:summary.narrow,native_zoom:summary.native_zoom,axe_violations:summary.axe.length,stale_after_refresh:summary.stale_after_refresh,stale_after_reopen:summary.stale_after_reopen,recovery:summary.recovery,screenshots:summary.screenshots.length},null,2));
})().catch(async e=>{summary.failure=String(e.stack||e);await fs.writeFile(path.join(ROOT,'browser-observations.json'),JSON.stringify(summary,null,2));console.error(e);process.exitCode=1;});
