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
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // Company methods
  getCompany(id: string): Promise<Company | undefined>;
  getCompanyByEmail(email: string): Promise<Company | undefined>;
  getCompanyByCNPJ(cnpj: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany, branches?: InsertBranch[]): Promise<{ company: Company; branches: Branch[] }>;
  updateCompanyLogo(companyId: string, logoUrl: string): Promise<void>;
  updateCompanyProfile(companyId: string, data: { name: string; phone: string; timezone: string }): Promise<void>;
  updateBusinessHours(companyId: string, businessHours: any): Promise<void>;
  updateAppointmentSettings(companyId: string, settings: any): Promise<void>;
  enableBranches(companyId: string): Promise<void>;
  
  // Branch methods
  getBranchesByCompanyId(companyId: string): Promise<Branch[]>;
  createBranch(branch: InsertBranch): Promise<Branch>;
  updateBranch(id: string, branch: Partial<InsertBranch>): Promise<Branch | undefined>;
  deleteBranch(id: string): Promise<boolean>;
  
  // Password Reset Token methods
  createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markTokenAsUsed(tokenId: string): Promise<void>;
  updateCompanyPassword(companyId: string, newPassword: string): Promise<void>;
  
  // Service methods
  getServicesByCompanyId(companyId: string): Promise<Service[]>;
  getService(id: string): Promise<Service | undefined>;
  createService(service: InsertService, professionalIds?: string[]): Promise<Service>;
  updateService(id: string, service: Partial<InsertService>, professionalIds?: string[]): Promise<void>;
  deleteService(id: string): Promise<void>;
  
  // Professional methods
  getProfessionalsByCompanyId(companyId: string): Promise<Professional[]>;
  getProfessional(id: string): Promise<Professional | undefined>;
  createProfessional(professional: InsertProfessional, serviceIds?: string[]): Promise<Professional>;
  updateProfessional(id: string, professional: Partial<InsertProfessional>, serviceIds?: string[]): Promise<void>;
  deleteProfessional(id: string): Promise<void>;
  
  // Service-Professional relationship methods
  getServiceProfessionals(serviceId: string): Promise<string[]>;
  getProfessionalServices(professionalId: string): Promise<string[]>;
  linkServiceProfessional(serviceId: string, professionalId: string): Promise<void>;
  unlinkServiceProfessional(serviceId: string, professionalId: string): Promise<void>;
  
  // Client methods
  getClientsByCompanyId(companyId: string): Promise<Client[]>;
  getClient(id: string): Promise<Client | undefined>;
  getClientByCpfCnpj(companyId: string, cpfCnpj: string): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: string, client: Partial<InsertClient>): Promise<void>;
  deleteClient(id: string): Promise<void>;
  
  // Appointment methods
  getAppointmentsByCompanyId(companyId: string): Promise<Appointment[]>;
  getAppointment(id: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<void>;
  deleteAppointment(id: string): Promise<void>;
  updateAppointmentStatus(id: string, status: 'pendente' | 'confirmado' | 'reagendamento' | 'cancelado' | 'no_show'): Promise<void>;
}

export class MemStorage implements IStorage {
  private companies: Map<string, Company>;
  private branches: Map<string, Branch>;
  private passwordResetTokens: Map<string, PasswordResetToken>;
  private services: Map<string, Service>;
  private professionals: Map<string, Professional>;
  private serviceProfessionals: Map<string, ServiceProfessional>;
  private clients: Map<string, Client>;
  private appointments: Map<string, Appointment>;

  constructor() {
    this.companies = new Map();
    this.branches = new Map();
    this.passwordResetTokens = new Map();
    this.services = new Map();
    this.professionals = new Map();
    this.serviceProfessionals = new Map();
    this.clients = new Map();
    this.appointments = new Map();
  }

  async getCompany(id: string): Promise<Company | undefined> {
    return this.companies.get(id);
  }

  async getCompanyByEmail(email: string): Promise<Company | undefined> {
    return Array.from(this.companies.values()).find(
      (company) => company.email === email,
    );
  }

  async getCompanyByCNPJ(cnpj: string): Promise<Company | undefined> {
    return Array.from(this.companies.values()).find(
      (company) => company.cnpj === cnpj,
    );
  }

