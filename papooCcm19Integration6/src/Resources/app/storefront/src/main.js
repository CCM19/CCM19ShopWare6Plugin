import CookiePermissionCompat, { setupShopwareCookieEvents } from './cookie-permission-compat/cookie-permission-compat.plugin';

// == Replace standard Shopware Cookie Banner if neccessary  ==
const PluginManager = window.PluginManager;
try {
    var pluginIsAsync;
    try {
        var pluginData = PluginManager.getPlugin('CookiePermission', true);
        pluginIsAsync = !('prototype' in pluginData.get('class'));
    } catch (_ignore) {
        pluginIsAsync = false;
    }

    if (pluginIsAsync) {
        PluginManager.override('CookiePermission',  () => import('./cookie-permission-compat/cookie-permission-compat.plugin'), '[data-cookie-permission]');
    } else {
        PluginManager.override('CookiePermission', CookiePermissionCompat, '[data-cookie-permission]');
    }
    var data = PluginManager.getPlugin('CookiePermission', true);
} catch (_ignore) {
    // Could not override CookiePermission plugin -> Banner probably disabled
    window.console.debug("[CCM19 Plugin] Shopware default cookie banner not enabled -> not integrating into Shopware's CookiePermission infrastructure.")
}

// == Start consent sync without the Shopware cookie banner element ==
// The [data-cookie-permission] element is rendered inside the block
// "layout_cookie_permission_inner", which this plugin empties to hide the default banner.
// Without that element the CookiePermission override above is never initialized,
// so the consent sync (marker cookies for Shopware Analytics, Google Analytics, etc.)
// is started directly here.
function startCookieSyncFallback(attempt = 0) {
    if (document.querySelector('[data-cookie-permission]')) {
        return; // Banner element present (e.g. rendered by a theme): handled by CookiePermissionCompat.init()
    }
    if ('CCM' in window) {
        setupShopwareCookieEvents();
        return;
    }
    // CCM19 snippet may load asynchronously -> retry for up to ~10 seconds
    if (attempt < 100) {
        window.setTimeout(() => startCookieSyncFallback(attempt + 1), 100);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => startCookieSyncFallback());
} else {
    startCookieSyncFallback();
}

// Necessary for the webpack hot module reloading server
if (module.hot) {
    module.hot.accept();
}