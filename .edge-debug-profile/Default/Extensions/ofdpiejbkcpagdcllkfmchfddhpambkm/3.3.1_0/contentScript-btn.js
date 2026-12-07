(function() {
    // Function to create the button
    function createTweetButton() {
        const tweetButton = document.createElement('button');
        tweetButton.innerHTML = 'Custom Tweet Button';
        tweetButton.style.marginTop = '10px';
        tweetButton.style.backgroundColor = '#1da1f2';
        tweetButton.style.color = 'white';
        tweetButton.style.border = 'none';
        tweetButton.style.borderRadius = '25px';
        tweetButton.style.padding = '6px 16px';
        tweetButton.style.fontSize = '14px';
        tweetButton.style.cursor = 'pointer';

        // Add event listener for the tweet button
        tweetButton.addEventListener('click', (e) => {
            e.stopPropagation();
            alert('Your custom tweet button was clicked!');
            // You can add your custom logic here
        });

        return tweetButton;
    }

    // Function to add the button below the tweet text field
    /*function addButtonBelowTweetField() {
        const tweetBox = document.querySelector('[data-testid="tweetTextarea_0"]');
        if (tweetBox && !tweetBox.nextElementSibling) {
            const tweetButton = createTweetButton();
            tweetBox.parentNode.insertBefore(tweetButton, tweetBox.nextSibling);
        }
    }*/

    // Function to add the button below the tweet text field
    function addButtonBelowTweetField() {
        const tweetBox = document.querySelector('[data-testid="tweetTextarea_0"]');
        /*const tweetBoxWrapper = tweetBox
            ? tweetBox.closest('[data-testid="toolBar"]')
            : null;*/
        const tweetBoxWrapper = document.querySelector('[data-testid="toolBar"]')
        console.log(tweetBoxWrapper);
        if (tweetBoxWrapper && !tweetBoxWrapper.querySelector(".customTweetButton")) {
            const tweetButton = createTweetButton();
            tweetButton.classList.add("customTweetButton");
            //tweetBoxWrapper.appendChild(tweetButton);
            tweetBoxWrapper.prepend(tweetButton);
        }
    }

    // Check and add the button every 3 seconds (in case of navigation)
    setInterval(addButtonBelowTweetField, 3000);
})();