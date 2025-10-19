import { type Company, type InsertCompany, type Branch, type InsertBranch, type PasswordResetToken, type InsertPasswordResetToken } from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";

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
  
  // Branch methods
  getBranchesByCompanyId(companyId: string): Promise<Branch[]>;
  createBranch(branch: InsertBranch): Promise<Branch>;
  
  // Password Reset Token methods
  createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markTokenAsUsed(tokenId: string): Promise<void>;
  updateCompanyPassword(companyId: string, newPassword: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private companies: Map<string, Company>;
  private branches: Map<string, Branch>;
  private passwordResetTokens: Map<string, PasswordResetToken>;

  constructor() {
    this.companies = new Map();
    this.branches = new Map();
    this.passwordResetTokens = new Map();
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
      hasBranches: branchesData && branchesData.length > 0 ? true : false,
      userType: 'company',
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
}

export const storage = new MemStorage();
