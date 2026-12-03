"""Offline packaged-H5 installation regression. Never calls production APIs or installs an eSIM."""
import argparse
import base64
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

MOCK = r"""
localStorage.setItem('locale','zh-CN');
localStorage.setItem('user_token','offline-test-token');
localStorage.setItem('user_info',JSON.stringify({type:'object',data:{id:1,email:'review@example.test'}}));
window.__installScenario='different'; window.__requests=[];
const sim={iccid:'890000000000000001',id:1};
const order={id:1,user_id:1,package_id:'offline-1gb',package:'Offline 1 GB',data:'1 GB',validity:7,status:'completed',price:0,is_archived:0,sims:[sim]};
const pkg={id:'offline-1gb',package_id:'offline-1gb',data:'1 GB',day:7,amount:1024,is_unlimited:false};
const operator={id:1,title:'Offline Operator',image_url:'/static/logo.png',countries:[{title:'Offline region'}],coverages:[],packages:[]};
const android={model:'Samsung',version:null,
 installation_via_qr_code:{qr_code_url:'https://qr.example.test/android.png',qr_code_data:'LPA:1$android.example.test$ANDROID-MOCK',steps:{'1':'ANDROID SCAN'}},
 installation_manual:{smdp_address_and_activation_code:'LPA:1$android.example.test$ANDROID-MOCK',steps:{'1':'ANDROID MANUAL'}},
 network_setup:{apn_value:'android-apn',steps:{'1':'ANDROID NETWORK'}}};
const ios={model:null,version:null,
 installation_via_qr_code:{qr_code_url:'https://qr.example.test/ios.png',steps:{'1':'IOS SCAN'}},
 installation_manual:{smdp_address:'ios.example.test',activation_code:'IOS-MOCK',steps:{'1':'IOS MANUAL'}},
 network_setup:{steps:{'1':'IOS NETWORK'}},direct_apple_installation_url:'https://esimsetup.apple.com/mock'};
window.JoyeApi={request(raw){
 const request=JSON.parse(raw),path=request.path.split('?')[0]; window.__requests.push({path,method:request.method});
 let statusCode=200,payload={success:true,data:{}};
 if(path==='/airalo/users/1/orders') payload={success:true,data:{orders:[order]}};
 else if(path==='/operators/operator/offline-1gb') payload={success:true,data:operator};
 else if(path.endsWith('/usage')) payload={success:true,data:[{id:1,status:'NOT_ACTIVE',remaining:1024,package:pkg}]};
 else if(path.endsWith('/instructions')) {
   const data={android:[structuredClone(android),{...structuredClone(android),model:'Pixel',installation_via_qr_code:{qr_code_url:'https://qr.example.test/pixel.png',steps:{'1':'PIXEL SCAN'}}}],ios:[{...structuredClone(ios),version:'15.0',installation_via_qr_code:{qr_code_url:'https://qr.example.test/old-ios.png'}},structuredClone(ios)]};
   if(window.__installScenario==='no_android') delete data.android;
   if(window.__installScenario==='no_qr') delete data.android[0].installation_via_qr_code;
   if(window.__installScenario==='no_manual') delete data.android[0].installation_manual;
   if(window.__installScenario==='shared_qr') data.ios[1].installation_via_qr_code.qr_code_url=data.android[0].installation_via_qr_code.qr_code_url;
   if(window.__installScenario==='http_error'){statusCode=500;payload={message:'Offline installation failure'};}
   else if(window.__installScenario==='business_error') payload={success:false,data:{instructions:data}};
   else if(window.__installScenario==='network_error') return JSON.stringify({ok:false,message:'offline network error'});
   else payload={success:true,data:{data:{instructions:data}}};
 } else if(path.startsWith('/users/')) payload={success:true,data:{id:1,email:'review@example.test'}};
 return JSON.stringify({ok:true,statusCode,body:JSON.stringify(payload)});
}};
"""

# A 1-pixel synthetic image, not an eSIM QR code; used only for image-load events.
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9WQAAAAASUVORK5CYII=')

