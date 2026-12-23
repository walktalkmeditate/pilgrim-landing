/* =============================================
   A year on one scroll: how the hand moves it

   Run via:  node js/year.test.js
   ============================================= */
'use strict';
const Y = require('./year.js');
let passed = 0, failed = 0;
const eq = (a, b, l) => { if (JSON.stringify(a) === JSON.stringify(b)) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log(`  ✗ ${l}: got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`); } };

const at = (o) => Object.assign({ left: 500, max: 1000, pageY: 0, view: 800 }, o);
const wheel = (o) => Object.assign({ deltaX: 0, deltaY: 100, deltaMode: 0, ctrlKey: false, shiftKey: false }, o);

console.log('\n=== a wheel turns the scroll ===\n');
eq(Y.wheelStep(wheel(), at()), 100, 'down goes on through the year');
eq(Y.wheelStep(wheel({ deltaY: -100 }), at()), -100, 'up goes back');
eq(Y.wheelStep(wheel({ deltaY: 3, deltaMode: 1 }), at()), 48, 'lines are counted as lines');
eq(Y.wheelStep(wheel({ deltaY: 1, deltaMode: 2 }), at()), 800, 'pages are counted as pages');

console.log('\n=== and lets the page have what is the page\'s ===\n');
eq(Y.wheelStep(wheel(), at({ left: 1000 })), 0, 'at the end, down reads on below');
eq(Y.wheelStep(wheel(), at({ left: 999.5 })), 0, 'half a pixel short is the end');
eq(Y.wheelStep(wheel({ deltaY: -100 }), at({ left: 0 })), 0, 'at the start, up is the page\'s');
eq(Y.wheelStep(wheel({ deltaY: -100 }), at({ pageY: 200 })), 0, 'the page comes back up before the scroll turns');
eq(Y.wheelStep(wheel({ deltaX: 120, deltaY: 20 }), at()), 0, 'a sideways swipe is already right');
eq(Y.wheelStep(wheel({ ctrlKey: true }), at()), 0, 'a pinch still zooms');
eq(Y.wheelStep(wheel({ shiftKey: true }), at()), 0, 'shift and wheel is already sideways');

console.log('\n=== which month is in front ===\n');
const boxes = [[400, 300], [700, 300], [1000, 300]];
eq(Y.monthAt(boxes, 0, 800), 0, 'the title sheet counts as the first month');
eq(Y.monthAt(boxes, 450, 800), 1, 'the one in the middle');
eq(Y.monthAt(boxes, 5000, 800), 2, 'past the last stays with the last');

console.log('\n=== a drag is not a tap ===\n');
eq([Y.isDrag(0), Y.isDrag(4), Y.isDrag(-9)], [false, false, true], 'a trembling hand still opens the story');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
process.exit(failed ? 1 : 0);
