import { 
  type Company, 
  type InsertCompany, 
  type Branch, 
  type InsertBranch, 
  type PasswordResetToken, 
  type InsertPasswordResetToken,
  type Service,
  type InsertService,
  type Professional,
  type InsertProfessional,
  type ServiceProfessional,
  type InsertServiceProfessional,
  type Client,
  type InsertClient,
  type Appointment,
  type InsertAppointment,
  companies,
  branches,
  passwordResetTokens,
  services,
  professionals,
  serviceProfessionals,
  clients,
  appointments
} from "@shared/schema";
import type { drizzle } from "drizzle-orm/neon-serverless";
import { eq, and } from "drizzle-orm";
import bcrypt from "bcryptjs";
import type { IStorage } from "./storage";

export class DBStorage implements IStorage {
  private db: ReturnType<typeof drizzle>;

  constructor(database: ReturnType<typeof drizzle>) {
    this.db = database;
  }

  // Company methods
  async getCompany(id: string): Promise<Company | undefined> {
    const result = await this.db.select().from(companies).where(eq(companies.id, id)).limit(1);
    return result[0];
  }

  async getCompanyByEmail(email: string): Promise<Company | undefined> {
    const result = await this.db.select().from(companies).where(eq(companies.email, email)).limit(1);
    return result[0];
  }

  async getCompanyByCNPJ(cnpj: string): Promise<Company | undefined> {
    const result = await this.db.select().from(companies).where(eq(companies.cnpj, cnpj)).limit(1);
    return result[0];
  }

  async createCompany(insertCompany: InsertCompany, branchesData?: InsertBranch[]): Promise<{ company: Company; branches: Branch[] }> {
    const hashedPassword = await bcrypt.hash(insertCompany.password, 10);
    
    const [company] = await this.db.insert(companies).values({
      ...insertCompany,
      password: hashedPassword,
      hasBranches: branchesData && branchesData.length > 0,
    }).returning();

    const createdBranches: Branch[] = [];
    if (branchesData && branchesData.length > 0) {
      for (const branchData of branchesData) {
        const branch = await this.createBranch({ ...branchData, companyId: company.id });
        createdBranches.push(branch);
      }
    }

    return { company, branches: createdBranches };
  }

  async updateCompanyLogo(companyId: string, logoUrl: string): Promise<void> {
    await this.db.update(companies)
      .set({ logoUrl })
      .where(eq(companies.id, companyId));
  }

  async updateCompanyProfile(companyId: string, data: { name: string; phone: string; timezone: string }): Promise<void> {
    await this.db.update(companies)
      .set(data)
      .where(eq(companies.id, companyId));
  }

  async updateBusinessHours(companyId: string, businessHours: any): Promise<void> {
    await this.db.update(companies)
      .set({ businessHours })
      .where(eq(companies.id, companyId));
  }

  async updateAppointmentSettings(companyId: string, settings: any): Promise<void> {
    await this.db.update(companies)
      .set({
        minLeadTimeMinutes: settings.minLeadTimeMinutes,
        allowRescheduling: settings.allowRescheduling,
        reschedulingLimitHours: settings.reschedulingLimitHours,
        emailNotificationsEnabled: settings.emailNotificationsEnabled,
        emailNotificationMinutes: settings.emailNotificationMinutes,
        whatsappNotificationsEnabled: settings.whatsappNotificationsEnabled,
        whatsappNotificationMinutes: settings.whatsappNotificationMinutes,
      })
      .where(eq(companies.id, companyId));
  }

  async enableBranches(companyId: string): Promise<void> {
    await this.db.update(companies)
      .set({ hasBranches: true })
      .where(eq(companies.id, companyId));
  }

  // Branch methods
  async getBranchesByCompanyId(companyId: string): Promise<Branch[]> {
    return await this.db.select().from(branches).where(eq(branches.companyId, companyId));
  }

