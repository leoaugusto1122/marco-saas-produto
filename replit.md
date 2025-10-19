# Marcô - Sistema de Gestão de Agendamentos

## Overview
Marcô is a professional scheduling management system landing page designed for autonomous professionals and businesses. The landing page showcases the system's capabilities and allows users to select their industry for customized experiences.

## Recent Changes (October 19, 2025)
- **Configuration Screens Complete Implementation**:
  - Perfil da Empresa: Name, phone, timezone dropdown, logo upload with preview
  - Horário de Funcionamento: Day checkboxes, time pickers, validation (start < end)
  - Configurações de Agendamento: Lead time, rescheduling toggle, email/WhatsApp notifications
  - All forms use react-hook-form + Zod validation with z.coerce.number() for numeric fields
  - Backend routes: PUT /api/company/profile, /api/company/business-hours, /api/company/appointment-settings
  
- **Logo Upload System**:
  - Clean upload interface using native HTML file input (no modal UI)
  - Accepts only PNG, JPG, JPEG files (5MB max)
  - Available **only in Profile page** (requires authentication)
  - Removed from registration page (users can upload after login)
  - Direct upload to Replit Object Storage
  - Public ACL for logo display
  
- **Dashboard Implementation**:
  - Created company dashboard with Shadcn sidebar component
  - 5 main menu sections: Agendamentos, Clientes, Gestão, Configurações, Relatórios
  - Expandable sub-menus for Gestão (Serviços, Profissionais) and Configurações (Gerais & Perfil, Disponibilidade, Agendamento, Locais)
  - Placeholder pages for all dashboard sections
  - Responsive sidebar layout with mobile support

## Previous Changes (October 18, 2025)
- Updated button text from "Sou empresa / clínica" to "Sou empresa" across all pages
- Added optional branch/filial registration feature during company signup
  - Toggle switch to enable branch registration
  - Dynamic form to add multiple branches
  - Each branch has: name, address, CNPJ (optional), phone
  - Backend support for storing and retrieving branches
- Implemented complete "Forgot Password" flow
  - Forgot password page (/forgot-password) with email input
  - Reset password page (/reset-password) with token validation
  - Backend routes for password reset token generation and validation
  - Token expires after 1 hour
  - Single-use tokens (marked as used after password reset)
  - In development mode, reset link is displayed on success page for testing
- Updated database schema to include:
  - `hasBranches` field in companies table
  - Branches table with company relationship
  - Password reset tokens table
- Added "Esqueci minha senha" link on login page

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
- **Company**: id, name, CNPJ, email, password (hashed), industry, phone, address, logoUrl (optional), hasBranches (boolean), userType, createdAt
- **Branch**: id, companyId (FK), name, address, CNPJ (optional), phone, createdAt
- **PasswordResetToken**: id, companyId (FK), token (unique), expiresAt, used (boolean), createdAt
- **Industry**: id, name, icon (pre-populated array)
- **Benefit**: id, title, description, icon (pre-populated array)

### Key Files
- `/client/src/pages/home.tsx` - Main landing page component
- `/client/src/pages/register.tsx` - Registration form with optional branch registration
- `/client/src/pages/login.tsx` - Login form with forgot password link
- `/client/src/pages/forgot-password.tsx` - Forgot password page
- `/client/src/pages/reset-password.tsx` - Reset password page with token validation
- `/client/src/pages/dashboard-layout.tsx` - Dashboard layout with sidebar
- `/client/src/pages/dashboard/*.tsx` - Dashboard pages (home, agendamentos, clientes, servicos, profissionais, relatorios)
- `/client/src/pages/dashboard/configuracoes/*.tsx` - Configuration pages (perfil, disponibilidade, agendamento, locais)
- `/client/src/components/app-sidebar.tsx` - Dashboard sidebar component
- `/client/src/components/ObjectUploader.tsx` - File upload component using Uppy
- `/client/src/App.tsx` - Application router
- `/shared/schema.ts` - Database schema and type definitions
- `/server/routes.ts` - API routes (register, login, forgot password, reset password, logo upload)
- `/server/storage.ts` - Storage interface and in-memory implementation
- `/server/objectStorage.ts` - Object storage service for file uploads
- `/server/objectAcl.ts` - Access control logic for uploaded files
- `/client/index.html` - HTML with SEO meta tags
- `/client/src/index.css` - Global styles and CSS variables
- `/tailwind.config.ts` - Tailwind configuration
- `/design_guidelines.md` - Comprehensive design guidelines

## Features
- ✅ Responsive landing page (mobile, tablet, desktop)
- ✅ Smooth scroll navigation
- ✅ Interactive industry selection
- ✅ Company registration with industry selection
- ✅ Optional branch/filial registration during signup
  - Add multiple branches with separate contact information
  - Dynamic form fields
  - Remove branches functionality
- ✅ User authentication (login/logout)
- ✅ Password reset flow
  - "Forgot Password" link on login page
  - Token-based password reset (1-hour expiration)
  - Single-use tokens
  - Email integration ready (currently logs to console in development)
- ✅ Session management with PostgreSQL storage
- ✅ Password hashing with bcryptjs
- ✅ Form validation (client and server-side)
- ✅ Hover effects with proper transitions
- ✅ SEO optimized with meta tags
- ✅ Accessible with proper ARIA labels and data-testids
- ✅ Portuguese language support

## Development Notes
- Backend: Express.js with session management
- Database: PostgreSQL with Drizzle ORM
- Storage: In-memory storage for development (data resets on server restart)
- All data models defined in shared schema (`shared/schema.ts`)
- Follows design guidelines strictly for visual consistency
- All interactive elements have data-testid attributes for testing
- Password reset emails not yet integrated - links are logged to console in development
- File upload for logo is deferred - currently uses URL input

## API Routes
- `POST /api/register` - Register company (with optional branches)
- `POST /api/login` - Login with email and password
- `POST /api/logout` - Logout and destroy session
- `GET /api/me` - Get current authenticated user
- `POST /api/forgot-password` - Request password reset (creates token)
- `POST /api/validate-reset-token` - Validate if reset token is valid
- `POST /api/reset-password` - Reset password using token
- `POST /api/objects/upload` - Get presigned URL for file upload (requires authentication)
- `PUT /api/company-logo` - Update company logo after upload (requires authentication)
- `GET /objects/:objectPath` - Serve uploaded files (publicly accessible for public files)

## Dashboard Structure
### Main Menu
1. **Agenda / Agendamentos** - Calendar and appointment management
2. **Clientes** - Client registration and history
3. **Gestão** (Management)
   - Serviços - Service catalog management
   - Profissionais - Staff/professional management
4. **Configurações** (Settings)
   - Gerais & Perfil - Company profile and timezone
   - Disponibilidade - Business hours configuration
   - Agendamento - Appointment settings (lead time, rescheduling, notifications)
   - Locais - Branch/location management
5. **Relatórios** - Reports and metrics

## Object Storage
- Bucket created: repl-default-bucket-60871b6a-f7e6-4494-b471-4d319490a10c
- Environment variables configured: PUBLIC_OBJECT_SEARCH_PATHS, PRIVATE_OBJECT_DIR
- Files stored in private directory with ACL policies
- Logo images set to public visibility for display

## Future Enhancements
- Email integration for password reset (SendGrid, Resend, Gmail, or Outlook available)
- Database persistence (currently using in-memory storage)
- Full implementation of dashboard pages (agendamentos, clientes, serviços, etc.)
- Multi-branch management features
- Professional scheduling features per industry
- Calendar view for appointments
- Client management with history
- Service catalog with pricing
- Staff schedule management
- Reports and analytics
