import { Link } from "wouter";
import { Phone, Mail, MapPin, Instagram, Facebook } from "lucide-react";
import milkcropLogo from "/milkcrop-logo.jpg";

const WA = "918096669552";

export default function Footer() {
  return (
    <footer className="bg-dark-green text-white">
      <div className="container-max px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img src={milkcropLogo} alt="Milkcrop Logo" className="w-12 h-12 rounded-full object-cover border-2 border-yellow-400/50" />
              <div>
                <div className="font-bold text-xl">Milk Crop</div>
                <div className="text-xs text-yellow-400 tracking-widest">FARM FRESH</div>
              </div>
            </div>
            <p className="text-green-200 text-sm leading-relaxed mb-4">
              Milk Crop is a family-run dairy farm based in Mothiganapur. Founded in 2024 by Angad Singh Sadana, we bring pure A2 ghee made using the traditional bilona method directly to your home.
            </p>
            <div className="flex gap-3">
              <a
                href="https://www.instagram.com/milkcrop.in"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-green-800 hover:bg-gradient-to-br hover:from-purple-500 hover:to-pink-500 flex items-center justify-center transition-all"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://www.facebook.com/share/1AA4wSZFR7/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-green-800 hover:bg-blue-600 flex items-center justify-center transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={`https://wa.me/${WA}?text=Hi, I'd like to order Milk Crop Ghee`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-green-800 hover:bg-green-500 flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="font-bold text-yellow-400 mb-4 tracking-wide text-sm uppercase">Shop Products</h4>
            <ul className="space-y-2 text-sm text-green-200">
              <li>
                <Link href="/products" className="hover:text-yellow-400 transition-colors">
                  A2 Cow Ghee
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-yellow-400 transition-colors">
                  A2 Buffalo Ghee
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-yellow-400 transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <a
                  href={`https://wa.me/${WA}?text=Hi, I'd like to order Milk Crop Ghee`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-yellow-400 transition-colors"
                >
                  Order via WhatsApp
                </a>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-bold text-yellow-400 mb-4 tracking-wide text-sm uppercase">Company</h4>
            <ul className="space-y-2 text-sm text-green-200">
              <li><a href="/#why-milkcrop" className="hover:text-yellow-400 transition-colors">About Us</a></li>
              <li><a href="/#why-milkcrop" className="hover:text-yellow-400 transition-colors">Our Farm</a></li>
              <li><Link href="/lab-reports" className="hover:text-yellow-400 transition-colors">Lab Reports</Link></li>
              <li>
                <a
                  href="https://www.instagram.com/milkcrop.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-yellow-400 transition-colors"
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href="https://www.facebook.com/share/1AA4wSZFR7/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-yellow-400 transition-colors"
                >
                  Facebook
                </a>
              </li>
            </ul>
          </div>

          {/* Support + Contact */}
          <div>
            <h4 className="font-bold text-yellow-400 mb-4 tracking-wide text-sm uppercase">Support</h4>
            <ul className="space-y-2 text-sm text-green-200 mb-6">
              <li>
                <Link href="/track-order" className="hover:text-yellow-400 transition-colors flex items-center gap-1.5 font-semibold text-yellow-300">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3"/><rect x="9" y="11" width="14" height="10" rx="1"/><circle cx="12" cy="16" r="1"/></svg>
                  Track Your Order
                </Link>
              </li>
              <li><Link href="/shipping-policy" className="hover:text-yellow-400 transition-colors">Shipping Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-yellow-400 transition-colors">Refund Policy</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-yellow-400 transition-colors">Privacy Policy</Link></li>
              <li><a href="/#faq" className="hover:text-yellow-400 transition-colors">FAQ</a></li>
            </ul>
            <div className="space-y-2 text-sm text-green-200">
              <a
                href={`https://wa.me/${WA}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-yellow-400 transition-colors"
              >
                <Phone className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                <span>+91 80966 69552</span>
              </a>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                <span>contact@milkcrop.in</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                <span>Mothiganapur, India</span>
              </div>
            </div>
          </div>
        </div>

        {/* Trust Badges */}
        <div className="border-t border-green-800 pt-8 pb-4">
          <div className="flex flex-wrap items-center justify-center gap-6 mb-6">
            {["Purity Certified", "Secure Payments", "100% Pure", "Pan India Delivery"].map((badge) => (
              <div key={badge} className="flex items-center gap-2 bg-green-800 rounded-full px-4 py-2">
                <div className="w-2 h-2 bg-yellow-400 rounded-full" />
                <span className="text-xs text-green-200 font-medium">{badge}</span>
              </div>
            ))}
          </div>
          <div className="text-center text-green-400 text-xs">
            © 2024 Milk Crop. All rights reserved. | Founded by Angad Singh Sadana | Mothiganapur, India
          </div>
        </div>
      </div>
    </footer>
  );
}