  async createBranch(branch: InsertBranch): Promise<Branch> {
    const [created] = await this.db.insert(branches).values(branch).returning();
    return created;
  }

  async updateBranch(id: string, updateData: Partial<InsertBranch>): Promise<Branch | undefined> {
    const [updated] = await this.db.update(branches)
      .set(updateData)
      .where(eq(branches.id, id))
      .returning();
    return updated;
  }

  async deleteBranch(id: string): Promise<boolean> {
    const result = await this.db.delete(branches).where(eq(branches.id, id)).returning();
    return result.length > 0;
  }

  // Password Reset Token methods
  async createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const [created] = await this.db.insert(passwordResetTokens).values(token).returning();
    return created;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const result = await this.db.select().from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token))
      .limit(1);
    return result[0];
  }

  async markTokenAsUsed(tokenId: string): Promise<void> {
    await this.db.update(passwordResetTokens)
      .set({ used: true })
      .where(eq(passwordResetTokens.id, tokenId));
  }

  async updateCompanyPassword(companyId: string, newPassword: string): Promise<void> {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.db.update(companies)
      .set({ password: hashedPassword })
      .where(eq(companies.id, companyId));
  }

  // Service methods
  async getServicesByCompanyId(companyId: string): Promise<Service[]> {
    return await this.db.select().from(services).where(eq(services.companyId, companyId));
  }

  async getService(id: string): Promise<Service | undefined> {
    const result = await this.db.select().from(services).where(eq(services.id, id)).limit(1);
    return result[0];
  }

  async createService(insertService: InsertService, professionalIds?: string[]): Promise<Service> {
    const [service] = await this.db.insert(services).values({
      ...insertService,
      price: String(insertService.price),
    }).returning();

    if (professionalIds && professionalIds.length > 0) {
      for (const professionalId of professionalIds) {
        await this.linkServiceProfessional(service.id, professionalId);
      }
    }

    return service;
  }

  async updateService(id: string, updateData: Partial<InsertService>, professionalIds?: string[]): Promise<void> {
    const dataToUpdate: any = { ...updateData };
    if (dataToUpdate.price !== undefined) {
      dataToUpdate.price = String(dataToUpdate.price);
    }
    
    await this.db.update(services)
      .set(dataToUpdate)
      .where(eq(services.id, id));

    if (professionalIds !== undefined) {
      // Remove existing links
      await this.db.delete(serviceProfessionals).where(eq(serviceProfessionals.serviceId, id));

      // Create new links
      for (const professionalId of professionalIds) {
        await this.linkServiceProfessional(id, professionalId);
      }
    }
  }

  async deleteService(id: string): Promise<void> {
    await this.db.delete(serviceProfessionals).where(eq(serviceProfessionals.serviceId, id));
    await this.db.delete(services).where(eq(services.id, id));
  }

  // Professional methods
  async getProfessionalsByCompanyId(companyId: string): Promise<Professional[]> {
    return await this.db.select().from(professionals).where(eq(professionals.companyId, companyId));
  }

  async getProfessional(id: string): Promise<Professional | undefined> {
    const result = await this.db.select().from(professionals).where(eq(professionals.id, id)).limit(1);
    return result[0];
  }

  async createProfessional(insertProfessional: InsertProfessional, serviceIds?: string[]): Promise<Professional> {
    const [professional] = await this.db.insert(professionals).values(insertProfessional).returning();

    if (serviceIds && serviceIds.length > 0) {
      for (const serviceId of serviceIds) {
        await this.linkServiceProfessional(serviceId, professional.id);
      }
    }

    return professional;
  }

  async updateProfessional(id: string, updateData: Partial<InsertProfessional>, serviceIds?: string[]): Promise<void> {
    await this.db.update(professionals)
      .set(updateData)
      .where(eq(professionals.id, id));

    if (serviceIds !== undefined) {
      // Remove existing links
      await this.db.delete(serviceProfessionals).where(eq(serviceProfessionals.professionalId, id));

      // Create new links
      for (const serviceId of serviceIds) {
        await this.linkServiceProfessional(serviceId, id);
      }
    }
  }

  async deleteProfessional(id: string): Promise<void> {
    await this.db.delete(serviceProfessionals).where(eq(serviceProfessionals.professionalId, id));
    await this.db.delete(professionals).where(eq(professionals.id, id));
  }

  // Service-Professional relationship methods
  async getServiceProfessionals(serviceId: string): Promise<string[]> {
    const links = await this.db.select().from(serviceProfessionals)
      .where(eq(serviceProfessionals.serviceId, serviceId));
    return links.map(link => link.professionalId);
  }

  async getProfessionalServices(professionalId: string): Promise<string[]> {
    const links = await this.db.select().from(serviceProfessionals)
      .where(eq(serviceProfessionals.professionalId, professionalId));
    return links.map(link => link.serviceId);
  }

  async linkServiceProfessional(serviceId: string, professionalId: string): Promise<void> {
    const existing = await this.db.select().from(serviceProfessionals)
      .where(and(
        eq(serviceProfessionals.serviceId, serviceId),
        eq(serviceProfessionals.professionalId, professionalId)
      ))
      .limit(1);

    if (existing.length === 0) {
      await this.db.insert(serviceProfessionals).values({
        serviceId,
        professionalId,
      });
    }
  }

  async unlinkServiceProfessional(serviceId: string, professionalId: string): Promise<void> {
    await this.db.delete(serviceProfessionals)
      .where(and(
        eq(serviceProfessionals.serviceId, serviceId),
        eq(serviceProfessionals.professionalId, professionalId)
      ));
  }

  // Client methods
  async getClientsByCompanyId(companyId: string): Promise<Client[]> {
    return await this.db.select().from(clients)
      .where(eq(clients.companyId, companyId));
  }

  async getClient(id: string): Promise<Client | undefined> {
    const results = await this.db.select().from(clients)
      .where(eq(clients.id, id))
      .limit(1);
    return results[0];
  }

  async getClientByCpfCnpj(companyId: string, cpfCnpj: string): Promise<Client | undefined> {
    const results = await this.db.select().from(clients)
      .where(and(
        eq(clients.companyId, companyId),
        eq(clients.cpfCnpj, cpfCnpj)
      ))
      .limit(1);
    return results[0];
  }

  async createClient(client: InsertClient): Promise<Client> {
    const results = await this.db.insert(clients).values(client).returning();
    return results[0];
  }

  async updateClient(id: string, client: Partial<InsertClient>): Promise<void> {
    await this.db.update(clients)
      .set(client)
      .where(eq(clients.id, id));
  }

  async deleteClient(id: string): Promise<void> {
    await this.db.delete(clients).where(eq(clients.id, id));
  }

  // Appointment methods
  async getAppointmentsByCompanyId(companyId: string): Promise<Appointment[]> {
    return await this.db.select().from(appointments)
      .where(eq(appointments.companyId, companyId));
  }

  async getAppointment(id: string): Promise<Appointment | undefined> {
    const results = await this.db.select().from(appointments)
      .where(eq(appointments.id, id))
      .limit(1);
    return results[0];
  }

  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const results = await this.db.insert(appointments).values(appointment).returning();
    return results[0];
  }

  async updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<void> {
    await this.db.update(appointments)
      .set({ ...appointment, updatedAt: new Date() })
      .where(eq(appointments.id, id));
  }

  async deleteAppointment(id: string): Promise<void> {
    await this.db.delete(appointments).where(eq(appointments.id, id));
  }

  async updateAppointmentStatus(id: string, status: 'pendente' | 'confirmado' | 'reagendamento' | 'cancelado' | 'no_show'): Promise<void> {
    await this.db.update(appointments)
      .set({ status, updatedAt: new Date() })
      .where(eq(appointments.id, id));
  }
}
