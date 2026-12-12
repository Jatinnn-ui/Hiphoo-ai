import json
import os
from pathlib import Path
from time import perf_counter

import pytest
from playwright.sync_api import sync_playwright

BASE = os.getenv('HIPHOO_TEST_ORIGIN', 'http://localhost:4713')


@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as playwright:
        instance = playwright.chromium.launch(channel='chrome')
        yield instance
        instance.close()


@pytest.fixture
def page(browser):
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    page = context.new_page()
    yield page
    context.close()


def mock_api(page, code='print(123)', fail=False):
    writes = []
    def respond(route):
        if fail:
            route.fulfill(status=503, json={'detail': 'API unavailable'})
            return
        if route.request.method == 'PUT':
            writes.append(route.request.post_data_json)
        url = route.request.url
        data = {'code': code} if '/drafts/' in url else {'attempt_id': 'test'} if '/attempts' in url else []
        route.fulfill(json=data)
    page.route('**/api/v1/**', respond)
    return writes


def ready(page):
    page.locator('.monaco-editor .view-lines').first.wait_for(timeout=30000)
    page.wait_for_function('window.monaco?.editor.getEditors().length === 1')


def model_value(page):
    return page.evaluate('window.monaco.editor.getModels()[0].getValue()')


def type_text(page, text):
    page.locator('.monaco-editor .view-lines').first.click()
    page.keyboard.press('Control+End')
    page.keyboard.type(text)


def test_self_hosted_workers_and_language_services(page):
    requests, external, errors = [], [], []
    mock_api(page, code=None)
    page.on('request', lambda r: requests.append(r.url))
    page.on('pageerror', lambda e: errors.append(str(e)))
    # A fresh browser context with external requests blocked proves CDN independence.
    def same_origin(route):
        if not route.request.url.startswith(BASE + '/'):
            external.append(route.request.url)
            route.abort()
        else:
            route.fallback()
    page.route('**/*', same_origin)
    start = perf_counter()
    page.goto(BASE + '/ide.html', wait_until='domcontentloaded')
    ready(page)
    editor_ready = (perf_counter() - start) * 1000
    page.evaluate('''() => {
      window.lastKeyLatency = null;
      let keyTime = 0;
      document.addEventListener('keydown', () => { keyTime = performance.now(); }, true);
      window.monaco.editor.getEditors()[0].onDidChangeModelContent(() => {
        if (keyTime) window.lastKeyLatency = performance.now() - keyTime;
      });
    }''')
    type_text(page, '# typing')
    page.wait_for_function('window.lastKeyLatency !== null')
    latency = page.evaluate('window.lastKeyLatency')
    switches = []
    for language in ('javascript', 'java', 'c', 'cpp', 'python'):
        before = perf_counter()
        page.locator('#language').select_option(language, force=True)
        expected = language
        page.wait_for_function('(id) => window.monaco.editor.getModels()[0].getLanguageId() === id', arg=expected)
        switches.append({'language': language, 'ms': (perf_counter() - before) * 1000})
        assert page.locator('.monaco-editor .view-lines span[class*=mtk]').count() > 0
    page.locator('#language').select_option('javascript', force=True)
    page.wait_for_function("window.monaco.editor.getModels()[0].getLanguageId() === 'javascript'")
    page.evaluate('''() => {
      const editor = window.monaco.editor.getEditors()[0];
      editor.setValue('Math.');
      editor.setPosition({lineNumber: 1, column: 6});
      editor.focus();
      editor.trigger('regression', 'editor.action.triggerSuggest', {});
    }''')
    page.locator('.suggest-widget.visible').wait_for(timeout=15000)
    page.locator('.suggest-widget .monaco-list-row').first.wait_for(timeout=15000)
    assert any('worker' in url.lower() and '/assets/monaco-' in url for url in requests)
    assert not external
    assert not errors
    Path('output/staging').mkdir(parents=True, exist_ok=True)
    Path('output/staging/editor-interactions.json').write_text(json.dumps({
        'editorReadyMs': editor_ready, 'keyToModelMs': latency, 'switches': switches,
        'workers': [u for u in requests if 'worker' in u.lower()],
    }, indent=2))


def test_remote_draft_does_not_write_until_edited(page):
    writes = mock_api(page)
    page.goto(BASE + '/ide.html')
    ready(page)
    page.wait_for_timeout(1000)
    assert writes == []
    type_text(page, '# changed')
    page.wait_for_timeout(1200)
    assert writes[-1]['code'].endswith('# changed')


