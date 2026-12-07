import './index-c79ee7bc.js';
import './BrowserHelper-3c6134fd.js';
import { B as BerrycastActionButton } from './BerrycastActionButton-f13a0cb1.js';

setInterval(async () => {
    const elements = document.querySelectorAll('.ProsemirrorEditor');
    elements.forEach(async (textbox) => {
        var _a;
        if (textbox.classList.contains('berrycast-was-here')) {
            return;
        }
        let composeToolbar = (_a = textbox.nextElementSibling) === null || _a === void 0 ? void 0 : _a.querySelector('.TextEditorToolbar');
        if (!composeToolbar) {
            // Find toolbars in a conversation popup
            const conversationElement = textbox.closest('.ConversationComposer');
            composeToolbar = conversationElement === null || conversationElement === void 0 ? void 0 : conversationElement.querySelector('.TextEditorToolbar');
        }
        if (!composeToolbar) {
            // Find toolbars that are created when the focus is set on a comment input
            observeNewCommentToolbar(textbox);
            textbox.classList.add('berrycast-was-here');
            return;
        }
        addRecordButtonToToolbar(composeToolbar, textbox);
        textbox.classList.add('berrycast-was-here');
    });
    /**
     * Create an observer that will automatically add the Berrycast record button to a comment toolbar as soon as it appears in the DOM.
     * @param textbox Comment input
     */
    function observeNewCommentToolbar(textbox) {
        const observer = new MutationObserver(mutations => {
            mutations.forEach(mutation => {
                const target = mutation.target;
                if (target.classList.contains('CommentComposerEditor-toolbar') &&
                    !target.classList.contains('berrycast-record-added') &&
                    mutation.removedNodes.length === 0) {
                    target.classList.add('berrycast-record-added');
                    addRecordButtonToToolbar(target, textbox);
                    observer.disconnect();
                }
            });
        });
        observer.observe(textbox.closest('.CommentComposer'), {
            subtree: true,
            childList: true,
            attributeFilter: ['class'],
        });
    }
    function addRecordButtonToToolbar(toolbar, textbox) {
        new BerrycastActionButton({
            source: 'asana',
            textbox: textbox,
            options: {
                transformIntoConversationLinkElement: false,
                iconSrc: chrome.runtime.getURL('assets/icons/favicon-20.png'),
            },
        });
    }
}, 500);
