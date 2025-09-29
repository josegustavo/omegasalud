// Product Types
export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  price: number;
  salePrice?: number;
  images: ProductImage[];
  category: Category;
  variants?: ProductVariant[];
  tags?: string[];
  badges?: Badge[];
  nutritionFacts?: NutritionFacts;
  ingredients?: string[];
  allergens?: string[];
  inStock: boolean;
  featured?: boolean;
  isOrganic?: boolean;
  isVegan?: boolean;
  isGlutenFree?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  isMain?: boolean;
}

export interface ProductVariant {
  id: string;
  name: string;
  value: string;
  price?: number;
  inStock: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parent?: Category;
  children?: Category[];
}

export interface Badge {
  id: string;
  name: string;
  color: 'red' | 'green' | 'yellow' | 'purple' | 'orange' | 'pink';
  icon?: string;
}

export interface NutritionFacts {
  servingSize: string;
  calories: number;
  totalFat: number;
  saturatedFat: number;
  cholesterol: number;
  sodium: number;
  totalCarbs: number;
  fiber: number;
  sugars: number;
  protein: number;
  vitamins?: { [key: string]: string };
}

// Cart Types
export interface CartItem {
  id: string;
  product: Product;
  variant?: ProductVariant;
  quantity: number;
  price: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
  subtotal: number;
  shipping: number;
  tax: number;
}

// Checkout Types
export interface CheckoutData {
  customerName: string;
  phoneNumber: string;
  items: CartItem[];
  total: number;
  orderDate: string;
}

// Filter Types
export interface ProductFilters {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  tags?: string[];
  isOrganic?: boolean;
  isVegan?: boolean;
  isGlutenFree?: boolean;
  inStock?: boolean;
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  meta?: {
    pagination?: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

export interface StrapiResponse<T> {
  data: T;
  meta: {
    pagination: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

import type {
  Banner,
  BestSellersSection,
  ContentConfig,
  Image,
  Link,
  NewArrivalsSection,
  PromoBanner,
  SiteConfig,
  UIConfig,
} from "./config";

import type {
  ProductsConfig,
  RealProduct,
} from "./products";

export type {
  Banner,
  BestSellersSection,
  ContentConfig,
  Image,
  Link,
  NewArrivalsSection,
  ProductsConfig,
  PromoBanner,
  RealProduct,
  SiteConfig,
  UIConfig
};

