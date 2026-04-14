import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, X, Tag, Copy, Check, Gift, Package } from "lucide-react";
import {
  useListOffers, useCreateOffer, useUpdateOffer, useDeleteOffer, getListOffersQueryKey,
  useListProducts,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface OfferFormData {
  title: string;
  description: string;
  code: string;
  offerType: "discount" | "bogo" | "gift";
  discountPercent: number;
  imageUrl: string;
  productId: number | null;
  minQuantity: number;
  giftProductId: number | null;
  giftVariantSize: string;
  giftQuantity: number;
  giftPrice: number;
  active: boolean;
  expiresAt: string;
}

const defaultForm: OfferFormData = {
  title: "", description: "", code: "", offerType: "discount", discountPercent: 0, imageUrl: "",
  productId: null, minQuantity: 1, giftProductId: null, giftVariantSize: "", giftQuantity: 1, giftPrice: 0,
  active: true, expiresAt: "",
};

export default function AdminOffers() {
  const { data: offers = [], isLoading } = useListOffers();
  const { data: products = [] } = useListProducts();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<OfferFormData>(defaultForm);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const qc = useQueryClient();

  const createOffer = useCreateOffer();
  const updateOffer = useUpdateOffer();
  const deleteOffer = useDeleteOffer();

  const refresh = () => qc.invalidateQueries({ queryKey: getListOffersQueryKey() });

  const openCreate = () => { setForm(defaultForm); setEditId(null); setShowForm(true); };
  const openEdit = (o: typeof offers[0] & { code?: string | null; productId?: number | null; offerType?: string; minQuantity?: number; giftProductId?: number | null; giftVariantSize?: string | null; giftQuantity?: number; giftPrice?: number | null }) => {
    const ot = (o.offerType === "bogo" ? "bogo" : o.offerType === "gift" ? "gift" : "discount") as "discount" | "bogo" | "gift";
    setForm({
      title: o.title,
      description: o.description ?? "",
      code: o.code ?? "",
      offerType: ot,
      discountPercent: o.discountPercent,
      imageUrl: o.imageUrl ?? "",
      productId: o.productId ?? null,
      minQuantity: o.minQuantity ?? 1,
      giftProductId: o.giftProductId ?? null,
      giftVariantSize: o.giftVariantSize ?? "",
      giftQuantity: o.giftQuantity ?? 1,
      giftPrice: o.giftPrice ?? 0,
      active: o.active,
      expiresAt: o.expiresAt ? new Date(o.expiresAt).toISOString().slice(0, 10) : "",
    });
    setEditId(o.id);
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (form.offerType === "bogo" && !form.productId) {
      toast.error("Buy One Get One Free requires a specific product to be selected.");
      return;
    }
    if (form.offerType === "gift" && (!form.productId || !form.giftProductId)) {
      toast.error("Gift with Purchase requires both a trigger product and a gift product.");
      return;
    }
    const payload: Record<string, unknown> = {
      title: form.title,
      description: form.description,
      code: form.code.trim().toUpperCase() || undefined,
      offerType: form.offerType,
      discountPercent: form.offerType === "bogo" || form.offerType === "gift" ? 0 : Number(form.discountPercent),
      imageUrl: form.imageUrl || undefined,
      productId: form.productId ?? undefined,
      active: form.active,
      expiresAt: form.expiresAt || undefined,
    };
    if (form.offerType === "gift") {
      payload.minQuantity = Number(form.minQuantity) || 1;
      payload.giftProductId = form.giftProductId;
      payload.giftVariantSize = form.giftVariantSize || undefined;
      payload.giftQuantity = Number(form.giftQuantity) || 1;
      payload.giftPrice = form.giftPrice ? Number(form.giftPrice) : undefined;
    }
    if (editId !== null) {
      updateOffer.mutate({ id: editId, data: payload as Parameters<typeof updateOffer.mutate>[0]["data"] }, { onSuccess: () => { refresh(); setShowForm(false); } });
    } else {
      createOffer.mutate({ data: payload as Parameters<typeof createOffer.mutate>[0]["data"] }, { onSuccess: () => { refresh(); setShowForm(false); } });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this offer?")) return;
    deleteOffer.mutate({ id }, { onSuccess: refresh });
  };

  const copyCode = (code: string, id: number) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success("Coupon code copied!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  type OfferWithExtra = typeof offers[0] & { code?: string | null; productId?: number | null; offerType?: string };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Offers & Coupons</h1>
          <p className="text-green-300">{offers.length} offers configured</p>
        </div>
        <button
          onClick={openCreate}
          data-testid="button-add-offer"
          className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-colors shadow-md"
        >
          <Plus className="w-4 h-4" /> Add Offer
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1,2].map(i => <div key={i} className="bg-white rounded-2xl h-40 animate-pulse" />)}
        </div>
      ) : offers.length === 0 ? (
        <div className="text-center py-20 bg-white/10 rounded-2xl">
          <Tag className="w-12 h-12 text-green-400 mx-auto mb-3" />
          <div className="text-white font-bold text-lg mb-1">No offers yet</div>
          <div className="text-green-300 text-sm">Create your first offer to attract customers</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(offers as OfferWithExtra[]).map((offer, i) => {
            const productName = offer.productId
              ? products.find((p) => p.id === offer.productId)?.name
              : null;
            return (
              <motion.div
                key={offer.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
                data-testid={`card-offer-${offer.id}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${offer.offerType === "bogo" ? "bg-purple-100" : offer.offerType === "gift" ? "bg-pink-100" : "bg-yellow-100"}`}>
                      {offer.offerType === "bogo" ? <Gift className="w-5 h-5 text-purple-600" />
                        : offer.offerType === "gift" ? <Package className="w-5 h-5 text-pink-600" />
                        : <Tag className="w-5 h-5 text-yellow-600" />
                      }
                    </div>
                    <div>
                      <div className="font-bold text-gray-800">{offer.title}</div>
                      <div className="text-xs text-gray-500">
                        {offer.offerType === "bogo"
                          ? `Buy 1 Get 1 Free${productName ? ` on ${productName}` : ""}`
                          : offer.offerType === "gift"
                            ? (() => {
                                const giftProd = (offer as { giftProductId?: number | null }).giftProductId
                                  ? products.find((p) => p.id === (offer as { giftProductId?: number | null }).giftProductId)?.name
                                  : null;
                                const size = (offer as { giftVariantSize?: string | null }).giftVariantSize;
                                const minQty = (offer as { minQuantity?: number }).minQuantity ?? 1;
                                return `Buy ${minQty}× ${productName ?? "product"} → get ${giftProd ?? "gift"}${size ? ` ${size}` : ""} free`;
                              })()
                          : `${offer.discountPercent}% off${productName ? ` on ${productName}` : " all products"}`
                        }
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(offer)} data-testid={`button-edit-offer-${offer.id}`} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(offer.id)} data-testid={`button-delete-offer-${offer.id}`} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {offer.description && <p className="text-sm text-gray-600 mb-3">{offer.description}</p>}

                {/* Coupon code badge */}
                {offer.code && (
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex items-center gap-1.5 bg-amber-50 border border-dashed border-amber-300 rounded-lg px-3 py-1.5 font-mono font-bold text-sm text-amber-700 tracking-widest">
                      <Tag className="w-3.5 h-3.5" />
                      {offer.code}
                    </div>
                    <button
                      onClick={() => copyCode(offer.code!, offer.id)}
                      className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      title="Copy code"
                    >
                      {copiedId === offer.id ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-3 flex-wrap">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${offer.active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
                    {offer.active ? "Active" : "Inactive"}
                  </span>
                  {offer.offerType === "bogo" && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 flex items-center gap-1">
                      <Gift className="w-3 h-3" /> Buy 1 Get 1 Free
                    </span>
                  )}
                  {offer.offerType === "gift" && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-pink-100 text-pink-700 flex items-center gap-1">
                      <Package className="w-3 h-3" /> Gift with Purchase
                    </span>
                  )}
                  {!offer.code && (offer as any).offerType === "gift" ? (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-pink-100 text-pink-700 flex items-center gap-1">
                      🎀 Auto Apply — FREE for all
                    </span>
                  ) : !offer.code ? (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                      No coupon code
                    </span>
                  ) : null}
                  {offer.expiresAt && (
                    <span className="text-xs text-gray-500">
                      Expires: {new Date(offer.expiresAt).toLocaleDateString("en-IN")}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Form Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-dark-green">{editId ? "Edit Offer" : "Add Offer"}</h2>
                <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-xl"><X className="w-5 h-5" /></button>
              </div>
              <div className="space-y-4">
                {/* Offer Type Toggle */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Offer Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, offerType: "discount" })}
                      className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl border-2 text-xs font-semibold transition-colors ${
                        form.offerType === "discount"
                          ? "border-yellow-400 bg-yellow-50 text-yellow-700"
                          : "border-gray-200 text-gray-500 hover:border-gray-300"
                      }`}
                    >
                      <Tag className="w-4 h-4" /> % Discount
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, offerType: "bogo" })}
                      className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl border-2 text-xs font-semibold transition-colors ${
                        form.offerType === "bogo"
                          ? "border-purple-400 bg-purple-50 text-purple-700"
                          : "border-gray-200 text-gray-500 hover:border-gray-300"
                      }`}
                    >
                      <Gift className="w-4 h-4" /> Buy 1 Get 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, offerType: "gift" })}
                      className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl border-2 text-xs font-semibold transition-colors ${
                        form.offerType === "gift"
                          ? "border-pink-400 bg-pink-50 text-pink-700"
                          : "border-gray-200 text-gray-500 hover:border-gray-300"
                      }`}
                    >
                      <Package className="w-4 h-4" /> Gift w/ Purchase
                    </button>
                  </div>
                  {form.offerType === "bogo" && (
                    <p className="text-xs text-purple-600 mt-1.5 bg-purple-50 rounded-lg px-3 py-2">
                      Customer buys 2 units → pays for 1, gets 1 free. Requires a product to be selected below.
                    </p>
                  )}
                  {form.offerType === "gift" && (
                    <p className="text-xs text-pink-600 mt-1.5 bg-pink-50 rounded-lg px-3 py-2">
                      Buy X units of a product → get a different product free as a gift.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Title</label>
                  <input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    data-testid="input-offer-title"
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={2}
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none"
                  />
                </div>

                {/* Coupon code */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Coupon Code <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <input
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, "") })}
                    placeholder={form.offerType === "gift" ? "Leave empty → auto-applies to all orders" : "e.g. BOGO1, FREEONGHEE"}
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-yellow-400 uppercase"
                  />
                  {form.offerType === "gift" ? (
                    <p className="text-xs mt-1 font-semibold text-pink-600">
                      🎀 Leave empty = FREE GIFT auto-added to every cart (no coupon needed). Add a code to make it coupon-only.
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400 mt-1">Customers enter this code at checkout to claim the offer</p>
                  )}
                </div>

                {/* Discount % — only for percentage discount type */}
                {form.offerType === "discount" && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Discount %</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={form.discountPercent}
                      onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })}
                      data-testid="input-offer-discount"
                      className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                    />
                  </div>
                )}

                {/* Product selector */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    {form.offerType === "gift" ? "Trigger Product" : "Applies To"}{" "}
                    {form.offerType === "bogo" && <span className="text-red-500 font-normal">(required for Buy 1 Get 1)</span>}
                    {form.offerType === "gift" && <span className="text-red-500 font-normal">(required — customer must buy this)</span>}
                    {form.offerType === "discount" && <span className="text-gray-400 font-normal">(leave blank = all products)</span>}
                  </label>
                  <select
                    value={form.productId ?? ""}
                    onChange={(e) => setForm({ ...form, productId: e.target.value ? Number(e.target.value) : null })}
                    className={`w-full px-4 py-2.5 rounded-xl border-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-white ${
                      form.offerType === "bogo" ? "border-purple-300" : form.offerType === "gift" ? "border-pink-300" : "border-amber-200"
                    }`}
                  >
                    <option value="">{form.offerType === "bogo" || form.offerType === "gift" ? "— Select a product —" : "All Products"}</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                {/* Gift with Purchase — extra fields */}
                {form.offerType === "gift" && (
                  <div className="space-y-4 bg-pink-50 rounded-2xl p-4 border border-pink-200">
                    <p className="text-xs font-bold text-pink-700 uppercase tracking-wide">Gift Details</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Min Qty to Qualify</label>
                        <input
                          type="number" min={1}
                          value={form.minQuantity}
                          onChange={(e) => setForm({ ...form, minQuantity: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-xl border-2 border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                        <p className="text-xs text-gray-400 mt-0.5">e.g. 2 → buy 2 units</p>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Gift Quantity (free)</label>
                        <input
                          type="number" min={1}
                          value={form.giftQuantity}
                          onChange={(e) => setForm({ ...form, giftQuantity: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-xl border-2 border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                        <p className="text-xs text-gray-400 mt-0.5">e.g. 1 → 1 jar free</p>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Gift Product <span className="text-red-500">(required)</span></label>
                      <select
                        value={form.giftProductId ?? ""}
                        onChange={(e) => setForm({ ...form, giftProductId: e.target.value ? Number(e.target.value) : null })}
                        className="w-full px-3 py-2 rounded-xl border-2 border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white"
                      >
                        <option value="">— Select gift product —</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Gift Size / Variant</label>
                        <input
                          value={form.giftVariantSize}
                          onChange={(e) => setForm({ ...form, giftVariantSize: e.target.value })}
                          placeholder="e.g. 500ml"
                          className="w-full px-3 py-2 rounded-xl border-2 border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Gift MRP (₹)</label>
                        <input
                          type="number" min={0}
                          value={form.giftPrice || ""}
                          onChange={(e) => setForm({ ...form, giftPrice: Number(e.target.value) })}
                          placeholder="e.g. 875"
                          className="w-full px-3 py-2 rounded-xl border-2 border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                        <p className="text-xs text-gray-400 mt-0.5">Used for discount calc</p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Expires At</label>
                  <input
                    type="date"
                    value={form.expiresAt}
                    onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                </div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="w-4 h-4 rounded"
                  />
                  <span className="text-sm font-semibold text-gray-700">Active</span>
                </label>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={handleSubmit}
                    disabled={createOffer.isPending || updateOffer.isPending}
                    data-testid="button-save-offer"
                    className="flex-1 bg-dark-green text-white font-bold py-3 rounded-xl hover:bg-green-800 transition-colors disabled:opacity-50"
                  >
                    {editId ? "Update" : "Create"} Offer
                  </button>
                  <button
                    onClick={() => setShowForm(false)}
                    className="px-5 border-2 border-gray-200 font-semibold py-3 rounded-xl hover:border-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
