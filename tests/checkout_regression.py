"""Offline browser regression for packaged H5 checkout (no real APIs or payments).
Run: python3 tests/checkout_regression.py --url http://127.0.0.1:8765/
Requires Python playwright and a local Chromium executable.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

MOCK = r"""
localStorage.setItem('locale', 'zh-CN');
localStorage.setItem('user_token', 'offline-test-token');
localStorage.setItem('user_info', JSON.stringify({type:'object',data:{id:1,email:'mock@example.test'}}));
localStorage.setItem('user_order_status_1', JSON.stringify({type:'boolean',data:true}));
window.__scenario = 'failed';
window.__requests = [];
window.__sheetCalls = [];
const pkg = {id:101,package_id:'offline-1gb',type:'sim',title:'Test 1GB',data:'1 GB',day:7,price:4,discount_rate:0};
const country = {id:1,title:'测试地区',slug:'offline-test',image_url:'/static/logo.png',price:4};
const operator = {id:1,title:'Offline Test',plan_type:'data',image_url:'/static/logo.png',countries:[country],coverages:[],packages:[pkg]};
window.JoyeApi = {request(raw) {
  const request = JSON.parse(raw);
  window.__requests.push({path:request.path,method:request.method});
  let statusCode = 200, payload = {success:true,data:{}};
  if (request.path.includes('/cities/type/')) payload = {success:true,data:[country]};
  else if (request.path.includes('/operators/query/')) payload = {success:true,data:{data:[operator]}};
  else if (request.path.includes('/discount')) payload = {success:true,data:{discount:0.95}};
  else if (request.path.includes('/has-orders')) payload = {success:true,data:{hasOrders:true}};
  else if (request.path === '/airalo/orders') {
    if (window.__scenario === 'api_error') {statusCode=500;payload={message:'模拟后台订单错误'};}
    else if (window.__scenario === 'network_error') return JSON.stringify({ok:false,message:'TLS mock failure'});
    else if (window.__scenario === 'timeout') return JSON.stringify({ok:false,message:'mock timeout'});
    else payload={success:true,data:{id:88,price:4}};
  } else if (request.path === '/payment/payments') {
    payload={success:true,data:{paymentIntent:'pi_mock_secret_notreal',publishKey:'pk_test_notreal'}};
    if (window.__scenario === 'missing_key') delete payload.data.publishKey;
    if (window.__scenario === 'bare_response') payload=payload.data;
  } else if (request.path === '/payment/payments/verify-merged') {
    payload={success:true,data:{id:88,price:4,discounted_price:4,sims:[],status:'completed'}};
  }
  return JSON.stringify({ok:true,statusCode,body:JSON.stringify(payload)});
}};
window.JoyePayment = {presentPaymentSheet(raw) {
  const config=JSON.parse(raw);
  window.__sheetCalls.push(config.requestId);
  if (window.__scenario === 'bridge_rejected') return JSON.stringify({accepted:false,message:'模拟原生拒绝呈现'});
  setTimeout(()=>window.JoyeSIMNative.onNativeEvent(JSON.stringify({
    type:'stripe_payment',requestId:config.requestId,
    status:window.__scenario==='canceled'?'canceled':window.__scenario==='completed'?'completed':'failed',
    message:'模拟 Stripe 打开失败 pi_mock_secret_notreal pk_test_notreal mock@example.test'
  })),100);
  return JSON.stringify({accepted:true});
}};
"""


def run(url, output, chromium='/usr/bin/chromium'):
    output.mkdir(parents=True, exist_ok=True)
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chromium, headless=True, args=['--no-sandbox'])
        def new_checkout(width=393, height=852):
            context = browser.new_context(viewport={'width':width,'height':height}, device_scale_factor=2)
            # Deny every external request, including analytics and production APIs.
            context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
            context.add_init_script(MOCK)
            page = context.new_page()
            page.goto(url, wait_until='domcontentloaded')
            page.locator('.package-item').first.click(timeout=15000)
            page.locator('.package-detail-mask .package-card').first.click(timeout=10000)
            page.locator('.package-detail-mask .footer-btn').click()
            page.locator('.checkout-footer .complete-btn').wait_for(timeout=10000)
            assert page.locator('.package-detail-mask .modal-footer-fixed').count()==0, 'Old footer still covers checkout'
            assert page.locator('.checkout-diagnostic-status').count()==0
            assert 'CHECKOUT-20261203' not in page.locator('body').inner_text()
            return context,page
        def select_card(page):
            page.locator('.payment-method-card').click()
            page.locator('.payment-modal-mask .payment-option').first.click()
        def confirm_device(page):
            page.locator('.checkout-content').evaluate('(el)=>el.scrollTop=el.scrollHeight')
            page.locator('.checkbox-container').click()
        def error_text(page, code):
            page.locator('.checkout-error-dialog').wait_for(timeout=10000)
            text=page.locator('.checkout-error-message').inner_text()
            expected = {
                'PAYMENT_NOT_SELECTED':'付款方式', 'DEVICE_NOT_CONFIRMED':'设备兼容',
                'BRIDGE_UNAVAILABLE':'暂时无法打开付款界面', 'HTTP_500':'服务器内部错误',
                'NETWORK_ERROR':'网络错误', 'REQUEST_TIMEOUT':'超时',
                'STRIPE_KEY_MISSING':'暂时无法打开付款界面',
                'NATIVE_PRESENT_REJECTED':'支付失败', 'PAYMENT_SHEET_FAILED':'支付失败',
                'PAYMENT_CANCELED':'取消'
            }[code]
            assert expected in text, text
            for technical in ['CHECKOUT-20261203', '错误码', '原生 Stripe 桥接', '阶段：', '流程：', code]:
                assert technical not in text, text
            return text
        # Layout and hit-testing across representative phone viewports.
        for width,height in [(360,640),(393,852),(430,932)]:
            context,page = new_checkout(width,height)
            select_card(page)
            page.locator('.checkout-content').evaluate('(el)=>el.scrollTop=el.scrollHeight')
            geometry=page.evaluate('''() => {
              const rect=s=>document.querySelector(s).getBoundingClientRect();
              const footer=rect('.checkout-footer'), content=rect('.checkout-content');
              const confirm=rect('.compatibility-section'), button=rect('.complete-btn');
              const nav=rect('.uni-tabbar');
              const hit=document.elementFromPoint(button.x+button.width/2,button.y+button.height/2);
              return {footerTop:footer.top,footerBottom:footer.bottom,contentBottom:content.bottom,
                confirmBottom:confirm.bottom,navTop:nav.top,buttonBottom:button.bottom,buttonHit:!!hit?.closest('.complete-btn')};
            }''')
            assert geometry['confirmBottom'] <= geometry['contentBottom']+1, geometry
            assert geometry['contentBottom'] <= geometry['footerTop']+1, geometry
            assert geometry['footerBottom'] <= geometry['navTop']+1, geometry
            assert geometry['buttonBottom'] <= geometry['navTop']+1, geometry
            assert geometry['buttonHit'],geometry
            page.screenshot(path=str(output/f'layout-{width}x{height}.png'))
            results.append({'case':f'layout {width}x{height}','pass':True,'geometry':geometry})
            context.close()
        context,page = new_checkout()
        page.locator('.learn-more').click()
        page.locator('.device-modal-mask').wait_for()
        modal = page.locator('.device-modal-mask')
        assert '2026-12-03' in modal.locator('.devices-title').first.inner_text()
        text = modal.inner_text()
        for expected in ['iPhone 18 Pro', 'Galaxy S26', 'Pixel 11', 'EID', '中国大陆', '仅欧洲']:
            assert expected in text, expected
        assert '2025 年 7 月' not in text
        device_count = modal.locator('.device-item').count()
        assert device_count > 300, device_count
        assert modal.locator('.source-link').count() >= 4
        assert not any('compatible-devices' in r['path'] for r in page.evaluate('window.__requests'))
        page.screenshot(path=str(output/'compatibility-top.png'))
        modal.locator('.modal-content').evaluate('(el)=>el.scrollTop=el.scrollHeight')
        page.screenshot(path=str(output/'compatibility-bottom.png'))
        assert modal.locator('.accept-btn').is_visible()
        modal.locator('.accept-btn').click()
        assert not page.locator('.device-modal-mask').count()
        results.append({'case':'bundled compatibility snapshot with regional notes, sources and no API dependency','pass':True,'deviceCount':device_count})
        context.close()
        for case,code in [
            ('no_selection','PAYMENT_NOT_SELECTED'),('no_confirm','DEVICE_NOT_CONFIRMED'),
            ('no_bridge','BRIDGE_UNAVAILABLE'),('api_error','HTTP_500'),
            ('network_error','NETWORK_ERROR'),('timeout','REQUEST_TIMEOUT'),
            ('missing_key','STRIPE_KEY_MISSING'),('bridge_rejected','NATIVE_PRESENT_REJECTED'),
            ('failed','PAYMENT_SHEET_FAILED'),('canceled','PAYMENT_CANCELED'),
            ('bare_response','PAYMENT_SHEET_FAILED')
        ]:
            context,page = new_checkout()
            page.evaluate('(value)=>window.__scenario=value',case)
            if case!='no_selection': select_card(page)
            if case not in ('no_selection','no_confirm'): confirm_device(page)
            if case=='no_bridge': page.evaluate('delete window.JoyePayment')
            page.locator('.complete-btn').click()
            text=error_text(page,code)
            if case in ('failed','bare_response'):
                assert 'pi_mock_secret_notreal' not in text and 'pk_test_notreal' not in text and 'mock@example.test' not in text
            requests=page.evaluate('window.__requests')
            if case in ('no_selection','no_confirm','no_bridge'):
                assert not any(r['path']=='/airalo/orders' for r in requests),requests
            assert not any('verify-merged' in r['path'] for r in requests),requests
            if case=='timeout':
                assert '请先检查订单' in page.locator('.complete-btn').inner_text()
                page.locator('.checkout-error-close').click()
                page.locator('.complete-btn').click(force=True)
                assert len(page.evaluate('window.__requests')) == len(requests), 'Timed-out order was retried'
            if case=='failed': page.screenshot(path=str(output/'payment-error.png'))
            results.append({'case':case,'pass':True,'errorCode':code})
            context.close()
        context,page=new_checkout()
        page.evaluate("window.__scenario='completed'")
        select_card(page); confirm_device(page); page.locator('.complete-btn').click()
        page.wait_for_function("window.__requests.some(r=>r.path.includes('verify-merged'))")
        page.wait_for_timeout(250)
        assert len(page.evaluate('window.__sheetCalls'))==1
        assert not page.locator('.checkout-error-dialog').count(),page.locator('body').inner_text()
        results.append({'case':'mock Stripe completed then server verification','pass':True})
        context.close()
        browser.close()
    (output/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(results,ensure_ascii=False,indent=2))

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--url',default='http://127.0.0.1:8765/')
    args.add_argument('--output',default='/tmp/joyesim-checkout-tests')
    args.add_argument('--chromium',default='/usr/bin/chromium',help='Path to Chromium, Chrome or Edge executable')
    opts=args.parse_args()
    run(opts.url,Path(opts.output),opts.chromium)
