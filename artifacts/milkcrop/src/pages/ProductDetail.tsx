import { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Star, ShoppingCart, ArrowLeft, CheckCircle, Truck, Leaf, ZoomIn, Send, Loader2 } from "lucide-react";
import { useGetProduct, useListReviews, useListOffers, getGetProductQueryKey } from "@workspace/api-client-react";
import { useCart } from "@/context/CartContext";
import HappyCustomersSlider from "@/components/HappyCustomersSlider";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

const TRUST_BADGES = [
  { icon: Leaf, label: "No Preservatives", sub: "100% Natural" },
  { icon: Truck, label: "Pan India", sub: "Free above ₹999" },
];

const A2_COW_GHEE_IMAGES = [
  "/a2-cow-ghee-1.webp",
  "/a2-ghee-banner.jpg",
  "/a2-cow-ghee-2.jpg",
  "/a2-cow-ghee-3.jpg",
  "/customer-1.png",
];

const A2_BUFFALO_GHEE_IMAGES = [
  "/a2-buffalo-ghee-product.jpg",
  "/a2-buffalo-ghee-2.jpg",
  "/a2-buffalo-ghee-3.jpg",
  "/a2-buffalo-ghee-nutrition.jpg",
  "/a2-buffalo-ghee-customer-1.png",
  "/a2-buffalo-ghee-customer-2.jpg",
];

const PRODUCT_IMAGES_FALLBACK = [
  "/a2-buffalo-ghee-product.jpg",
  "/a2-buffalo-ghee-2.jpg",
  "/a2-buffalo-ghee-3.jpg",
];

const A2_COW_GHEE_VARIANTS = [
  { size: "100ml", price: 349, originalPrice: 563, discount: 38 },
  { size: "250ml", price: 875, originalPrice: 1287, discount: 32 },
  { size: "500ml", price: 1750, originalPrice: 2778, discount: 37 },
  { size: "1000ml", price: 3500, originalPrice: 5150, discount: 32 },
];

