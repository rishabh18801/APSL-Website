import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';

// Fallback slideshow, used until slides are added in the admin panel.
// Each slide carries its own headline, typed out as the background changes.
// `lead` is the plain first line, `accent` the gradient second line.
// `category` is the catalogue slug the slide's pill links to.
const HERO_SLIDES = [
  {
    src: '/hero/hero-gnss-banner.webp',
    label: 'GNSS Receivers',
    alt: 'Satlab GNSS receivers and CORS reference station with satellite signal arcs',
    lead: 'Measure the world',
    accent: 'with precision',
    category: 'gnss-receivers',
  },
  {
    src: '/hero/hero-total-stations-banner.webp',
    label: 'Total Stations',
    alt: 'Total stations for accurate construction and engineering surveying',
    lead: 'Accurate surveying',
    accent: 'built to perform',
    category: 'total-stations',
  },
  {
    src: '/hero/hero-drones-banner.webp',
    label: 'Survey Drones',
    alt: 'Surveyaan mapping drones for aerial surveying and photogrammetry',
    lead: 'Survey every site',
    accent: 'from the sky',
    category: 'survey-drones',
  },
  {
    src: '/hero/hero-software-banner.webp',
    label: 'Survey Software',
    alt: 'Surveying and mapping software suites for CAD, GIS, and road design',
    lead: 'Precision data,',
    accent: 'smarter mapping',
    category: 'surveying-mapping-software',
  },
];

// Admin-authored slides carry only a label, so the catalogue category is
// matched from it by shared word stems ("Survey Software" → "Surveying &
// Mapping Software"). With no confident match the pill falls back to a
// catalogue search for the label, which still lands on relevant products.
function matchCategory(label: string, categories: { slug: string; name: string }[]) {
  const words = (s: string) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const wanted = words(label);
  if (!wanted.length) return '';
  let best = { slug: '', score: 0 };
  for (const c of categories) {
    const have = words(c.name);
    const score = wanted.filter((w) =>
      have.some((h) => h === w || (w.length > 3 && h.startsWith(w)) || (h.length > 3 && w.startsWith(h))),
    ).length;
    if (score > best.score) best = { slug: c.slug, score };
  }
  return best.score > 0 ? best.slug : '';
}

function productsHref(label: string, category: string | undefined, categories: { slug: string; name: string }[]) {
  const slug = category || matchCategory(label, categories);
  return slug ? `/products?category=${encodeURIComponent(slug)}` : `/products?q=${encodeURIComponent(label)}`;
}

const TYPE_SPEED = 55; // ms per character

// Types `text` out one character at a time; returns the full string at once
// when the visitor prefers reduced motion.
function useTypewriter(text: string, animate: boolean) {
  const [count, setCount] = useState(animate ? 0 : text.length);

  useEffect(() => {
    if (!animate) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) window.clearInterval(timer);
    }, TYPE_SPEED);
    return () => window.clearInterval(timer);
  }, [text, animate]);

  return text.slice(0, count);
}

