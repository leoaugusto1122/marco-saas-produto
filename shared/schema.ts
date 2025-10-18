import { sql } from "drizzle-orm";
import { pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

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
