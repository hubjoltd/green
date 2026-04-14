import { useState } from "react";
import { Link } from "wouter";
import { ShoppingCart, Menu, X, UserCircle2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useUser } from "@/context/UserContext";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import milkcropLogo from "/milkcrop-logo.jpg";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

function useBrandingSettings() {
  return useQuery({
    queryKey: ["settings-public"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/settings/public`);
      if (!res.ok) return {};
      return res.json() as Promise<{ logo_url?: string; banner_url?: string }>;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { totalItems } = useCart();
  const { user, isLoggedIn } = useUser();
  const initials = user ? (user.name || user.phone).slice(0, 2).toUpperCase() : "";
  const { data: branding } = useBrandingSettings();
  const logoSrc = branding?.logo_url
    ? (branding.logo_url.startsWith("/api/files/") ? `${BASE}${branding.logo_url}` : branding.logo_url)
    : milkcropLogo;

  const navLinks = [
    { href: "/", label: "Home", hash: false },
    { href: "/products", label: "Shop", hash: false },
    { href: "/#why-milkcrop", label: "Our Story", hash: true },
    { href: "/lab-reports", label: "Lab Reports", hash: false },
    { href: "/track-order", label: "Track Order", hash: false },
    { href: "/#faq", label: "FAQ", hash: true },
  ];

  return (
    <motion.header
      className="fixed top-0 left-0 right-0 z-50 bg-white shadow-md py-2 transition-all duration-300"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <div className="container-max px-4 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" data-testid="link-logo">
          <div className="flex items-center gap-2 cursor-pointer group">
            <div className="flex-shrink-0 group-hover:scale-105 transition-transform">
              <img
                src={logoSrc}
                alt="Milkcrop Logo"
                className="h-20 w-20 rounded-full object-cover block"
              />
            </div>
            <div>
              <span className="font-bold text-xl tracking-tight text-dark-green">
                Milk Crop
              </span>
              <div className="text-xs tracking-widest text-gold">
                FARM
              </div>
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) =>
            link.hash ? (
              <a
                key={link.href}
                href={link.href}
                data-testid={`link-nav-${link.label.toLowerCase()}`}
                className="font-medium tracking-wide text-sm text-gray-700 transition-colors hover:text-yellow-500"
              >
                {link.label}
              </a>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                data-testid={`link-nav-${link.label.toLowerCase()}`}
                className="font-medium tracking-wide text-sm text-gray-700 transition-colors hover:text-yellow-500"
              >
                {link.label}
              </Link>
            )
          )}
        </nav>

        {/* Cart + Account + Mobile */}
        <div className="flex items-center gap-3">
          {/* User account icon */}
          <Link href="/account" data-testid="link-account">
            <button className="relative p-2 rounded-full hover:bg-gray-100 transition-colors" title={isLoggedIn ? "My Account" : "Login"}>
              {isLoggedIn ? (
                <div className="w-7 h-7 rounded-full bg-yellow-400 flex items-center justify-center text-xs font-black text-gray-900 shadow">
                  {initials}
                </div>
              ) : (
                <UserCircle2 className="w-6 h-6 text-dark-green" />
              )}
            </button>
          </Link>

          <Link href="/cart" data-testid="link-cart">
            <button className="relative p-2 rounded-full hover:bg-gray-100 transition-colors">
              <ShoppingCart className="w-6 h-6 text-dark-green" />
              {totalItems > 0 && (
                <motion.span
                  key={totalItems}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 text-gray-900 text-xs font-bold rounded-full flex items-center justify-center"
                >
                  {totalItems}
                </motion.span>
              )}
            </button>
          </Link>

          <Link href="/products" className="hidden md:block">
            <button
              data-testid="button-shop-now-nav"
              className="bg-yellow-400 text-gray-900 font-semibold text-sm px-5 py-2 rounded-full hover:bg-yellow-300 transition-colors shadow-sm"
            >
              Shop Now
            </button>
          </Link>

          <button
            className="md:hidden p-2"
            onClick={() => setMobileOpen(!mobileOpen)}
            data-testid="button-mobile-menu"
          >
            {mobileOpen
              ? <X className="w-6 h-6 text-dark-green" />
              : <Menu className="w-6 h-6 text-dark-green" />
            }
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-gray-100 shadow-lg"
          >
            <div className="px-4 py-4 flex flex-col gap-3">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-gray-800 font-medium py-2 border-b border-gray-100"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </a>
              ))}
              <Link href="/account" onClick={() => setMobileOpen(false)}>
                <div className="text-gray-800 font-medium py-2 border-b border-gray-100 flex items-center justify-between">
                  <span>{isLoggedIn ? `My Account (${user?.name || user?.phone})` : "Login / My Account"}</span>
                  {isLoggedIn && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold">Verified</span>}
                </div>
              </Link>
              <Link href="/products">
                <button className="w-full bg-dark-green text-white font-semibold py-3 rounded-xl mt-2">
                  Shop Now
                </button>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
