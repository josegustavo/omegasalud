// Tipos para las configuraciones YAML

export interface SiteConfig {
  site: Site;
  company: Company;
}

export interface ContentConfig {
  home: HomeContent;
}

export interface HomeContent {
  banners: Banner[];
  newArrivals: NewArrivalsSection;
  promoBanner: PromoBanner;
  bestSellers: BestSellersSection;
}

export interface Banner {
  subtitle?: string;
  title: string;
  description?: string;
  link: Link;
  image: Image;
}

export interface PromoBanner {
  title: string;
  description: string;
  discount?: string;
  link?: Link;
  image?: Image;
}

export interface BestSellersSection {
  title: string;
  subtitle: string;
  viewAllLink: Link;
  featuredBanners: Banner[];
}

export interface NewArrivalsSection {
  title: string;
  subtitle: string;
  viewAllLink: Link;
}

export interface Link {
  href: string;
  text: string;
}

export interface Image {
  src: string;
  alt: string;
}

export interface UIConfig {
  header: HeaderUI;
  footer: FooterUI;
}

export interface Site {
  name: string;
  domain: string;
  url: string;
  logo_symbol: string;
  tagline: string;
  description: string;
  delivery_to?: string;
}

export interface Company {
  legal_name: string;
  rfc: string;
  founded_year: number;
  country: string;
  addresses: Record<string, Address>;
  contact: ContactInfo;
  business_hours: Record<string, string>;
}

export interface Address {
  street: string;
  neighborhood: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface ContactInfo {
  phone_main: string;
  phone_guadalajara?: string;
  phone_monterrey?: string;
  email_support: string;
  email_legal: string;
  email_privacy: string;
}

export interface Messages {
  search: {
    placeholder: string;
    no_results: string;
    suggestions: {
      title: string;
      items: string[];
    };
  };
  header?: {
    top_link_label?: string;
    top_bar_text?: string;
    deliver_to_label?: string;
  };
  newsletter: {
    title: string;
    description: string;
    placeholder: string;
    button: string;
    success: string;
  };
  cart: {
    empty: string;
    continue_shopping: string;
    checkout: string;
  };
  common: Record<string, string>;
}

export interface HeaderUI {
  topbar: {
    delivery_message: string;
  };
  cart: {
    button_label: string;
    cart_text: string;
    items_singular: string;
    items_plural: string;
    empty_message: string;
    explore_products: string;
    cart_items_loading: string;
    subtotal: string;
    view_cart: string;
    checkout: string;
  };
  search: {
    placeholder: string;
    search_label: string;
    search_button: string;
    popular_suggestions: string;
    search_suggestions: Array<{ text: string; url: string }>;
  };
  location: {
    delivery_to: string;
  };
  navigation: {
    menu_label: string;
    menu_title: string;
    close_menu: string;
    guest: string;
    login: string;
  };
  mobile_menu: {
    home: string;
    products: string;
    categories: string;
    wishlist: string;
    my_account: string;
    contact: string;
    business_hours: string;
    call_now: string;
    help: string;
  };
}

export interface FooterUI {
  copyright: string;
  links: Array<{ text: string; url: string }>;
}

export interface UIConfig {
  header: HeaderUI;
  footer: FooterUI;
}

export interface HeaderUI {
  topbar: {
    delivery_message: string;
  };
  cart: {
    button_label: string;
    cart_text: string;
    items_singular: string;
    items_plural: string;
    empty_message: string;
    explore_products: string;
    cart_items_loading: string;
    subtotal: string;
    view_cart: string;
    checkout: string;
  };
  search: {
    placeholder: string;
    search_label: string;
    search_button: string;
    popular_suggestions: string;
    search_suggestions: Array<{ text: string; url: string }>;
  };
  location: {
    delivery_to: string;
  };
  navigation: {
    menu_label: string;
    menu_title: string;
    close_menu: string;
    guest: string;
    login: string;
  };
  mobile_menu: {
    home: string;
    products: string;
    categories: string;
    wishlist: string;
    my_account: string;
    contact: string;
    business_hours: string;
    call_now: string;
    help: string;
  };
}

export interface FooterUI {
  copyright: string;
  links: Array<{ text: string; url: string }>;
}

export interface Messages {
  search: {
    placeholder: string;
    no_results: string;
    suggestions: {
      title: string;
      items: string[];
    };
  };
  header?: {
    top_link_label?: string;
    top_bar_text?: string;
    deliver_to_label?: string;
  };
  newsletter: {
    title: string;
    description: string;
    placeholder: string;
    button: string;
    success: string;
  };
  cart: {
    empty: string;
    continue_shopping: string;
    checkout: string;
  };
  common: Record<string, string>;
}
