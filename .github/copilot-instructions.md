# Development Instructions

This document contains the main rules and preferences for developing this project. **ALWAYS** follow these instructions when modifying or creating code.

## 🚀 Project Context

### New Project - No Legacy Concerns

- This is a **brand new project** - no backward compatibility required
- This is an **MVP (Minimum Viable Product)** - focus on delivering core features first
- **NEVER** worry about fallbacks or maintaining old functionality
- Feel free to make breaking changes and improvements without hesitation
- Focus on best practices and modern development patterns

### Multi-Store Platform

- **Omega Salud** is just one destination for this codebase
- This platform will be **reused for multiple stores** with different product types
- Each store will have completely different branding, products, and content
- This is why **everything must be configurable in YAML** - for easy store customization
- The codebase should be **store-agnostic** and adaptable to any business type

## Project Vision & Strategy

- **Core Mission:** To provide affordable, professional, and easy-to-use online stores for small, local businesses, initially in Peru. The platform aims to serve entrepreneurs with limited budgets and technical skills.
- **Target Market:** The primary users are small business owners (e.g., market stalls) and their local customers, who may have low digital literacy but are proficient with WhatsApp.
- **Business Model:** A subscription-based service where the developer implements and maintains the stores for a low monthly fee. This is not a self-service SaaS, but a managed platform with a shared codebase.
- **Simplified Checkout Flow:** This is a critical feature. The checkout process avoids traditional payment gateways and shipping forms.
  1. Customer adds items to the cart.
  2. At checkout, they only provide their **Name** and **WhatsApp number**.
  3. The system sends the order details to the customer via the WhatsApp API for confirmation.
  4. The business owner receives the order on their WhatsApp and handles payment, delivery, and other logistics manually.
- **First Client (Omega Salud):** A health food stand in a local market. This initial store serves as the blueprint, focusing on natural products for health-conscious consumers in a diverse economic area.
- **Technical Goal:** Create a robust, highly configurable, and componentized codebase. The goal is to easily launch new, uniquely-branded stores by changing YAML files and swapping components, without altering the core logic.

## Main Technology Stack

### Framework and Libraries

- **Astro 5**: Main project framework
- **Tailwind CSS v4**: Design system and styling (use the latest version)
- **TypeScript**: Primary language for logic
- **Nanostores**: For global state management
- **Biome**: For code linting and formatting

### Tailwind Configuration

- Use **Tailwind CSS v4** only
- Leverage Tailwind 4's theme system to the fullest
- Configure custom CSS variables for design consistency
- Use utility classes over custom CSS whenever possible

## 📝 Language Conventions

### Code (English)

- **ALL** variable names, functions, classes, interfaces, and types must be in **English**
- **ALL** code comments must be in **English**
- **ALL** file and folder names must be in **English**
- **ALL** TypeScript configuration properties must be in **English**

```typescript
// ✅ CORRECTO
interface ProductConfig {
  name: string;
  category: string;
  isAvailable: boolean;
}

// ❌ INCORRECTO
interface ConfigProducto {
  nombre: string;
  categoria: string;
  estaDisponible: boolean;
}
```

### Content (Spanish)

- **ALL** YAML configuration files must have content in **Spanish**
- Comments in YAML files must be in **Spanish**
- User interface texts must be in **Spanish**
- User messages must be in **Spanish**

```yaml
# ✅ CORRECT
site:
  name: "Omega Salud"
  tagline: "Tu Bienestar es Nuestra Prioridad"
  description: "Productos de salud natural y bienestar integral"

# ❌ INCORRECT
site:
  name: "Omega Health"
  tagline: "Your Wellness is Our Priority"
  description: "Natural health products and comprehensive wellness"
```

## 🔧 Configuration and Architecture

### Principle: Everything Configurable in YAML

