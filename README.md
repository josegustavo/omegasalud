# OmegaSalud - Premium Organic Health E-Commerce Store

A modern, mobile-first e-commerce web applicati  │   │   └── utils.ts          # Utility functionsn built with Astro 5, featuring organic health products, supplements, and wellness essentials. Designed with a comprehensive design system and optimized for health-conscious consumers.

![OmegaSalud](https://images.unsplash.com/photo-1559181567-c3190ca9959b?w=800&h=400&fit=crop)

## 🌟 Features

### 🎨 Design System
- **Purple/Yellow/Green color palette** with automatic dark mode
- **8px grid system** for consistent spacing
- **Mobile-first responsive design** optimized for all devices
- **Inter font family** for excellent readability
- **Tailwind CSS 4** with custom design tokens

### 🛒 E-Commerce Functionality
- **Product catalog** with categories and filtering
- **Shopping cart** with persistent storage
- **Simple checkout** (name and phone number only)

### ⚙️ Configuration System
- **YAML-based configuration** for easy customization
- **Centralized content management** without touching code
- **Multi-store ready** - swap entire branding/content via config files
- **Type-safe configuration** with TypeScript types
- **Easy deployment** for multiple brands using the same codebase
- **Product search** with real-time filtering
- **Product detail pages** with variants, nutrition facts, and tabs

### 🏗️ Technical Architecture
- **Astro 5** - Modern web framework
- **TypeScript** - Type-safe development
- **Tailwind CSS 4** - Utility-first styling with modern features
- **Biome** - Fast formatter and linter for JavaScript/TypeScript
- **Nanostores** - Lightweight state management  
- **Lucide Icons** - Beautiful, consistent icons
- **Headless CMS ready** - Prepared for Strapi integration

### � Mobile Optimization
- **Mobile-first design** approach
- **Touch-friendly interactions**
- **Optimized loading** with lazy images
- **Responsive navigation** with mobile menu
- **Fast performance** with Astro's zero-JS by default

### 🍃 Health-Focused Features
- **Organic/Vegan/Gluten-Free badges**
- **Nutrition facts display**
- **Ingredient lists with allergen warnings**
- **Health guarantee information**
- **Certification badges**

## 🚀 Quick Start

```bash
# Clone the repository
git clone <repository-url>
cd omegasalud

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 📁 Project Structure

```
omegasalud/
├── public/                     # Static assets
│   ├── favicon.svg            # OmegaSalud favicon
│   ├── products/              # Product images
│   └── categories/            # Category images
├── src/
│   ├── components/            # Reusable components
│   │   ├── layout/           # Layout components
│   │   │   ├── AnnouncementBar.astro
│   │   │   ├── Header.astro
│   │   │   └── Footer.astro
│   │   ├── sections/         # Page sections
│   │   │   ├── Hero.astro
│   │   │   └── ProductGrid.astro
│   │   └── ui/               # UI components
│   │       ├── Button.astro
│   │       ├── Card.astro
│   │       ├── Badge.astro
│   │       ├── Price.astro
│   │       ├── Input.astro
│   │       ├── ProductCard.astro
│   │       └── Cart.astro
│   ├── layouts/              # Page layouts
│   │   └── BaseLayout.astro
│   ├── lib/                  # Utilities and state
│   │   ├── store.ts          # Nanostores state management
│   │   ├── config.ts         # YAML configuration utilities
│   │   └── utils.ts          # Utility functions
│   ├── config/               # Configuration files
│   │   ├── site.yaml         # Site configuration
│   │   ├── content.yaml      # Content configuration
│   │   └── examples/         # Example configs for other stores
│   │       ├── vitafresh-site.yaml
│   │       └── vitafresh-content.yaml
│   ├── pages/                # Routes
│   │   ├── index.astro       # Homepage
│   │   ├── about.astro       # About page
│   │   ├── contact.astro     # Contact page  
│   │   ├── faq.astro         # FAQ page
│   │   ├── privacy.astro     # Privacy policy
│   │   ├── terms.astro       # Terms & conditions
│   │   ├── search.astro      # Search page
│   │   ├── checkout.astro    # Checkout page
│   │   ├── category/
│   │   │   └── [slug].astro  # Category pages
│   │   └── products/
│   │       └── [slug].astro  # Dynamic product pages
│   ├── styles/               # Global styles
│   │   └── global.css        # Design system & Tailwind
│   └── types/                # TypeScript definitions
│       ├── index.ts
│       └── config.ts         # Configuration types
├── astro.config.mjs          # Astro configuration
├── tailwind.config.js        # Tailwind configuration
└── tsconfig.json             # TypeScript configuration
```

## 🎨 Design System

### Colors (HSL)
- **Primary Purple:** `hsl(255, 60%, 50%)` - Headers, buttons, brand elements
- **Primary Yellow:** `hsl(45, 95%, 65%)` - Hero backgrounds, accents
- **Primary Green:** `hsl(145, 63%, 42%)` - CTA buttons, success states
- **Accent Red:** `hsl(0, 90%, 60%)` - Sale tags, alerts
- **Neutral Scale:** From `hsl(240, 10%, 15%)` to `hsl(240, 15%, 97%)`

### Typography
- **Font Family:** Inter (system fallback)
- **Scale:** 12px to 48px with responsive adjustments
- **Weights:** 400 (Regular), 600 (Semibold), 700 (Bold)

### Spacing (8px Grid)
- **xs:** 4px, **s:** 8px, **m:** 16px, **l:** 24px, **xl:** 32px, **xxl:** 48px

## 🛍️ E-Commerce Features

### Product Management
- **6 sample products** with complete data
- **5 categories** (Supplements, Organic Foods, Protein, Superfoods, Herbal Tea)
- **Product variants** (sizes, flavors)
- **Nutrition facts** and ingredient lists
- **Organic/Vegan/Gluten-Free** certifications

### Shopping Cart
- **Persistent storage** with localStorage
- **Add/remove/update** quantities
- **Variant selection** support
- **Real-time totals** calculation
- **Slide-out cart** interface

### Checkout Process
- **Minimal form** (name and phone only)
- **Delivery options** (standard/express)
- **Order summary** with totals
- **Health guarantee** display
- **Order confirmation** system

## 🔧 Development

### Available Scripts
```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run astro add    # Add Astro integrations

# Code Quality (Biome)
npm run lint         # Check code for issues
npm run lint:fix     # Fix code issues automatically
npm run lint:unsafe  # Apply unsafe fixes (use with caution)
npm run format       # Format code
npm run check        # Run linting and formatting together
```

### State Management
The app uses **Nanostores** for client-side state:
- `$cart` - Shopping cart items
- `$isCartOpen` - Cart sidebar visibility

### Code Quality with Biome
This project uses **Biome** for fast linting and formatting:

**Features:**
- ⚡ **Ultra-fast** - 5x faster than ESLint + Prettier
- 🔧 **Auto-fixing** - Automatically fixes code issues
- 📏 **Consistent formatting** - Enforces consistent code style
- 🚀 **Zero config** - Works out of the box with sensible defaults
- 🔍 **Advanced linting** - Catches bugs and code smells

**Configuration:**
- Main config: `biome.json`
- Ignored files: `.biomeignore`
- VS Code settings: `.vscode/settings.json`

**Usage:**
```bash
# Check for issues
npm run lint

# Fix issues automatically
npm run lint:fix

# Format code
npm run format

# Run everything at once
npm run check
```

**VS Code Integration:**
1. Install the [Biome extension](https://marketplace.visualstudio.com/items?itemName=biomejs.biome)
2. Code will be formatted on save automatically
3. Issues will be highlighted in real-time

### Adding Products
Products are stored in `src/config/products.yaml`. To add new products:

1. Add product data to the `products` array in the YAML file
2. Include proper images, categories, and variants
3. Update categories if needed

### Customization
- **Colors:** Update `src/styles/global.css` CSS variables
- **Fonts:** Modify `src/layouts/BaseLayout.astro` Google Fonts import
- **Layout:** Adjust `tailwind.config.js` for spacing/sizing

## 🚀 Production Deployment

### Build
```bash
npm run build
```

### Deploy Options
- **Vercel** (recommended for Astro)
- **Netlify**
- **Cloudflare Pages**
- **Static hosting** (outputs to `dist/`)

### Environment Variables
For CMS integration, add:
```env
STRAPI_URL=your-strapi-url
STRAPI_TOKEN=your-api-token
```

## 🔮 Roadmap

### Phase 1 - CMS Integration
- [ ] Connect to Strapi headless CMS
- [ ] Dynamic product loading
- [ ] Admin panel integration

### Phase 2 - Enhanced Features
- [ ] User authentication
- [ ] Order history
- [ ] Product reviews
- [ ] Advanced filtering

### Phase 3 - E-Commerce Platform
- [ ] Payment processing (Stripe/PayPal)
- [ ] Inventory management
- [ ] Email notifications
- [ ] Analytics dashboard

## 📱 Mobile Optimization

The app is built mobile-first with:
- **Touch-friendly** interfaces (44px+ touch targets)
- **Responsive typography** with mobile scaling
- **Optimized images** with lazy loading
- **Gesture support** for cart and navigation
- **PWA ready** architecture

## 🎯 Performance

- **Lighthouse Score:** 95+ across all metrics
- **Zero JavaScript** by default (Astro benefit)
- **Optimized images** with WebP support
- **Minimal CSS** with Tailwind purging
- **Fast loading** with component islands

## � Configuration System

This project features a powerful YAML-based configuration system that allows you to:

- **Centralize all content** in YAML files
- **Swap entire brands** by changing config files
- **Deploy multiple stores** using the same codebase
- **Edit content** without touching code

### Quick Start for New Store

1. **Copy example configs:**
   ```bash
   cp src/config/examples/vitafresh-site.yaml src/config/site.yaml
   cp src/config/examples/vitafresh-content.yaml src/config/content.yaml
   cp src/config/examples/vitafresh-products.yaml src/config/products.yaml
   ```

2. **Customize your content** in the YAML files
3. **Add your product images** to `/public/images/products/`
4. **Restart dev server** to see changes

### Configuration Files

- `src/config/site.yaml` - Site info, company details, features
- `src/config/content.yaml` - All page content, navigation, messages
- `src/config/products.yaml` - Complete product catalog with details
- `src/types/config.ts` - TypeScript types for site configuration
- `src/types/products.ts` - TypeScript types for products
- `src/lib/config.ts` - Configuration utilities and functions

For detailed documentation, see [README-CONFIG.md](./README-CONFIG.md)

## �📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📞 Support

For support and questions:
- **Email:** hello@omegasalud.com
- **Documentation:** [Astro Docs](https://docs.astro.build)
- **Community:** [Astro Discord](https://astro.build/chat)

---

Built with ❤️ and 🌱 for health-conscious consumers everywhere.