  async createCompany(insertCompany: InsertCompany, branchesData?: InsertBranch[]): Promise<{ company: Company; branches: Branch[] }> {
    const id = randomUUID();
    const hashedPassword = await bcrypt.hash(insertCompany.password, 10);
    const company: Company = {
      ...insertCompany,
      id,
      password: hashedPassword,
      logoUrl: insertCompany.logoUrl || null,
      timezone: insertCompany.timezone || "America/Sao_Paulo",
      hasBranches: branchesData && branchesData.length > 0 ? true : false,
      userType: 'company',
      businessHours: insertCompany.businessHours || null,
      minLeadTimeMinutes: insertCompany.minLeadTimeMinutes || 30,
      allowRescheduling: insertCompany.allowRescheduling !== undefined ? insertCompany.allowRescheduling : true,
      reschedulingLimitHours: insertCompany.reschedulingLimitHours || 24,
      emailNotificationsEnabled: insertCompany.emailNotificationsEnabled !== undefined ? insertCompany.emailNotificationsEnabled : true,
      emailNotificationMinutes: insertCompany.emailNotificationMinutes || 60,
      whatsappNotificationsEnabled: insertCompany.whatsappNotificationsEnabled || false,
      whatsappNotificationMinutes: insertCompany.whatsappNotificationMinutes || 60,
      createdAt: new Date(),
    };
    this.companies.set(id, company);

    const branches: Branch[] = [];
    if (branchesData && branchesData.length > 0) {
      for (const branchData of branchesData) {
        const branch = await this.createBranch({ ...branchData, companyId: id });
        branches.push(branch);
      }
    }

    return { company, branches };
  }

  async getBranchesByCompanyId(companyId: string): Promise<Branch[]> {
    return Array.from(this.branches.values()).filter(
      (branch) => branch.companyId === companyId,
    );
  }

  async createBranch(insertBranch: InsertBranch): Promise<Branch> {
    const id = randomUUID();
    const branch: Branch = {
      ...insertBranch,
      id,
      cnpj: insertBranch.cnpj || null,
      createdAt: new Date(),
    };
    this.branches.set(id, branch);
    return branch;
  }

  async updateBranch(id: string, updateData: Partial<InsertBranch>): Promise<Branch | undefined> {
    const branch = this.branches.get(id);
    if (!branch) return undefined;
    
    const updated: Branch = {
      ...branch,
      ...updateData,
      id: branch.id,
      companyId: branch.companyId,
      createdAt: branch.createdAt,
    };
    this.branches.set(id, updated);
    return updated;
  }

  async deleteBranch(id: string): Promise<boolean> {
    return this.branches.delete(id);
  }

  async createPasswordResetToken(insertToken: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const id = randomUUID();
    const token: PasswordResetToken = {
      ...insertToken,
      id,
      used: false,
      createdAt: new Date(),
    };
    this.passwordResetTokens.set(insertToken.token, token);
    return token;
  }

  async getPasswordResetToken(tokenStr: string): Promise<PasswordResetToken | undefined> {
    return this.passwordResetTokens.get(tokenStr);
  }

  async markTokenAsUsed(tokenId: string): Promise<void> {
    const token = Array.from(this.passwordResetTokens.values()).find(t => t.id === tokenId);
    if (token) {
      token.used = true;
      this.passwordResetTokens.set(token.token, token);
    }
  }

  async updateCompanyPassword(companyId: string, newPassword: string): Promise<void> {
    const company = this.companies.get(companyId);
    if (company) {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      company.password = hashedPassword;
      this.companies.set(companyId, company);
    }
  }

  async updateCompanyLogo(companyId: string, logoUrl: string): Promise<void> {
    const company = this.companies.get(companyId);
    if (company) {
      company.logoUrl = logoUrl;
      this.companies.set(companyId, company);
    }
  }

  async updateCompanyProfile(companyId: string, data: { name: string; phone: string; timezone: string }): Promise<void> {
    const company = this.companies.get(companyId);
    if (company) {
      company.name = data.name;
      company.phone = data.phone;
      company.timezone = data.timezone;
      this.companies.set(companyId, company);
    }
  }

  async updateBusinessHours(companyId: string, businessHours: any): Promise<void> {
    const company = this.companies.get(companyId);
    if (company) {
      company.businessHours = businessHours;
      this.companies.set(companyId, company);
    }
  }

  async updateAppointmentSettings(companyId: string, settings: any): Promise<void> {
    const company = this.companies.get(companyId);
    if (company) {
      company.minLeadTimeMinutes = settings.minLeadTimeMinutes;
      company.allowRescheduling = settings.allowRescheduling;
      company.reschedulingLimitHours = settings.reschedulingLimitHours;
      company.emailNotificationsEnabled = settings.emailNotificationsEnabled;
      company.emailNotificationMinutes = settings.emailNotificationMinutes;
      company.whatsappNotificationsEnabled = settings.whatsappNotificationsEnabled;
      company.whatsappNotificationMinutes = settings.whatsappNotificationMinutes;
      this.companies.set(companyId, company);
    }
  }