- **NEVER** hardcode text, URLs, configurations, or data in the code
- **ALWAYS** use YAML files for all configuration
- **ALWAYS** create new properties in YAML when necessary
- **EVERYTHING** must be configurable for multi-store reusability
- Configuration files are located in `src/config/`:
  - `site.yaml`: Site information, company details, and general configurations
  - `ui.yaml`: User interface texts
  - `products.yaml`: Product and category configuration
  - `content.yaml`: Dynamic page content

### Multi-Store Architecture

- Design every component to be **store-independent**
- All branding, colors, texts, and business logic must come from YAML
- No assumptions about business type, product categories, or target audience
- Easy deployment to different stores by simply changing YAML configurations

### Configuration Structure

```typescript
// ✅ CORRECT - Read from YAML
import { siteConfig } from "../lib/config";
const siteName = siteConfig.site.name;

// ❌ INCORRECT - Hardcoded
const siteName = "Omega Salud";
```

### State Management

- Use **Nanostores** for reactive global state
- Persistent state when necessary (`@nanostores/persistent`)
- Keep state as simple as possible

### Component Architecture

- **ALWAYS** componentize everything - break down UI into small, reusable components
- **ALWAYS** search for existing similar components before creating new ones
- **REUSE** existing components whenever possible - avoid duplicating similar functionality
- **PREFER** pure components whenever possible (no side effects, predictable output)
- **AVOID** large monolithic components - split into smaller pieces
- **USE** composition over inheritance
- **EXTRACT** common patterns into reusable components
- **MAINTAIN** single responsibility principle for each component

## 📁 File Structure

### Components

- `src/components/layout/`: Layout components (Header, Footer)
- `src/components/sections/`: Page-specific sections
- `src/components/ui/`: Reusable UI components (pure components preferred)

### Configuration Files

- `src/config/`: All YAML configuration files
- `src/lib/`: Utilities, TypeScript configurations, and shared logic
- `src/types/`: TypeScript type definitions

### Pages

- `src/pages/`: Astro routes
- Use folder structure for nested routes

## 🎨 Styles and Design

### Tailwind CSS v4

- Use **only** Tailwind classes for styling
- Leverage Tailwind 4's theme system
- Configure CSS variables in Tailwind configuration
- Use responsive design first approach
- **ALWAYS** consider both dark mode and light mode when styling
- Use Tailwind's dark mode utilities (`dark:`) for theme-aware styling
- Ensure proper contrast and accessibility in both themes

### Theme Support

- Design components to work in both light and dark modes
- Use semantic color names and CSS variables for theme consistency
- Test components in both themes during development
- Prefer theme-aware colors over hardcoded values
- **NEVER** use generic colors like `bg-green-*`, `text-blue-*`, `border-red-*` when theme colors are available
- **ALWAYS** use semantic colors: `primary-*` (brand), `accent-*` (highlights), `success-*` (confirmations), or custom theme colors for consistency across stores

```typescript
// ✅ CORRECT - Theme-aware styling
<div class="bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
  <p class="text-gray-600 dark:text-gray-300">Content</p>
</div>

// ❌ INCORRECT - Only light mode considered
<div class="bg-white text-black">
  <p class="text-gray-600">Content</p>
</div>
```

### Custom CSS

- Minimize custom CSS
- Only use custom CSS when Tailwind is insufficient
- Place in `src/styles/global.css`
- Include dark mode variants in custom CSS when necessary

### Component Styling Guidelines

**ALWAYS follow these rules when styling components:**

1. **Usar solo clases de Tailwind** cuando sea posible

   - Prefiere las utility classes de Tailwind sobre CSS personalizado
   - Aprovecha el sistema completo de clases disponibles
   - Mantén consistencia con el design system del proyecto

2. **Si necesitas CSS personalizado**, agregarlo a `src/styles/global.css`

   - No escribas CSS personalizado directamente en componentes
   - Centraliza los estilos personalizados para mejor mantenimiento
   - Usa `@utility` para crear utilidades reutilizables

3. **Solo usar `<style>` en casos muy excepcionales** donde Tailwind no sea suficiente
   - Únicamente cuando las utility classes no puedan lograr el efecto deseado
   - Documenta claramente por qué es necesario el CSS personalizado
   - Mantén los estilos mínimos y específicos

