class BrowserHelper {
    static getCurrentBrowser() {
        const userAgentString = navigator.userAgent;
        if (userAgentString.includes('Chrome')) {
            // Détecte Opera (le userAgent d'Opera contient aussi 'Chrome' dans son userAgent)
            if (userAgentString.includes('OP')) {
                return 'opera';
            }
            return 'chrome';
        }
        if (userAgentString.includes('Firefox')) {
            return 'firefox';
        }
        if (userAgentString.includes('Safari')) {
            return 'safari';
        }
        return undefined;
    }
}

export { BrowserHelper as B };
