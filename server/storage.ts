import { type Company, type InsertCompany } from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";

export interface IStorage {
  // Company methods
  getCompany(id: string): Promise<Company | undefined>;
  getCompanyByEmail(email: string): Promise<Company | undefined>;
  getCompanyByCNPJ(cnpj: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
}

export class MemStorage implements IStorage {
  private companies: Map<string, Company>;

  constructor() {
    this.companies = new Map();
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

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const id = randomUUID();
    const hashedPassword = await bcrypt.hash(insertCompany.password, 10);
    const company: Company = {
      ...insertCompany,
      id,
      password: hashedPassword,
      logoUrl: insertCompany.logoUrl || null,
      userType: 'company',
      createdAt: new Date(),
    };
    this.companies.set(id, company);
    return company;
  }
}

export const storage = new MemStorage();
