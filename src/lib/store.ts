import { persistentAtom } from '@nanostores/persistent';
import { atom, computed } from 'nanostores';
import type { CartItem, Product, ProductVariant } from '../types';

// Cart state (persisted in localStorage)
export const $cart = persistentAtom<CartItem[]>('cart', [], {
  encode: JSON.stringify,
  decode: JSON.parse,
});

// Cart computed values
export const $cartTotal = computed($cart, (items) => {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
});

export const $cartCount = computed($cart, (items) => {
  return items.reduce((total, item) => total + item.quantity, 0);
});

export const $cartSubtotal = computed($cart, (items) => {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
});

// Cart actions
export function addToCart(product: Product, variant?: ProductVariant, quantity: number = 1) {
  const items = $cart.get();
  const price = product.salePrice || product.price;
  const itemId = variant ? `${product.id}-${variant.id}` : product.id;

  const existingItem = items.find((item) => item.id === itemId);

  if (existingItem) {
    // Update quantity
    $cart.set(items.map((item) => (item.id === itemId ? { ...item, quantity: item.quantity + quantity } : item)));
  } else {
    // Add new item
    const newItem: CartItem = {
      id: itemId,
      product,
      variant,
      quantity,
      price,
    };
    $cart.set([...items, newItem]);
  }
}

export function removeFromCart(itemId: string) {
  const items = $cart.get();
  $cart.set(items.filter((item) => item.id !== itemId));
}

export function updateCartItemQuantity(itemId: string, quantity: number) {
  if (quantity <= 0) {
    removeFromCart(itemId);
    return;
  }

  const items = $cart.get();
  $cart.set(items.map((item) => (item.id === itemId ? { ...item, quantity } : item)));
}

export function clearCart() {
  $cart.set([]);
}

// UI state
export const $isCartOpen = atom(false);

export function openCart() {
  $isCartOpen.set(true);
}

export function closeCart() {
  $isCartOpen.set(false);
}

export function toggleCart() {
  $isCartOpen.set(!$isCartOpen.get());
}
