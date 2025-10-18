# Marcô - Sistema de Gestão de Agendamentos

## Overview
Marcô is a professional scheduling management system landing page designed for autonomous professionals and businesses. The landing page showcases the system's capabilities and allows users to select their industry for customized experiences.

## Recent Changes (October 18, 2025)
- Created complete landing page with 6 main sections
- Implemented responsive design with proper spacing and typography
- Added smooth scroll navigation between sections
- Configured SEO meta tags for Portuguese language
- Implemented industry selection with interactive cards
- Created benefits showcase section with blue background
- Added comprehensive footer with contact information and social links

## Project Architecture

### Frontend Structure
- **Tech Stack**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Routing**: Wouter for client-side routing
- **Components**: Modular design using shadcn/ui components (Button, Card)
- **Icons**: Lucide React for all icons
- **Styling**: Tailwind CSS with custom design tokens

### Design System
**Color Palette:**
- Background: White (#FFFFFF)
- Primary: Light Blue (#3B82F6 / HSL: 217 91% 60%)
- Foreground: Dark Blue (#1F2937 / HSL: 217 33% 17%)
- Success/Hover: Green (#10B981 / HSL: 158 64% 52%)
- Muted: Gray tones for secondary text

**Typography:**
- Font Family: Inter (via Google Fonts)
- Heading sizes: text-4xl to text-7xl
- Body text: text-base to text-xl
- Consistent spacing using Tailwind's spacing scale

### Page Sections

1. **Header**
   - Sticky navigation with logo
   - Menu items: Home, Sobre, Funcionalidades, Contato
   - Smooth scroll behavior

2. **Hero Section**
   - Main headline and subtitle
   - Dual CTAs: "Sou Profissional Autônomo" and "Sou Empresa / Clínica"
   - Responsive button layout

3. **Industry Selection**
   - 6 industry cards: Barbearia, Clínica de estética, Psicologia, Pet shop, Oficina mecânica, Outros
   - Interactive hover and selection states
   - Green ring highlight on selected industry

4. **Benefits Section**
   - Blue background (primary color)
   - 5 key benefits with icons
   - Grid layout: 1 column mobile, 2 tablet, 3 desktop

5. **CTA Section**
   - Secondary conversion point
   - "Comece gratuitamente" button

6. **Footer**
   - 4 column layout (responsive)
   - Brand information, quick links, contact info, social media
   - Copyright notice

### Data Schema
Located in `shared/schema.ts`:
- **Industry**: id, name, icon
- **Benefit**: id, title, description, icon
- Pre-populated arrays for both industries and benefits

### Key Files
- `/client/src/pages/home.tsx` - Main landing page component
- `/client/src/App.tsx` - Application router
- `/shared/schema.ts` - Type definitions and data
- `/client/index.html` - HTML with SEO meta tags
- `/client/src/index.css` - Global styles and CSS variables
- `/tailwind.config.ts` - Tailwind configuration
- `/design_guidelines.md` - Comprehensive design guidelines

## Features
- ✅ Responsive design (mobile, tablet, desktop)
- ✅ Smooth scroll navigation
- ✅ Interactive industry selection
- ✅ Hover effects with proper transitions
- ✅ SEO optimized with meta tags
- ✅ Accessible with proper ARIA labels and data-testids
- ✅ Portuguese language support

## Development Notes
- No backend required for landing page (static content)
- All data is defined in shared schema
- Uses in-memory state for industry selection
- Follows design guidelines strictly for visual consistency
- All interactive elements have data-testid attributes for testing
