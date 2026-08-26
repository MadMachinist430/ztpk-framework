// ==UserScript==
// @name         Z-TPK Truth Ossifier 4.0
// @namespace    ztpk
// @version      4.0
// @description  Detects post alterations and reports to local Z-TPK server
// @match        https://twitter.com/*
// @match        https://x.com/*
// @match        https://www.facebook.com/*
// @match        https://www.reddit.com/*
// @grant        GM_xmlhttpRequest
// @connect      localhost
// ==/UserScript==

(function() {
    'use strict';
    const ZTPK_SERVER = "http://localhost:3000/api/integrity/report";
    const THRESHOLD = 0.90;
    const originals = new Map();

    function wordDiff(o, a) {
        const orig = o.split(/\s+/).filter(w => w.length > 0);
        const alt = a.split(/\s+/).filter(w => w.length > 0);
        let changes = 0, oi = 0, ai = 0;
        while (oi < orig.length || ai < alt.length) {
            if (oi >= orig.length) { changes++; ai++; }
            else if (ai >= alt.length) { changes++; oi++; }
            else if (orig[oi].toLowerCase() === alt[ai].toLowerCase()) { oi++; ai++; }
            else { changes++; oi++; ai++; }
        }
        return 1 - (changes / Math.max(orig.length, alt.length, 1));
    }

    function isAltered(orig, curr) {
        return orig !== curr && wordDiff(orig, curr) < THRESHOLD;
    }

    function report(id, orig, curr, platform, url, user) {
        fetch(ZTPK_SERVER, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ postId: id, original: orig, altered: curr, platform: platform, url: url, user: user || 'unknown' })
        }).catch(() => {});
    }

    function mark(el) {
        el.style.border = "3px solid #ff0000";
        el.style.backgroundColor = "#1a0000";
        el.style.position = "relative";
        const badge = document.createElement('div');
        badge.textContent = "⚠️ ALTERED";
        badge.style.cssText = "position:absolute;top:0;right:0;background:#ff0000;color:#000;padding:2px 8px;font-size:11px;font-weight:bold;z-index:9999;";
        el.appendChild(badge);
    }

    function scan() {
        const host = window.location.hostname;
        if (host.includes('twitter.com') || host.includes('x.com')) {
            document.querySelectorAll('div[data-testid="tweetText"]').forEach(tweet => {
                const container = tweet.closest('[data-testid="tweet"]');
                if (!container) return;
                const id = container.querySelector('a[href*="/status/"]')?.href?.split('/status/')[1]?.split('?')[0] || 'tw-' + Math.random().toString(36).substr(2,9);
                const text = tweet.textContent.trim();
                const user = container.querySelector('[data-testid="User-Name"]')?.textContent?.split('\u00b7')[0]?.trim() || 'unknown';
                if (!originals.has(id)) originals.set(id, text);
                else if (!container.dataset.ztpkFlagged && isAltered(originals.get(id), text)) {
                    container.dataset.ztpkFlagged = "1";
                    mark(tweet);
                    report(id, originals.get(id), text, 'twitter', location.href, user);
                }
            });
        }
        if (host.includes('facebook.com')) {
            document.querySelectorAll('div[data-ad-preview="message"]').forEach(post => {
                const id = post.id || 'fb-' + Math.random().toString(36).substr(2,9);
                const text = post.textContent.trim();
                if (!originals.has(id)) originals.set(id, text);
                else if (!post.dataset.ztpkFlagged && isAltered(originals.get(id), text)) {
                    post.dataset.ztpkFlagged = "1";
                    mark(post);
                    report(id, originals.get(id), text, 'facebook', location.href, 'unknown');
                }
            });
        }
        if (host.includes('reddit.com')) {
            document.querySelectorAll('div[data-test-id="post-content"]').forEach(post => {
                const id = post.closest('[data-testid="post-container"]')?.dataset?.testid || 'rd-' + Math.random().toString(36).substr(2,9);
                const text = post.textContent.trim();
                if (!originals.has(id)) originals.set(id, text);
                else if (!post.dataset.ztpkFlagged && isAltered(originals.get(id), text)) {
                    post.dataset.ztpkFlagged = "1";
                    mark(post);
                    report(id, originals.get(id), text, 'reddit', location.href, 'unknown');
                }
            });
        }
    }

    const style = document.createElement('style');
    style.textContent = '.ztpk-altered{border:3px solid red!important;background:#1a0000!important}';
    document.head.appendChild(style);
    setInterval(scan, 2000);
    console.log('[Z-TPK] Truth Ossifier 4.0 active');
})();
