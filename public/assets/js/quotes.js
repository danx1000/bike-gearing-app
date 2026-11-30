/* Quote band (QUOTE-05): pick one quote at random from the page's pool, once, on load.
   The pool is a <template> written at build time from content/_data/quotes.json.
   Nothing is stored or sent. Without JavaScript the first matching quote stays. */
(function () {
  var text = document.getElementById('quote-text');
  var pool = document.getElementById('quote-pool');
  if (!text || !pool || !pool.content) return;
  var items = pool.content.querySelectorAll('p');
  if (items.length < 2) return;
  text.textContent = items[Math.floor(Math.random() * items.length)].textContent;
})();
