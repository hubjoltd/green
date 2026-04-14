import { createContext, useContext, useState, useCallback, useEffect } from "react";

export interface CartItem {
  productId: number;
  productName: string;
  price: number;
  quantity: number;
  weight?: string;
  imageUrl?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (productId: number, weight?: string) => void;
  updateQuantity: (productId: number, weight: string | undefined, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
}

const CART_STORAGE_KEY = "milkcrop_cart_v1";

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    return parsed.map((i) => ({
      ...i,
      productId: Number(i.productId),
      price: Number(i.price),
      quantity: Number(i.quantity),
    }));
  } catch {
    return [];
  }
}

function saveCart(items: CartItem[]) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    saveCart(items);
  }, [items]);

  const addItem = useCallback((item: Omit<CartItem, "quantity">) => {
    setItems((prev) => {
      const key = `${item.productId}-${item.weight}`;
      const existing = prev.find((i) => `${i.productId}-${i.weight}` === key);
      if (existing) {
        return prev.map((i) =>
          `${i.productId}-${i.weight}` === key ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, productId: Number(item.productId), quantity: 1 }];
    });
  }, []);

  const removeItem = useCallback((productId: number, weight?: string) => {
    setItems((prev) => prev.filter((i) => !(i.productId === productId && i.weight === weight)));
  }, []);

  const updateQuantity = useCallback((productId: number, weight: string | undefined, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId, weight);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.weight === weight ? { ...i, quantity } : i
      )
    );
  }, [removeItem]);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems, totalPrice }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
