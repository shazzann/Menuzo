/**
 * A small stand-in for the parts of framer-motion the landing page uses.
 *
 * The landing page is the first thing most visitors load, and framer-motion
 * added roughly 40 KB gzipped to that first download. These animations are
 * simple (fade, slide, scale, rotate, float), so they run here on the
 * browser's own Web Animations API instead. Supported props: initial,
 * animate, whileInView, viewport, transition, variants (with
 * staggerChildren) and whileHover. `exit` and `layoutId` are accepted and
 * ignored, and AnimatePresence just renders its children.
 */
import {
  createContext,
  type ElementType,
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from 'react';

type Value = number | string;
type Target = Partial<Record<'opacity' | 'x' | 'y' | 'scale' | 'rotate', Value | Value[]>> & {
  transition?: Transition;
};
type Transition = {
  duration?: number;
  delay?: number;
  ease?: string | number[];
  repeat?: number;
  type?: string;
  staggerChildren?: number;
  [key: string]: unknown;
};
type Variants = Record<string, Target>;
type TargetProp = Target | string | false | undefined;

export interface LiteMotionProps extends HTMLAttributes<HTMLElement> {
  initial?: TargetProp;
  animate?: TargetProp;
  whileInView?: TargetProp;
  whileHover?: Target;
  exit?: Target;
  viewport?: { once?: boolean; margin?: string; amount?: number | 'some' | 'all' };
  transition?: Transition;
  variants?: Variants;
  layoutId?: string;
  layout?: boolean;
}

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * The landing page is prerendered, so its elements are already on screen, fully visible,
 * before the JavaScript runs. Hiding them again just to play an entrance animation would
 * make the page blink, so elements that are on screen when the prerendered page is first
 * hydrated stay as they are. Elements further down still animate when scrolled to.
 * LandingPage removes the root's data-prerendered attribute right after hydration, so
 * sections mounted later never pay for the layout read below and animate as usual.
 */
function skipEntrance(el: HTMLElement) {
  if (!document.getElementById('root')?.hasAttribute('data-prerendered')) return false;
  const r = el.getBoundingClientRect();
  return r.top < window.innerHeight && r.bottom > 0;
}

const EASES: Record<string, string> = {
  linear: 'linear',
  easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
  easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
};
// A soft overshoot-free curve that reads like framer's default spring.
const SPRINGY = 'cubic-bezier(0.22, 1, 0.36, 1)';

interface ParentState {
  initial?: string;
  animate?: string;
  stagger: number;
  el: { current: HTMLElement | null };
}
const ParentContext = createContext<ParentState | null>(null);

function resolve(prop: TargetProp, variants?: Variants): Target | undefined {
  if (!prop) return undefined;
  if (typeof prop === 'string') return variants?.[prop];
  return prop;
}

function last(v: Value | Value[] | undefined): Value | undefined {
  return Array.isArray(v) ? v[v.length - 1] : v;
}

function frame(t: Target, at: (v: Value | Value[] | undefined) => Value | undefined): Keyframe {
  const x = at(t.x) ?? 0;
  const y = at(t.y) ?? 0;
  const scale = at(t.scale) ?? 1;
  const rotate = at(t.rotate) ?? 0;
  const unit = (v: Value, u: string) => (typeof v === 'number' ? `${v}${u}` : v);
  const kf: Keyframe = {
    transform: `translate(${unit(x, 'px')}, ${unit(y, 'px')}) scale(${scale}) rotate(${unit(rotate, 'deg')})`,
  };
  const opacity = at(t.opacity);
  if (opacity !== undefined) kf.opacity = opacity;
  return kf;
}

function keyframes(from: Target | undefined, to: Target): Keyframe[] {
  const arrays = Object.values(to).filter(Array.isArray) as Value[][];
  if (arrays.length) {
    const n = Math.max(...arrays.map(a => a.length));
    return Array.from({ length: n }, (_, i) =>
      frame(to, v => (Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v))
    );
  }
  const start = { ...to, ...from };
  return [frame(start, last), frame(to, last)];
}

function timing(t: Transition | undefined, extraDelay = 0): KeyframeAnimationOptions {
  const springy = t?.type === 'spring' || t?.ease === undefined;
  const ease = typeof t?.ease === 'string' ? EASES[t.ease] ?? 'ease' : springy ? SPRINGY : 'ease';
  return {
    duration: (t?.duration ?? (t?.type === 'spring' ? 0.7 : 0.5)) * 1000,
    delay: ((t?.delay ?? 0) + extraDelay) * 1000,
    easing: ease,
    iterations: t?.repeat === Infinity ? Infinity : (t?.repeat ?? 0) + 1,
    fill: 'both',
  };
}

const IDENTITY = 'translate(0px, 0px) scale(1) rotate(0deg)';

function commit(el: HTMLElement, t: Target) {
  const kf = frame(t, last);
  // Clear a resting transform instead of leaving an identity one behind: any
  // transform turns the element into the containing block for fixed children.
  el.style.transform = kf.transform === IDENTITY ? '' : (kf.transform as string);
  if (kf.opacity !== undefined) el.style.opacity = String(kf.opacity) === '1' ? '' : String(kf.opacity);
}

function createLite(tag: string) {
  const Component = forwardRef<HTMLElement, LiteMotionProps>(function LiteMotion(props, forwarded) {
    const {
      initial, animate, whileInView, whileHover, viewport, transition, variants, children, ...domProps
    } = props;
    // exit and layout animations are not supported; keep them off the DOM element.
    const rest: Record<string, unknown> = { ...domProps };
    delete rest.exit;
    delete rest.layoutId;
    delete rest.layout;
    const parent = useContext(ParentContext);
    const ref = useRef<HTMLElement | null>(null);
    const current = useRef<Target | undefined>(undefined);
    const anim = useRef<Animation | null>(null);
    const skipped = useRef(false);
    useImperativeHandle(forwarded, () => ref.current as HTMLElement);

    // A child with variants and no state of its own follows its parent's state names.
    const inherits = !!variants && initial === undefined && animate === undefined && whileInView === undefined;
    const initialT = resolve(inherits ? parent?.initial : initial, variants);
    const animateT = resolve(inherits ? parent?.animate : animate, variants);
    const inViewT = resolve(whileInView, variants);

    const run = (to: Target, from: Target | undefined, extraDelay = 0) => {
      const el = ref.current;
      if (!el) return;
      const t = to.transition ?? transition;
      current.current = to;
      anim.current?.cancel();
      const isLoop = t?.repeat === Infinity;
      if (reducedMotion && !isLoop) { commit(el, to); return; }
      if (reducedMotion) return;
      const a = el.animate(keyframes(from, to), timing(t, extraDelay));
      anim.current = a;
      if (!isLoop) {
        a.onfinish = () => { commit(el, to); a.cancel(); };
      }
    };

    const staggerDelay = () => {
      if (!inherits || !parent?.stagger || !parent.el.current || !ref.current) return 0;
      const kids = Array.from(parent.el.current.querySelectorAll('[data-lite-child]'));
      return Math.max(0, kids.indexOf(ref.current)) * parent.stagger;
    };

    // Set the starting state before the first paint so nothing flashes.
    useLayoutEffect(() => {
      const el = ref.current;
      if (!el || reducedMotion) return;
      if (initialT && skipEntrance(el)) {
        skipped.current = true;
        current.current = animateT ?? inViewT;
        return;
      }
      if (initialT) commit(el, { ...initialT });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const animateKey = JSON.stringify(animateT ?? null);
    useEffect(() => {
      if (!animateT) return;
      if (skipped.current) { skipped.current = !!inViewT; return; }
      run(animateT, current.current ?? initialT, staggerDelay());
      return () => anim.current?.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [animateKey]);

    useEffect(() => {
      const el = ref.current;
      if (!inViewT || !el) return;
      if (typeof IntersectionObserver === 'undefined') { commit(el, inViewT); return; }
      const once = viewport?.once ?? false;
      const io = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting && skipped.current) {
            // Already showing its in-view state from the prerendered HTML.
            skipped.current = false;
            if (once) io.disconnect();
          } else if (entry.isIntersecting) {
            run(inViewT, initialT);
            if (once) io.disconnect();
          } else if (!once && initialT) {
            run(initialT, inViewT);
          }
        }
      }, { rootMargin: viewport?.margin ?? '0px', threshold: viewport?.amount === 'all' ? 1 : typeof viewport?.amount === 'number' ? viewport.amount : 0 });
      io.observe(el);
      return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const hoverProps = whileHover
      ? {
          onPointerEnter: (e: React.PointerEvent<HTMLElement>) => {
            (rest.onPointerEnter as ((e: React.PointerEvent<HTMLElement>) => void) | undefined)?.(e);
            const base = current.current ?? inViewT ?? animateT ?? initialT;
            run({ ...base, ...whileHover, transition: whileHover.transition ?? { duration: 0.25, ease: 'easeOut' } }, base);
            current.current = base;
          },
          onPointerLeave: (e: React.PointerEvent<HTMLElement>) => {
            (rest.onPointerLeave as ((e: React.PointerEvent<HTMLElement>) => void) | undefined)?.(e);
            const base = current.current ?? inViewT ?? animateT ?? initialT;
            if (base) run({ ...base, transition: { duration: 0.25, ease: 'easeOut' } }, { ...base, ...whileHover });
          },
        }
      : {};

    const Tag = tag as ElementType;
    const element = (
      <Tag {...rest} {...hoverProps} ref={ref} data-lite-child={inherits ? '' : undefined}>
        {children as ReactNode}
      </Tag>
    );

    const ownStagger = animateT?.transition?.staggerChildren;
    if (variants && !inherits) {
      return (
        <ParentContext.Provider
          value={{
            initial: typeof initial === 'string' ? initial : undefined,
            animate: typeof animate === 'string' ? animate : undefined,
            stagger: ownStagger ?? 0,
            el: ref,
          }}
        >
          {element}
        </ParentContext.Provider>
      );
    }
    return element;
  });
  Component.displayName = `lite.${tag}`;
  return Component;
}

// eslint-disable-next-line react-refresh/only-export-components -- a namespace of components, like framer's `motion`
export const motion = {
  div: createLite('div'),
  h1: createLite('h1'),
  h2: createLite('h2'),
  h3: createLite('h3'),
  p: createLite('p'),
  span: createLite('span'),
  li: createLite('li'),
  ul: createLite('ul'),
  section: createLite('section'),
  a: createLite('a'),
  button: createLite('button'),
};

export function AnimatePresence({ children }: { children?: ReactNode; mode?: string; initial?: boolean }) {
  return <>{children}</>;
}