def run(url, output, chromium):
    output.mkdir(parents=True, exist_ok=True)
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chromium, headless=True)
        def new_install(scenario='different', width=393, height=852):
            context = browser.new_context(viewport={'width':width,'height':height}, device_scale_factor=1)
            def routing(route):
                if route.request.url.startswith(url): route.continue_()
                elif route.request.url.startswith('https://qr.example.test/'):
                    route.fulfill(status=200,body=PNG,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'})
                else: route.abort()
            context.route('**/*', routing)
            context.add_init_script(MOCK + '\nwindow.__installScenario=' + json.dumps(scenario) + ';')
            page = context.new_page()
            page.goto(url+'#/pages/myesim/myesim',wait_until='domcontentloaded')
            try:
                page.locator('.current-esim .btn-secondary').first.click(timeout=15000)
                page.locator('.install-option').click(timeout=10000)
                page.locator('.esim-install-panel').wait_for()
                page.wait_for_function("!document.querySelector('.install-loading')")
            except Exception:
                page.screenshot(path=str(output/'failure-opening.png'),full_page=True)
                print(page.locator('body').inner_text()[:1800])
                print(page.evaluate('window.__requests'))
                raise
            return context,page
        def qr_src(page):
            return page.locator('.install-qr-image img').get_attribute('src')
        for width,height in [(360,640),(393,852),(430,932)]:
            context,page=new_install(width=width,height=height)
            assert page.locator('[data-platform=android]').get_attribute('aria-pressed')=='true'
            assert qr_src(page)=='https://qr.example.test/android.png'
            assert 'ANDROID SCAN' in page.locator('.installation-steps').inner_text()
            geometry=page.locator('[data-platform=android]').evaluate('''el => {
              const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
              return {top:r.top,bottom:r.bottom,height:innerHeight,hit:!!hit?.closest('[data-platform=android]')};
            }''')
            assert geometry['top']>=0 and geometry['bottom']<=height and geometry['hit'],geometry
            page.screenshot(path=str(output/f'android-{width}x{height}.png'))
            results.append({'case':f'Android default and hit testing {width}x{height}','pass':True})
            context.close()
        context,page=new_install()
        page.locator('[data-method=manual]').click()
        text=page.locator('.install-manual-section').inner_text()
        assert 'LPA:1$android.example.test$ANDROID-MOCK' in text and 'IOS-MOCK' not in text
        assert 'ANDROID MANUAL' in page.locator('.installation-steps').inner_text()
        page.screenshot(path=str(output/'android-manual.png'))
        page.locator('[data-platform=ios]').click()
        assert 'IOS-MOCK' in page.locator('.install-manual-section').inner_text()
        assert 'ANDROID-MOCK' not in page.locator('.install-manual-section').inner_text()
        page.locator('[data-method=qr]').click()
        assert qr_src(page)=='https://qr.example.test/ios.png',qr_src(page)
        assert 'IOS NETWORK' in page.locator('.network-steps').inner_text()
        assert 'ANDROID NETWORK' not in page.locator('.network-steps').inner_text()
        page.screenshot(path=str(output/'ios-qr.png'))
        page.locator('[data-guide-index="0"]').click()
        assert qr_src(page)=='https://qr.example.test/old-ios.png'
        page.locator('[data-platform=android]').click()
        page.locator('[data-guide-index="1"]').click()
        assert qr_src(page)=='https://qr.example.test/pixel.png'
        requests=page.evaluate('window.__requests')
        assert all(r['method']=='GET' or r['path'].startswith('/analytics') for r in requests),requests
        results.append({'case':'distinct Android/iOS QR, combined manual, version/model and platform network isolation','pass':True})
        context.close()
        for scenario,selector in [('no_android','.install-empty'),('no_qr','.install-missing-qr'),('no_manual','.install-missing-manual')]:
            context,page=new_install(scenario)
            if scenario=='no_manual': page.locator('[data-method=manual]').click()
            page.locator(selector).wait_for()
            assert 'IOS-MOCK' not in page.locator('.esim-install-panel').inner_text()
            assert page.locator('.install-qr-image').count()==0
            if scenario=='no_android':
                page.locator('[data-platform=ios]').click()
                assert qr_src(page)=='https://qr.example.test/ios.png'
            results.append({'case':scenario+' without credentials from another platform','pass':True})
            context.close()
        for scenario in ['http_error','business_error','network_error']:
            context,page=new_install(scenario)
            page.locator('.install-error').wait_for()
            assert page.locator('.install-qr-image').count()==0
            assert 'LPA:' not in page.locator('.esim-install-panel').inner_text()
            page.evaluate("window.__installScenario='different'")
            page.locator('.install-retry').click()
            page.locator('.install-qr-image img').wait_for()
            assert qr_src(page)=='https://qr.example.test/android.png'
            results.append({'case':scenario+' shows error, no TEST QR, retry loads real selected mock','pass':True})
            context.close()
        context,page=new_install('shared_qr')
        page.wait_for_function("!document.querySelector('.install-share')?.disabled")
        page.locator('[data-platform=ios]').click()
        page.wait_for_function("!document.querySelector('.install-share')?.disabled")
        assert qr_src(page)=='https://qr.example.test/android.png'
        assert 'IOS SCAN' in page.locator('.installation-steps').inner_text()
        results.append({'case':'identical QR URLs still reload image and retain selected platform instructions','pass':True})
        context.close(); browser.close()
    (output/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(results,ensure_ascii=False,indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--url',default='http://127.0.0.1:8766/')
    parser.add_argument('--output',default='release-output/installation-regression')
    parser.add_argument('--chromium',required=True)
    args=parser.parse_args()
    run(args.url,Path(args.output),args.chromium)
