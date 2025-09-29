import type { RealProduct } from '../types/products';
import { productsConfig } from './config';

// Format price to currency string
export function formatPrice(price: number, currency: string = 'USD', locale: string = 'en-US'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(price);
}

// Calculate discount percentage
export function calculateDiscountPercentage(originalPrice: number, salePrice: number): number {
  return Math.round(((originalPrice - salePrice) / originalPrice) * 100);
}

// Format countdown timer
export function formatCountdown(targetDate: string): { days: number; hours: number; minutes: number; seconds: number } {
  const now = Date.now();
  const target = new Date(targetDate).getTime();
  const difference = target - now;

  if (difference <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const days = Math.floor(difference / (1000 * 60 * 60 * 24));
  const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((difference % (1000 * 60)) / 1000);

  return { days, hours, minutes, seconds };
}

// Debounce function for search
export function debounce<T extends (...args: unknown[]) => unknown>(func: T, wait: number): T {
  let timeout: NodeJS.Timeout;
  return ((...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  }) as T;
}

// Slugify string
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

// Truncate text
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trim()}...`;
}

// Generate star rating
export function generateStarRating(rating: number): { filled: number; half: boolean; empty: number } {
  const filled = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  const empty = 5 - filled - (half ? 1 : 0);

  return { filled, half, empty };
}

// Validate phone number (basic)
export function validatePhoneNumber(phone: string): boolean {
  const phoneRegex = /^[+]?[1-9][\d]{0,15}$/;
  return phoneRegex.test(phone.replace(/[\s\-()]/g, ''));
}

// Validate name
export function validateName(name: string): boolean {
  return name.trim().length >= 2;
}

// Generate order ID
export function generateOrderId(): string {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `ORDER-${timestamp}-${randomStr}`.toUpperCase();
}

// Filter products by search term
export function filterProductsBySearch(products: RealProduct[], searchTerm: string): RealProduct[] {
  if (!searchTerm.trim()) return products;

  const term = searchTerm.toLowerCase();
  return products.filter(
    (product) =>
      product.name.toLowerCase().includes(term) ||
      product.description?.toLowerCase().includes(term) ||
      product.category?.toLowerCase().includes(term) ||
      product.tags?.some((tag) => tag.toLowerCase().includes(term)),
  );
}

// Check if product is on sale
export function isProductOnSale(product: RealProduct | { price: number; salePrice?: number }): boolean {
  if ('originalPrice' in product) {
    // RealProduct type
    const realProduct = product as RealProduct;
    return realProduct.originalPrice !== undefined && realProduct.originalPrice > realProduct.price;
  } else {
    // Product type
    const prod = product as { price: number; salePrice?: number };
    return prod.salePrice !== undefined && prod.salePrice < prod.price;
  }
}

// Get product main image
export function getProductMainImage(product: RealProduct | { images?: Array<{ url: string; isMain?: boolean }> }): string {
  if ('image' in product) {
    // RealProduct type
    return (product as RealProduct).image || '/placeholder-product.jpg';
  } else {
    // Product type
    const mainImage = (product as { images?: Array<{ url: string; isMain?: boolean }> }).images?.find(img => img.isMain) || (product as { images?: Array<{ url: string; isMain?: boolean }> }).images?.[0];
    return mainImage?.url || '/placeholder-product.jpg';
  }
}

// Format file size
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / k ** i).toFixed(2))} ${sizes[i]}`;
}

// Generate breadcrumbs
export function generateBreadcrumbs(pathname: string): Array<{ name: string; href: string }> {
  const segments = pathname.split('/').filter((segment) => segment);
  const breadcrumbs = [{ name: 'Home', href: '/' }];

  let currentPath = '';
  segments.forEach((segment) => {
    currentPath += `/${segment}`;
    const name = segment.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    breadcrumbs.push({ name, href: currentPath });
  });

  return breadcrumbs;
}

// Get new arrivals (products automatically sorted by creation date - newest first)
export function getNewArrivals(limit: number = 4): RealProduct[] {
  // Productos automáticamente ordenados por fecha de creación (más recientes primero)
  // No requiere intervención manual del vendedor
  const products = productsConfig.products;

  // Por ahora retornamos los primeros productos disponibles en el orden del YAML
  // TODO: Agregar campo 'createdAt' a productos YAML para ordenamiento automático por fecha
  const availableProducts = products.filter(product => product.inStock);

  return availableProducts.slice(0, limit);
}
