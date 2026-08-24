import { useCallback, useEffect, useState } from "react";
import { products, type Product } from "./marketplace-data";

export type CartLine = { id: string; qty: number };

const KEY = "agrax.marketplace.cart.v1";
const EVT = "agrax-cart-change";

function read(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((l): l is CartLine => !!l && typeof l.id === "string" && typeof l.qty === "number")
      .filter((l) => products.some((p) => p.id === l.id) && l.qty > 0)
      .map((l) => ({ id: l.id, qty: Math.min(999, Math.round(l.qty)) }));
  } catch {
    return [];
  }
}

function write(lines: CartLine[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event(EVT));
}

export type DetailedLine = CartLine & { product: Product; lineTotal: number };

export function useCart() {
  const [lines, setLines] = useState<CartLine[]>([]);

  // Read after mount so SSR and hydration agree.
  useEffect(() => {
    setLines(read());
    const sync = () => setLines(read());
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const add = useCallback((id: string, qty = 1) => {
    const next = read();
    const found = next.find((l) => l.id === id);
    if (found) found.qty = Math.min(999, found.qty + qty);
    else next.push({ id, qty: Math.min(999, Math.max(1, qty)) });
    write(next);
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    const next = read()
      .map((l) => (l.id === id ? { ...l, qty: Math.min(999, Math.max(0, Math.round(qty))) } : l))
      .filter((l) => l.qty > 0);
    write(next);
  }, []);

  const remove = useCallback((id: string) => write(read().filter((l) => l.id !== id)), []);
  const clear = useCallback(() => write([]), []);

  const detailed: DetailedLine[] = lines.flatMap((l) => {
    const product = products.find((p) => p.id === l.id);
    if (!product) return [];
    return [{ ...l, product, lineTotal: product.price * l.qty }];
  });

  const count = detailed.reduce((s, l) => s + l.qty, 0);
  const subtotal = detailed.reduce((s, l) => s + l.lineTotal, 0);

  return { lines: detailed, count, subtotal, add, setQty, remove, clear };
}
