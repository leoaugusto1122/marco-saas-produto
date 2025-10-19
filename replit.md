# Marcô - Sistema de Gestão de Agendamentos

## Overview
Marcô is a professional scheduling management system landing page designed for autonomous professionals and businesses. The landing page showcases the system's capabilities and allows users to select their industry for customized experiences.

## Recent Changes (October 19, 2025 - Session 4)
- **Database Persistence Fixed and Enhanced**:
  - **Critical Fix**: System now uses DBStorage (PostgreSQL) by default for all data persistence
  - Added `initializeStorage()` function with intelligent fallback:
    - Uses DBStorage when DATABASE_URL is available (production/normal mode)
    - Falls back to MemStorage when DATABASE_URL is missing (development without DB)
    - Console logs clearly indicate which storage is active on startup
  - Added missing `enableBranches()` method to DBStorage class
  - Fixed type assertions in image upload flows (professionals and services)
  - All data (companies, branches, services, professionals) now persists across restarts
  - Verified: ✓ Using DBStorage (PostgreSQL) for data persistence

## Previous Changes (October 19, 2025 - Session 3)
- **Simplified Company Registration**:
  - Removed branch/filial registration from initial signup flow
  - Streamlined registration focusing on essential company data only
  - Professional onboarding experience without overwhelming new users
  - Branch management now exclusively via Configurações > Locais post-registration

- **Post-Registration Branch Management**:
  - "Habilitar Filiais" button in Locais page for companies without branches enabled
  - PUT /api/company/enable-branches route to activate branch feature
  - Full CRUD interface available after enabling branches
  - Empty states guide users through feature activation
  - All branch operations protected by authentication

## Previous Changes (October 19, 2025 - Session 2)
- **Locais (Branches) Management Interface**:
  - Full CRUD interface for branch management
  - List view with cards showing branch details
  - Create/Edit dialog with form validation (name, address, phone, CNPJ optional)
  - Delete functionality with confirmation
  - API routes: GET/POST/PUT/DELETE /api/branches

- **Email Service Integration**:
  - Resend connector configured and installed
  - Professional HTML email template for password reset
  - sendPasswordResetEmail function with automatic URL generation
  - Integration with forgot-password flow
  - Fallback to console logging in development mode
  - Error handling to prevent email enumeration

- **PostgreSQL Migration Complete**:
  - DBStorage class fully implemented with Drizzle ORM
  - All storage methods migrated (Companies, Branches, Services, Professionals, Password Tokens, Service-Professional relationships)
  - Automatic storage selection: DBStorage when DATABASE_URL available, MemStorage as fallback
  - Schema synchronized with database via drizzle-kit push
  - Data now persists across server restarts

- **Previous Session Updates**:
  - Configuration Screens: Perfil da Empresa, Horário de Funcionamento, Configurações de Agendamento
  - Logo Upload System with Object Storage integration
  - Service image upload with preview and BRL price formatting
  - Professional photo upload
  - Dashboard with Shadcn sidebar (5 main sections with sub-menus)

## Previous Changes (October 18, 2025)
- Updated button text from "Sou empresa / clínica" to "Sou empresa" across all pages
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
- `/client/src/pages/register.tsx` - Simplified registration form (company data only)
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
- ✅ Streamlined company registration (name, CNPJ, email, password, industry, phone, address)
- ✅ User authentication (login/logout)
- ✅ Password reset flow with email delivery
  - "Forgot Password" link on login page
  - Token-based password reset (1-hour expiration)
  - Single-use tokens
  - **Email integration active** via Resend connector
  - Professional HTML email template
- ✅ Branch management (post-registration)
  - Enable branches feature via Configurações > Locais
  - Full CRUD operations after enabling (Create, Read, Update, Delete)
  - Form validation with react-hook-form + Zod
  - Empty states and confirmation dialogs
- ✅ PostgreSQL data persistence
  - All data stored in Neon PostgreSQL database
  - Automatic migration via Drizzle ORM
  - Survives server restarts
- ✅ Session management with PostgreSQL storage
- ✅ Password hashing with bcryptjs
- ✅ Form validation (client and server-side)
- ✅ Hover effects with proper transitions
- ✅ SEO optimized with meta tags
- ✅ Accessible with proper ARIA labels and data-testids
- ✅ Portuguese language support

## Development Notes
- Backend: Express.js with session management
- Database: PostgreSQL (Neon) with Drizzle ORM
- **Storage System**: Intelligent auto-selection via `initializeStorage()`
  - **Primary**: DBStorage (PostgreSQL) - Used when DATABASE_URL is available
  - **Fallback**: MemStorage (in-memory) - Used when DATABASE_URL is missing
  - Startup logs indicate which storage is active
  - Current mode: ✓ DBStorage (PostgreSQL) for data persistence
- All data models defined in shared schema (`shared/schema.ts`)
- Follows design guidelines strictly for visual consistency
- All interactive elements have data-testid attributes for testing
- **Email service active** via Resend integration (connector configured)
- File uploads working via Replit Object Storage (logos, service images, professional photos)

## API Routes
### Authentication
- `POST /api/register` - Register company (simplified - no branches)
- `POST /api/login` - Login with email and password
- `POST /api/logout` - Logout and destroy session
- `GET /api/me` - Get current authenticated user

### Password Reset
- `POST /api/forgot-password` - Request password reset (creates token + sends email via Resend)
- `POST /api/validate-reset-token` - Validate if reset token is valid
- `POST /api/reset-password` - Reset password using token

### File Upload
- `POST /api/objects/upload` - Get presigned URL for file upload (requires authentication)
- `PUT /api/company-logo` - Update company logo after upload (requires authentication)
- `PUT /api/professional-photo` - Update professional photo with ACL policy
- `PUT /api/service-image` - Update service image with ACL policy
- `GET /objects/:objectPath` - Serve uploaded files (publicly accessible for public files)

### Company Configuration
- `PUT /api/company/profile` - Update company profile (name, phone, timezone)
- `PUT /api/company/business-hours` - Update business hours configuration
- `PUT /api/company/appointment-settings` - Update appointment settings
- `PUT /api/company/enable-branches` - Enable branch management feature (requires authentication)

### Services
- `GET /api/services` - Get all services for authenticated company
- `POST /api/services` - Create new service
- `PUT /api/services/:id` - Update service
- `DELETE /api/services/:id` - Delete service

### Professionals
- `GET /api/professionals` - Get all professionals for authenticated company
- `POST /api/professionals` - Create new professional
- `PUT /api/professionals/:id` - Update professional
- `DELETE /api/professionals/:id` - Delete professional

### Branches (Filiais)
- `GET /api/branches` - Get all branches for authenticated company
- `POST /api/branches` - Create new branch
- `PUT /api/branches/:id` - Update branch
- `DELETE /api/branches/:id` - Delete branch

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
- ~~Email integration for password reset~~ ✅ **DONE** (Resend connector active)
- ~~Database persistence~~ ✅ **DONE** (PostgreSQL via DBStorage)
- ~~Branch management interface~~ ✅ **DONE** (Full CRUD in Locais page)
- Full implementation of remaining dashboard pages:
  - Agendamentos (Appointments/Calendar)
  - Clientes (Client management)
  - Relatórios (Reports and analytics)
- Professional scheduling features per industry
- Calendar view for appointments with drag-and-drop
- Client management with appointment history
- Multi-professional scheduling coordination
- WhatsApp integration for notifications
- Advanced reports and business intelligence
- Mobile app (React Native)
