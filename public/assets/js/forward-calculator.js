/* The calculator used to live at "/", so old links look like /#/explore or
   /?state=...#/compare. It now lives at /calculator/ (NAV-002). Home loads this in
   <head> so those links forward before the page draws, keeping the saved setup and
   the screen. replace() keeps the old address out of the Back history. */
(function () {
  var hash = window.location.hash, search = window.location.search;
  if (hash.indexOf('#/') === 0 || /[?&]state=/.test(search)) {
    // The old app opened Gears Explained at #/, which is now #/gears; #/ is the calculator's start screen.
    window.location.replace('/calculator/' + search + (hash === '#/' ? '#/gears' : hash));
  }
})();
