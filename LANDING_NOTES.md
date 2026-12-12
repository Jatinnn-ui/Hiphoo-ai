# Hiphoo landing page

The root still opens the design export at `/design/landing/Landing.dc.html`. The hero canvas, mascot scene, IDE links and theme control use the existing route. Interactive sections live in `src/landing/sections` and share typed image components. Sample interactions run locally.

| Section | Assets and behavior |
| --- | --- |
| Navigation | Theme-specific wordmark, section links, mobile menu, scroll progress |
| Hero | Stairs illustration, avatar, smile arc, five language badges and three achievement badges |
| Why Hiphoo exists | Thinking pose and scroll-linked words |
| Method | Editor trace, three hints and unlocked hint-free badge |
| Hint ladder | Two selectable Python examples, three hints, optional solution and happy pose |
| Teaching modes | Eight illustrated cards with arrow, keyboard, swipe and mouse navigation |
| Toolkit | Bubble-sort trace, interview follow-up, sample revision calendar, project steps and highlighted return statement |
| Voice | Listening and explaining poses, sample conversation in three languages, replay button and waveform |
| Achievements | All twelve badges in a sample collection of locked and unlocked states |
| Languages | Five themed language badges and keyboard-operated example tabs |
| Proof of learning | Four sample measures with labeled progress bars |
| Built for | Four audience descriptions illustrated with first-run, revision-master, interview-ready and project-complete badges |
| FAQ | Five questions with one answer expanded at a time |
| CTA and footer | Wave pose, emblem, smile arc, sitemap and theme switch |

## Asset decisions

Both themes use the transparent 1142 × 1171 scene at `mascot/hippo-stairs.webp`.

The brief assigns several poses to multiple sections while requiring each pose to appear only once. The showcase uses alternate poses where necessary, and the audience cards use achievement badges. The voice replay demonstrates the conversation visually. It does not access the microphone.

WebP derivatives are checked in for static hosting. The Vite build refreshes missing derivatives from the source PNGs with Sharp.
