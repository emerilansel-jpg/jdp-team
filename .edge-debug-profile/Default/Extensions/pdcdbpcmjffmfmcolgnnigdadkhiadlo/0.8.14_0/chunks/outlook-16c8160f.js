import './index-c79ee7bc.js';
import './BrowserHelper-3c6134fd.js';
import { B as BerrycastActionButton } from './BerrycastActionButton-f13a0cb1.js';

setInterval(async () => {
    const elements = document.querySelectorAll('[contenteditable="true"]');
    elements.forEach(async (textbox) => {
        var _a, _b, _c;
        if (((_a = textbox.parentElement) === null || _a === void 0 ? void 0 : _a.getAttribute('role')) === 'form' ||
            ((_c = (_b = textbox.parentElement) === null || _b === void 0 ? void 0 : _b.parentElement) === null || _c === void 0 ? void 0 : _c.getAttribute('role')) === 'form' ||
            textbox.classList.contains('berrycast-was-here')) {
            // Not a email message texbox
            return;
        }
        textbox.classList.add('berrycast-was-here');
        new BerrycastActionButton({ source: 'outlook', textbox });
    });
}, 500);
