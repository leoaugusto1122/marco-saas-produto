import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCompanySchema } from "@shared/schema";
import bcrypt from "bcryptjs";
import { fromZodError } from "zod-validation-error";

declare module "express-session" {
  interface SessionData {
    companyId?: string;
    userType?: string;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Registration endpoint
  app.post("/api/register", async (req: Request, res: Response) => {
    try {
      // Validate request body
      const validatedData = insertCompanySchema.parse(req.body);

      // Check if email already exists
      const existingEmail = await storage.getCompanyByEmail(validatedData.email);
      if (existingEmail) {
        return res.status(400).json({ 
          error: "E-mail já cadastrado" 
        });
      }

      // Check if CNPJ already exists
      const existingCNPJ = await storage.getCompanyByCNPJ(validatedData.cnpj);
      if (existingCNPJ) {
        return res.status(400).json({ 
          error: "CNPJ já cadastrado" 
        });
      }

      // Create company
      const { company, branches } = await storage.createCompany(validatedData);

      // Set session
      req.session.companyId = company.id;
      req.session.userType = 'company';

      // Return company without password
      const { password: _, ...companyWithoutPassword } = company;
      return res.status(201).json({ company: companyWithoutPassword, branches });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const validationError = fromZodError(error);
        return res.status(400).json({ 
          error: validationError.message 
        });
      }
      console.error("Registration error:", error);
      return res.status(500).json({ 
        error: "Erro ao criar conta. Tente novamente." 
      });
    }
  });

  // Login endpoint
  app.post("/api/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ 
          error: "E-mail e senha são obrigatórios" 
        });
      }

      // Find company by email
      const company = await storage.getCompanyByEmail(email);
      if (!company) {
        return res.status(401).json({ 
          error: "Usuário não encontrado" 
        });
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, company.password);
      if (!isValidPassword) {
        return res.status(401).json({ 
          error: "Senha incorreta" 
        });
      }

      // Set session
      req.session.companyId = company.id;
      req.session.userType = 'company';

      // Return company without password
      const { password: _, ...companyWithoutPassword } = company;
      return res.status(200).json(companyWithoutPassword);
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ 
        error: "Erro ao fazer login. Tente novamente." 
      });
    }
  });

  // Logout endpoint
  app.post("/api/logout", async (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ 
          error: "Erro ao fazer logout" 
        });
      }
      res.clearCookie("connect.sid");
      return res.status(200).json({ 
        message: "Logout realizado com sucesso" 
      });
    });
  });

  // Get current user endpoint
  app.get("/api/me", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ 
          error: "Não autenticado" 
        });
      }

      const company = await storage.getCompany(req.session.companyId);
      if (!company) {
        return res.status(404).json({ 
          error: "Usuário não encontrado" 
        });
      }

      // Return company without password
      const { password: _, ...companyWithoutPassword } = company;
      return res.status(200).json(companyWithoutPassword);
    } catch (error) {
      console.error("Get user error:", error);
      return res.status(500).json({ 
        error: "Erro ao buscar dados do usuário" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
