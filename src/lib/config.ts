import contentConfigData from '../config/content.yaml';
import productsConfigData from '../config/products.yaml';
// Import YAML files directly using the rollup plugin
import siteConfigData from '../config/site.yaml';
import uiConfigData from '../config/ui.yaml';
import type { CategoryConfig, ContentConfig, NavigationLink, SiteConfig, UIConfig } from '../types/config';
import type { ProductsConfig } from '../types/products';

/**
 * Configuración del sitio - Cargada desde site.yaml
 */
export const siteConfig: SiteConfig = siteConfigData;

/**
 * Configuración del contenido - Cargada desde content.yaml
 */
export const contentConfig: ContentConfig = contentConfigData;

/**
 * Configuración de productos - Cargada desde products.yaml
 */
export const productsConfig: ProductsConfig = productsConfigData;

/**
 * Configuración de UI - Cargada desde ui.yaml
 */
export const uiConfig: UIConfig = uiConfigData as unknown as UIConfig;

/**
 * Obtiene información básica del sitio
 */
export function getSiteInfo() {
  return {
    name: siteConfig.site?.name || 'Health Store',
    domain: siteConfig.site?.domain || 'localhost',
    url: siteConfig.site?.url || 'http://localhost:4321',
    logoSymbol: siteConfig.site?.logo_symbol || '🌿',
    tagline: siteConfig.site?.tagline || 'Your Health Journey',
    description: siteConfig.site?.description || 'Natural health products',
    delivery_to: siteConfig.site?.delivery_to || 'Delivery to not set',
  };
}

/**
 * Obtiene la ubicación de entrega por defecto
 */
export function getDeliveryTo(): string {
  return siteConfig.site?.delivery_to || 'Not set';
}

/**
 * Obtiene información de la empresa
 */
export function getCompanyInfo() {
  return siteConfig.company || {};
}

/**
 * Obtiene información de contacto
 */
export function getContactInfo() {
  return (
    siteConfig.company?.contact || {
      phone_main: '',
      email_support: '',
      email_legal: '',
      email_privacy: '',
    }
  );
}

/**
 * Obtiene configuración de redes sociales
 */
export function getSocialMedia() {
  return siteConfig.social_media || {};
}

/**
 * Obtiene configuración de productos
 */
export function getProductConfig() {
  return (
    siteConfig.products || {
      free_shipping_threshold: 50,
      return_period_days: 30,
      shipping: {},
      shipping_costs: {},
    }
  );
}

/**
 * Obtiene configuración de localización
 */
export function getLocalization() {
  return (
    siteConfig.localization || {
      language: 'es',
      currency: 'USD',
      currency_symbol: '$',
      locale: 'es-MX',
      timezone: 'America/Mexico_City',
    }
  );
}

/**
 * Obtiene configuración SEO
 */
export function getSEOConfig() {
  return (
    siteConfig.seo || {
      default_title_suffix: 'Health Store',
      meta_description: 'Natural health products and supplements',
      keywords: 'health, natural, supplements',
    }
  );
}

/**
 * Obtiene navegación principal
 */
export function getMainNavigation(): NavigationLink[] {
  return contentConfig.navigation?.main || [];
}

/**
 * Obtiene navegación del topbar
 */
export function getTopbarNavigation(): NavigationLink[] {
  return contentConfig.navigation?.topbar || [];
}

/**
 * Obtiene contenido de una página específica
 */
export function getPageContent(page: string): unknown {
  return (contentConfig as unknown as Record<string, unknown>)[page] || {};
}

/**
 * Obtiene configuración de una categoría
 */
export function getCategoryConfig(categorySlug: string): CategoryConfig {
  return (
    contentConfig.categories?.[categorySlug] || {
      name_es: categorySlug,
      description_es: '',
      benefits: [],
    }
  );
}

/**
 * Obtiene mensajes y textos comunes
 */
export function getMessages() {
  return contentConfig.messages || {};
}

