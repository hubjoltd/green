import { useState } from "react";
import { motion } from "framer-motion";
import { Search, SlidersHorizontal } from "lucide-react";
import { useListProducts } from "@workspace/api-client-react";
import ProductCard from "@/components/ProductCard";

const CATEGORIES = ["All", "ghee"];
const CATEGORY_LABELS: Record<string, string> = {
  All: "All Products",
  ghee: "Ghee",
};

export default function Products() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const { data: products = [], isLoading } = useListProducts();

  const filtered = products.filter((p) => {
    const matchesCategory = activeCategory === "All" || p.category === activeCategory;
    const matchesSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-amber-50 pt-24 pb-20">
      {/* Header */}
      <div className="bg-dark-green py-16 -mt-24 pt-40 mb-10">
        <div className="container-max px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-block bg-yellow-400/20 text-yellow-300 text-xs font-bold px-4 py-1.5 rounded-full tracking-wider uppercase mb-4">
              Pure Farm Products
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">Our Products</h1>
            <p className="text-green-200 max-w-xl mx-auto">
              Every product is made with care, tested for purity, and delivered fresh. No shortcuts, no compromises.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="container-max px-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          {/* Category tabs */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                data-testid={`button-filter-${cat}`}
                className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                  activeCategory === cat
                    ? "bg-dark-green text-white shadow-md"
                    : "bg-white text-gray-600 hover:bg-amber-100 border border-amber-200"
                }`}
              >
                {CATEGORY_LABELS[cat] ?? cat}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              data-testid="input-search-products"
              className="pl-9 pr-4 py-2 rounded-full border border-amber-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 w-48"
            />
          </div>
        </div>

        {/* Count */}
        <div className="text-sm text-gray-500 mb-6">
          Showing {filtered.length} product{filtered.length !== 1 ? "s" : ""}
          {activeCategory !== "All" && ` in ${CATEGORY_LABELS[activeCategory]}`}
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1,2,3,4,5,6].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-80 animate-pulse border border-amber-100" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filtered.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-xl font-bold text-dark-green mb-2">No products found</h3>
            <p className="text-gray-500">Try a different category or search term</p>
          </div>
        )}
      </div>
    </div>
  );
}
