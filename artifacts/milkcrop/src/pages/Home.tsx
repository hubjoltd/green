import { useState, useEffect, useRef, useCallback } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import {
  ShieldCheck, Leaf, Truck, Heart, Zap, Apple, Star,
  ChevronDown, Award, CheckCircle, MessageCircle, ArrowRight,
  ChevronLeft, ChevronRight, Instagram, Facebook
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useListProducts, useListReviews } from "@workspace/api-client-react";
import ProductCard from "@/components/ProductCard";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

const WA = "918096669552";


function FadeInSection({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const SLIDES = [
  {
    id: 1,
    badge: "A2 Ghee — Direct from Farm",
    title: "Pure A2 Cow",
    titleHighlight: "Ghee",
    subtitle: "Mothiganapur's Finest",
    desc: "Milk Crop is a family-run dairy farm based in Mothiganapur. Every drop of milk comes only from our own farm-raised cows, made into ghee using the traditional bilona method.",
    cta: "Shop A2 Cow Ghee",
    ctaLink: "/products",
    bgFrom: "#0e3320",
    bgTo: "#1a4a30",
    accent: "#f5c842",
    image: "/a2-ghee-farm-banner.png",
    imageFit: "cover" as const,
    tag: "BESTSELLER",
    stats: [
      { value: "100%", label: "A2 Milk" },
      { value: "Bilona", label: "Method" },
      { value: "4.9★", label: "Rated" },
    ],
  },
  {
    id: 2,
    badge: "Pure & Natural",
    title: "A2 Ghee",
    titleHighlight: "Farm Fresh",
    subtitle: "Small Batch • Bilona Churned",
    desc: "Our ghee is prepared in small batches using the traditional bilona method — pure, slow, and honest. No shortcuts, no additives. Just real ghee the way your grandmother made it.",
    cta: "Shop Now",
    ctaLink: "/products",
    bgFrom: "#5c3a00",
    bgTo: "#3a2200",
    accent: "#f5c842",
    image: "/a2-ghee-hero.png",
    imageFit: "cover" as const,
    tag: "PREMIUM",
    stats: [
      { value: "2x", label: "Richer" },
      { value: "Zero", label: "Additives" },
      { value: "Daily", label: "Fresh" },
    ],
  },
  {
    id: 3,
    badge: "Pure & Rich",
    title: "A2 Buffalo",
    titleHighlight: "Ghee",
    subtitle: "Dense • Creamy • Authentic",
    desc: "Our A2 Buffalo Ghee is made from pure buffalo milk using the traditional bilona method. Rich in flavor, dense in texture — the choice of connoisseurs.",
    cta: "Shop Buffalo Ghee",
    ctaLink: "/products",
    bgFrom: "#0a2a0a",
    bgTo: "#1a4a1a",
    accent: "#f5c842",
    image: "/buffalo-ghee-banner.png",
    imageFit: "cover" as const,
    tag: "NEW",
    stats: [
      { value: "Pure", label: "Buffalo" },
      { value: "Bilona", label: "Method" },
      { value: "4.8★", label: "Rated" },
    ],
  },
];

function HeroSlider() {
  const { data: branding } = useQuery({
    queryKey: ["settings-public"],
    queryFn: async () => {
      const res = await fetch(`${BASE_URL}/api/settings/public`);
      if (!res.ok) return {};
      return res.json() as Promise<{ logo_url?: string; banner_url?: string }>;
    },
    staleTime: 5 * 60 * 1000,
  });

  const slides = branding?.banner_url
    ? [
        {
          ...SLIDES[0],
          image: branding.banner_url.startsWith("/api/files/")
            ? `${BASE_URL}${branding.banner_url}`
            : branding.banner_url,
        },
        ...SLIDES.slice(1),
      ]
    : SLIDES;

  const [[current, direction], setSlide] = useState([0, 0]);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const DURATION = 5500;
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const paginate = useCallback((dir: number) => {
    setSlide(([cur]) => [(cur + dir + slides.length) % slides.length, dir]);
    setProgress(0);
  }, [slides.length]);

  useEffect(() => {
    if (paused) return;
    progressRef.current = setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : p + 100 / (DURATION / 50)));
    }, 50);
    autoRef.current = setInterval(() => paginate(1), DURATION);
    return () => {
      clearInterval(progressRef.current!);
      clearInterval(autoRef.current!);
    };
  }, [current, paused, paginate]);

  const slide = slides[current];

  return (
    <section
      className="relative overflow-hidden"
      style={{ minHeight: "100svh" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-white/10 z-40">
        <motion.div className="h-full rounded-full" style={{ width: `${progress}%`, background: slide.accent }} transition={{ duration: 0.05 }} />
      </div>

      <AnimatePresence custom={direction} initial={false} mode="popLayout">
        <motion.div
          key={slide.id}
          custom={direction}
          variants={{
            enter: (d: number) => ({ x: d > 0 ? "100%" : "-100%", opacity: 0 }),
            center: { x: 0, opacity: 1 },
            exit: (d: number) => ({ x: d > 0 ? "-100%" : "100%", opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          className="absolute inset-0 flex"
          style={{ background: `linear-gradient(135deg, ${slide.bgFrom} 0%, ${slide.bgTo} 100%)` }}
        >
          {/* ── SPLIT LAYOUT: LEFT = image panel, RIGHT = content ── */}
          <div className="relative z-10 w-full flex flex-col lg:flex-row min-h-full pt-20 lg:pt-24">

            {/* LEFT — Large Product Image Panel */}
            <div className="relative lg:w-[52%] flex-shrink-0 flex items-end justify-center overflow-hidden" style={{ minHeight: "45vh" }}>
              {/* Ambient glow */}
              <motion.div
                className="absolute inset-0 blur-3xl opacity-30"
                style={{ background: slide.accent }}
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 6, repeat: Infinity }}
              />

              {/* Decorative background pattern */}
              <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 30% 50%, rgba(255,255,255,0.3) 0%, transparent 60%)" }} />

              {/* Product image */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="relative z-10 w-full h-full flex items-center justify-center"
                style={slide.imageFit === "cover" ? { minHeight: "45vh" } : { padding: "2rem 3rem" }}
              >
                {slide.imageFit === "cover" ? (
                  <img
                    src={slide.image}
                    alt={slide.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <motion.img
                    src={slide.image}
                    alt={slide.title}
                    className="max-h-[50vh] lg:max-h-[80vh] w-auto max-w-full object-contain drop-shadow-2xl"
                    animate={{ y: [-10, 10, -10] }}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                  />
                )}
              </motion.div>

              {/* Tag ribbon */}
              <motion.div
                className="absolute top-6 left-6 z-20 font-black text-xs tracking-widest py-1.5 px-3 rounded-full shadow-lg"
                style={{ background: slide.accent, color: "#111" }}
                initial={{ rotate: -6, scale: 0 }}
                animate={{ rotate: -6, scale: 1 }}
                transition={{ delay: 0.5, type: "spring" }}
              >
                {slide.tag}
              </motion.div>

              {/* Floating rating card */}
              <motion.div
                className="absolute bottom-8 left-6 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-3.5 shadow-xl z-20 hidden lg:block"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
              >
                <div className="flex items-center gap-2">
                  <div className="flex">
                    {[1,2,3,4,5].map(s => <Star key={s} className="w-3 h-3 fill-yellow-400 text-yellow-400" />)}
                  </div>
                  <span className="text-white font-black text-sm">4.9</span>
                  <span className="text-white/50 text-xs">/ 5</span>
                </div>
                <div className="text-white/60 text-xs mt-0.5">1000+ Happy Families</div>
              </motion.div>
            </div>

            {/* RIGHT — Content panel */}
            <div className="flex-1 flex items-center px-6 py-16 lg:px-12 lg:py-0">
              <motion.div
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.15 }}
                className="max-w-lg"
              >
                {/* Badge */}
                <div
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1 mb-5 border text-xs font-semibold tracking-wide"
                  style={{ borderColor: `${slide.accent}60`, background: `${slide.accent}20`, color: slide.accent }}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: slide.accent }} />
                  {slide.badge}
                </div>

                {/* Headline */}
                <h1 className="font-black leading-[1.05] mb-3">
                  <span className="block text-white text-4xl sm:text-5xl md:text-6xl">{slide.title}</span>
                  <span className="block text-4xl sm:text-5xl md:text-6xl" style={{ color: slide.accent }}>{slide.titleHighlight}</span>
                </h1>

                <div className="text-sm text-white/50 font-medium tracking-widest uppercase mb-4">{slide.subtitle}</div>

                <p className="text-white/75 text-sm md:text-base leading-relaxed max-w-md mb-8">{slide.desc}</p>

                {/* Stats */}
                <div className="flex gap-6 mb-8 border-t border-white/10 pt-6">
                  {slide.stats.map(({ value, label }) => (
                    <div key={label}>
                      <div className="text-xl font-black" style={{ color: slide.accent }}>{value}</div>
                      <div className="text-xs text-white/40 uppercase tracking-widest font-medium">{label}</div>
                    </div>
                  ))}
                </div>

                {/* CTA buttons */}
                <div className="flex flex-wrap gap-3">
                  <Link href={slide.ctaLink}>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.97 }}
                      data-testid="button-shop-now-hero"
                      className="font-bold px-7 py-3.5 rounded-full text-gray-900 flex items-center gap-2 shadow-2xl text-sm"
                      style={{ background: slide.accent }}
                    >
                      {slide.cta} <ArrowRight className="w-4 h-4" />
                    </motion.button>
                  </Link>
                  <a href={`https://wa.me/${WA}?text=Hi, I'd like to order Milk Crop Ghee`} target="_blank" rel="noopener noreferrer">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.97 }}
                      data-testid="button-whatsapp-hero"
                      className="font-bold px-7 py-3.5 rounded-full border-2 text-white flex items-center gap-2 transition-all text-sm"
                      style={{ borderColor: "rgba(255,255,255,0.35)" }}
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                    </motion.button>
                  </a>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Nav arrows */}
      <button
        onClick={() => paginate(-1)}
        aria-label="Previous slide"
        className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-white/25 transition-all"
      >
        <ChevronLeft className="w-5 h-5 text-white" />
      </button>
      <button
        onClick={() => paginate(1)}
        aria-label="Next slide"
        className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-white/25 transition-all"
      >
        <ChevronRight className="w-5 h-5 text-white" />
      </button>

      {/* Dot indicators */}
      <div className="absolute bottom-6 left-0 right-0 z-30 flex items-center justify-center gap-3">
        {slides.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setSlide([i, i > current ? 1 : -1])}
            aria-label={`Slide ${i + 1}`}
            className="relative h-2 rounded-full overflow-hidden transition-all duration-500"
            style={{
              width: i === current ? "36px" : "8px",
              background: i === current ? SLIDES[current].accent : "rgba(255,255,255,0.3)",
            }}
          >
            {i === current && (
              <motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ background: "rgba(0,0,0,0.2)", width: `${progress}%` }} />
            )}
          </button>
        ))}
      </div>

      {/* Scroll hint */}
      <motion.div
        className="absolute bottom-16 right-8 hidden lg:flex flex-col items-center gap-1 z-30"
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <div className="text-white/25 text-xs tracking-[0.2em] uppercase rotate-90 origin-center mb-3">Scroll</div>
        <ChevronDown className="w-4 h-4 text-white/25" />
      </motion.div>
    </section>
  );
}

