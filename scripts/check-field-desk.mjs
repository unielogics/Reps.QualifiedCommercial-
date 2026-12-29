/** Render the actual home/Shell/form components. Auth and API are synthetic; never run against production. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { build } = await import(process.env.ESBUILD_MODULE ? pathToFileURL(process.env.ESBUILD_MODULE).href : "esbuild");
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "@playwright/test");
const root = process.cwd();
const out = resolve(root, ".field-qa");
await mkdir(out, { recursive:true });
const navigation = `import React,{useSyncExternalStore} from 'react';
const listeners=new Set(); const notify=()=>listeners.forEach(fn=>fn());
window.addEventListener('popstate',notify);
const sub=fn=>{listeners.add(fn);return()=>listeners.delete(fn)};
export const usePathname=()=>useSyncExternalStore(sub,()=>location.pathname);
export const useSearchParams=()=>{const s=useSyncExternalStore(sub,()=>location.search);return React.useMemo(()=>new URLSearchParams(s),[s])};
export const useParams=()=>({id:location.pathname.split('/').pop()});
export const push=url=>{if(url==='/new')url='/?new=1';history.pushState({},'',url);notify()};
const router={push,replace:push,refresh:()=>location.reload(),back:()=>history.back()};
export const useRouter=()=>router;
export const redirect=push; export const notFound=()=>null;`;
await writeFile(resolve(out,"navigation.jsx"), navigation);
await writeFile(resolve(out,"clerk.jsx"), `import React from 'react';
const getToken=async()=> 'synthetic-fixture';
export const useAuth=()=>({getToken,isSignedIn:true,userId:'rep-synthetic'});
export const useUser=()=>({isLoaded:true,user:{twoFactorEnabled:true,passkeys:[],imageUrl:null}});
export const SignedIn=({children})=>children; export const SignedOut=()=>null;
export const ClerkProvider=({children})=>children;
export const UserButton=()=>null; UserButton.MenuItems=()=>null; UserButton.Link=()=>null;
export const useClerk=()=>({});`);
await writeFile(resolve(out,"link.jsx"), `import React from 'react';import {push} from './navigation';export default function Link({href,children,prefetch,...props}){return <a {...props} href={href} onClick={e=>{props.onClick?.(e);if(!e.defaultPrevented&&href.startsWith('/')){e.preventDefault();push(href)}}}>{children}</a>}`);
await writeFile(resolve(out,"entry.jsx"), `import React from 'react';import{createRoot}from'react-dom/client';import{Providers}from'../src/app/providers';import{Shell}from'../src/components/Shell';import Home from'../src/app/page';import Book from'../src/app/phonebook/page';import Visit from'../src/app/applications/field/[id]/page';import{usePathname}from'./navigation';import'../src/app/globals.css';import'../src/app/field-desk.css';function App(){const path=usePathname();return <Providers><Shell>{path==='/phonebook'?<Book/>:path.startsWith('/applications/field/')?<Visit/>:path.startsWith('/applications/')?<div data-existing-file>Existing file route preserved</div>:<Home/>}</Shell></Providers>}createRoot(document.getElementById('root')).render(<App/>);`);
await build({entryPoints:[resolve(out,"entry.jsx")],outfile:resolve(out,"app.js"),bundle:true,jsx:"automatic",format:"esm",sourcemap:false,
  alias:{"@clerk/nextjs":resolve(out,"clerk.jsx"),"next/navigation":resolve(out,"navigation.jsx"),"next/link":resolve(out,"link.jsx")},
  define:{"process.env.NODE_ENV":'"development"',"process.env.NEXT_PUBLIC_API_URL":'"http://localhost"',"process.env.NEXT_PUBLIC_FUNDING_URL":'"https://app.qualifiedcommercial.com"'},
  logLevel:"warning"});
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Field Desk synthetic QA</title><link rel="stylesheet" href="/app.css"><style>:root{--font-inter:Arial;--font-inter-tight:Arial}</style><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>`;
const server=createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;try{if(pathname==='/app.js'||pathname==='/app.css'){res.setHeader('Content-Type',pathname.endsWith('.css')?'text/css':'text/javascript');res.end(await readFile(resolve(out,pathname.slice(1))))}else if(pathname==='/qc-icon.svg'){res.setHeader('Content-Type','image/svg+xml');res.end(await readFile(resolve(root,'public/qc-icon.svg')))}else{res.setHeader('Content-Type','text/html');res.end(html)}}catch{res.statusCode=404;res.end()}});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});
const errors=[]; const unexpected=[]; const writes=[]; const screenshots=[];
const id='f1111111-1111-4111-8111-111111111111';
const fixture=(id,business,linked=false)=>({id,prospect_id:'a1111111-1111-4111-8111-111111111111',business_name:business,contact_name:'Avery Reed',city:'Newark',program_key:'small_business_fast_working_capital',amount:100000,goal:'working_capital',locale:'en',created_at:'2026-12-28T14:00:00Z',linked,status:linked?'linked':'awaiting_applicant',application_url:`https://qualifiedcommercial.com/ultraflex?field=${id}#apply`,prospect_url:'/marketing/prospects/a1111111-1111-4111-8111-111111111111',follow_up_at:null,progress:linked?{stage:'banking',saved_steps:['contact','verification']}:{}});
const contact={id:'b1111111-1111-4111-8111-111111111111',name:'Avery Reed',company:'Juniper & Oak Market',phone:'+12025550147',email:'avery@example.com',city:'Newark',created_at:'2026-12-28T14:00:00Z',files:[],prospects:[],can_start:true};
const people=[contact,...['Beatriz Soto','Charles Nguyen','Daniel James','Eva Hart','Jordan Perez'].map((name,i)=>({...contact,id:'sample'+i,name,company:['Soto Studio','Cedar Supply','D & J Motors','Easton Creative','Union Paper'][i],city:['Elizabeth','Stamford','Brooklyn','Boston','Newark'][i]}))];
let visits=[fixture(id,'Juniper & Oak Market'),fixture('f2222222-2222-4222-8222-222222222222','Northline Workshop',true)];
const legacy={id:'legacy-file',case_ref:'QC-1042',name:'Existing Business File',address:null,city:'Newark',state:'NJ',status:'active',funding_goal:75000,bank_linked:false,credit_returned:false,verified:false,audit_client_since:null,created_at:'2026-12-01',updated_at:'2026-12-28',archived_at:null,owners:[{name:'Casey Rivera'}],client_requested_amount:65000,application_lifecycle:'active',is_training:false,workflow_ungated:false};
let failSave=false; let failList=false;
const roomNotice = {
  id:'test', title:'Application update', body:'Document room text requested',
  created_at:'2026-12-28T14:00:00Z', deep_link:'/applications/field/f5555555-5555-4555-8555-555555555555',
};
async function setup(page,identity={},alerts={items:[roomNotice]}){
  const receipts={sms:'available',email:'available'};
  const outage=page.viewportSize()?.width===390;
  let waited=false;
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',async route=>{const request=route.request(),url=new URL(request.url()),path=url.pathname;
  if(path.startsWith('/api/v1/')){const respond=(json,status=200)=>route.fulfill({status,json});
    if(path==='/api/v1/auth/me')return respond({id:'rep-synthetic',name:'Taylor Reed',email:'rep@example.com',role:'field_rep',account_types:['field_desk'],dealer_prospect_pipeline_enabled:true,...identity});
    if(path==='/api/v1/dealer-os/integrations/status' && page.viewportSize().width > 900)return respond({
      isoftpull:{configured:true},plaid:{configured:true,environment:'production'},sms:{configured:true},messaging:{configured:true},address:{configured:true}
    });
    if(path==='/api/v1/dealer-os/field-desk/contacts'){
      if(request.method()==='POST'){const body=request.postDataJSON();assert.equal(body.permission_to_record,true);return respond(contact)}
      return respond({items:people.filter(p=>p.name.toLowerCase().includes((url.searchParams.get('q')||'').toLowerCase()))});
    }
    if(path==='/api/v1/dealer-os/field-desk/contacts/'+contact.id)return respond(contact);
    if(path==='/api/v1/dealer-os/field-desk/applications'){
      if(url.searchParams.get('start'))return respond({items:[{...fixture('f4444444-4444-4444-8444-444444444444','Soto Studio',true),contact_name:'Beatriz Soto',amount:75000,submitted_at:new Date().toISOString(),milestone:'Received by Quidity'}]});
      if(url.searchParams.get('contact_id'))return respond({items:[visits.find(v=>v.id===id)]});
      if(request.method()==='POST'){const body=request.postDataJSON();writes.push(body);if(failSave){failSave=false;return respond({detail:'Connection interrupted. Retry your saved request.'},503)}const row={...fixture('f3333333-3333-4333-8333-333333333333',body.business_name),program_key:body.program_key,amount:body.amount,locale:body.locale};if(body.program_key==='small_business_ez_term')row.application_url=`https://qualifiedcommercial.com/small-business-loans/ez-term-loan?field=${row.id}#apply`;visits=[row,...visits];return respond(row)}return failList?respond({detail:'Unavailable'},503):respond({items:visits});}
    if(path.endsWith('/room-text')){assert.equal(request.method(),'POST');return respond({status:'sent'})}
    if(path.endsWith('/f5555555-5555-4555-8555-555555555555'))return respond({...fixture('f5555555-5555-4555-8555-555555555555','Cedar Supply',true),room_text:'requested',submitted_at:new Date().toISOString(),milestone:'Submitted for review',program_key:'small_business_ez_term'});
    if(path==='/api/v1/dealer-os/global-search' && url.searchParams.get('q')==='Juniper')return respond({
      query:'Juniper', items:[{id:'legacy-file',title:'Juniper & Oak Market',kind:'file',href:'/applications/legacy-file'}]
    });
    if(path.endsWith('/delivery')){
      const version='field-application-link-v1';
      if(request.method()==='POST'){
        const body=request.postDataJSON();assert(['sms','email'].includes(body.channel));
        assert.deepEqual(body,{channel:body.channel,applicant_opt_in:true,disclosure_version:version});
        assert.equal(receipts[body.channel],'available');
        receipts[body.channel]=outage&&body.channel==='sms'?'waiting':'accepted';
        return respond({status:receipts[body.channel]});
      }
      if(receipts.sms==='waiting'||receipts.sms==='sent'){
        if(receipts.email==='accepted')receipts.sms='accepted';
        else if(waited)receipts.sms='sent';
        else waited=true;
      }
      if(receipts.email==='accepted'&&receipts.sms==='accepted'){
        receipts.sms='failed';receipts.email='delivered';
      }
      return respond({version,channels:[
        {channel:'sms',status:receipts.sms,recipient:'••• 0147',disclosure:'I agree to one text from Qualified Commercial with my application link. Optional. Message and data rates may apply. Reply STOP to opt out or HELP for help.'},
        {channel:'email',status:receipts.email,recipient:'a•••@example.com',disclosure:'I agree to one email from Qualified Commercial with my application link. Optional. This does not subscribe me to marketing.'}
      ]});
    }
    if(path.startsWith('/api/v1/dealer-os/field-desk/applications/'))return respond(visits.find(v=>v.id===path.split('/').pop()));
    if(path.startsWith('/api/v1/dealer-os/portfolio'))return respond({items:[legacy],total:1,limit:10,offset:0});
    if(path==='/api/v1/dealer-os/unread-summary')return respond({total:0,per_file:{}});
    if(path.startsWith('/api/v1/notifications') || path==='/api/v1/communications/sync-state'){
      if(url.searchParams.get('scope')!=='field_desk') unexpected.push(request.url());
      if(path==='/api/v1/communications/sync-state')return respond({revision:'fixture'});
      if(path==='/api/v1/notifications' && request.method()==='GET'){
        if(url.searchParams.get('status')!=='unread' || url.searchParams.get('limit')!=='50')unexpected.push(request.url());
        if(alerts.failList)return respond({detail:'Unable to load'},503);
        return respond({unread_count:alerts.items.length,items:alerts.items.slice(0,50)});
      }
      if(path==='/api/v1/notifications/read-all' && request.method()==='POST'){
        if(alerts.failClear)return respond({detail:'Unavailable'},503);
        alerts.items=[];
        return route.fulfill({status:204});
      }
      const index=alerts.items.findIndex(row=>path==='/api/v1/notifications/'+row.id+'/read');
      if(index>=0 && request.method()==='POST'){
        if(alerts.failRead)return respond({detail:'Unavailable'},503);
        const [item]=alerts.items.splice(index,1);
        if(alerts.reassigned)return respond({detail:'Notification not found'},404);
        return respond({...item,deep_link:alerts.canonical?.[item.id]??item.deep_link});
      }
    }
    if(path.includes('/communications/events'))return route.fulfill({status:200,contentType:'text/event-stream',body:': fixture\n\n'});
    unexpected.push(`${request.method()} ${path}`);return respond({detail:'Unexpected fixture route'},500);
  }
  if(url.origin===base)return route.continue();
  unexpected.push(request.url());return route.abort();
});}
async function capture(page,name){await page.screenshot({path:resolve(out,`${name}.png`),fullPage:false});screenshots.push(`${name}.png`)}
async function noOverflow(page){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'viewport overflow')}
const consoles = [
    {key:'funding', label:'Funding', url:'https://app.example.test/'},
    {key:'field_desk', label:'Field Desk', url:base},
    {key:'audit', label:'Audit', url:'https://audit.example.test/'},
    {key:'capital', label:'Capital Partners', url:'https://capital.example.test/'},
  ];
async function checkConsoleMenu() {
  const switchView = page => page.getByRole('button',{name:'Switch view',exact:true});
  const single = await browser.newPage();
  await setup(single, {consoles:[consoles[1]]});
  await single.goto(base);
  await single.locator('.workspaceContext').waitFor();
  assert.equal(await switchView(single).count(),0);
  await single.close();
  for (const width of [320,375,390,768,900,901,1024,1440]) {
    const touch = width <= 900;
    const page = await browser.newPage({viewport:{width,height:844},hasTouch:touch});
    await setup(page,{role:'super_admin',consoles});
    await page.goto(base);
    const trigger = switchView(page);
    await trigger.waitFor();
    assert.match(await trigger.innerText(),/Field Desk/);
    assert.equal(await trigger.getAttribute('aria-expanded'),'false');
    await page.getByRole('heading',{name:'Juniper & Oak Market'}).waitFor();
    if(touch)assert.equal(await page.locator('.systemStatusTrigger').count(),0);
    else await page.getByRole('button',{name:'All integrations ready'}).waitFor();
    await page.getByRole('button',{name:'1 unread notification',exact:true}).waitFor();
    await noOverflow(page);
    assert(await trigger.locator('span').evaluate(el => el.scrollWidth <= el.clientWidth), `Truncated view name at ${width}px`);
    await capture(page,`consoles-closed-${width}`);
    if (touch) await trigger.tap();
    else await trigger.press('Enter');
    const menu = page.getByRole('menu',{name:'Switch view'});
    const links = menu.locator('a[role="menuitem"]');
    await menu.waitFor();
    assert.equal(await trigger.getAttribute('aria-expanded'),'true');
    assert.equal(await trigger.getAttribute('aria-controls'),await menu.getAttribute('id'));
    assert.equal(await menu.locator('[aria-current="page"]').innerText(),'Field Desk');
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(node => node.href)),
      consoles.filter(c=>c.key!=='field_desk').map(c=>c.url));
    for (const link of await links.all()) {
      const rect = await link.boundingBox();
      assert(rect && rect.x >= 0 && rect.x + rect.width <= width && rect.y >= 0 && rect.y + rect.height <= 844);
    }
    await capture(page,`consoles-${width}`);
    await page.keyboard.press('Escape');
    await menu.waitFor({state:'hidden'});
    assert(await trigger.evaluate(el=>el===document.activeElement));
    if ([320,390,1440].includes(width)) {
      const search = page.getByRole('combobox',{name:'Search all Field Desk records'});
      const logo = page.getByRole('link',{name:'Go to My day'});
      assert.equal(await logo.count(),1);
      assert.equal(await logo.getAttribute('href'),'/');
      if (touch) {
        for (const control of [logo,trigger,page.locator('.mobileNotificationButton'),page.getByLabel('Create or send'),page.locator('.globalSearchBox')]) {
          const rect = await control.boundingBox();
          assert(rect && rect.height>=44 && rect.width>=44 && rect.y<20, 'Single row and full touch targets');
        }
        assert.equal(await search.getAttribute('placeholder'),'Search');
        assert(await search.evaluate(el=>el.clientWidth>=40), 'Full search placeholder');
        await search.tap();
      } else {
        assert((await search.boundingBox()).width>460);
        await search.click();
      }
      await page.getByRole('listbox').waitFor();
      if (touch) {
        assert((await page.locator('.globalSearchBox').boundingBox()).width>=width-20);
        // Leave space for the magnifier, padding, and a 44px close button.
        assert((await search.boundingBox()).width>width-130);
        assert.equal(await logo.isVisible(),false);
        await page.getByRole('button',{name:'Close search'}).tap();
        await logo.waitFor();
        await search.tap();
      }
      await search.fill('Juniper');
      await page.getByRole('option',{name:/Juniper & Oak Market/}).waitFor();
      await capture(page,'search-'+width);
      await page.getByRole('option',{name:/Juniper & Oak Market/}).click();
      await page.locator('[data-existing-file]').waitFor();
      await logo.click();
      await page.getByRole('heading',{name:'Recent field visits'}).waitFor();
      assert.equal(page.url(),base+'/');
    }
    await page.close();
  }
}
function testNotices() {
  return [
    {id:'meeting',title:'Visit added to your calendar',body:'Meet Avery Reed at Juniper & Oak Market on Tuesday at 10:30 AM.',deep_link:'/calendar'},
    {id:'files',title:'New documents for Northline Workshop',body:'Jordan uploaded the remaining bank statements. The file is ready for your review.',deep_link:'/applications/legacy-file/documents'},
    {id:'message',title:'New message from Beatriz Soto',body:'“I signed the agreement and added the last two pages. Can you confirm you see them?”',deep_link:'/inbox?thread=rep%3Atest'},
    {id:'account',title:'Account updated',body:'Your new phone number has been verified.',deep_link:null},
    {id:'long',title:'Additional information requested for the Juniper & Oak Market equipment financing application',body:'Please review the replacement document. '+ 'VeryLongDocumentName'.repeat(10)+'.pdf',deep_link:'/applications/legacy-file'},
    ...Array.from({length:7},(_,i)=>({id:'file'+i,title:'File update '+(i+1),body:'Your client has sent a supporting document for review.',deep_link:'/files'})),
  ].map((item,i)=>({...item,created_at:new Date(Date.now()-(i+1)*3600000).toISOString()}));
}
async function checkNotifications() {
  for (const width of [320,390,1440]) {
    const touch=width<900, alerts={items:testNotices()};
    const page=await browser.newPage({viewport:{width,height:844},hasTouch:touch});
    await setup(page,{role:'super_admin',consoles},alerts);
    await page.goto(base);
    await page.getByRole('heading',{name:'Recent field visits'}).waitFor();
    const bell = n=>page.getByRole('button',{name:n+' unread notifications',exact:true});
    const panel = page.getByRole('dialog',{name:'Notifications'});
    await bell(12).waitFor();
    await capture(page,'header-'+width);
    if(touch) await bell(12).tap();
    else await bell(12).click();
    await panel.waitFor();
    await noOverflow(page);
    const list = panel.getByRole('list');
    await list.waitFor();
    assert.equal(await list.getByRole('listitem').count(),12);
    assert(await panel.evaluate(node=>{
      const rect=node.getBoundingClientRect();
      const rows=[...node.querySelectorAll('li button')];
      return rect.left>=0 && rect.right<=innerWidth && rect.top>=0 && rect.bottom<=innerHeight &&
        rows.every((el,i)=>el.scrollHeight<=el.clientHeight && el.scrollWidth<=el.clientWidth &&
          (!i || el.getBoundingClientRect().top>=rows[i-1].getBoundingClientRect().bottom));
    }), 'No clipped, overlapping or off-screen alerts');
    await capture(page,'notifications-'+width);
    const clear=panel.getByRole('button',{name:'Mark all as read'});
    await list.getByRole('listitem').last().scrollIntoViewIfNeeded();
    assert(await clear.evaluate(el=>el.getBoundingClientRect().top>=0));
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    assert(await bell(12).evaluate(el=>el===document.activeElement));
    await bell(12).click();
    alerts.failRead=true;
    await panel.getByRole('button',{name:/Visit added/}).click();
    await panel.getByRole('alert').waitFor();
    assert.equal(page.url(),base+'/');
    assert.equal(alerts.items.length,12);
    alerts.failRead=false;
    await panel.getByRole('button',{name:/Account updated/}).click();
    await bell(11).waitFor();
    alerts.canonical={meeting:'https://untrusted.example.test/calendar'};
    await panel.getByRole('button',{name:/Visit added/}).click();
    await bell(10).waitFor();
    await panel.getByText(/link is unavailable/).waitFor();
    assert.equal(page.url(),base+'/');
    alerts.failClear=true;
    await clear.click();
    await panel.getByText(/Couldn’t mark all/).waitFor();
    assert.equal(alerts.items.length,10);
    alerts.failClear=false;
    alerts.reassigned=true;
    await panel.getByRole('button',{name:/New documents for Northline/}).click();
    await panel.getByText(/no longer available/).waitFor();
    await bell(9).waitFor();
    assert.equal(await panel.getByText(/New documents for Northline/).count(),0);
    assert.equal(page.url(),base+'/');
    alerts.reassigned=false;
    await clear.click();
    await panel.getByText(/all caught up/).waitFor();
    await bell(0).waitFor();
    assert.equal(alerts.items.length,0);
    assert.equal(await page.locator('.notificationWrap .navbadge').count(),0);
    await page.close();
  }
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const alerts={items:Array.from({length:107},(_,i)=>({...roomNotice,id:'notice'+i})),failList:true};
  await setup(page,{},alerts);
  await page.goto(base);
  await page.locator('.mobileNotificationButton').click();
  const panel = page.getByRole('dialog',{name:'Notifications'});
  await panel.getByText(/Couldn’t load/).waitFor();
  assert.equal(await panel.getByText(/all caught up/).count(),0);
  alerts.failList=false;
  await panel.getByRole('button',{name:'Retry'}).click();
  await page.getByRole('button',{name:'107 unread notifications'}).waitFor();
  assert.equal(await page.locator('.mobileNotificationButton .navbadge').innerText(),'99+');
  assert.equal(await panel.getByRole('listitem').count(),50);
  await panel.getByRole('button',{name:'Mark all as read'}).click();
  await panel.getByText(/all caught up/).waitFor();
  assert.equal(alerts.items.length,0);
  await page.close();
}
try{
  await checkNotifications();
  await checkConsoleMenu();
  for(const width of [360,390,430,768,1440]){
    visits=[fixture(id,'Juniper & Oak Market'),fixture('f2222222-2222-4222-8222-222222222222','Northline Workshop',true)];
    const page=await browser.newPage({viewport:{width,height:width===1440?1000:844},deviceScaleFactor:1});await setup(page);
    await page.goto(base);await page.getByRole('heading',{name:'Recent field visits'}).waitFor();await page.getByRole('heading',{name:'Juniper & Oak Market'}).waitFor();await noOverflow(page);await capture(page,`home-${width}`);
    await page.getByRole('button',{name:'Start UltraFlex application',exact:true}).click();await page.getByRole('heading',{name:'Who are you meeting?'}).waitFor();await noOverflow(page);await capture(page,`contact-${width}`);
    if(width<=430){await page.setViewportSize({width,height:480});await page.getByLabel('Mobile phone').focus();await noOverflow(page);await capture(page,'keyboard-'+width);await page.setViewportSize({width,height:844})}
    const dialog=page.getByRole('dialog');await dialog.getByLabel('Business name',{exact:true}).fill('Fixture Coffee House');await dialog.getByLabel('Contact’s real name').fill('Avery Reed');await dialog.getByLabel('Email',{exact:true}).fill('avery@example.com');await dialog.getByLabel('Mobile phone').fill('2025550147');await dialog.getByRole('checkbox').check();await dialog.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('heading',{name:'What would help them grow?'}).waitFor();await noOverflow(page);await capture(page,`amount-${width}`);
    await dialog.getByRole('button',{name:'Back',exact:true}).click();assert.equal(await dialog.getByLabel('Business name',{exact:true}).inputValue(),'Fixture Coffee House');await dialog.getByRole('button',{name:'Continue',exact:true}).click();
    if(width===390){failSave=true;await dialog.getByRole('button',{name:'Save & prepare handoff'}).click();await page.getByRole('alert').filter({hasText:'Connection interrupted'}).waitFor();await capture(page,'retry-390')}
    await dialog.getByRole('button',{name:'Save & prepare handoff'}).click();await page.getByRole('heading',{name:'Let them take it from here.'}).waitFor();await noOverflow(page);await dialog.getByLabel("SMS opt-in").waitFor();await capture(page,`handoff-${width}`);
    const sms=dialog.getByRole('button',{name:'Text application link'}),email=dialog.getByRole('button',{name:'Email application link'});
    assert(await sms.isDisabled() && await email.isDisabled());
    await dialog.getByLabel('SMS opt-in').check();assert(await email.isDisabled());await noOverflow(page);
    await dialog.locator('.bookConsent').evaluate(el=>el.scrollIntoView());await capture(page,'send-'+width);
    await sms.click();await dialog.locator('.bookChannel[data-tone=pending]').getByText(width===390?/Waiting for a connection/:/Accepted for delivery/).waitFor();
    if(width===390){
      assert.equal(await sms.count(),0);await noOverflow(page);await capture(page,'waiting-390');
      await dialog.getByRole('button',{name:'Refresh status'}).click();
      await dialog.getByText(/Text sent. Waiting for carrier/).waitFor();
      await capture(page,'sent-390');
    }
    await dialog.getByLabel('Email opt-in').check();await email.click();await dialog.locator('.bookChannel[data-tone=success]').getByText('Delivered',{exact:true}).waitFor();
    await dialog.locator('.bookChannel[data-tone=error]').getByText(/Delivery failed/).waitFor();
    await dialog.getByText('Share the link manually').waitFor();
    assert.equal(await sms.count()+await email.count(),0);
    await dialog.locator('.bookConsent').evaluate(el=>el.scrollIntoView());
    await noOverflow(page);await capture(page,'delivery-'+width);
    if(width===390){
      await page.evaluate(()=>document.documentElement.setAttribute("data-theme","obsidian"));
      await capture(page,'delivery-dark-390');
      await page.evaluate(()=>document.documentElement.removeAttribute("data-theme"));
    }
    assert.equal(writes.at(-1).program_key,'small_business_fast_working_capital');assert.equal('secure_room_pin' in writes.at(-1),false);
    if(width===390)assert.equal(writes.at(-1).request_id,writes.at(-2).request_id,'retry must retain request ID');
    const storage=await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}));assert(!storage.includes('avery@example')&&!storage.includes('Fixture Coffee'));
    await dialog.getByRole('button',{name:'Back to my day'}).click();
    if(width<=430){await page.getByRole('button',{name:'More',exact:true}).click();await page.getByRole('button',{name:'Obsidian appearance'}).click();await page.getByRole('button',{name:'More',exact:true}).click();await capture(page,`obsidian-${width}`);await noOverflow(page);await page.evaluate(()=>localStorage.clear())}
    await page.goto(base+'/files');await page.getByText('Existing Business File',{exact:true}).waitFor();await noOverflow(page);await capture(page,'files-'+width);
    await page.getByRole('button',{name:'Filters',exact:true}).click();await page.getByLabel('Bank status').waitFor();await noOverflow(page);
    await page.getByRole('button',{name:'Field applications'}).click();await page.locator('.bookFacts').first().waitFor();await noOverflow(page);await capture(page,'applications-'+width);
    await page.goto(base+'/phonebook');await page.getByText('Avery Reed',{exact:true}).waitFor();await noOverflow(page);await capture(page,'contacts-'+width);
    await page.getByText('Avery Reed',{exact:true}).click();await page.getByRole('heading',{name:'Applications',exact:true}).waitFor();await page.getByRole('heading',{name:'Juniper & Oak Market'}).waitFor();await noOverflow(page);await capture(page,'person-'+width);
    await page.getByText('New application',{exact:true}).click();await page.getByRole('heading',{name:'Who are you meeting?'}).waitFor();await page.waitForFunction(()=>document.querySelector('input[autocomplete="name"]')?.value==='Avery Reed');assert.equal(await page.getByLabel('Business name',{exact:true}).inputValue(),'Juniper & Oak Market');
    await page.goto(base+'/phonebook?add=1');await page.getByLabel('Full name').fill('Avery Reed');await page.getByLabel('Mobile phone').fill('2025550147');await page.getByLabel('Business name').fill('Juniper & Oak Market');await page.getByLabel('City').fill('Newark');await page.getByRole('checkbox').check();await noOverflow(page);await capture(page,'add-'+width);
    await page.getByRole('button',{name:'Save contact'}).click();await page.getByRole('heading',{name:'Avery Reed'}).waitFor();
    await page.close();
  }
  const page=await browser.newPage({viewport:{width:390,height:844}});await setup(page);await page.goto(base+'/?new=1');await page.getByRole('heading',{name:'Who are you meeting?'}).waitFor();let dialog=page.getByRole('dialog');await dialog.getByText('Need a full application?',{exact:true}).click();await dialog.getByRole('button',{name:'Use EZ Term full application'}).click();await dialog.getByLabel('Business name',{exact:true}).fill('Fixture Second Business');await dialog.getByLabel('Contact’s real name').fill('Jordan Lane');await dialog.getByLabel('Email',{exact:true}).fill('jordan@example.com');await dialog.getByLabel('Mobile phone').fill('2025550118');await dialog.getByRole('checkbox').check();await dialog.getByRole('button',{name:'Continue',exact:true}).click();await dialog.getByText('EZ Term Loan application',{exact:true}).waitFor();await capture(page,'ez-term-390');await dialog.getByRole('button',{name:'Save & prepare handoff'}).click();await page.getByRole('heading',{name:'Let them take it from here.'}).waitFor();assert.equal(writes.at(-1).program_key,'small_business_ez_term');await dialog.getByRole('button',{name:'Back to my day'}).click();
  await page.goto(base+'/files');await page.getByText('Existing Business File',{exact:true}).click();await page.locator('[data-existing-file]').waitFor();assert(page.url().endsWith('/applications/legacy-file'));await page.close();
  const alertPage=await browser.newPage({viewport:{width:390,height:844}});
  await setup(alertPage,{}, {items:[{...roomNotice,deep_link:'/files'}],canonical:{test:roomNotice.deep_link}});
  await alertPage.goto(base);await alertPage.getByRole('button',{name:'1 unread notification'}).click();
  await alertPage.getByRole('button',{name:/Document room text requested/}).click();
  const textRoom=alertPage.getByRole('button',{name:'Text secure room link'});
  await textRoom.waitFor();await noOverflow(alertPage);await capture(alertPage,'room-390');await textRoom.click();
  await alertPage.getByText('Text accepted for delivery.').waitFor();assert.equal(await textRoom.count(),0);
  await alertPage.close();
  const progressPage=await browser.newPage({viewport:{width:390,height:844}});await setup(progressPage);await progressPage.goto(base+'/applications/field/f2222222-2222-4222-8222-222222222222');await progressPage.getByRole('heading',{name:'Saved application progress'}).waitFor();await noOverflow(progressPage);await capture(progressPage,'progress-390');await progressPage.reload();await progressPage.getByRole('heading',{name:'Saved application progress'}).waitFor();await progressPage.close();
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  await writeFile(resolve(out,'results.json'),JSON.stringify({status:'passed',screenshots,widths:[360,390,430,768,1440],checks:['console menu grants, touch and keyboard','default product','explicit EZ Term','back retains input','same-key retry','existing file destination','no contact storage','no viewport overflow','light and Obsidian','no external requests'],note:'Actual source components; synthetic auth/API and local navigation adapter. Does not establish hosted Clerk or real provider operation.'},null,2));
  console.log(JSON.stringify({status:'passed',screenshots:screenshots.length,writes:writes.length}));
}finally{await browser.close();server.close()}
