// @ts-check
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="types/lib.dom.d.ts"/>

// @ts-expect-error -- This is defined by esbuild
const apiFrameSrc = __API_SERVER_URL;
// @ts-expect-error -- This is defined by esbuild
const MAGICAL_CSP_BUILD_ENV = __BUILD_ENV;

const styleSrcNonce = String(crypto.getRandomValues(new Uint32Array(1))[0]);
// eslint-disable-next-line dot-notation
window['_N'] = styleSrcNonce;

const cspTrustedScriptSources = [
  // For React DevTools:
  ...(MAGICAL_CSP_BUILD_ENV === 'dev' ? ['http://localhost:8097/'] : []),
].join(' ');

const cspTrustedStyleSources = [].join(' ');

const cspTrustedFrameSources = [
  'https://www.youtube.com',
  'https://youtu.be',
  'https://www.getmagical.com',
].join(' ');

const cspTrustedConnectSources = [
  'https://www.getmagical.com',
  'https://o1092989.ingest.sentry.io',
  'https://*.zendesk.com/api/v2/macros',
  ...(MAGICAL_CSP_BUILD_ENV === 'dev' ? ['ws://localhost:8097/'] : []), // React DevTools
].join(' ');

/**
 * Options page Content-Security-Policy.
 * Allow all images to be loaded by not specifying a default-src or img-src.
 * 'unsafe-inline' is used for style-src since TinyMCE uses inline styles for formatting/colors:
 * https://www.tiny.cloud/docs/tinymce/5/security/#configuringcontentsecuritypolicycspfortinymce
 */
const CSP_POLICY = `
script-src 'self' ${cspTrustedScriptSources}; 
style-src 'self' 'unsafe-inline' ${cspTrustedStyleSources};
frame-src data: ${cspTrustedFrameSources} ${apiFrameSrc}; 
connect-src ${cspTrustedConnectSources}; 
`;

// eslint-disable-next-line no-unsanitized/method -- no untrusted content
document.write(`<meta http-equiv="Content-Security-Policy" content="${CSP_POLICY}">`);