/**
 * Obtiene configuración de características habilitadas
 */
export function getFeatures() {
  return (
    siteConfig.features || {
      newsletter: true,
      reviews: true,
      live_chat: false,
      subscriptions: false,
    }
  );
}

/**
 * Obtiene información legal
 */
export function getLegalInfo() {
  return (
    siteConfig.legal || {
      privacy_policy_updated: '',
      terms_updated: '',
    }
  );
}

/**
 * Genera meta title con sufijo del sitio
 */
export function generateMetaTitle(title: string): string {
  const seoConfig = getSEOConfig();
  return `${title} | ${seoConfig.default_title_suffix}`;
}

/**
 * Formatea precio según configuración de localización
 */
export function formatPrice(price: number): string {
  const localization = getLocalization();
  return new Intl.NumberFormat(localization.locale, {
    style: 'currency',
    currency: localization.currency,
  }).format(price);
}

/**
 * Obtiene URL completa del sitio
 */
export function getFullUrl(path: string = ''): string {
  const siteInfo = getSiteInfo();
  return `${siteInfo.url}${path}`;
}

/**
 * Obtiene todos los productos
 */
export function getAllProducts() {
  return productsConfig.products || [];
}

/**
 * Obtiene productos por categoría
 */
export function getProductsByCategory(category: string) {
  const products = getAllProducts();
  return products.filter((product) => product.category === category);
}

/**
 * Obtiene productos destacados
 */
export function getFeaturedProducts() {
  const products = getAllProducts();
  return products.filter((product) => product.featured === true);
}

/**
 * Obtiene producto por ID
 */
export function getProductById(id: string) {
  const products = getAllProducts();
  return products.find((product) => product.id === id);
}

/**
 * Busca productos por texto
 */
export function searchProducts(query: string) {
  const products = getAllProducts();
  const lowercaseQuery = query.toLowerCase();
  return products.filter(
    (product) =>
      product.name.toLowerCase().includes(lowercaseQuery) ||
      product.description.toLowerCase().includes(lowercaseQuery) ||
      product.tags?.some((tag) => tag.toLowerCase().includes(lowercaseQuery)),
  );
}

/**
 * Obtiene productos en oferta
 */
export function getProductsOnSale() {
  const products = getAllProducts();
  return products.filter((product) => product.originalPrice && product.originalPrice > product.price);
}

/**
 * Obtiene configuración específica para el header
 */
export function getHeaderConfig() {
  const siteInfo = getSiteInfo();
  const companyInfo = getCompanyInfo();

  return {
    siteName: siteInfo.name,
    deliveryTo: siteInfo.delivery_to,
    deliveryHours: companyInfo.business_hours?.weekdays || '7:00 a 23:00',
    searchPlaceholder: 'Buscar productos, categorías o marcas...',
    cartItemCount: 0, // This would come from cart state
  };
}

/**
 * Obtiene horarios de entrega formateados
 */
export function getDeliveryHours(): string {
  const businessHours = getCompanyInfo().business_hours;
  if (businessHours?.weekdays) {
    // Extract just the hours from "Lun - Vie: 9:00 AM - 7:00 PM"
    const hoursMatch = businessHours.weekdays.match(/(\d+:\d+\s*(?:AM|PM)?\s*-\s*\d+:\d+\s*(?:AM|PM)?)/i);
    return hoursMatch ? hoursMatch[1] : '7:00 a 23:00';
  }
  return '7:00 a 23:00';
}

/**
 * Obtiene textos de UI para componentes del header
 */
export function getHeaderUITexts() {
  return uiConfig.header || {};
}

/**
 * Obtiene textos de UI comunes
 */
export function getCommonUITexts() {
  return uiConfig.common || {};
}

/**
 * Obtiene textos de UI para formularios
 */
export function getFormUITexts() {
  return uiConfig.forms || {};
}

/**
 * Obtiene textos de validación
 */
export function getValidationTexts() {
  return uiConfig.validation || {};
}
