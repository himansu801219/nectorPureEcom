"use client";
// GSAP and its plugins. Only ever imported dynamically (see use-lazy-gsap.ts)
// so ~45 KB of animation code stays out of the initial JavaScript.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);
gsap.defaults({ ease: "power3.out", duration: 0.9 });

export { gsap, ScrollTrigger, SplitText };
