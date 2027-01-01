// Digital Asset Links: tells Android that the VA Bootcamp app (package com.thevirtualcircle.vabootcamp) belongs to
// this site, so the app opens the site full screen with no browser bar.
// UPLOAD_KEY is the fingerprint of the key the APK is signed with (public, safe to publish).
// When the app goes on Google Play, Play signs it with its own key: add that fingerprint (Play Console →
// Setup → App signing → SHA-256) to the Worker variable APP_SHA256, comma-separated, without a code change.
export const PACKAGE = 'com.thevirtualcircle.vabootcamp';
export const UPLOAD_KEY = 'F1:C6:59:59:01:8E:DC:96:A2:44:CE:C9:B2:CD:48:BB:82:BD:B3:A7:F9:2C:FF:DE:2C:66:9F:BA:C9:3A:1A:63';
// An earlier key: a copy of the app signed with it keeps opening full screen.
export const EARLIER_KEY = 'D7:CA:73:56:6B:12:95:4D:06:99:CF:45:C1:C7:38:70:B9:53:B9:88:20:CB:F1:74:C8:FA:56:21:5A:37:43:0B';
// The owner's own app, VC Monitor (apps/android, the "owner" build; it opens /monitor.html), and the key it is signed with.
export const MONITOR = 'com.thevirtualcircle.monitor';
export const MONITOR_KEY = '0D:90:C9:73:19:9C:53:58:B7:4C:25:5B:93:B0:9C:CA:92:DA:D9:26:2C:FD:CD:17:DB:0E:CD:54:62:5B:FD:3F';

export function fingerprints(env) {
    const extra = String((env && env.APP_SHA256) || '').split(',').map((s) => s.trim().toUpperCase())
        .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
    return [...new Set([UPLOAD_KEY, ...extra])];
}

export async function onRequestGet({ env }) {
    const app = (name, keys) => ({
        relation: ['delegate_permission/common.handle_all_urls'],
        target: { namespace: 'android_app', package_name: name, sha256_cert_fingerprints: keys },
    });
    const body = [app(PACKAGE, [...fingerprints(env), EARLIER_KEY]), app(MONITOR, [MONITOR_KEY])];
    return new Response(JSON.stringify(body), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' },
    });
}