  async enableBranches(companyId: string): Promise<void> {
    const company = this.companies.get(companyId);
    if (company) {
      company.hasBranches = true;
      this.companies.set(companyId, company);
    }
  }

  // Service methods
  async getServicesByCompanyId(companyId: string): Promise<Service[]> {
    return Array.from(this.services.values()).filter(
      (service) => service.companyId === companyId,
    );
  }

  async getService(id: string): Promise<Service | undefined> {
    return this.services.get(id);
  }

  async createService(insertService: InsertService, professionalIds?: string[]): Promise<Service> {
    const id = randomUUID();
    const service: Service = {
      ...insertService,
      id,
      companyId: (insertService as any).companyId,
      branchId: insertService.branchId || null,
      description: insertService.description || null,
      imageUrl: insertService.imageUrl || null,
      isActive: insertService.isActive !== undefined ? insertService.isActive : true,
      price: String(insertService.price),
      createdAt: new Date(),
    };
    this.services.set(id, service);

    if (professionalIds && professionalIds.length > 0) {
      for (const professionalId of professionalIds) {
        await this.linkServiceProfessional(id, professionalId);
      }
    }

    return service;
  }

  async updateService(id: string, updateData: Partial<InsertService>, professionalIds?: string[]): Promise<void> {
    const service = this.services.get(id);
    if (service) {
      Object.assign(service, updateData);
      this.services.set(id, service);

      if (professionalIds !== undefined) {
        const existingLinks = Array.from(this.serviceProfessionals.values())
          .filter(sp => sp.serviceId === id);
        
        for (const link of existingLinks) {
          this.serviceProfessionals.delete(link.id);
        }

        for (const professionalId of professionalIds) {
          await this.linkServiceProfessional(id, professionalId);
        }
      }
    }
  }

  async deleteService(id: string): Promise<void> {
    this.services.delete(id);
    const links = Array.from(this.serviceProfessionals.values())
      .filter(sp => sp.serviceId === id);
    for (const link of links) {
      this.serviceProfessionals.delete(link.id);
    }
  }

  // Professional methods
  async getProfessionalsByCompanyId(companyId: string): Promise<Professional[]> {
    return Array.from(this.professionals.values()).filter(
      (professional) => professional.companyId === companyId,
    );
  }

  async getProfessional(id: string): Promise<Professional | undefined> {
    return this.professionals.get(id);
  }

  async createProfessional(insertProfessional: InsertProfessional, serviceIds?: string[]): Promise<Professional> {
    const id = randomUUID();
    const professional: Professional = {
      ...insertProfessional,
      id,
      companyId: (insertProfessional as any).companyId,
      branchId: insertProfessional.branchId || null,
      email: insertProfessional.email || null,
      phone: insertProfessional.phone || null,
      photoUrl: insertProfessional.photoUrl || null,
      isActive: insertProfessional.isActive !== undefined ? insertProfessional.isActive : true,
      createdAt: new Date(),
    };
    this.professionals.set(id, professional);

    if (serviceIds && serviceIds.length > 0) {
      for (const serviceId of serviceIds) {
        await this.linkServiceProfessional(serviceId, id);
      }
    }

    return professional;
  }

  async updateProfessional(id: string, updateData: Partial<InsertProfessional>, serviceIds?: string[]): Promise<void> {
    const professional = this.professionals.get(id);
    if (professional) {
      Object.assign(professional, updateData);
      this.professionals.set(id, professional);

      if (serviceIds !== undefined) {
        const existingLinks = Array.from(this.serviceProfessionals.values())
          .filter(sp => sp.professionalId === id);
        
        for (const link of existingLinks) {
          this.serviceProfessionals.delete(link.id);
        }

        for (const serviceId of serviceIds) {
          await this.linkServiceProfessional(serviceId, id);
        }
      }
    }
  }

  async deleteProfessional(id: string): Promise<void> {
    this.professionals.delete(id);
    const links = Array.from(this.serviceProfessionals.values())
      .filter(sp => sp.professionalId === id);
    for (const link of links) {
      this.serviceProfessionals.delete(link.id);
    }
  }

  // Service-Professional relationship methods
  async getServiceProfessionals(serviceId: string): Promise<string[]> {
    return Array.from(this.serviceProfessionals.values())
      .filter(sp => sp.serviceId === serviceId)
      .map(sp => sp.professionalId);
  }

