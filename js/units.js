/* Kilometers or miles: one choice for every distance about the collective, kept on this device. */
(function () {
  'use strict';
  var KEY = 'pilgrim-units', miles = false;
  try { miles = window.localStorage.getItem(KEY) === 'mi'; } catch (e) { /* private mode: kilometers */ }
  window.Units = {
    imperial: function () { return miles; },
    // Whoever shows a distance listens for this and says it again.
    toggle: function () {
      miles = !miles;
      try { window.localStorage.setItem(KEY, miles ? 'mi' : 'km'); } catch (e) { /* it holds until the page is left */ }
      window.dispatchEvent(new CustomEvent('pilgrim:units'));
    },
    // A whole number, and a space that never breaks from its unit.
    text: function (km) { return Math.round(miles ? km * 0.621371 : km).toLocaleString('en-US') + '\u00a0' + (miles ? 'mi' : 'km'); },
  };
})();