export function Hero() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, reduce ? 0 : 140]);
  const fade = useTransform(scrollY, [0, 500], [1, 0]);

  // Slides come from the admin panel; the built-in set stands in while there
  // are none, or if the request fails.
  const { data } = useAsync(() => api.heroSlides().catch(() => []), []);
  const slides =
    data && data.length
      ? data.map((s) => ({ src: s.image, label: s.label, alt: s.alt, lead: s.lead, accent: s.accent, category: undefined }))
      : HERO_SLIDES;

  // Used to turn each slide's label into a catalogue link.
  const { data: categories } = useAsync(() => api.categories().catch(() => []), []);

  // Guard the index against a shorter list arriving from the API.
  const index = Math.min(active, slides.length - 1);
  const slide = slides[index];
  const headline = `${slide.lead}\n${slide.accent}`;
  const typed = useTypewriter(headline, !reduce);
  const [typedLead, typedAccent] = typed.split('\n');

  useEffect(() => {
    if (reduce || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setActive((i) => (i + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [reduce, slides.length]);

  // One definition, placed twice: in the flow of the copy on phones and
  // floated over the artwork from `sm` up. Only one is ever rendered, the
  // other is display:none, so screen readers see a single set of links.
  // `flex-nowrap` + `overflow-x-auto` keeps it to one line at any width
  // rather than wrapping into a second row.
  const pillBar = (
    <div className="pointer-events-auto flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-ink-950/70 p-1.5 shadow-sm backdrop-blur-md [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {/* Each pill opens that category in the catalogue. Hovering or focusing
          it brings up the matching background first, so the slideshow control
          is kept without costing the pill its click. */}
      {slides.map((slide, idx) => (
        <Link
          key={slide.src}
          to={productsHref(slide.label, slide.category, categories ?? [])}
          onMouseEnter={() => setActive(idx)}
          onFocus={() => setActive(idx)}
          aria-label={`See ${slide.label} products`}
          aria-current={idx === index ? 'true' : undefined}
          className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
            idx === index ? 'bg-signal text-white shadow-sm' : 'text-white/65 hover:text-white'
          }`}
        >
          {slide.label}
        </Link>
      ))}
    </div>
  );

  return (
    // The stats bar below overlaps this section by 2.5rem and stands about
    // 6rem tall, so the hero stops short of the fold to leave it room. The
    // height is keyed to the viewport HEIGHT: the desktop zoom lock sizes rem
    // from viewport width, so the old 42rem floor grew past the fold on wide
    // screens and clipped the stats.
    <section
      className="relative flex min-h-[calc(100svh-6rem)] items-center overflow-hidden bg-ink-950 pt-16 [@media(hover:hover)and(pointer:fine)]:min-h-[calc(100svh-7rem)]"
    >
      <motion.div style={{ y }} className="absolute inset-0">
        {slides.map((slide, idx) => {
          const isActive = idx === index;
          return (
            <motion.img
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              width={1789}
              height={890}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              initial={false}
              animate={{
                opacity: isActive ? 1 : 0,
                scale: !reduce && isActive ? 1.03 : 1,
              }}
              transition={{
                opacity: { duration: 1.1, ease: 'easeInOut' },
                scale: { duration: 6, ease: 'easeOut' },
              }}
              className="absolute inset-0 h-full w-full object-cover object-right"
              aria-hidden={!isActive}
            />
          );
        })}
      </motion.div>
      {/* One horizontal scrim: solid cream behind the text, then a short fade
          to fully transparent so the artwork on the right stays untouched.
          The solid band is wider on small screens, where text runs wider. */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#04121d_0%,#04121d_56%,rgba(4,18,29,0.72)_76%,rgba(4,18,29,0.25)_100%)] sm:bg-[linear-gradient(to_right,#04121d_0%,#04121d_44%,rgba(4,18,29,0.6)_64%,rgba(4,18,29,0.15)_86%)] lg:bg-[linear-gradient(to_right,#04121d_0%,#04121d_34%,rgba(4,18,29,0.55)_52%,rgba(4,18,29,0.1)_74%)]" />
      {/* Light vertical blend into the page above and below. */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink-950/60 via-transparent to-ink-950" />

      {/* `pb-28` reserves room for the floating pill bar; on phones the bar is
          in the flow above, so the tail padding comes back down. */}
      <motion.div style={{ opacity: fade }} className="container-x relative z-10 pb-14 pt-6 sm:pb-28">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          <h1 className="min-h-[2.2em] font-quote text-4xl leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
            <span className="sr-only">{`${slide.lead} ${slide.accent}`}</span>
            <span aria-hidden>
              <span className="font-light">{typedLead}</span>
              <br />
              <span className="bg-gradient-to-r from-signal via-signal-400 to-beam bg-clip-text font-extrabold text-transparent">
                {typedAccent}
              </span>
            </span>
          </h1>
          <p className="mt-6 max-w-xl font-quote text-base font-light leading-[1.7] text-white/70 sm:text-[1.0625rem]">
            GNSS receivers, total stations, SLAM scanners, hydrography systems, survey drones and software, supplied, supported and
            rented across India by APSL Solutions LLP, New Delhi.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/products" className="btn-primary px-7 py-3.5 text-base">
              Explore products <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/contact" className="btn border border-white/25 bg-white/5 px-7 py-3.5 text-base text-white transition hover:border-signal hover:text-signal">
              Get enquiry
            </Link>
          </div>
          <div className="mt-8 sm:hidden">{pillBar}</div>
        </motion.div>
      </motion.div>

      {/* From `sm` up the bar floats over the artwork, bottom-right as before.
          It is hidden on phones, where the in-flow copy above is used instead:
          four pills wrap to two rows at that width, and an absolute bar grows
          upward over the headline. */}
      <div className="container-x pointer-events-none absolute inset-x-0 bottom-20 z-10 hidden items-end justify-end sm:flex">
        {pillBar}
      </div>
    </section>
  );
}
