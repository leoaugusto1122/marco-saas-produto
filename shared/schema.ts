import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, json, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Companies table
export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  cnpj: varchar("cnpj", { length: 18 }).notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  industry: text("industry").notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  address: text("address").notNull(),
  logoUrl: text("logo_url"),
  timezone: text("timezone").default("America/Sao_Paulo"),
  hasBranches: boolean("has_branches").notNull().default(false),
  userType: text("user_type").notNull().default('company'),
  
  // Business hours configuration
  businessHours: json("business_hours").$type<{
    [key: string]: { enabled: boolean; start: string; end: string; }
  }>(),
  
  // Appointment configuration
  minLeadTimeMinutes: integer("min_lead_time_minutes").default(30),
  allowRescheduling: boolean("allow_rescheduling").default(true),
  reschedulingLimitHours: integer("rescheduling_limit_hours").default(24),
  
  // Notification settings
  emailNotificationsEnabled: boolean("email_notifications_enabled").default(true),
  emailNotificationMinutes: integer("email_notification_minutes").default(60),
  whatsappNotificationsEnabled: boolean("whatsapp_notifications_enabled").default(false),
  whatsappNotificationMinutes: integer("whatsapp_notification_minutes").default(60),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
  userType: true,
});

export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;

// Branches table
export const branches = pgTable("branches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  address: text("address").notNull(),
  cnpj: varchar("cnpj", { length: 18 }),
  phone: varchar("phone", { length: 20 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertBranchSchema = createInsertSchema(branches).omit({
  id: true,
  createdAt: true,
});

export type InsertBranch = z.infer<typeof insertBranchSchema>;
export type Branch = typeof branches.$inferSelect;

// Password Reset Tokens table
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: 'cascade' }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPasswordResetTokenSchema = createInsertSchema(passwordResetTokens).omit({
  id: true,
  createdAt: true,
});

export type InsertPasswordResetToken = z.infer<typeof insertPasswordResetTokenSchema>;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;

// Industry types for landing page
export interface Industry {
  id: string;
  name: string;
  icon: string;
}

export const industries: Industry[] = [
  { id: "barbershop", name: "Barbearia", icon: "Scissors" },
  { id: "aesthetics", name: "Clínica de estética", icon: "Sparkles" },
  { id: "psychology", name: "Clínica de psicologia", icon: "Brain" },
  { id: "petshop", name: "Pet shop / clínica veterinária", icon: "PawPrint" },
  { id: "mechanic", name: "Oficina mecânica", icon: "Wrench" },
  { id: "other", name: "Outros serviços similares", icon: "Briefcase" },
];

export interface Benefit {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const benefits: Benefit[] = [
  {
    id: "intuitive",
    title: "Controle de agenda intuitivo",
    description: "Interface simples e fácil de usar para gerenciar todos os seus agendamentos",
    icon: "Calendar",
  },
  {
    id: "flexible",
    title: "Horários flexíveis por colaborador/filial",
    description: "Personalize horários de atendimento para cada profissional ou localização",
    icon: "Clock",
  },
  {
    id: "notifications",
    title: "Notificações automáticas por e-mail e WhatsApp",
    description: "Mantenha seus clientes informados com lembretes automáticos",
    icon: "Bell",
  },
  {
    id: "smart",
    title: "Reagendamentos inteligentes",
    description: "Sistema inteligente que sugere os melhores horários disponíveis",
    icon: "RefreshCw",
  },
  {
    id: "multi",
    title: "Multi-filial / Multi-profissional",
    description: "Gerencie múltiplas localidades e equipes em um único lugar",
    icon: "Users",
  },
];

// Services table
export const services = pgTable("services", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: 'cascade' }),
  branchId: varchar("branch_id").references(() => branches.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  description: text("description"),
  durationMinutes: integer("duration_minutes").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertServiceSchema = createInsertSchema(services).omit({
  id: true,
  createdAt: true,
  companyId: true,
}).extend({
  price: z.coerce.number().positive("Preço deve ser maior que zero"),
  durationMinutes: z.coerce.number().positive("Duração deve ser maior que zero"),
  branchId: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
});

export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof services.$inferSelect;

// Professionals table
export const professionals = pgTable("professionals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: 'cascade' }),
  branchId: varchar("branch_id").references(() => branches.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  specialty: text("specialty").notNull(),
  email: text("email"),
  phone: varchar("phone", { length: 20 }),
  photoUrl: text("photo_url"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProfessionalSchema = createInsertSchema(professionals).omit({
  id: true,
  createdAt: true,
  companyId: true,
}).extend({
  branchId: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
});

export type InsertProfessional = z.infer<typeof insertProfessionalSchema>;
export type Professional = typeof professionals.$inferSelect;

// Service-Professional relationship (many-to-many)
export const serviceProfessionals = pgTable("service_professionals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  serviceId: varchar("service_id").notNull().references(() => services.id, { onDelete: 'cascade' }),
  professionalId: varchar("professional_id").notNull().references(() => professionals.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertServiceProfessionalSchema = createInsertSchema(serviceProfessionals).omit({
  id: true,
  createdAt: true,
});

export type InsertServiceProfessional = z.infer<typeof insertServiceProfessionalSchema>;
export type ServiceProfessional = typeof serviceProfessionals.$inferSelect;

// Clients table
export const clients = pgTable("clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: 'cascade' }),
  branchId: varchar("branch_id").references(() => branches.id, { onDelete: 'set null' }),
  name: text("name").notNull(),
  cpfCnpj: varchar("cpf_cnpj", { length: 18 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  email: text("email"),
  birthDate: timestamp("birth_date"),
  notes: text("notes"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  createdAt: true,
  companyId: true,
}).extend({
  email: z.string().email().optional().nullable(),
  branchId: z.string().optional().nullable(),
  birthDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;

// Appointments table
export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: 'cascade' }),
  clientId: varchar("client_id").notNull().references(() => clients.id, { onDelete: 'cascade' }),
  professionalId: varchar("professional_id").notNull().references(() => professionals.id, { onDelete: 'cascade' }),
  branchId: varchar("branch_id").references(() => branches.id, { onDelete: 'set null' }),
  serviceId: varchar("service_id").notNull().references(() => services.id, { onDelete: 'restrict' }),
  dateTime: timestamp("date_time").notNull(),
  status: text("status").notNull().default('pendente'), // pendente, confirmado, reagendamento, cancelado, no_show
  observations: text("observations"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  companyId: true,
}).extend({
  branchId: z.string().optional().nullable(),
  observations: z.string().optional().nullable(),
  status: z.enum(['pendente', 'confirmado', 'reagendamento', 'cancelado', 'no_show']).default('pendente'),
});

export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointments.$inferSelect;
