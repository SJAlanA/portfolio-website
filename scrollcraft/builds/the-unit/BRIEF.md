# BRIEF: S J Alan Anbu Kulandainathan, portfolio ("The Unit")

**Partly interviewed, partly authored.** The user was asked all eight questions
and answered with one direction, quoted in full:

> "A clean visually pleasing website. A recruiter scrolls through this and gets
> to know about me and my work. Not minimal but something that is professional
> and uses designs that are cool to see."

Everything marked *Authored* is a decision made to serve that sentence. Facts
come from the live site's copy. Nothing is invented.

## The eight topics

1. **Vibe.** User: "clean", "visually pleasing", "professional", "cool to see".
   *Authored reading:* engineered, bright, confident, tactile.
2. **Journey.** User: a recruiter "gets to know about me and my work".
   *Authored order:* who he is, the whole career in one picture, the job, the
   projects, the people he led, education and skills, contact.
3. **Energy** (*authored*). Bright open. One long held spectacle. Steady,
   legible work. A second, softer lift for the people. Quiet close.
4. **Feeling and the one moment** (*authored*). See the curve and the peak.
5. **One thing no portfolio does** (*authored*). The part he tested for a living
   sits on the page as a real 3D object. It comes apart, and each layer is a
   part of his career. At the end it goes back together and powers on.
6. **Distance from premium-minimal.** User: "Not minimal".
   *Authored:* saturated colour grounds, large type, a 3D object, one custom
   graphic per project. Professional: strict grid, plain copy, no gimmick fonts.
7. **One world or scenes** (*authored*). Distinct scenes, with one object
   travelling between the first three and returning for the last.
8. **Assets.** Real: his photo at McGraw Tower (cut into separate layers), the
   Technovation group photo, product screenshots. Generated imagery: none. The
   ECU is modelled in code. An earlier brief ruled out kie.ai; that stands.

**The one belief:** he understands complex systems well enough to take them
apart, and leads people well enough to ship them.

**The one action:** "Email me". Résumé is always one click away beside it.

## Grammar: "Teardown" (new)

One physical object is the organising logic.
- **Navigation** is the object's own layers: a small stack in the margin, one
  plate per section. The current plate slides out.
- **Sequence** is closed, open, inspected, put to use, closed again.
- **Ending** is reassembly. The page can only end with the object whole.
- **Forbids:** scrub video, card rails, pinned crossfading headline acts, a
  full-width header bar, spotlight, magnetic buttons, decorative floating shapes
  that are not parts of the object.

Why the eight stock grammars lost: filmic one-shot, continuous world and split
stage need footage or a two-sided argument. Chaptered editorial is taken by The
List. Live surface makes a recruiter operate a tool before learning who he is.
Typographic poster wastes a good photo. Gallery flattens a career into objects
of equal weight. Cutlist is too fast to read evidence.

## Feeling curve

```
1  Recognition   A friendly face at Cornell, a name, a role. The layers shift.
2  Wonder (PEAK) The car computer leaves the hero, turns, and comes apart.
3  Trust         One layer stays open. Real numbers: a 4 hour bar becomes 30 min.
4  Curiosity     Five projects, each a full sheet with its own working graphic.
5  Warmth        150 scattered dots find their 14 teams, then the real people.
6  Clarity       Education and skills, set plainly. No motion to sit through.
7  Resolve       The unit closes, its light comes on, and there is the email.
```

## The peak

> "The car's computer came apart in front of me and every layer was a piece of
> his career."

Act 2. Largest span on the page. The end of the hero is the quiet before it.

## Tell-someone sentence

> It's the site where **you take apart a car's computer to find out what he's
> done, and it switches back on when you reach his email.**

## Score

| Beat | Device | Why |
|---|---|---|
| Recognition | parallax planes + pointer | Depth from his own photo, name readable at once |
| Wonder | pin + bespoke 3D teardown | The object's structure is the table of contents |
| Trust | flow + sticky 3D detail, bar driven by scroll | Evidence reads as a document beside the part it concerns |
| Curiosity | stacked sheets, one graphic each | Five projects of different kinds should not look alike |
| Warmth | pin + 150-dot sort, then reveal | Scale of people, then their faces |
| Clarity | flow | Administrative facts are compressed |
| Resolve | pin + reassembly | The object ends whole |

## Layer contract, hero

| Plane | Asset | Movement | Rule |
|---|---|---|---|
| Far | Orange panel | Least | Holds the tower inside it |
| Mid | McGraw Tower, duotone | Lags | Never shows a second copy of him |
| Subject | Alan in a black leather jacket (third photo, chosen by the user; original background removed) | Slightly faster than the tower | Stands on the panel's floor line |
| Near | 3D car, small, side on | Drives in along the bottom edge and parks; drives on into act 2 | Never touches him, the tower or the text (a large car in front of him was tried; the user found it too big) |
| Type | Real HTML | 1x | Never behind anything |

## Honesty rules

- The 3D car is unbranded and the ECU is generic. Neither is a client's, and the page says so.
- Dots: one per student, 14 groups. Group sizes are illustrative and it says so.
- Project limits stay visible. Team results are labelled as team results.

## Feel check (after the build)

Read cold from the contact sheet: friendly, wow, solid, curious, warm, clear,
settled. That matches the curve. Two changes came out of it: the closing screen
now holds while the unit reassembles (it used to finish before it was visible),
and the first project sheet moved to green so its dark screenshot reads.

Length is 18.6 viewport-heights on desktop, longer than The List (15.1). Five
full project sheets are the reason. If it feels long, cut VBF Analyzer first.

## Change: the object is now a car (user's request, Dec 2026)

The user asked for something other than an ECU, chose a car ("a sick mustang
like car"), then black and orange paint. Where this brief says the ECU or unit
opens and closes, read the car: body = leadership, driver-assist computer = AI,
security computer = automotive security, wiring = program management, chassis =
engineering. The detailed ECU now rides inside the car, rises out of it, and is
what opens beside the Tata Elxsi section. The page ends with the car whole and
its headlights on. The car is modelled in code and carries no maker's marks.

> It's the site where **a muscle car comes apart to show what he's done, and its
> headlights come on when you reach his email.**

Transitions (user: "still a little awkward"): moves between sections are drawn in
screen space with one direction each. One turn, no overshoot; the headline waits
for the car to pass; the computer lifts out and stops exactly at its sticky spot.
`node lab/path.mjs 1440 900` counts direction changes under real wheel scrolling.