const A2_BUFFALO_GHEE_VARIANTS = [
  { size: "250ml", price: 799, originalPrice: 999, discount: 20 },
  { size: "500ml", price: 1499, originalPrice: 1828, discount: 18 },
  { size: "1000ml", price: 2799, originalPrice: 3499, discount: 20 },
];

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);
  const { data: product, isLoading } = useGetProduct(productId, {
    query: { enabled: !!productId, queryKey: getGetProductQueryKey(productId) },
  });
  const { data: reviews = [] } = useListReviews({ productId });
  const { data: allOffers = [] } = useListOffers({ active: true });
  const { addItem } = useCart();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [selectedWeight, setSelectedWeight] = useState<string | undefined>();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewName, setReviewName] = useState("");
  const [reviewCity, setReviewCity] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const handleSubmitReview = async () => {
    if (!reviewName.trim() || !reviewComment.trim()) {
      toast.error("Please fill in your name and review");
      return;
    }
    setReviewSubmitting(true);
    try {
      const res = await fetch(`${BASE}/api/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          customerName: reviewName.trim(),
          city: reviewCity.trim() || undefined,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      if (!res.ok) throw new Error();
      setReviewSubmitted(true);
      setReviewName(""); setReviewCity(""); setReviewComment(""); setReviewRating(5);
      queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
      toast.success("Thank you for your review! It will appear after approval.");
    } catch {
      toast.error("Failed to submit review. Please try again.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-amber-50 pt-24 flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-amber-50 pt-24 flex items-center justify-center text-center">
        <div>
          <div className="text-5xl mb-4">🫙</div>
          <h2 className="text-2xl font-bold text-dark-green mb-2">Product not found</h2>
          <Link href="/products">
            <button className="bg-dark-green text-white px-6 py-3 rounded-full mt-4">Back to Shop</button>
          </Link>
        </div>
      </div>
    );
  }

  const isA2CowGhee = product.name.toLowerCase().includes("cow ghee");
  const isA2BuffaloGhee = product.name.toLowerCase().includes("buffalo");

  const dbVariants = (product as any).variants as Array<{ size: string; price: number; originalPrice?: number; discount?: number }> | null | undefined;
  const hasDbVariants = dbVariants && dbVariants.length > 0;

  const activeVariants = hasDbVariants ? dbVariants
    : isA2CowGhee ? A2_COW_GHEE_VARIANTS
    : isA2BuffaloGhee ? A2_BUFFALO_GHEE_VARIANTS
    : null;

  const activeVariant = activeVariants ? activeVariants[selectedVariantIdx] : null;
  const weight = activeVariant ? activeVariant.size : (selectedWeight ?? product.weightOptions?.[0]);
  const displayPrice = activeVariant ? activeVariant.price : product.price;
  const displayOriginalPrice = activeVariant ? activeVariant.originalPrice : product.originalPrice;
  const displayDiscount = activeVariant ? activeVariant.discount : (product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0);

  const dbGallery = (product as any).imageGallery as string[] | null | undefined;
  const hasDbGallery = dbGallery && dbGallery.length > 0;
  const images = hasDbGallery ? dbGallery
    : isA2CowGhee ? A2_COW_GHEE_IMAGES
    : isA2BuffaloGhee ? A2_BUFFALO_GHEE_IMAGES
    : (product.imageUrl ? [product.imageUrl, ...PRODUCT_IMAGES_FALLBACK.slice(0, 2)] : PRODUCT_IMAGES_FALLBACK);

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      addItem({
        productId: product.id,
        productName: product.name,
        price: displayPrice,
        weight,
        imageUrl: isA2CowGhee ? A2_COW_GHEE_IMAGES[0] : (product.imageUrl ?? undefined),
      });
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    for (let i = 0; i < quantity; i++) {
      addItem({
        productId: product.id,
        productName: product.name,
        price: displayPrice,
        weight,
        imageUrl: isA2CowGhee ? A2_COW_GHEE_IMAGES[0] : (product.imageUrl ?? undefined),
      });
    }
    navigate("/cart");
  };

  return (
    <div className="min-h-screen bg-[#fdf8f0] pt-20 pb-20">
      <div className="container-max px-4 py-8">
        {/* Breadcrumb */}
        <Link href="/products">
          <button className="flex items-center gap-2 text-gray-500 hover:text-dark-green mb-8 transition-colors text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Products
          </button>
        </Link>

        {/* ── PRODUCT LAYOUT ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-14">

          {/* LEFT: thumbnail strip + main image */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex gap-4"
          >
            {/* Vertical thumbnail strip — scrollable */}
            <div className="flex flex-col gap-3 flex-shrink-0 overflow-y-auto" style={{ maxHeight: "480px", scrollbarWidth: "none" }}>
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  data-testid={`button-thumbnail-${i}`}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 ${
                    activeImg === i
                      ? "border-dark-green shadow-md scale-105"
                      : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt={`View ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>

            {/* Main image */}
            <div className="flex-1 relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeImg}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.3 }}
                  className="rounded-3xl overflow-hidden bg-white shadow-xl border border-amber-100 aspect-square cursor-zoom-in relative group"
                  onClick={() => setZoomed(true)}
                >
                  <img
                    src={images[activeImg]}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 bg-white/80 backdrop-blur rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ZoomIn className="w-4 h-4 text-gray-600" />
                  </div>
                  {displayDiscount > 0 && (
                    <motion.div
                      key={displayDiscount}
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute top-4 left-4 bg-green-600 text-white font-bold px-3 py-1.5 rounded-full text-sm shadow"
                    >
                      {displayDiscount}% OFF
                    </motion.div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* RIGHT: product info */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col"
          >
            <div className="text-xs text-yellow-600 font-bold uppercase tracking-widest mb-2 bg-yellow-100 w-fit px-3 py-1 rounded-full">
              {product.category}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold text-dark-green mb-2 leading-tight" data-testid="text-product-name">
              {product.name}
            </h1>

            {/* Rating */}
            <div className="flex items-center gap-2 mb-5">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className={`w-4.5 h-4.5 ${s <= Math.round(product.rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
                ))}
              </div>
              <span className="text-sm font-semibold text-gray-700">{product.rating.toFixed(1)}</span>
              <span className="text-sm text-gray-400">({product.reviewCount} reviews)</span>
              <div className="ml-2 flex items-center gap-1 text-green-600 text-xs font-semibold">
                <CheckCircle className="w-3.5 h-3.5" /> Verified
              </div>
            </div>

            {/* Price block */}
            <div className="bg-white border border-amber-100 rounded-2xl p-5 mb-5 shadow-sm">
              <div className="flex items-baseline gap-3">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={displayPrice}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.2 }}
                    className="text-4xl font-black text-dark-green"
                    data-testid="text-product-price"
                  >
                    ₹{displayPrice.toLocaleString()}
                  </motion.span>
                </AnimatePresence>
                {displayOriginalPrice && displayOriginalPrice !== displayPrice && (
                  <>
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={displayOriginalPrice}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-lg text-gray-400 line-through"
                      >
                        ₹{Number(displayOriginalPrice).toLocaleString()}
                      </motion.span>
                    </AnimatePresence>
                    {displayDiscount > 0 && (
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={displayDiscount}
                          initial={{ scale: 0.7, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.7, opacity: 0 }}
                          className="text-xs font-bold text-white bg-green-500 px-2.5 py-1 rounded-full"
                        >
                          Save {displayDiscount}%
                        </motion.span>
                      </AnimatePresence>
                    )}
                  </>
                )}
              </div>
              <div className="text-xs text-gray-400 mt-1">Inclusive of all taxes</div>

            </div>

            {/* Variant selector for both A2 Cow Ghee and A2 Buffalo Ghee */}
            {activeVariants ? (
              <div className="mb-5">
                <div className="text-sm font-bold text-gray-700 mb-3">Select Size</div>
                <div className="grid grid-cols-4 gap-2">
                  {activeVariants.map((v, i) => {
                    const isSelected = selectedVariantIdx === i;
                    return (
                      <motion.button
                        key={v.size}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSelectedVariantIdx(i)}
                        data-testid={`button-weight-${v.size}`}
                        className={`relative flex flex-col items-center py-3 px-2 rounded-2xl border-2 transition-all overflow-hidden ${
                          isSelected
                            ? "border-dark-green bg-dark-green text-white shadow-lg"
                            : "border-amber-200 bg-white text-gray-700 hover:border-dark-green"
                        }`}
                      >
                        {/* Animated background shimmer on selected */}
                        {isSelected && (
                          <motion.div
                            className="absolute inset-0 bg-gradient-to-br from-green-600 to-dark-green opacity-100"
                            layoutId="variantBg"
                            transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                          />
                        )}
                        <span className="relative z-10 text-sm font-bold leading-tight">{v.size}</span>
                        <span className={`relative z-10 text-xs font-bold mt-0.5 ${isSelected ? "text-white/80" : "text-dark-green"}`}>
                          ₹{v.price.toLocaleString()}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Standard weight options for other products */
              product.weightOptions && product.weightOptions.length > 0 && (
                <div className="mb-5">
                  <div className="text-sm font-bold text-gray-700 mb-2">Select Size</div>
                  <div className="flex gap-2 flex-wrap">
                    {product.weightOptions.map((w) => (
                      <button
                        key={w}
                        onClick={() => setSelectedWeight(w)}
                        data-testid={`button-weight-${w}`}
                        className={`px-5 py-2.5 rounded-xl border-2 text-sm font-bold transition-all ${
                          weight === w
                            ? "border-dark-green bg-dark-green text-white shadow-md"
                            : "border-amber-200 text-gray-600 hover:border-dark-green bg-white"
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}

            {/* ── AVAILABLE OFFERS ── shown just below size selector */}
            {(() => {
              const productOffers = (allOffers as Array<typeof allOffers[0] & { offerType?: string; giftProductId?: number | null; giftVariantSize?: string | null; giftQuantity?: number; minQuantity?: number }>).filter(
                (o) => o.active && (o.productId === null || o.productId === undefined || o.productId === product.id)
              );
              if (productOffers.length === 0) return null;
              return (
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-2.5">
                    <span className="text-xs font-black text-dark-green uppercase tracking-widest">🎁 Available Offers</span>
                    <div className="flex-1 h-px bg-amber-200" />
                  </div>
                  <div className="flex flex-col gap-2.5">
                    {productOffers.map((offer) => {
                      const isBogo = offer.offerType === "bogo";
                      const isGift = offer.offerType === "gift";
                      return (
                        <motion.div
                          key={offer.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={`border-2 border-dashed rounded-2xl px-4 py-3 flex items-start gap-3 ${
                            isGift
                              ? "bg-gradient-to-r from-pink-50 to-rose-50 border-pink-300"
                              : "bg-gradient-to-r from-green-50 to-amber-50 border-green-300"
                          }`}
                        >
                          {isBogo ? (
                            <div className="flex-shrink-0 bg-purple-700 text-yellow-300 text-xs font-black px-2.5 py-1.5 rounded-xl leading-none text-center min-w-[52px]">
                              <div className="text-base leading-none">🎁</div>
                              <div className="text-[10px] mt-0.5">B1G1</div>
                            </div>
                          ) : isGift ? (
                            <div className="flex-shrink-0 bg-pink-600 text-white text-xs font-black px-2.5 py-1.5 rounded-xl leading-none text-center min-w-[52px]">
                              <div className="text-base leading-none">🎀</div>
                              <div className="text-[10px] mt-0.5">FREE</div>
                            </div>
                          ) : (
                            <div className="flex-shrink-0 bg-dark-green text-yellow-400 text-xs font-black px-2.5 py-1.5 rounded-xl leading-none text-center min-w-[52px]">
                              <div className="text-base leading-none">{offer.discountPercent}%</div>
                              <div className="text-[10px] mt-0.5">OFF</div>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-dark-green text-sm leading-tight">{offer.title}</div>
                            {offer.description && (
                              <div className="text-xs text-gray-500 mt-0.5 leading-snug">{offer.description}</div>
                            )}
                            {isBogo && (
                              <div className="text-xs text-purple-700 font-semibold mt-0.5">Buy 2 units — pay for 1, get 1 free</div>
                            )}
                            {isGift && (
                              <div className="text-xs text-pink-700 font-semibold mt-0.5">
                                Buy {offer.minQuantity ?? 1} unit{(offer.minQuantity ?? 1) > 1 ? "s" : ""} → get {offer.giftQuantity ?? 1} × {offer.giftVariantSize ?? ""} FREE as gift
                              </div>
                            )}
                            {offer.code && (
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(offer.code!);
                                  toast.success(`Coupon "${offer.code}" copied!`);
                                }}
                                className="mt-1.5 inline-flex items-center gap-1.5 bg-white border border-green-300 text-dark-green text-xs font-bold px-2.5 py-1 rounded-lg hover:bg-green-50 transition-colors"
                              >
                                <span className="tracking-widest">{offer.code}</span>
                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                  <rect x="9" y="9" width="13" height="13" rx="2" />
                                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                                </svg>
                                Use Code
                              </button>
                            )}
                          </div>
                          {offer.expiresAt && (
                            <div className="flex-shrink-0 text-right">
                              <div className="text-[10px] text-gray-400 font-medium">Ends</div>
                              <div className="text-xs font-bold text-red-500">
                                {new Date(offer.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                              </div>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Quantity */}
            <div className="flex items-center gap-4 mb-5">
              <div className="text-sm font-bold text-gray-700">Quantity</div>
              <div className="flex items-center bg-white border-2 border-amber-200 rounded-xl overflow-hidden shadow-sm">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-11 h-11 flex items-center justify-center text-gray-700 hover:bg-amber-50 text-xl font-bold transition-colors"
                >
                  −
                </button>
                <span className="w-10 text-center font-black text-dark-green text-base" data-testid="text-quantity">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-11 h-11 flex items-center justify-center text-gray-700 hover:bg-amber-50 text-xl font-bold transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            {/* CTA buttons */}
            <div className="flex gap-3 mb-6">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleAddToCart}
                data-testid="button-add-to-cart"
                className={`flex-1 py-4 rounded-2xl font-black text-base flex items-center justify-center gap-2 shadow-lg transition-all ${
                  added
                    ? "bg-green-500 text-white"
                    : "bg-white border-2 border-dark-green text-dark-green hover:bg-dark-green hover:text-white"
                }`}
              >
                <ShoppingCart className="w-5 h-5" />
                {added ? "✓ Added!" : "Add to Cart"}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleBuyNow}
                className="flex-1 py-4 rounded-2xl font-black text-base flex items-center justify-center gap-2 shadow-lg bg-dark-green hover:bg-green-800 text-white transition-all"
              >
                Buy Now →
              </motion.button>
            </div>

            {/* Trust badge strip */}
            <div className="grid grid-cols-4 gap-2 py-4 border-t border-amber-100">
              {TRUST_BADGES.map(({ icon: Icon, label, sub }) => (
                <div key={label} className="flex flex-col items-center gap-1 text-center p-2 rounded-xl hover:bg-amber-50 transition-colors cursor-default">
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mb-1">
                    <Icon className="w-5 h-5 text-dark-green" />
                  </div>
                  <div className="text-xs font-bold text-gray-700 leading-tight">{label}</div>
                  <div className="text-xs text-gray-400">{sub}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── ABOUT / DESCRIPTION ── */}
        {product.description && (
          <div className="bg-white rounded-3xl p-8 mb-10 border border-amber-100 shadow-sm">
            <h2 className="text-2xl font-bold text-dark-green mb-1">About this Product</h2>
            <div className="w-12 h-1 bg-yellow-400 rounded-full mb-5" />
            <p className="text-gray-600 leading-relaxed text-base">{product.description}</p>

            {/* Feature highlights */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              {[
                { emoji: "🐄", label: "A2 Milk Only" },
                { emoji: "🪔", label: "Bilona Churned" },
                { emoji: "✅", label: "Purity Certified" },
                { emoji: "🌿", label: "No Additives" },
              ].map(({ emoji, label }) => (
                <div key={label} className="flex items-center gap-2 bg-amber-50 rounded-xl px-3 py-2.5">
                  <span className="text-xl">{emoji}</span>
                  <span className="text-xs font-semibold text-gray-700">{label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── WRITE A REVIEW ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-7 border border-amber-100 shadow-sm"
        >
          <h2 className="text-2xl font-bold text-dark-green mb-1">Write a Review</h2>
          <div className="w-12 h-1 bg-yellow-400 rounded-full mb-5" />

          {reviewSubmitted ? (
            <div className="text-center py-8">
              <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle className="w-7 h-7 text-green-600" />
              </div>
              <h3 className="font-bold text-dark-green text-lg mb-1">Thank you!</h3>
              <p className="text-gray-500 text-sm">Your review has been submitted and will appear after approval.</p>
              <button
                onClick={() => setReviewSubmitted(false)}
                className="mt-4 text-sm text-yellow-600 font-semibold underline"
              >
                Write another review
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Star rating */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Your Rating *</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setReviewRating(s)}
                      onMouseEnter={() => setReviewHover(s)}
                      onMouseLeave={() => setReviewHover(0)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 transition-colors ${
                          s <= (reviewHover || reviewRating)
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-gray-600 self-center">
                    {["", "Poor", "Fair", "Good", "Great", "Excellent!"][reviewHover || reviewRating]}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Your Name *</label>
                  <input
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="e.g. Priya S."
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">City (optional)</label>
                  <input
                    value={reviewCity}
                    onChange={(e) => setReviewCity(e.target.value)}
                    placeholder="e.g. Mumbai"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Your Review *</label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with this product..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none"
                />
              </div>

              <button
                onClick={handleSubmitReview}
                disabled={reviewSubmitting}
                className="flex items-center gap-2 bg-dark-green text-white font-bold px-6 py-3 rounded-xl hover:bg-green-800 transition-colors disabled:opacity-60"
              >
                {reviewSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {reviewSubmitting ? "Submitting..." : "Submit Review"}
              </button>
              <p className="text-xs text-gray-400">Reviews are moderated and may appear after a short review period.</p>
            </div>
          )}
        </motion.div>

        {reviews.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-dark-green mb-1">What People Are Saying</h2>
                <div className="w-12 h-1 bg-yellow-400 rounded-full" />
              </div>
              <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-2">
                <div className="flex">
                  {[1,2,3,4,5].map(s => <Star key={s} className="w-4 h-4 fill-yellow-400 text-yellow-400" />)}
                </div>
                <span className="font-black text-dark-green text-lg">{product.rating.toFixed(1)}</span>
                <span className="text-gray-400 text-sm">/ 5</span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((review, i) => (
                <motion.div
                  key={review.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="bg-white rounded-2xl p-6 border border-amber-100 shadow-sm hover:shadow-md transition-shadow"
                  data-testid={`card-review-${review.id}`}
                >
                  <div className="text-5xl font-serif text-yellow-300 leading-none mb-2 font-black">"</div>
                  <p className="text-gray-700 text-sm leading-relaxed mb-4">{review.comment}</p>
                  <div className="flex items-center gap-1 mb-3">
                    {[1,2,3,4,5].map((s) => (
                      <Star key={s} className={`w-3.5 h-3.5 ${s <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-black text-sm flex-shrink-0"
                      style={{ background: `hsl(${(review.id * 57) % 360}, 55%, 38%)` }}
                    >
                      {review.customerName.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-gray-800 text-sm">{review.customerName}</div>
                      {review.city && <div className="text-gray-400 text-xs">{review.city}</div>}
                    </div>
                    <div className="ml-auto flex items-center gap-1 text-green-600 text-xs font-semibold">
                      <CheckCircle className="w-3.5 h-3.5" /> Verified Purchase
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Happy Customers Slider */}
      <HappyCustomersSlider />

      {/* Zoom modal */}
      <AnimatePresence>
        {zoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 cursor-zoom-out"
            onClick={() => setZoomed(false)}
          >
            <motion.img
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
              src={images[activeImg]}
              alt={product.name}
              className="max-w-full max-h-full object-contain rounded-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