const CATEGORIES = [
  {
    name: "A2 Cow Ghee",
    emoji: "🐄",
    desc: "Pure bilona-churned ghee from our own farm-raised A2 cows",
    bg: "from-yellow-50 to-amber-50",
    border: "border-amber-200",
    variants: [
      { size: "100ml", price: "₹349", off: "38% OFF" },
      { size: "250ml", price: "₹875", off: "32% OFF" },
      { size: "500ml", price: "₹1,750", off: "37% OFF" },
      { size: "1000ml", price: "₹3,500", off: "32% OFF" },
    ],
    link: "/products",
    accent: "bg-amber-400",
    image: "/a2-cow-ghee-1.webp",
  },
  {
    name: "A2 Buffalo Ghee",
    emoji: "🦬",
    desc: "Rich, dense buffalo ghee made in small batches from our farm",
    bg: "from-green-50 to-emerald-50",
    border: "border-green-200",
    variants: [
      { size: "250ml", price: "₹799", off: "20% OFF" },
      { size: "500ml", price: "₹1,499", off: "18% OFF" },
      { size: "1000ml", price: "₹2,799", off: "20% OFF" },
    ],
    link: "/products",
    accent: "bg-green-500",
    image: "/a2-buffalo-ghee-product.jpg",
  },
];

