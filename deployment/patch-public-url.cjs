const { copyFileSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const js = '/app/frontend/js';
copyFileSync(path.join(__dirname, 'public-url.mjs'), path.join(js, 'public-url.js'));

function edit(file, replacements, imports = '') {
  let source = readFileSync(file, 'utf8');
  for (const [old, replacement] of replacements) {
    if (!source.includes(old)) {
      throw new Error(`Unexpected ScreenTinker release: ${file} has no ${old}`);
    }
    source = source.replaceAll(old, () => replacement);
  }
  writeFileSync(file, imports + source);
}

function frontend(file, imports, replacements) {
  const absoluteFile = path.join(js, file);
  const modulePath = path.relative(path.dirname(absoluteFile), path.join(js, 'public-url.js'));
  const specifier = modulePath.startsWith('.') ? modulePath : './' + modulePath;
  edit(absoluteFile, replacements, `import { ${imports} } from '${specifier}';\n`);
}

const serverUrlDeclaration = ['`${window.location.protocol}//${window.location.host}`', 'publicBase'];
frontend('views/dashboard.js', 'publicBase', [
  serverUrlDeclaration,
  ['suggestedUrl: window.location.origin,', 'suggestedUrl: publicBase,'],
  ['group: groupName }), window.location.origin)', 'group: groupName }), publicBase)'],
]);
frontend('views/settings.js', 'publicBase, publicUrl', [
  ['const serverUrl = ' + serverUrlDeclaration[0], 'const serverUrl = publicBase'],
  ["window.location.origin + '/agency'", "publicUrl('/agency')"],
]);
frontend('views/onboarding.js', 'publicBase', [['${window.location.origin}</code>', '${publicBase}</code>']]);
frontend('views/device-detail.js', 'publicBase, publicUrl', [
  ['`${window.location.origin}/player?k=${encodeURIComponent(device.enrol_key)}`', 'publicUrl(`/player?k=${encodeURIComponent(device.enrol_key)}`)'],
  ['const suggested = window.location.origin;', 'const suggested = publicBase;'],
]);
frontend('views/servers.js', 'publicBase', [
  ['selfUrl: window.location.origin,', 'selfUrl: publicBase,'],
  ['esc(window.location.origin)', 'esc(publicBase)'],
]);
for (const [file, value] of [
  ['views/slides.js', 'l.path'],
  ['views/qr-codes.js', 'l.path'],
  ['views/requests.js', 'f.path'],
  ['views/simple-home.js', 'f.path'],
  ['request-page.js', 'out.status_path'],
  ['views/queue.js', 'p'],
]) {
  frontend(file, 'publicUrl', [['`${location.origin}${' + value + '}`', `publicUrl(${value})`]]);
}
frontend('views/mixer.js', 'publicUrl', [
  ['window.location.origin + r.invite_url', 'publicUrl(r.invite_url)'],
  ['window.location.origin + p.url', 'publicUrl(p.url)'],
  ['`${window.location.origin}/gfx/${encodeURIComponent(kind)}?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}&accent=${encodeURIComponent(accent)}`',
    'publicUrl(`/gfx/${encodeURIComponent(kind)}?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}&accent=${encodeURIComponent(accent)}`)'],
  // The scene stores a server-relative path so it can be played from any device.
  ["uri.replace(window.location.origin, '')", "uri.replace(publicUrl('/gfx/'), '/gfx/')"],
]);
frontend('components/org-move.js', 'publicUrl', [['window.location.origin + url', 'publicUrl(url)']]);
frontend('utils.js', 'publicUrl', [['window.location.origin + path', 'publicUrl(path)']]);
frontend('share-page.js', 'publicBase', [[
  "$('shareApp').hidden = !(isAndroid() && screenWhy);",
  "$('shareApp').hidden = publicBase !== location.origin || !(isAndroid() && screenWhy);",
]]);
frontend('lib/screen-share-client.js', 'publicUrl', [[
  "  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';\n  return `${proto}//${location.host}${path || '/api/screen-share/ws'}`;",
  "  return publicUrl(path || '/api/screen-share/ws').replace(/^http/, 'ws');",
]]);

// The QR endpoints previously discarded the pathname of APP_URL.
for (const route of ['queues', 'qr-links']) {
  edit('/app/server/routes/' + route + '.js', [[
    'return ok(asked) || ok(process.env.APP_URL)',
    "return (process.env.APP_URL && require('../lib/public-origin').publicOrigin(req)) || ok(asked)",
  ]]);
}

const requestOrigin = "`${req.protocol}://${req.get('host')}`";
const configuredBase = "require('../lib/public-origin').publicOrigin(req)";
edit('/app/server/routes/devices.js', [
  ['enrolKey.playerUrl(' + requestOrigin, 'enrolKey.playerUrl(' + configuredBase],
  ['function viewState(req, device) {\n  const origin = ' + requestOrigin,
    'function viewState(req, device) {\n  const origin = ' + configuredBase],
]);

// Template asset URLs and their CSP source must agree on the public path.
// Keep the source restricted to the package hash and valid URL path segments.
edit('/app/server/routes/templates.js', [[requestOrigin, configuredBase]]);
edit('/app/server/routes/widgets.js', [[
  "require('../lib/templates/widget').renderTemplateWidget(widget, {\n      origin: " + requestOrigin,
  "require('../lib/templates/widget').renderTemplateWidget(widget, {\n      origin: " + configuredBase,
]]);
edit('/app/server/lib/templates/render.js', [[
  String.raw`(?::\d{1,5})?\/api\/templates\/asset\/`,
  String.raw`(?::\d{1,5})?(?:\/[A-Za-z0-9_-]+)*\/api\/templates\/asset\/`,
]]);
