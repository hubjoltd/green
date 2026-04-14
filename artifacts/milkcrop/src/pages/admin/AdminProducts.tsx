import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, X, Star, Package, Image, GripVertical, ImagePlus, Tag, Upload, Loader2 } from "lucide-react";
import {
  useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, getListProductsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface Variant {
  size: string;
  price: number;
  originalPrice?: number;
  discount?: number;
}

interface ProductFormData {
  name: string;
  description: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
  category: string;
  stock: number;
  featured: boolean;
  weightOptions: string[];
  variants: Variant[];
  imageGallery: string[];
}

const defaultForm: ProductFormData = {
  name: "", description: "", price: 0, originalPrice: 0,
  imageUrl: "", category: "ghee", stock: 0, featured: false,
  weightOptions: [], variants: [], imageGallery: [],
};

const emptyVariant = (): Variant => ({ size: "", price: 0, originalPrice: undefined });

const A2_COW_GHEE_VARIANTS: Variant[] = [
  { size: "100ml",  price: 349,  originalPrice: 563,  discount: 38 },
  { size: "250ml",  price: 875,  originalPrice: 1287, discount: 32 },
  { size: "500ml",  price: 1750, originalPrice: 2778, discount: 37 },
  { size: "1000ml", price: 3500, originalPrice: 5150, discount: 32 },
];

const A2_BUFFALO_GHEE_VARIANTS: Variant[] = [
  { size: "100ml",  price: 187,  originalPrice: 302,  discount: 38 },
  { size: "250ml",  price: 375,  originalPrice: 595,  discount: 37 },
  { size: "500ml",  price: 750,  originalPrice: 1190, discount: 37 },
  { size: "1000ml", price: 1499, originalPrice: 2204, discount: 32 },
];

const A2_COW_GHEE_IMAGES = [
  "/a2-cow-ghee-1.webp",
  "/a2-ghee-banner.jpg",
  "/a2-cow-ghee-2.jpg",
  "/a2-cow-ghee-3.jpg",
];

const A2_BUFFALO_GHEE_IMAGES = [
  "/a2-buffalo-ghee-product.jpg",
  "/a2-buffalo-ghee-2.jpg",
  "/a2-buffalo-ghee-3.jpg",
  "/a2-buffalo-ghee-nutrition.jpg",
];

function getFallbackVariants(name: string): Variant[] {
  const lower = name.toLowerCase();
  if (lower.includes("a2 cow ghee") || lower.includes("a2cow")) return A2_COW_GHEE_VARIANTS;
  if (lower.includes("buffalo")) return A2_BUFFALO_GHEE_VARIANTS;
  return [];
}

function getFallbackGallery(name: string, imageUrl?: string | null): string[] {
  const lower = name.toLowerCase();
  if (lower.includes("a2 cow ghee") || lower.includes("a2cow")) return A2_COW_GHEE_IMAGES;
  if (lower.includes("buffalo")) return A2_BUFFALO_GHEE_IMAGES;
  return imageUrl ? [imageUrl] : [];
}

function FormInput({ label, type = "text", value, onChange, placeholder, testId }: {
  label: string; type?: string; value: string | number; onChange: (v: string) => void;
  placeholder?: string; testId?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        data-testid={testId}
        className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-white"
      />
    </div>
  );
}

export default function AdminProducts() {
  const { data: products = [], isLoading } = useListProducts();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductFormData>(defaultForm);
  const [galleryInput, setGalleryInput] = useState("");
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<"basic" | "variants" | "gallery">("basic");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const refresh = () => qc.invalidateQueries({ queryKey: getListProductsQueryKey() });

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGalleryUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${BASE}/api/upload`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const { url } = await res.json();
      setForm((f) => ({
        ...f,
        imageGallery: [...f.imageGallery, url],
        imageUrl: f.imageUrl || url,
      }));
      toast.success("Image uploaded!");
    } catch {
      toast.error("Upload failed. Try pasting a URL instead.");
    } finally {
      setGalleryUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openCreate = () => {
    setForm(defaultForm);
    setEditId(null);
    setActiveTab("basic");
    setShowForm(true);
  };

  const openEdit = (p: typeof products[0]) => {
    const dbVariants = (p.variants ?? []) as Variant[];
    const dbGallery = p.imageGallery ?? [];
    const resolvedVariants = dbVariants.length > 0 ? dbVariants : getFallbackVariants(p.name);
    const resolvedGallery = dbGallery.length > 0 ? dbGallery : getFallbackGallery(p.name, p.imageUrl);
    setForm({
      name: p.name,
      description: p.description ?? "",
      price: p.price,
      originalPrice: p.originalPrice ?? 0,
      imageUrl: resolvedGallery[0] ?? p.imageUrl ?? "",
      category: p.category,
      stock: p.stock,
      featured: p.featured,
      weightOptions: p.weightOptions ?? [],
      variants: resolvedVariants,
      imageGallery: resolvedGallery,
    });
    setEditId(p.id);
    setActiveTab("basic");
    setShowForm(true);
  };

  const handleSubmit = () => {
    const data = {
      data: {
        ...form,
        price: Number(form.price),
        originalPrice: Number(form.originalPrice) || undefined,
        stock: Number(form.stock),
        variants: form.variants.filter((v) => v.size.trim() && v.price > 0).map((v) => ({
          size: v.size.trim(),
          price: Number(v.price),
          originalPrice: v.originalPrice ? Number(v.originalPrice) : undefined,
          discount: v.discount ? Number(v.discount) : undefined,
        })),
        imageGallery: form.imageGallery.filter(Boolean),
      },
    };
    if (editId !== null) {
      updateProduct.mutate({ id: editId, ...data }, { onSuccess: () => { refresh(); setShowForm(false); } });
    } else {
      createProduct.mutate(data, { onSuccess: () => { refresh(); setShowForm(false); } });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this product?")) return;
    deleteProduct.mutate({ id }, { onSuccess: refresh });
  };

  const addGalleryImage = () => {
    if (galleryInput.trim()) {
      setForm((f) => ({
        ...f,
        imageGallery: [...f.imageGallery, galleryInput.trim()],
        imageUrl: f.imageUrl || galleryInput.trim(),
      }));
      setGalleryInput("");
    }
  };

  const updateVariant = (idx: number, field: keyof Variant, value: string) => {
    setForm((f) => {
      const updated = [...f.variants];
      updated[idx] = { ...updated[idx], [field]: field === "size" ? value : Number(value) || 0 };
      return { ...f, variants: updated };
    });
  };

  const removeVariant = (idx: number) =>
    setForm((f) => ({ ...f, variants: f.variants.filter((_, i) => i !== idx) }));

  const TABS = [
    { id: "basic" as const, label: "Basic Info", icon: Package },
    { id: "variants" as const, label: `Variants (${form.variants.length})`, icon: Tag },
    { id: "gallery" as const, label: `Gallery (${form.imageGallery.length})`, icon: Image },
  ];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Products</h1>
          <p className="text-green-300">{products.length} products in inventory</p>
        </div>
        <button
          onClick={openCreate}
          data-testid="button-add-product"
          className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-colors shadow-md"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="bg-white rounded-2xl h-48 animate-pulse" />)}
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                  <th className="px-5 py-3 text-left">Product</th>
                  <th className="px-5 py-3 text-left">Category</th>
                  <th className="px-5 py-3 text-left">Price</th>
                  <th className="px-5 py-3 text-left">Stock</th>
                  <th className="px-5 py-3 text-left">Variants</th>
                  <th className="px-5 py-3 text-left">Gallery</th>
                  <th className="px-5 py-3 text-left">Rating</th>
                  <th className="px-5 py-3 text-left">Featured</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map((product) => (
                  <motion.tr
                    key={product.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-gray-50"
                    data-testid={`row-product-${product.id}`}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 overflow-hidden flex-shrink-0">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-5 h-5 text-amber-400 m-auto mt-2.5" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-800 text-sm">{product.name}</div>
                          <div className="text-xs text-gray-500 truncate max-w-48">{product.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2 py-1 rounded-full capitalize">
                        {product.category}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-gray-800 text-sm">₹{product.price}</div>
                      {product.originalPrice && <div className="text-xs text-gray-400 line-through">₹{product.originalPrice}</div>}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`font-semibold text-sm ${product.stock < 10 ? "text-red-600" : "text-gray-800"}`}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {product.variants && product.variants.length > 0 ? (
                        <span className="bg-purple-100 text-purple-700 text-xs font-semibold px-2 py-1 rounded-full">
                          {product.variants.length} variant{product.variants.length !== 1 ? "s" : ""}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {product.imageGallery && product.imageGallery.length > 0 ? (
                        <div className="flex -space-x-1">
                          {product.imageGallery.slice(0, 3).map((img, i) => (
                            <img key={i} src={img} alt="" className="w-7 h-7 rounded-lg object-cover border-2 border-white" />
                          ))}
                          {product.imageGallery.length > 3 && (
                            <div className="w-7 h-7 rounded-lg bg-amber-100 border-2 border-white flex items-center justify-center text-xs font-bold text-amber-700">
                              +{product.imageGallery.length - 3}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                        <span className="text-sm font-medium text-gray-800">{product.rating.toFixed(1)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${product.featured ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
                        {product.featured ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEdit(product)}
                          data-testid={`button-edit-product-${product.id}`}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          data-testid={`button-delete-product-${product.id}`}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Product Form Modal ── */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl"
            >
              {/* Modal header */}
              <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100 flex-shrink-0">
                <h2 className="text-xl font-bold text-dark-green">{editId ? "Edit Product" : "Add Product"}</h2>
                <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tab switcher */}
              <div className="flex border-b border-gray-100 px-7 flex-shrink-0">
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`flex items-center gap-1.5 px-4 py-3 text-sm font-semibold border-b-2 transition-colors -mb-px ${
                      activeTab === id
                        ? "border-dark-green text-dark-green"
                        : "border-transparent text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {label}
                  </button>
                ))}
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto px-7 py-5">

                {/* ── BASIC INFO TAB ── */}
                {activeTab === "basic" && (
                  <div className="space-y-4">
                    <FormInput
                      label="Product Name" value={form.name}
                      onChange={(v) => setForm({ ...form, name: v })}
                      placeholder="e.g. A2 Cow Ghee"
                      testId="input-product-name"
                    />

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                      <textarea
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        rows={3}
                        placeholder="Describe this product..."
                        className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormInput
                        label="Selling Price (₹)" type="number" value={form.price}
                        onChange={(v) => setForm({ ...form, price: Number(v) })}
                        testId="input-product-price"
                      />
                      <FormInput
                        label="Original / MRP (₹)" type="number" value={form.originalPrice}
                        onChange={(v) => setForm({ ...form, originalPrice: Number(v) })}
                        testId="input-product-originalPrice"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormInput
                        label="Stock Quantity" type="number" value={form.stock}
                        onChange={(v) => setForm({ ...form, stock: Number(v) })}
                        testId="input-product-stock"
                      />
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
                        <select
                          value={form.category}
                          onChange={(e) => setForm({ ...form, category: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                        >
                          <option value="ghee">Ghee</option>
                          <option value="butter">Butter</option>
                          <option value="paneer">Paneer</option>
                          <option value="milk">Milk</option>
                          <option value="curd">Curd</option>
                        </select>
                      </div>
                    </div>

                    <label className="flex items-center gap-3 cursor-pointer select-none bg-amber-50 rounded-xl px-4 py-3">
                      <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                        className="w-4 h-4 rounded accent-dark-green"
                      />
                      <div>
                        <div className="text-sm font-semibold text-gray-700">Featured Product</div>
                        <div className="text-xs text-gray-400">Shown on the homepage hero section</div>
                      </div>
                    </label>
                  </div>
                )}

                {/* ── VARIANTS TAB ── */}
                {activeTab === "variants" && (
                  <div className="space-y-4">
                    <div className="bg-amber-50 rounded-xl p-3 text-xs text-amber-700 font-medium">
                      Variants let customers choose a weight/size. Each variant can have its own price. These replace the basic price on the product detail page.
                    </div>

                    {form.variants.length === 0 ? (
                      <div className="text-center py-8 text-gray-400">
                        <Tag className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                        <div className="text-sm">No variants yet. Click below to add one.</div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* Header */}
                        <div className="grid grid-cols-12 gap-2 px-3 text-xs font-bold text-gray-500 uppercase tracking-wider">
                          <div className="col-span-3">Size / Weight</div>
                          <div className="col-span-3">Sell Price ₹</div>
                          <div className="col-span-3">MRP / Original ₹</div>
                          <div className="col-span-2">Discount %</div>
                          <div className="col-span-1" />
                        </div>
                        {form.variants.map((v, idx) => (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-xl px-3 py-2.5 border border-gray-200"
                          >
                            <div className="col-span-3">
                              <input
                                value={v.size}
                                onChange={(e) => updateVariant(idx, "size", e.target.value)}
                                placeholder="e.g. 500g"
                                className="w-full px-3 py-2 rounded-lg border border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                              />
                            </div>
                            <div className="col-span-3">
                              <input
                                type="number"
                                value={v.price || ""}
                                onChange={(e) => updateVariant(idx, "price", e.target.value)}
                                placeholder="0"
                                className="w-full px-3 py-2 rounded-lg border border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                              />
                            </div>
                            <div className="col-span-3">
                              <input
                                type="number"
                                value={v.originalPrice || ""}
                                onChange={(e) => updateVariant(idx, "originalPrice", e.target.value)}
                                placeholder="0"
                                className="w-full px-3 py-2 rounded-lg border border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                              />
                            </div>
                            <div className="col-span-2">
                              <input
                                type="number"
                                value={v.discount || ""}
                                onChange={(e) => updateVariant(idx, "discount", e.target.value)}
                                placeholder="0"
                                className="w-full px-3 py-2 rounded-lg border border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                              />
                            </div>
                            <div className="col-span-1 flex justify-end">
                              <button
                                onClick={() => removeVariant(idx)}
                                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, emptyVariant()] }))}
                      className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-amber-300 text-amber-700 font-semibold text-sm py-3 rounded-xl hover:border-amber-400 hover:bg-amber-50 transition-colors"
                    >
                      <Plus className="w-4 h-4" /> Add Variant
                    </button>

                    {form.variants.length > 0 && (
                      <div className="bg-green-50 rounded-xl p-3 text-xs text-green-700">
                        <strong>Preview on website:</strong> Customers will see {form.variants.length} size option{form.variants.length !== 1 ? "s" : ""} — {form.variants.map((v) => v.size).filter(Boolean).join(", ")}.
                      </div>
                    )}
                  </div>
                )}

                {/* ── GALLERY TAB ── */}
                {activeTab === "gallery" && (
                  <div className="space-y-4">
                    <div className="bg-amber-50 rounded-xl p-3 text-xs text-amber-700 font-medium">
                      The first image becomes the main product image. All images appear in the gallery carousel on the product detail page.
                    </div>

                    {/* Add new image */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Add Image</label>

                      {/* Upload from device */}
                      <div className="mb-3">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUploadFile}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={galleryUploading}
                          className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-amber-300 rounded-xl py-3 text-sm font-semibold text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-60"
                        >
                          {galleryUploading
                            ? <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</>
                            : <><Upload className="w-4 h-4" /> Upload from Device</>
                          }
                        </button>
                        <p className="text-xs text-gray-400 mt-1 text-center">JPG, PNG, WebP up to 10MB</p>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
                        <div className="flex-1 h-px bg-gray-200" />
                        or paste a URL
                        <div className="flex-1 h-px bg-gray-200" />
                      </div>

                      <div className="flex gap-2">
                        <input
                          value={galleryInput}
                          onChange={(e) => setGalleryInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && addGalleryImage()}
                          placeholder="https://example.com/image.jpg"
                          className="flex-1 px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                        />
                        <button
                          onClick={addGalleryImage}
                          className="flex items-center gap-1.5 bg-dark-green text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors"
                        >
                          <ImagePlus className="w-4 h-4" /> Add
                        </button>
                      </div>
                    </div>

                    {/* Gallery grid */}
                    {form.imageGallery.length === 0 ? (
                      <div className="text-center py-10 text-gray-400">
                        <Image className="w-12 h-12 mx-auto mb-2 text-gray-200" />
                        <div className="text-sm">No images yet. Add URLs above.</div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-3">
                        {form.imageGallery.map((url, idx) => (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="relative group"
                          >
                            <div className={`rounded-xl overflow-hidden border-2 ${idx === 0 ? "border-yellow-400" : "border-gray-200"} aspect-square`}>
                              <img
                                src={url}
                                alt={`Gallery ${idx + 1}`}
                                className="w-full h-full object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).src = "https://placehold.co/200x200?text=Invalid+URL"; }}
                              />
                            </div>
                            {idx === 0 && (
                              <div className="absolute top-1.5 left-1.5 bg-yellow-400 text-gray-900 text-xs font-bold px-2 py-0.5 rounded-full">
                                Main
                              </div>
                            )}
                            <button
                              onClick={() => {
                                const updated = form.imageGallery.filter((_, i) => i !== idx);
                                setForm({ ...form, imageGallery: updated, imageUrl: updated[0] ?? "" });
                              }}
                              className="absolute top-1.5 right-1.5 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
                            >
                              <X className="w-3 h-3" />
                            </button>
                            {idx > 0 && (
                              <button
                                onClick={() => {
                                  const updated = [...form.imageGallery];
                                  [updated[0], updated[idx]] = [updated[idx], updated[0]];
                                  setForm({ ...form, imageGallery: updated, imageUrl: updated[0] });
                                }}
                                className="absolute bottom-1.5 left-1.5 text-xs bg-white text-dark-green font-semibold px-2 py-0.5 rounded-full border border-green-200 opacity-0 group-hover:opacity-100 transition-opacity shadow"
                              >
                                Set main
                              </button>
                            )}
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {/* imageUrl sync note */}
                    {form.imageGallery.length > 0 && (
                      <div className="text-xs text-gray-500">
                        Main image (used as thumbnail): <span className="font-medium text-gray-700 break-all">{form.imageGallery[0]}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer actions */}
              <div className="flex gap-3 px-7 py-5 border-t border-gray-100 flex-shrink-0">
                <button
                  onClick={handleSubmit}
                  disabled={createProduct.isPending || updateProduct.isPending}
                  data-testid="button-save-product"
                  className="flex-1 bg-dark-green text-white font-bold py-3 rounded-xl hover:bg-green-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {(createProduct.isPending || updateProduct.isPending)
                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving...</>
                    : editId ? "Update Product" : "Create Product"}
                </button>
                <button
                  onClick={() => setShowForm(false)}
                  className="px-6 border-2 border-gray-200 text-gray-700 font-semibold py-3 rounded-xl hover:border-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
