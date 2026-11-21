// Central GSAP setup: register plugins once here and import from this file
// everywhere else (e.g. `import { gsap, useGSAP } from '../lib/gsap'`).
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export { gsap, useGSAP, ScrollTrigger };
