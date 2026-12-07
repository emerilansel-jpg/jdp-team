import './index-c79ee7bc.js';
import './BrowserHelper-3c6134fd.js';
import { B as BerrycastActionButton } from './BerrycastActionButton-f13a0cb1.js';

setInterval(async () => {
    const elements = document.querySelectorAll('[aria-label="New Message"], [aria-label^="Re:"]');
    elements.forEach(async (textbox) => {
        if (textbox.classList.contains('berrycast-was-here')) {
            return;
        }
        const messageBody = textbox.querySelector('div[aria-label="Message Body"]');
        new BerrycastActionButton({
            source: 'gmail',
            textbox: messageBody,
            options: {
                iconSrc: chrome.runtime.getURL('assets/icons/favicon-20.png'),
            },
        });
        textbox.classList.add('berrycast-was-here');
    });
}, 500);
