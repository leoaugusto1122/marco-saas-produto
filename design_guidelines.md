# Design Guidelines for Marcô Landing Page

## Design Approach
**Reference-Based**: Drawing from modern SaaS landing pages like Linear, Stripe, and Notion - clean, professional, conversion-focused design with strategic use of color and whitespace.

## Color Palette

### Primary Colors
- **Background**: 0 0% 100% (White #FFFFFF)
- **Primary Blue**: 217 91% 60% (Light Blue #3B82F6)
- **Dark Blue**: 217 33% 17% (Dark Blue #1F2937)
- **Success Green**: 158 64% 52% (Green #10B981)
- **Text Gray**: 0 0% 40% (Dark Gray for subtitles)

### Color Usage
- Background: Clean white throughout for professional, medical-grade appearance
- Primary actions: Light Blue (#3B82F6)
- Hover states: Dark Blue (#1F2937) for buttons, Green (#10B981) for industry cards
- Text hierarchy: Dark Blue for headings, Dark Gray for body text

## Typography

### Font Families
- **Primary**: Inter or similar modern sans-serif via Google Fonts
- **Headings**: 600-700 weight for strong hierarchy
- **Body**: 400-500 weight for readability

### Sizes
- Hero title: text-4xl to text-6xl
- Section headings: text-3xl to text-4xl
- Subtitles: text-lg to text-xl
- Body text: text-base

## Layout System

### Spacing
Use Tailwind spacing units: 4, 6, 8, 12, 16, 20, 24, 32 for consistent rhythm
- Section padding: py-16 to py-24
- Container max-width: max-w-7xl
- Component spacing: gap-6 to gap-8

### Grid System
- Industry cards: grid-cols-2 md:grid-cols-3 lg:grid-cols-6
- Benefits: grid-cols-1 md:grid-cols-2 lg:grid-cols-3

## Component Library

### Header
- Centralized logo placement
- Horizontal menu: Home | Sobre | Funcionalidades | Contato
- Clean navigation with subtle hover effects
- Sticky positioning optional for better UX

### Hero Section
- **Title**: "Simplifique seus agendamentos com o Marcô"
- **Subtitle**: "Sistema profissional de gestão de agendamentos para profissionais autônomos e empresas. Controle total, notificações automáticas e reagendamentos inteligentes."
- **Dual CTAs**: 
  - "Sou Profissional Autônomo" 
  - "Sou Empresa / Clínica"
- Buttons: Rounded, generous padding, Light Blue with Dark Blue hover
- No hero image - typography-focused with clean white background

### Industry Selection Section
Cards for 6 industries:
1. Barbearia (barbershop icon)
2. Clínica de estética (aesthetics icon)
3. Clínica de psicologia (psychology icon)
4. Pet shop / clínica veterinária (pet icon)
5. Oficina mecânica (mechanic icon)
6. Outros serviços similares (general services icon)

**Card Design**:
- White background with subtle shadow (shadow-lg)
- Rounded borders (rounded-xl)
- Representative icon at top (use Heroicons or Font Awesome)
- Industry name in Dark Blue
- Hover: Green accent (#10B981) with lift effect
- Equal height cards in responsive grid

### Benefits Section
Features to highlight with icons:
- Controle de agenda intuitivo
- Horários flexíveis por colaborador/filial
- Notificações automáticas por e-mail e WhatsApp
- Reagendamentos inteligentes
- Multi-filial / Multi-profissional

**Design**:
- Light Blue background (#3B82F6) with white text
- Icons above each benefit
- Concise bullet-point descriptions
- Grid layout for scannable presentation

### CTA Section
- Bold headline: "Pronto para transformar seus agendamentos?"
- Prominent button: "Comece gratuitamente" (Light Blue)
- White or light gradient background
- Generous padding for emphasis

### Footer
- Contact information section
- Quick links (mirroring header navigation)
- Social media icons row
- Organized in 3-4 columns on desktop, stacked on mobile
- Subtle background differentiation (light gray optional)

## Interactive Elements

### Buttons
- Primary: Light Blue (#3B82F6) with Dark Blue (#1F2937) hover
- Rounded corners (rounded-lg)
- Smooth transitions (transition-all duration-300)
- Generous padding (px-8 py-3)

### Cards (Industry Selection)
- Hover lift: translate-y-1 with shadow increase
- Border color change to Green (#10B981)
- Smooth transitions

### Navigation
- Subtle underline or color change on hover
- Active state indication

## Accessibility
- WCAG AA compliant color contrasts
- Focus states for keyboard navigation
- Semantic HTML structure
- Alt text for all icons/images

## Responsive Behavior
- Mobile-first approach
- Industry cards: 2 columns mobile, 3 tablet, 6 desktop
- Benefits: 1 column mobile, 2 tablet, 3 desktop
- Dual CTA buttons: Stack on mobile, side-by-side on tablet+
- Typography scales down proportionally on smaller screens

## Images
No hero image required - the design focuses on clean typography and professional presentation. Industry selection cards use representative icons only (not photos).