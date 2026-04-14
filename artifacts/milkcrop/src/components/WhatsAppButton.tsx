const WA_NUMBER = "918096669552";
const WA_MESSAGE = encodeURIComponent("Hi! I need help with my Milk Crop order.");

export default function WhatsAppButton() {
  return (
    <a
      href={`https://wa.me/${WA_NUMBER}?text=${WA_MESSAGE}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 group"
      aria-label="Chat on WhatsApp"
    >
      <span className="absolute inset-0 rounded-full bg-green-400 opacity-60 animate-ping" />
      <span className="relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] shadow-lg shadow-green-500/40 hover:bg-green-500 transition-colors duration-200">
        <svg viewBox="0 0 32 32" className="w-7 h-7 fill-white" xmlns="http://www.w3.org/2000/svg">
          <path d="M16.004 2C8.28 2 2 8.28 2 16.004c0 2.47.655 4.79 1.8 6.8L2 30l7.39-1.77A13.934 13.934 0 0 0 16.004 30C23.72 30 30 23.72 30 16.004 30 8.28 23.72 2 16.004 2zm7.297 19.582c-.303.856-1.497 1.567-2.47 1.775-.658.14-1.516.254-4.405-.945-3.698-1.508-6.083-5.26-6.27-5.508-.18-.248-1.476-1.972-1.476-3.763 0-1.79.933-2.666 1.265-3.027a1.327 1.327 0 0 1 .964-.42c.24 0 .48.004.69.014.222.012.52-.085.812.621.303.724 1.03 2.515 1.118 2.699.09.184.15.4.03.637-.12.24-.18.39-.36.6-.18.21-.378.47-.54.632-.18.18-.367.374-.157.733.21.36.93 1.53 1.993 2.478 1.37 1.222 2.523 1.6 2.882 1.78.36.18.57.15.78-.09.21-.24.9-1.05 1.14-1.41.24-.36.48-.3.81-.18.33.12 2.1 .99 2.46 1.17.36.18.6.27.69.42.09.15.09.87-.21 1.725z" />
        </svg>
      </span>
    </a>
  );
}