**Ejemplo correcto:**

```astro
<!-- ✅ CORRECTO - Solo clases de Tailwind -->
<div class="scroll-smooth overflow-x-auto scrollbar-thin scrollbar-track-gray-100 dark:scrollbar-track-gray-800">
  <!-- contenido -->
</div>

<!-- ❌ INCORRECTO - Evitar <style> en componentes -->
<div class="overflow-x-auto">
  <!-- contenido -->
</div>
<style>
  .overflow-x-auto { scroll-behavior: smooth; }
</style>
```

## 🔒 Specific Rules

### YAML Files

1. **ALWAYS** include descriptive comments in Spanish
2. **ALWAYS** group configurations logically
3. **NEVER** leave hardcoded values in code if they can go in YAML
4. Validate structure with TypeScript types

### Astro Components

1. Use TypeScript in the script section
2. Import configurations from `src/lib/config`
3. Keep component logic simple
4. Extract complex logic to utilities in `src/lib/`
5. **SEARCH FIRST** - Always check existing components before creating new ones
6. **REUSE** existing components instead of creating duplicates
7. **PREFER** pure components (no side effects, predictable output based on props)
8. **COMPONENTIZE** everything - break down large components into smaller ones
9. **EXTRACT** common UI patterns into reusable components
10. **THEME SUPPORT** - Always style components for both light and dark modes

### Pure Components Guidelines

```typescript
// ✅ CORRECT - Pure component
interface ButtonProps {
  text: string;
  variant: "primary" | "secondary";
  onClick: () => void;
}

// This component is predictable and has no side effects
const Button = ({ text, variant, onClick }: ButtonProps) => {
  // Pure logic only
};

// ❌ INCORRECT - Impure component with side effects
const Button = ({ text }: { text: string }) => {
  // Avoid side effects in pure components
  localStorage.setItem("lastButton", text);
  fetch("/api/track-click");
};
```

### TypeScript

1. Define strict types for all YAML configurations
2. Use interfaces over types when possible
3. Export types from `src/types/index.ts`
4. Maintain consistency in type naming

## 🚀 Commands and Scripts

```bash
# Development
npm run dev

# Build
npm run build

# Linting and formatting
npm run lint
npm run lint:fix
npm run format
```

## ⚠️ Important Rules

1. **NEVER** mix English and Spanish in the same context
2. **ALWAYS** verify that new configurations are in YAML
3. **ALWAYS** keep TypeScript types updated with YAML configurations
4. **ALWAYS** use Tailwind CSS v4 features
5. **NEVER** hardcode values that might change
6. **NEVER** worry about backward compatibility - this is a new project
7. **ALWAYS** make components store-agnostic and configurable
8. **ALWAYS** search for existing similar components before creating new ones
9. **NEVER** create duplicate components with similar functionality
10. **ALWAYS** componentize - break down UI into small, reusable pieces
11. **ALWAYS** consider both dark mode and light mode in styling
12. **PREFER** pure components over stateful ones when possible

## 📋 Checklist for New Features

Before completing any feature, verify:

- [ ] Code in English, content in Spanish
- [ ] Configurations moved to appropriate YAML files
- [ ] TypeScript types defined and updated
- [ ] Using Tailwind CSS v4 only
- [ ] No hardcoded values - everything configurable
- [ ] **STORE-AGNOSTIC** - works for any business type through YAML config
- [ ] **NO BACKWARD COMPATIBILITY** concerns - focus on best practices
- [ ] **SEARCHED** for existing similar components before creating new ones
- [ ] **REUSED** existing components instead of creating duplicates
- [ ] Components follow the established structure
- [ ] Everything properly componentized into small, reusable pieces
- [ ] **STYLED** for both light and dark modes with proper contrast
- [ ] Pure components used when possible (no side effects)
- [ ] Linting and formatting applied
- [ ] Responsive and accessible

---

_These instructions are fundamental for maintaining project consistency and quality. Any violation of these rules must be corrected immediately._