  async getProfessionalServices(professionalId: string): Promise<string[]> {
    return Array.from(this.serviceProfessionals.values())
      .filter(sp => sp.professionalId === professionalId)
      .map(sp => sp.serviceId);
  }

  async linkServiceProfessional(serviceId: string, professionalId: string): Promise<void> {
    const existingLink = Array.from(this.serviceProfessionals.values())
      .find(sp => sp.serviceId === serviceId && sp.professionalId === professionalId);
    
    if (!existingLink) {
      const id = randomUUID();
      const link: ServiceProfessional = {
        id,
        serviceId,
        professionalId,
        createdAt: new Date(),
      };
      this.serviceProfessionals.set(id, link);
    }
  }

  async unlinkServiceProfessional(serviceId: string, professionalId: string): Promise<void> {
    const link = Array.from(this.serviceProfessionals.values())
      .find(sp => sp.serviceId === serviceId && sp.professionalId === professionalId);
    
    if (link) {
      this.serviceProfessionals.delete(link.id);
    }
  }

  // Client methods
  async getClientsByCompanyId(companyId: string): Promise<Client[]> {
    return Array.from(this.clients.values()).filter(
      (client) => client.companyId === companyId
    );
  }

  async getClient(id: string): Promise<Client | undefined> {
    return this.clients.get(id);
  }

  async getClientByCpfCnpj(companyId: string, cpfCnpj: string): Promise<Client | undefined> {
    return Array.from(this.clients.values()).find(
      (client) => client.companyId === companyId && client.cpfCnpj === cpfCnpj
    );
  }

  async createClient(insertClient: InsertClient): Promise<Client> {
    const id = randomUUID();
    const client: Client = {
      ...insertClient,
      id,
      companyId: (insertClient as any).companyId,
      email: insertClient.email || null,
      createdAt: new Date(),
    };
    this.clients.set(id, client);
    return client;
  }

  async updateClient(id: string, updateData: Partial<InsertClient>): Promise<void> {
    const client = this.clients.get(id);
    if (client) {
      Object.assign(client, updateData);
      this.clients.set(id, client);
    }
  }

  async deleteClient(id: string): Promise<void> {
    this.clients.delete(id);
  }

  // Appointment methods
  async getAppointmentsByCompanyId(companyId: string): Promise<Appointment[]> {
    return Array.from(this.appointments.values()).filter(
      (appointment) => appointment.companyId === companyId
    );
  }

  async getAppointment(id: string): Promise<Appointment | undefined> {
    return this.appointments.get(id);
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const id = randomUUID();
    const now = new Date();
    const appointment: Appointment = {
      ...insertAppointment,
      id,
      companyId: (insertAppointment as any).companyId,
      branchId: insertAppointment.branchId || null,
      observations: insertAppointment.observations || null,
      status: insertAppointment.status || 'pendente',
      createdAt: now,
      updatedAt: now,
    };
    this.appointments.set(id, appointment);
    return appointment;
  }

  async updateAppointment(id: string, updateData: Partial<InsertAppointment>): Promise<void> {
    const appointment = this.appointments.get(id);
    if (appointment) {
      Object.assign(appointment, updateData, { updatedAt: new Date() });
      this.appointments.set(id, appointment);
    }
  }

  async deleteAppointment(id: string): Promise<void> {
    this.appointments.delete(id);
  }

  async updateAppointmentStatus(id: string, status: 'pendente' | 'confirmado' | 'reagendamento' | 'cancelado' | 'no_show'): Promise<void> {
    const appointment = this.appointments.get(id);
    if (appointment) {
      appointment.status = status;
      appointment.updatedAt = new Date();
      this.appointments.set(id, appointment);
    }
  }
}

// Initialize database connection and storage
import { DBStorage } from "./dbStorage";

function initializeStorage(): IStorage {
  // Check if DATABASE_URL is available for PostgreSQL persistence
  if (process.env.DATABASE_URL) {
    // Set up WebSocket for Neon serverless
    neonConfig.webSocketConstructor = ws;

    // Create database connection pool
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const db = drizzle(pool);

    // Use DBStorage for PostgreSQL persistence
    console.log("✓ Using DBStorage (PostgreSQL) for data persistence");
    return new DBStorage(db);
  } else {
    // Fallback to MemStorage for development without database
    console.warn("⚠ DATABASE_URL not found - using MemStorage (data won't persist)");
    return new MemStorage();
  }
}

export const storage = initializeStorage();
