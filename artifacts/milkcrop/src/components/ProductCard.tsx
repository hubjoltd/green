import { motion } from "framer-motion";
import { ShoppingCart, Star } from "lucide-react";
import { Link } from "wouter";
import { useCart } from "@/context/CartContext";

interface ProductVariant {
  size: string;
  price: number;
}

interface Product {
  id: number;
  name: string;
  price: number;
  originalPrice?: number;
  imageUrl?: string;
  rating: number;
  reviewCount: number;
  category: string;
  weightOptions?: string[];
  featured?: boolean;
  variants?: ProductVariant[];
}

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addItem } = useCart();
  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    // Use the first variant's size and price for accuracy; fall back to base product price
    const firstVariant = product.variants?.[0];
    addItem({
      productId: product.id,
      productName: product.name,
      price: firstVariant?.price ?? product.price,
      weight: firstVariant?.size ?? product.weightOptions?.[0],
      imageUrl: product.imageUrl,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="hover-lift"
    >
      <Link href={`/products/${product.id}`} data-testid={`card-product-${product.id}`}>
        <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-amber-100 cursor-pointer group">
          {/* Image */}
          <div className="relative overflow-hidden bg-amber-50 aspect-square">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl">🫙</div>
            )}
            {discount > 0 && (
              <div className="absolute top-3 left-3 bg-green-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                {discount}% OFF
              </div>
            )}
            {product.featured && (
              <div className="absolute top-3 right-3 bg-yellow-400 text-gray-900 text-xs font-bold px-2.5 py-1 rounded-full">
                BESTSELLER
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-4">
            <h3 className="font-semibold text-gray-900 mb-1 text-base leading-tight" data-testid={`text-product-name-${product.id}`}>
              {product.name}
            </h3>

            {/* Rating */}
            <div className="flex items-center gap-1 mb-3">
              <div className="flex">
                {[1,2,3,4,5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3.5 h-3.5 ${star <= Math.round(product.rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
                  />
                ))}
              </div>
              <span className="text-xs text-gray-500">({product.reviewCount})</span>
            </div>

            {/* Price */}
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg font-bold text-dark-green" data-testid={`text-price-${product.id}`}>
                ₹{product.price}
              </span>
              {product.originalPrice && (
                <span className="text-sm text-gray-400 line-through">₹{product.originalPrice}</span>
              )}
            </div>

            {/* Weight options */}
            {product.weightOptions && product.weightOptions.length > 0 && (
              <div className="flex gap-1.5 mb-3 flex-wrap">
                {product.weightOptions.map((w) => (
                  <span key={w} className="text-xs border border-amber-200 text-gray-600 px-2 py-0.5 rounded-full">
                    {w}
                  </span>
                ))}
              </div>
            )}

            <button
              onClick={handleAddToCart}
              data-testid={`button-add-to-cart-${product.id}`}
              className="w-full bg-dark-green hover:bg-green-800 text-white font-semibold text-sm py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              Add to Cart
            </button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
