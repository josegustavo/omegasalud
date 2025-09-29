// Tipos para los productos reales de la tienda
export interface RealProduct {
  id: string;
  name: string;
  brand?: string;
  category: string;
  price: number;
  originalPrice?: number;
  description: string;
  benefits: string[];
  ingredients: string;
  images: { src: string }[];
  tags: string[];
  inStock: boolean;
  featured?: boolean;
  bestseller?: boolean;
  nutritionFacts?: {
    servingSize?: string;
    calories?: number;
    totalFat?: string;
    saturatedFat?: string;
    vitaminE?: string;
    omega3?: string;
    omega6?: string;
    omega9?: string;
    magnesium?: string;
    dailyValue?: string;
  };
  variants?: ProductVariant[];
}

export interface ProductVariant {
  name: string;
  price: number;
  sku: string;
}

// Configuración de productos YAML
export interface ProductsConfig {
  products: RealProduct[];
}

// Exportar tipos originales también para compatibilidad
export * from './index';
