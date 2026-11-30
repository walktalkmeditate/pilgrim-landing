# iPhone and Safari pass for the walker stories

Everything below was measured in headless Chrome, not WebKit. Nothing has
been seen in Safari. This is the list of what to look at.

## Reaching the local server from the phone

1. Serve the repo from any static server bound to all interfaces
   (for example `python3 -m http.server 8080 --bind 0.0.0.0`; avoid port 5000, which macOS's AirPlay Receiver usually holds).
2. Put the phone on the same Wi-Fi as the computer.
3. Find the computer's local address (macOS: System Settings, Wi-Fi, Details)
   and open `http://<that address>:8080/walkers/tomas/` in Safari.
4. The analytics script is blocked or fails offline; ignore it.
5. Fonts come from Google Fonts, so the phone needs internet too.

Do the pass in a normal tab first, then again from the home screen
(Share, Add to Home Screen), where the toolbar is gone.

## Which pages

| Page | Why |
| --- | --- |
| `/walkers/tomas/` | The heaviest map (about 2 400 elements) and the fog layer. |
| `/walkers/ben/` | Snow, night, the longest drift. |
| `/walkers/sarah/` | Fog that whitens after sunrise; the prompt being copied near the end. |
| `/walkers/amara/` | The Seek clearings, and a turning link (autumn equinox): tap it, then follow the Sun Path page's "Walked this day" link back. |
| `/walkers/walter/` | Three voice notes, and the winter-solstice turning link. |
| `/walkers/grace/` | Clouds plus golden light. |
| `/walkers/daniel/` | Stars. |
| `/walkers/` | The index; scroll it once. |

The others only need a quick scroll for anything odd.

Also:
- **Sound.** Tap a sound button on Ben, Daniel or Maya. iOS should play it on that tap, and the button should offer stop.
- **A cold first load.** Clear Safari's website data (or use a private tab) and open one story. The first voice bubble should fit its text, and its tail should touch the pin. If the tail floats off the bubble, the bubble was sized before the fonts arrived.
- **Rotation.** On one story, turn the phone to landscape and back mid-walk. In landscape the desktop layout appears. Back in portrait, the small phone and the bubble should sit where they did, not 20 px off.

## Moments to look at

For each story, scroll slowly from the top to the close.

1. **Opening.** The whole route sits on the stage as a faint line. No
   walker puck yet. The phone is hidden.
2. **First walking card.** The camera eases in on the puck. The route
   draws behind it in moss green and keeps up with your thumb. It should
   not lag by a second or jump.
3. **A voice note.** A speech bubble opens above the phone, words light up
   one by one, and the bubble stays clear of the card text and the phone.
   Rotate nothing; stay in portrait.
4. **Pins.** Each pin appears once the walker reaches it. A pin that is
   live gives off a slow pulse.
5. **Weather.** The layer matches the chapter (snow, fog, clouds, stars,
   golden light, overcast). It drifts slowly and never flickers.
6. **The phone screens.** The app screen changes with the card. Text inside
   is crisp, not blurry, and nothing is clipped.
7. **Arrival.** Fog clears towards the end on Tomás and Sarah. The HUD
   shows the full distance and time. The route is whole.
8. **Close.** The back link slips away on a phone; the close card is
   readable; the footer is intact.

What "right" looks like overall: the map fills the screen behind the cards,
the stage never jumps in height when the toolbar slides, scrolling stays
smooth, and no card text overflows at 390 px or at the narrowest iPhone.

## Known WebKit risks

Check each one on purpose.

- **CSS `r` on the pucks.** The puck, its halo, the Honor light and the pin
  pulse size themselves with the CSS `r` property
  (`.s-puck { r: calc(9px * var(--r)) }`, and the `s-pulse` keyframes).
  Older Safari does not apply `r` from CSS to SVG circles. Right: the puck
  is a visible dot with a soft halo and it grows a little as you zoom out.
  Wrong: no dot at all, or a dot of a fixed tiny size. The pin pulse is the
  most likely to fail.
- **Cloud and snow motion.** Clouds are large blurred ellipses
  (`filter: blur(70px)`) sliding with `transform`; snow is a tiled
  background moving with `translateY`. Right: slow, steady drift with no
  tearing. Wrong: scroll stutters while a weather layer is on, the phone
  gets warm quickly, or the blur flashes in squares. Try Ben (snow) and
  Grace (clouds) for a full minute each.
- **`svh` with the toolbar.** The stage is `100svh` and the cards are in
  `svh`. Scroll up and down so the toolbar collapses and returns. Right:
  the stage and the phone do not resize or jump, and the voice bubble keeps
  its place. Wrong: the stage grows and shrinks with the toolbar, or the
  bubble lands on the phone.
- **`color-mix`.** Used for the whisper pin outlines, the back link
  background and the index plates. Needs Safari 16.2 or newer. Right: the
  whisper pins have a tinted ring and the back link is a soft translucent
  pill. Wrong: a bare pin ring, or a back link with no background.
- **`vector-effect: non-scaling-stroke` with dashes.** The ghost route (the
  dotted line of the planned path) and its halo keep a screen-width stroke
  while the map zooms. Safari has been unreliable when this is combined
  with `stroke-dasharray`. Right: a fine dotted line of constant width at
  every zoom. Wrong: dashes that stretch into long bars or fatten while
  zooming, or a line that disappears at some zoom.
- **`width: max-content` on the bubble.** On a phone the bubble is
  `max-content` capped at 220 px, measured when the page loads and again
  when the fonts arrive. Right:
  the text wraps within the bubble and the bubble does not change height as
  it moves near the edges. Wrong: words overflowing the bubble, or the tail
  detached from it.

## Also quick checks

- Reduce Motion on (Settings, Accessibility, Motion): the camera cuts
  instead of easing, every voice note is shown in full, and no weather
  drifts.
- Low Power Mode on: scrolling should still feel steady.
- Landscape: no need to polish, just check nothing is unreadable.
