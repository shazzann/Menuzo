/**
 * srcSet for a 560px-wide phone screenshot in /Landing/opt that also has a
 * 440px copy (name-440.webp). Phones at 2x and below take the smaller file.
 */
export const phoneSrcSet = (src: string) =>
  `${src.replace(/\.webp$/, '-440.webp')} 440w, ${src} 560w`;

/** The live-demo screenshot in the problem/solution section: 560px copy plus the 800px original. */
export const liveDemoSrcSet =
  `/Landing/opt/live-demo-half-560.webp 560w, /Landing/opt/live-demo-half.webp 800w`;
