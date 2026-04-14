import { XCircle, RotateCcw, MessageCircle } from "lucide-react";
import { Link } from "wouter";

export default function PaymentFailure() {
  const params = new URLSearchParams(window.location.search);
  const txnid = params.get("txnid");
  const reason = params.get("reason");

  return (
    <div className="min-h-screen bg-amber-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-3xl shadow-lg p-10 max-w-md w-full text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <XCircle className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-dark-green mb-2">Payment Failed</h1>
        <p className="text-gray-600 mb-2">
          Your payment could not be processed. No amount has been deducted from your account.
        </p>
        {reason && reason !== "failed" && (
          <p className="text-xs text-red-400 font-medium mb-1 capitalize">Reason: {reason}</p>
        )}
        {txnid && (
          <p className="text-xs text-gray-400 font-mono mb-2">Transaction ID: {txnid}</p>
        )}
        <p className="text-sm text-gray-500 mb-8">
          Please try again or choose Cash on Delivery. If the issue persists, contact us on WhatsApp.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/cart">
            <button className="flex items-center gap-2 px-6 py-3 bg-dark-green text-white rounded-2xl font-semibold hover:bg-green-900 transition-colors">
              <RotateCcw className="w-4 h-4" />
              Try Again
            </button>
          </Link>
          <a
            href="https://wa.me/918096669552?text=Hi, I had a payment issue on Milk Crop"
            target="_blank"
            rel="noopener noreferrer"
          >
            <button className="flex items-center gap-2 px-6 py-3 border border-gray-200 text-gray-700 rounded-2xl font-semibold hover:bg-gray-50 transition-colors">
              <MessageCircle className="w-4 h-4" />
              WhatsApp Support
            </button>
          </a>
        </div>
      </div>
    </div>
  );
}