def test_late_remote_draft_preserves_typing(page):
    writes = mock_api(page)
    held = []
    page.route('**/api/v1/drafts/python', lambda route: held.append(route) if route.request.method == 'GET' else route.fallback())
    page.goto(BASE + '/ide.html', wait_until='domcontentloaded')
    ready(page)
    type_text(page, '# typed before GET')
    assert held
    held[0].fulfill(json={'code': 'print("remote")'})
    page.wait_for_timeout(1200)
    assert model_value(page).endswith('# typed before GET')
    assert writes[-1]['code'].endswith('# typed before GET')


@pytest.mark.parametrize('width', [360, 768, 1440])
@pytest.mark.parametrize('theme', ['light', 'dark'])
def test_ide_panels_theme_and_empty_draft(page, width, theme):
    mock_api(page, code=None)
    page.set_viewport_size({'width': width, 'height': 900})
    page.add_init_script(f"localStorage.setItem('hiphoo-theme', '{theme}')")
    page.goto(BASE + '/ide.html')
    ready(page)
    assert model_value(page)
    assert page.locator('html').get_attribute('data-theme') == theme
    assert page.evaluate('document.body.scrollWidth <= innerWidth')
    if width == 360:
        for name in ('Lesson', 'Hippo', 'Code'):
            page.locator('.wb-mobile-tabs').get_by_role('button', name=name, exact=True).click()
        assert page.locator('.monaco-editor').is_visible()


def test_api_error_and_offline_preserve_local_code(page):
    mock_api(page, fail=True)
    page.goto(BASE + '/ide.html')
    ready(page)
    assert page.locator('.wb-save-status').inner_text() == 'Saved locally'
    page.context.set_offline(True)
    type_text(page, '# offline')
    page.wait_for_timeout(1000)
    assert page.evaluate("localStorage.getItem('hiphoo-draft-python')").endswith('# offline')
    assert page.locator('.wb-save-status').inner_text() == 'Saved locally'


def test_login_validation_and_private_metadata(page):
    page.goto(BASE + '/login.html')
    assert page.locator('meta[name=robots]').get_attribute('content') == 'noindex, nofollow'
    page.locator('input[type=email]').fill('invalid')
    page.get_by_role('button', name='Log in', exact=True).click()
    assert not page.locator('input[type=email]').evaluate('e=>e.validity.valid')
    page.get_by_role('button', name='Show password').click()
    assert page.locator('input[autocomplete=current-password]').get_attribute('type') == 'text'


def test_rapid_typing_and_reset_preserve_editor_content(page):
    page.set_viewport_size({"width": 1440, "height": 900})
    mock_api(page, code=None)
    page.goto(BASE + '/ide.html')
    ready(page)
    initial = model_value(page)
    for index in range(3):
        marker = f'# rapid_{index}_abcdefghijklmnopqrstuvwxyz'
        type_text(page, marker)
        assert model_value(page).endswith(marker)
    page.get_by_role('button', name='Reset', exact=True).click()
    page.wait_for_function('(value)=>monaco.editor.getModels()[0].getValue()===value', arg=initial)
    page.locator('#language').select_option('javascript', force=True)
    page.wait_for_function("monaco.editor.getModels()[0].getLanguageId() === 'javascript'")
    assert 'function total' in model_value(page)
import subprocess


def test_optional_vitals_payload_omits_identity_and_credentials(page, tmp_path):
    bundle = tmp_path / 'vitals.js'
    script = '''import {build} from 'esbuild'; await build({entryPoints:['src/vitals.ts'],bundle:true,format:'iife',outfile:process.argv[1],define:{'import.meta.env.VITE_VITALS_PATH':JSON.stringify('/__test/vitals')}})'''
    subprocess.run(['node', '--input-type=module', '-e', script, str(bundle)], check=True)
    reports = []
    def collector(route):
        reports.append({'body': route.request.post_data_json, 'headers': route.request.all_headers()})
        route.fulfill(status=204)
    page.route('**/__test/vitals', collector)
    page.context.add_cookies([{'name': 'identity-test', 'value': 'private', 'url': BASE}])
    page.goto(BASE + '/login.html?private-query=must-not-leak')
    page.add_script_tag(path=str(bundle))
    page.wait_for_timeout(700)
    assert reports
    for report in reports:
        assert set(report['body']) == {'name', 'value', 'rating', 'route', 'device'}
        assert report['body']['route'] == 'login'
        assert 'cookie' not in report['headers']
        assert 'referer' not in report['headers']