const BILONA_PROCESS_STEPS = [
  {
    label: "Fresh A2 Cow & Buffalo Milk",
    emoji: "🐄",
    desc: "Fresh milk comes from our own farm-raised cows and buffaloes.",
  },
  {
    label: "Gentle Heating of Milk",
    emoji: "🔥",
    desc: "Milk is slowly warmed to prepare it for natural fermentation.",
  },
  {
    label: "Natural Curd Formation",
    emoji: "🫙",
    desc: "The milk is set into curd naturally, giving ghee its depth and aroma.",
  },
  {
    label: "Bilona Method Churning",
    emoji: "🪢",
    desc: "Curd is hand-churned to separate rich butter in the traditional way.",
  },
  {
    label: "Butter Heating",
    emoji: "🪔",
    desc: "Butter is gently heated until it transforms into golden aromatic ghee.",
  },
  {
    label: "Packed Fresh for You",
    emoji: "🍯",
    desc: "The finished ghee is filtered, packed, and sent fresh to your home.",
  },
];

export default function Home() {
  const { data: products = [] } = useListProducts({ featured: true });
  const { data: reviews = [] } = useListReviews();

  const featuredProducts = products.slice(0, 4);
  const featuredReviews = reviews.slice(0, 6);

  return (
    <div className="overflow-hidden">
      {/* ===== HERO SLIDER ===== */}
      <HeroSlider />

      {/* ===== CATEGORIES ===== */}
      <section className="section-padding bg-white">
        <div className="container-max">
          <FadeInSection className="text-center mb-12">
            <div className="inline-block bg-yellow-100 text-yellow-800 text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-3">
              Our Range
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-dark-green mb-4">Shop by Category</h2>
            <p className="text-gray-500 max-w-xl mx-auto">Pure ghee from our own farm cows and buffaloes — choose your favourite.</p>
          </FadeInSection>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {CATEGORIES.map((cat, ci) => (
              <FadeInSection key={cat.name} delay={ci * 0.15}>
                <motion.div
                  whileHover={{ y: -4, boxShadow: "0 24px 48px rgba(0,0,0,0.10)" }}
                  className={`bg-gradient-to-br ${cat.bg} border ${cat.border} rounded-3xl overflow-hidden transition-all`}
                >
                  <div className="flex flex-col sm:flex-row items-center gap-6 p-6 sm:p-8">
                    {/* Image */}
                    <div className="w-40 h-40 sm:w-44 sm:h-44 flex-shrink-0 rounded-2xl overflow-hidden bg-white shadow-md border border-white/60">
                      <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                    </div>

                    <div className="flex-1 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
                        <span className="text-2xl">{cat.emoji}</span>
                        <h3 className="text-xl font-black text-dark-green">{cat.name}</h3>
                      </div>
                      <p className="text-gray-500 text-sm mb-4 leading-relaxed">{cat.desc}</p>

                      <Link href={cat.link}>
                        <motion.button
                          whileHover={{ scale: 1.04 }}
                          whileTap={{ scale: 0.97 }}
                          className="bg-dark-green text-white font-bold px-6 py-2.5 rounded-full text-sm hover:bg-green-800 transition-colors shadow-md"
                        >
                          Shop {cat.name} →
                        </motion.button>
                      </Link>
                    </div>
                  </div>
                </motion.div>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ===== BEST SELLERS ===== */}
      <section className="section-padding cream-texture">
        <div className="container-max">
          <FadeInSection className="text-center mb-12">
            <div className="inline-block bg-yellow-100 text-yellow-800 text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-3">
              Customer Favourites
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-dark-green mb-4">Our Best Sellers</h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              Loved by thousands of families across India. Pure, authentic, and delivered fresh to your doorstep.
            </p>
          </FadeInSection>

          {featuredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white rounded-2xl h-80 animate-pulse border border-amber-100" />
              ))}
            </div>
          )}

          <FadeInSection className="text-center mt-10">
            <Link href="/products">
              <button className="bg-dark-green text-white font-semibold px-8 py-3.5 rounded-full hover:bg-green-800 transition-colors shadow-lg">
                View All Products
              </button>
            </Link>
          </FadeInSection>
        </div>
      </section>


      {/* ===== HAPPY CUSTOMERS PHOTO WALL ===== */}
      <section className="section-padding bg-white overflow-hidden">
        <div className="container-max">
          <FadeInSection className="text-center mb-10">
            <div className="inline-block bg-yellow-100 text-yellow-800 text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-3">
              Real People, Real Families
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-dark-green mb-4">Happy Customers</h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Over 1,000+ families across India love their Milk Crop ghee. Here are some of our happiest customers.
            </p>
          </FadeInSection>

          <div className="columns-2 sm:columns-3 lg:columns-4 gap-4 space-y-4">
            {[
              "/customer-1.png",
              "/customer-2.png",
              "/customer-3.png",
              "/customer-4.png",
              "/customer-5.png",
              "/customer-6.png",
              "/customer-7.jpg",
              "/customer-8.png",
              "/customer-9.png",
              "/customer-10.png",
              "/customer-11.png",
              "/customer-12.jpg",
            ].map((src, i) => (
              <motion.div
                key={src}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (i % 4) * 0.1, duration: 0.5 }}
                whileHover={{ scale: 1.03 }}
                className="break-inside-avoid rounded-2xl overflow-hidden shadow-md border-2 border-amber-100 cursor-pointer"
              >
                <img
                  src={src}
                  alt={`Happy customer ${i + 1}`}
                  className="w-full object-cover"
                />
              </motion.div>
            ))}
          </div>

          <FadeInSection className="text-center mt-12">
            <a
              href={`https://wa.me/918096669552?text=Hi, I'd like to order Milk Crop Ghee`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="bg-dark-green text-white font-bold px-8 py-3.5 rounded-full shadow-lg hover:bg-green-800 transition-colors text-sm"
              >
                Join 1000+ Happy Families →
              </motion.button>
            </a>
          </FadeInSection>
        </div>
      </section>

      {/* ===== WHY MILK CROP ===== */}
      <section id="why-milkcrop" className="section-padding bg-[#fdf8f0]">
        <div className="container-max">
          <FadeInSection className="text-center mb-14">
            <div className="inline-block bg-green-100 text-dark-green text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-3">
              Our Difference
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-dark-green mb-4">Why Families Trust Milk Crop</h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              We take pride in every jar we deliver. Here is what sets us apart from every other ghee brand.
            </p>
          </FadeInSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6 mb-8">
            {[
              { emoji: "🪔", bg: "bg-orange-50", border: "border-orange-200", iconBg: "bg-orange-100", title: "Traditional Bilona Method", desc: "Slow wood-fired churning preserves all natural nutrients. No shortcuts, no machines — just tradition." },
              { emoji: "🚫", bg: "bg-red-50", border: "border-red-100", iconBg: "bg-red-100", title: "Free of Processing", desc: "Zero industrial processing. We never use centrifuge separators that destroy natural nutrients and aroma." },
              { emoji: "✅", bg: "bg-blue-50", border: "border-blue-100", iconBg: "bg-blue-100", title: "Certified for Purity & Quality", desc: "Every batch is carefully checked and certified for purity. Zero adulteration guaranteed, every single time." },
              { emoji: "📦", bg: "bg-purple-50", border: "border-purple-100", iconBg: "bg-purple-100", title: "Pan India Delivery", desc: "Insulated packaging keeps your ghee fresh from our cold-chain farm facility to your doorstep." },
            ].map(({ emoji, bg, border, iconBg, title, desc }, i) => (
              <FadeInSection key={title} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -6, boxShadow: "0 20px 40px rgba(0,0,0,0.10)" }}
                  className={`${bg} border ${border} rounded-3xl p-7 flex gap-4 items-start transition-all`}
                >
                  <div className={`${iconBg} rounded-2xl w-14 h-14 flex-shrink-0 flex items-center justify-center text-2xl shadow-sm`}>
                    {emoji}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-base mb-1.5">{title}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                  </div>
                </motion.div>
              </FadeInSection>
            ))}
          </div>

          <FadeInSection>
            <div className="bg-dark-green rounded-3xl p-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              {[
                { val: "100%", label: "No Chemicals" },
                { val: "Zero", label: "Preservatives" },
                { val: "100%", label: "Nutrition Intact" },
                { val: "Zero", label: "Synthetic Dyes" },
              ].map(({ val, label }) => (
                <div key={label} className="flex flex-col items-center gap-1">
                  <div className="text-yellow-400 font-black text-2xl">{val}</div>
                  <div className="text-green-200 text-xs font-medium">{label}</div>
                </div>
              ))}
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* ===== PROCESS ===== */}
      <section className="section-padding bilona-process-bg relative overflow-hidden">
        <div className="container-max">
          <FadeInSection className="text-center mb-10">
            <div className="inline-block bg-green-100 text-green-800 text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-3">
              Our Process
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-[#8a2f08] mb-4">Traditional Bilona Method</h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              The ancient way to pure, nutrient-rich ghee — slow, careful, and made in small batches from fresh farm milk.
            </p>
          </FadeInSection>

          <FadeInSection>
            <div className="bilona-process-board relative rounded-[2rem] border border-[#8a2f08]/20 bg-white/75 p-5 md:p-8 shadow-2xl overflow-hidden">
              <div className="absolute inset-4 rounded-3xl border border-dashed border-[#8a2f08]/20 pointer-events-none" />
              <div className="hidden lg:block absolute left-[7%] right-[7%] top-[48%] border-t-2 border-dashed border-[#8a2f08]/30">
                <span className="bilona-path-dot absolute -top-1 left-0 w-2 h-2 rounded-full bg-dark-green shadow-[0_0_0_6px_rgba(26,74,48,0.12)]" />
              </div>

              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                {BILONA_PROCESS_STEPS.map((step, i) => (
                  <motion.article
                    key={step.label}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.55, delay: i * 0.08 }}
                    whileHover={{ y: -7 }}
                    className={`bilona-step-card relative rounded-3xl border border-[#8a2f08]/15 bg-white/85 p-5 text-center shadow-lg transition-shadow hover:shadow-2xl ${i % 2 === 1 ? "lg:mt-9" : ""}`}
                  >
                    <div className="absolute left-4 top-4 w-8 h-8 rounded-full bg-dark-green text-yellow-400 font-black text-xs flex items-center justify-center shadow-md">
                      {i + 1}
                    </div>
                    <div className="bilona-step-icon relative mx-auto mb-4 mt-4 w-20 h-20 rounded-full bg-[#fff8df] border-2 border-[#8a2f08]/20 flex items-center justify-center shadow-inner">
                      {(i === 1 || i === 4) && <span className="bilona-steam" />}
                      <span className={`text-4xl drop-shadow-md ${i === 3 ? "bilona-churn" : "bilona-float"}`}>
                        {step.emoji}
                      </span>
                    </div>
                    <h3 className="text-dark-green font-black text-base mb-2 leading-tight">{step.label}</h3>
                    <p className="text-[#6b4f36] text-sm leading-relaxed">{step.desc}</p>
                  </motion.article>
                ))}
              </div>

              <div className="relative z-10 mt-9 flex flex-wrap items-center justify-center gap-6">
                <div className="bg-dark-green text-white rounded-2xl px-5 py-3 font-black uppercase tracking-wide text-sm shadow-xl">
                  Aromatic, nutrient-rich, and easy to digest
                </div>
                <div className="bilona-jar relative w-24 h-28">
                  <span className="absolute top-0 left-4 right-4 h-3 rounded-full bg-gradient-to-r from-[#8a5a12] via-yellow-400 to-[#8a5a12]" />
                  <span className="absolute top-2 left-2 right-2 bottom-0 rounded-t-2xl rounded-b-3xl border-2 border-[#8a2f08]/25 bg-gradient-to-b from-[#fffbe8] via-[#fff2ad] to-yellow-400 shadow-inner" />
                  <span className="absolute top-6 left-6 w-3 h-16 rounded-full bg-white/60" />
                </div>
              </div>
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* ===== HEALTH BENEFITS ===== */}
      <section className="section-padding bg-white">
        <div className="container-max">
          <FadeInSection className="text-center mb-12">
            <div className="inline-block bg-yellow-100 text-yellow-800 text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-3">
              Wellness
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-dark-green mb-4">Health Benefits of Pure Ghee</h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              Ancient wisdom meets modern nutrition. Pure A2 ghee is not just food — it is medicine for your body.
            </p>
          </FadeInSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Zap, title: "Boosts Immunity", desc: "Rich in healthy fats and antioxidants that strengthen your immune system naturally." },
              { icon: Heart, title: "Improves Digestion", desc: "Butyric acid supports gut health and aids in the absorption of nutrients." },
              { icon: Apple, title: "Rich in Vitamins", desc: "Contains fat-soluble vitamins A, D, E, and K essential for overall health." },
              { icon: Star, title: "Traditional Taste", desc: "The authentic aroma and flavor of homemade ghee that reminds you of home." },
            ].map(({ icon: Icon, title, desc }, i) => (
              <FadeInSection key={title} delay={i * 0.15}>
                <motion.div
                  whileHover={{ y: -5 }}
                  className="bg-gradient-to-b from-amber-50 to-white border border-amber-100 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow"
                >
                  <div className="w-16 h-16 bg-dark-green rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-8 h-8 text-yellow-400" />
                  </div>
                  <h3 className="text-dark-green font-bold text-lg mb-2">{title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                </motion.div>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ===== REVIEWS ===== */}
      <section className="section-padding bg-[#fdf8f0]">
        <div className="container-max">
          <FadeInSection className="flex flex-col md:flex-row items-center justify-between gap-6 mb-12">
            <div>
              <div className="inline-block bg-yellow-100 text-yellow-800 text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-3">
                Real Customer Stories
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-dark-green">What People Are Saying</h2>
            </div>
            <div className="flex-shrink-0 bg-dark-green rounded-3xl p-6 text-center min-w-[160px] shadow-xl">
              <div className="text-5xl font-black text-yellow-400 leading-none mb-1">4.9</div>
              <div className="flex justify-center gap-0.5 mb-2">
                {[1,2,3,4,5].map(s => <Star key={s} className="w-4 h-4 fill-yellow-400 text-yellow-400" />)}
              </div>
              <div className="text-green-200 text-xs font-medium">1000+ Reviews</div>
            </div>
          </FadeInSection>

          {featuredReviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredReviews.map((review, i) => (
                <FadeInSection key={review.id} delay={i * 0.08}>
                  <motion.div
                    whileHover={{ y: -5, boxShadow: "0 20px 40px rgba(0,0,0,0.10)" }}
                    className="bg-white border border-amber-100 rounded-3xl p-6 relative overflow-hidden transition-all"
                    data-testid={`card-review-${review.id}`}
                  >
                    <div className="absolute top-3 right-5 text-7xl font-serif text-amber-200 leading-none select-none pointer-events-none font-black">"</div>
                    <div className="flex items-center gap-0.5 mb-3">
                      {[1,2,3,4,5].map((s) => (
                        <Star key={s} className={`w-4 h-4 ${s <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`} />
                      ))}
                    </div>
                    <p className="text-gray-700 text-sm leading-relaxed mb-5 relative z-10">{review.comment}</p>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-11 h-11 rounded-full flex items-center justify-center text-white font-black text-base flex-shrink-0 shadow-md"
                        style={{ background: `hsl(${(review.id * 63 + 120) % 360}, 50%, 38%)` }}
                      >
                        {review.customerName.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-gray-800 text-sm truncate">{review.customerName}</div>
                        {review.city && <div className="text-gray-400 text-xs">{review.city}</div>}
                      </div>
                      <div className="flex items-center gap-1 text-green-500 text-xs font-semibold flex-shrink-0">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Verified</span>
                      </div>
                    </div>
                  </motion.div>
                </FadeInSection>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1,2,3].map(i => <div key={i} className="bg-amber-50 rounded-3xl h-48 animate-pulse" />)}
            </div>
          )}
        </div>
      </section>

      {/* ===== CERTIFICATIONS ===== */}
      <section className="section-padding bg-dark-green">
        <div className="container-max">
          <FadeInSection className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">Certified for Purity and Quality</h2>
            <p className="text-green-200 max-w-xl mx-auto">
              We hold ourselves to the highest standards. Our ghee is tested and verified for purity.
            </p>
          </FadeInSection>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
            {[
              { icon: ShieldCheck, title: "Purity Certified", sub: "Zero Adulteration" },
              { icon: CheckCircle, title: "100% Pure Milk", sub: "A2 Certified" },
              { icon: Leaf, title: "No Preservatives", sub: "All Natural" },
              { icon: Award, title: "Farm Direct", sub: "Straight from Source" },
            ].map(({ icon: Icon, title, sub }, i) => (
              <FadeInSection key={title} delay={i * 0.1}>
                <div className="bg-green-800/50 border border-green-700 rounded-2xl p-6 text-center">
                  <div className="w-14 h-14 bg-yellow-400/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Icon className="w-7 h-7 text-yellow-400" />
                  </div>
                  <div className="text-white font-bold mb-1">{title}</div>
                  <div className="text-green-300 text-xs">{sub}</div>
                </div>
              </FadeInSection>
            ))}
          </div>

          <FadeInSection className="text-center">
            <button className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-8 py-3.5 rounded-full transition-colors shadow-lg flex items-center gap-2 mx-auto">
              <Award className="w-5 h-5" />
              Download Lab Report
            </button>
          </FadeInSection>
        </div>
      </section>

      {/* ===== FOUNDER STORY ===== */}
      <section className="section-padding bg-[#fdf8f0]">
        <div className="container-max">
          <FadeInSection className="text-center mb-12">
            <div className="inline-block bg-amber-100 text-amber-800 text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-3">
              About the Founder
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-dark-green">The Story Behind Every Jar</h2>
          </FadeInSection>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <FadeInSection className="flex justify-center">
              <div className="relative w-80 h-80 md:w-96 md:h-96">
                <div className="absolute inset-0 rounded-full border-4 border-dashed border-yellow-400/50 animate-[spin_20s_linear_infinite]" />
                <div className="absolute inset-4 rounded-full overflow-hidden shadow-2xl border-4 border-white">
                  <img
                    src="/milkcrop-logo.jpg"
                    alt="Milkcrop Founder"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <motion.div
                  className="absolute -right-4 top-1/4 bg-white rounded-2xl p-3 shadow-xl border border-amber-100"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  <div className="text-dark-green font-black text-xl leading-none">2024</div>
                  <div className="text-gray-500 text-xs">Founded</div>
                </motion.div>
                <motion.div
                  className="absolute -left-4 bottom-1/4 bg-yellow-400 rounded-2xl p-3 shadow-xl"
                  animate={{ y: [0, 6, 0] }}
                  transition={{ duration: 4, repeat: Infinity }}
                >
                  <div className="text-dark-green font-black text-xl leading-none">Pan</div>
                  <div className="text-dark-green text-xs">India</div>
                </motion.div>
              </div>
            </FadeInSection>

            <FadeInSection delay={0.2}>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-full bg-dark-green flex items-center justify-center text-yellow-400 font-black text-lg shadow-md">
                  🌿
                </div>
                <div>
                  <div className="font-black text-dark-green text-lg">Angad Singh Sadana</div>
                  <div className="text-gray-500 text-sm">Founder, Milk Crop • Mothiganapur, India</div>
                </div>
              </div>

              <div className="text-6xl font-serif text-amber-300 leading-none mb-3 font-black">"</div>

              <p className="text-gray-600 leading-relaxed mb-4 text-base font-medium text-dark-green">
                Growing up, my father was a businessman in Hyderabad, but he always felt deeply connected to nature. My mother had a deep love for plants and greenery. Wanting a peaceful life closer to nature, my father decided to move to a farmhouse 60 km away from the city.
              </p>
              <p className="text-gray-600 leading-relaxed mb-4 text-base">
                What started as a simple move soon turned into something beautiful. We began with a few animals — hens, cows, and dogs — just for the joy of living close to nature. At that time, we would bring milk from the farm to Hyderabad every 4–5 days for our own use.
              </p>
              <p className="text-gray-600 leading-relaxed mb-4 text-base">
                At the age of 17, I decided to start a business. I noticed an opportunity — the milk from our farm was fresh, thick, and tasted far better than what was available in the city. So, I started supplying milk to a few families in Hyderabad. The response was overwhelming. People loved the quality, the taste, and the honesty behind our milk. What began with a few households quickly grew through word of mouth.
              </p>
              <p className="text-gray-600 leading-relaxed mb-6 text-base">
                After one year of Milk Crop, seeing the love and trust from our customers, we expanded into traditional products — Bilona Ghee, Paneer, and Butter — all made with the same purity and care from our own farm milk. Today, Milk Crop continues to grow, but our foundation remains the same: pure milk, traditional methods, and a commitment to quality — just like we started. 🌿🥛
              </p>

              <div className="grid grid-cols-3 gap-4 mb-8">
                {[
                  { value: "2024", label: "Founded" },
                  { value: "1000+", label: "Happy Families" },
                  { value: "Pan India", label: "Delivery" },
                ].map(({ value, label }) => (
                  <div key={label} className="bg-white border border-amber-100 rounded-2xl py-4 text-center shadow-sm">
                    <div className="text-xl font-black text-dark-green">{value}</div>
                    <div className="text-xs text-gray-400 mt-1">{label}</div>
                  </div>
                ))}
              </div>

              <Link href="/products">
                <button className="bg-dark-green text-white font-bold px-8 py-3.5 rounded-full hover:bg-green-800 transition-colors shadow-lg">
                  Shop Our Products
                </button>
              </Link>
            </FadeInSection>
          </div>
        </div>
      </section>

      {/* ===== INSTAGRAM / SOCIAL ===== */}
      <section className="section-padding bg-white">
        <div className="container-max">
          <FadeInSection className="text-center mb-10">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-3">
              <span>@milkcrop.in</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-dark-green mb-3">Follow Our Farm Life</h2>
            <p className="text-gray-500">Real moments from our farm. Follow us for daily updates.</p>
          </FadeInSection>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
            {[
              { url: "/a2-cow-ghee-1.webp", caption: "Morning batch of A2 Ghee 🫙" },
              { url: "/a2-buffalo-ghee-customer-2.jpg", caption: "Our buffaloes at the farm 🐃" },
              { url: "/a2-cow-ghee-2.jpg", caption: "Traditional bilona churning ✨" },
              { url: "/a2-buffalo-ghee-product.jpg", caption: "Pure A2 Buffalo Ghee 🫙" },
              { url: "/a2-cow-ghee-3.jpg", caption: "Fresh A2 Ghee 🌿" },
              { url: "/a2-buffalo-ghee-customer-1.png", caption: "Happy customers 🌾" },
            ].map(({ url, caption }, i) => (
              <FadeInSection key={i} delay={i * 0.08}>
                <motion.a
                  href="https://www.instagram.com/milkcrop.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.03 }}
                  className="block rounded-2xl overflow-hidden aspect-square shadow-sm border border-amber-100 relative group cursor-pointer"
                >
                  <img src={url} alt={caption} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-3">
                    <p className="text-white text-xs font-medium text-center px-2">{caption}</p>
                  </div>
                </motion.a>
              </FadeInSection>
            ))}
          </div>

          {/* Social links */}
          <FadeInSection className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="https://www.instagram.com/milkcrop.in"
              target="_blank"
              rel="noopener noreferrer"
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold px-7 py-3.5 rounded-full hover:from-purple-700 hover:to-pink-600 transition-all shadow-lg"
              >
                <Instagram className="w-4 h-4" />
                Follow on Instagram
              </motion.button>
            </a>
            <a
              href="https://www.facebook.com/share/1AA4wSZFR7/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="inline-flex items-center gap-2 bg-blue-600 text-white font-bold px-7 py-3.5 rounded-full hover:bg-blue-700 transition-all shadow-lg"
              >
                <Facebook className="w-4 h-4" />
                Follow on Facebook
              </motion.button>
            </a>
          </FadeInSection>
        </div>
      </section>

      {/* ===== PAN INDIA SHIPPING ===== */}
      <section className="section-padding bg-amber-50">
        <div className="container-max">
          <FadeInSection className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-dark-green mb-4">Delivered Across India</h2>
            <p className="text-gray-600">Fast, safe, and fresh — from our farm to your doorstep, anywhere in India.</p>
          </FadeInSection>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              { icon: Zap, title: "Fast Delivery", desc: "3–7 business days" },
              { icon: ShieldCheck, title: "Secure Packaging", desc: "Temperature controlled" },
              { icon: Leaf, title: "Freshly Packed", desc: "Packed on order day" },
              { icon: Heart, title: "Customer Support", desc: "7 days a week" },
            ].map(({ icon: Icon, title, desc }, i) => (
              <FadeInSection key={title} delay={i * 0.1}>
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-amber-100 hover:shadow-md transition-shadow" spellCheck={false}>
                  <div className="w-14 h-14 bg-dark-green rounded-xl flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-7 h-7 text-yellow-400" />
                  </div>
                  <div className="font-bold text-dark-green mb-1">{title}</div>
                  <div className="text-gray-500 text-sm" data-gramm="false">{desc}</div>
                </div>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section id="faq" className="section-padding bg-white">
        <div className="container-max max-w-3xl">
          <FadeInSection className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-dark-green mb-4">Frequently Asked Questions</h2>
            <p className="text-gray-600">Everything you need to know about our products and process.</p>
          </FadeInSection>

          <div className="space-y-4">
            {[
              {
                q: "Is your ghee 100% pure?",
                a: "Yes, our ghee is made from 100% pure milk sourced directly from our own farm. It is prepared using traditional methods without any preservatives, chemicals, or artificial additives.",
              },
              {
                q: "How do I know the ghee is not adulterated?",
                a: "Every batch of our ghee is carefully checked and certified for purity before it leaves the farm. We maintain the highest hygiene and quality standards to ensure zero adulteration, every single time.",
              },
              {
                q: "Is your ghee made using the traditional bilona method?",
                a: "Yes, our ghee is prepared using the traditional bilona process, where curd is churned to extract butter and then slowly heated to make ghee. This process helps preserve the natural aroma and nutrients.",
              },
              {
                q: "What is the shelf life of your ghee?",
                a: "Our ghee typically has a shelf life of 9–12 months when stored in a cool and dry place. Always keep the lid tightly closed and avoid using a wet spoon.",
              },
              {
                q: "Do you deliver across India?",
                a: "Yes, we offer Pan-India shipping. Your order is securely packed and delivered to your doorstep through reliable courier partners.",
              },
              {
                q: "How long does delivery take?",
                a: "Delivery usually takes 3–7 working days depending on your location. Metro cities may receive orders faster.",
              },
              {
                q: "Is your ghee suitable for daily cooking?",
                a: "Absolutely. Our ghee is perfect for daily cooking, frying, making sweets, spreading on rotis, and even for traditional Indian recipes.",
              },
              {
                q: "Can children and elderly people consume this ghee?",
                a: "Yes. Pure ghee is a natural source of healthy fats and vitamins. It can be consumed by children, adults, and elderly people as part of a balanced diet.",
              },
              {
                q: "Do you offer Cash on Delivery (COD)?",
                a: "Yes, we offer Cash on Delivery (COD) in many locations across India along with online payment options like UPI, debit cards, and credit cards.",
              },
              {
                q: "How should I store ghee after opening?",
                a: "Store ghee in a cool, dry place away from direct sunlight. Always use a clean and dry spoon to maintain freshness and quality.",
              },
            ].map(({ q, a }, i) => (
              <FAQItem key={i} question={q} answer={a} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ===== FINAL CTA ===== */}
      <section className="section-padding green-gradient relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10" />
        <div className="container-max relative z-10 text-center">
          <FadeInSection>
            <h2 className="text-4xl md:text-6xl font-bold text-white mb-6">
              Bring Home Pure Farm Ghee Today
            </h2>
            <p className="text-green-200 text-lg max-w-2xl mx-auto mb-10">
              Join thousands of families across India who have made Milk Crop ghee a part of their daily life. Pure, natural, and delivered to your door.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link href="/products">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  data-testid="button-shop-now-cta"
                  className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-10 py-4 rounded-full text-lg shadow-2xl transition-colors"
                >
                  Shop Now
                </motion.button>
              </Link>
              <a href={`https://wa.me/${WA}?text=Hi, I'd like to order Milk Crop Ghee`} target="_blank" rel="noopener noreferrer">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="border-2 border-white text-white hover:bg-white/10 font-bold px-10 py-4 rounded-full text-lg transition-colors flex items-center gap-2"
                >
                  <MessageCircle className="w-5 h-5" />
                  Order on WhatsApp
                </motion.button>
              </a>
            </div>
          </FadeInSection>
        </div>
      </section>
    </div>
  );
}

function FAQItem({ question, answer, index }: { question: string; answer: string; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <FadeInSection delay={index * 0.04}>
      <motion.div className="border border-amber-200 rounded-2xl overflow-hidden bg-white hover:shadow-md transition-shadow">
        <button
          onClick={() => setOpen(!open)}
          data-testid={`button-faq-${index}`}
          className="w-full flex items-center justify-between p-5 text-left hover:bg-amber-50 transition-colors"
        >
          <span className="font-semibold text-dark-green text-base pr-4">{question}</span>
          <motion.div
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ duration: 0.2 }}
            className="flex-shrink-0 w-8 h-8 rounded-full bg-dark-green flex items-center justify-center"
          >
            <span className="text-yellow-400 text-xl font-bold leading-none">+</span>
          </motion.div>
        </button>
        <AnimateContent open={open} answer={answer} />
      </motion.div>
    </FadeInSection>
  );
}

function AnimateContent({ open, answer }: { open: boolean; answer: string }) {
  return (
    <motion.div
      initial={false}
      animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="overflow-hidden"
    >
      <div className="px-5 pb-5 text-gray-600 leading-relaxed text-sm border-t border-amber-100 pt-4">
        {answer}
      </div>
    </motion.div>
  );
}
