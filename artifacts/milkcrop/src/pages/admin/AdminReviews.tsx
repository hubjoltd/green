import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, X, Star, MessageSquare } from "lucide-react";
import {
  useListReviews,
  useCreateReview,
  useDeleteReview,
  useUpdateReviewFeatured,
  getListReviewsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface ReviewFormData {
  customerName: string;
  city: string;
  rating: number;
  comment: string;
  imageUrl: string;
}

const defaultForm: ReviewFormData = {
  customerName: "",
  city: "",
  rating: 5,
  comment: "",
  imageUrl: "",
};

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`w-4 h-4 ${s <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
        />
      ))}
    </div>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className="focus:outline-none"
        >
          <Star
            className={`w-6 h-6 transition-colors ${s <= value ? "fill-yellow-400 text-yellow-400" : "text-gray-300 hover:text-yellow-300"}`}
          />
        </button>
      ))}
    </div>
  );
}

export default function AdminReviews() {
  const { data: reviews = [], isLoading } = useListReviews();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ReviewFormData>(defaultForm);
  const qc = useQueryClient();

  const createReview = useCreateReview();
  const deleteReview = useDeleteReview();
  const updateFeatured = useUpdateReviewFeatured();

  const refresh = () => qc.invalidateQueries({ queryKey: getListReviewsQueryKey() });

  const handleSubmit = () => {
    createReview.mutate(
      {
        data: {
          customerName: form.customerName,
          city: form.city || undefined,
          rating: form.rating,
          comment: form.comment,
          imageUrl: form.imageUrl || undefined,
        },
      },
      {
        onSuccess: () => {
          refresh();
          setShowForm(false);
          setForm(defaultForm);
        },
      }
    );
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this review?")) return;
    deleteReview.mutate({ id }, { onSuccess: refresh });
  };

  const handleToggleFeatured = (id: number, current: boolean) => {
    updateFeatured.mutate(
      { id, data: { featured: !current } },
      { onSuccess: refresh }
    );
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Reviews</h1>
          <p className="text-green-300">{reviews.length} reviews total</p>
        </div>
        <button
          onClick={() => { setForm(defaultForm); setShowForm(true); }}
          className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-colors shadow-md"
        >
          <Plus className="w-4 h-4" /> Add Review
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl h-40 animate-pulse" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-20 bg-white/10 rounded-2xl">
          <MessageSquare className="w-12 h-12 text-green-400 mx-auto mb-3" />
          <div className="text-white font-bold text-lg mb-1">No reviews yet</div>
          <div className="text-green-300 text-sm">Add the first customer review to build trust</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((review, i) => (
            <motion.div
              key={review.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  {review.imageUrl ? (
                    <img
                      src={review.imageUrl}
                      alt={review.customerName}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-lg">
                      {review.customerName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="font-bold text-gray-800">{review.customerName}</div>
                    {review.city && (
                      <div className="text-xs text-gray-500">{review.city}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleFeatured(review.id, review.featured)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                      review.featured
                        ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                  >
                    {review.featured ? "★ Featured" : "Feature"}
                  </button>
                  <button
                    onClick={() => handleDelete(review.id)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <StarRating rating={review.rating} />
              <p className="mt-2 text-sm text-gray-600 leading-relaxed line-clamp-3">{review.comment}</p>

              {review.createdAt && (
                <div className="mt-3 text-xs text-gray-400">
                  {new Date(review.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric", month: "short", year: "numeric",
                  })}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Add Review Modal */}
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
                <h2 className="text-xl font-bold text-dark-green">Add Review</h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-2 hover:bg-gray-100 rounded-xl"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Customer Name *</label>
                  <input
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="e.g. Priya Sharma"
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">City</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Bengaluru"
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Rating *</label>
                  <StarPicker value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Review *</label>
                  <textarea
                    value={form.comment}
                    onChange={(e) => setForm({ ...form, comment: e.target.value })}
                    rows={3}
                    placeholder="Write the customer's review..."
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Photo URL</label>
                  <input
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={handleSubmit}
                    disabled={!form.customerName || !form.comment || createReview.isPending}
                    className="flex-1 bg-dark-green text-white font-bold py-3 rounded-xl hover:bg-green-800 transition-colors disabled:opacity-50"
                  >
                    {createReview.isPending ? "Adding..." : "Add Review"}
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
