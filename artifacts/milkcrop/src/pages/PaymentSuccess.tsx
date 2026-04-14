import { CheckCircle, ShoppingBag, Home } from "lucide-react";
import { Link } from "wouter";

export default function PaymentSuccess() {
  const params = new URLSearchParams(window.location.search);
  const txnid = params.get("txnid");
  const amount = params.get("amount");

  return (
    <div className="min-h-screen bg-amber-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-3xl shadow-lg p-10 max-w-md w-full text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-dark-green mb-2">Payment Successful!</h1>
        <p className="text-gray-600 mb-2">
          Thank you for your order. We've received your payment and will process your order shortly.
        </p>
        {txnid && (
          <p className="text-xs text-gray-400 font-mono mb-1">Transaction ID: {txnid}</p>
        )}
        {amount && (
          <p className="text-sm font-semibold text-green-700 mb-2">Amount paid: ₹{amount}</p>
        )}
        <p className="text-sm text-gray-500 mb-8">
          You'll receive a WhatsApp confirmation once your order is dispatched.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/account">
            <button className="flex items-center gap-2 px-6 py-3 bg-dark-green text-white rounded-2xl font-semibold hover:bg-green-900 transition-colors">
              <ShoppingBag className="w-4 h-4" />
              My Orders
            </button>
          </Link>
          <Link href="/">
            <button className="flex items-center gap-2 px-6 py-3 border border-gray-200 text-gray-700 rounded-2xl font-semibold hover:bg-gray-50 transition-colors">
              <Home className="w-4 h-4" />
              Home
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
