import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCompanySchema } from "@shared/schema";
import bcrypt from "bcryptjs";
import { fromZodError } from "zod-validation-error";
import { randomBytes } from "crypto";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";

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
      // Extract branches from request body
      const { branches: branchesData, ...companyData } = req.body;
      
      // Validate company data
      const validatedData = insertCompanySchema.parse(companyData);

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

      // Create company with optional branches
      const { company, branches } = await storage.createCompany(validatedData, branchesData);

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

  // Update company profile endpoint
  app.put("/api/company/profile", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ 
          error: "Não autenticado" 
        });
      }

      const { name, phone, timezone } = req.body;

      if (!name || !phone || !timezone) {
        return res.status(400).json({ 
          error: "Nome, telefone e fuso horário são obrigatórios" 
        });
      }

      await storage.updateCompanyProfile(req.session.companyId, { name, phone, timezone });

      const company = await storage.getCompany(req.session.companyId);
      if (!company) {
        return res.status(404).json({ 
          error: "Usuário não encontrado" 
        });
      }

      const { password: _, ...companyWithoutPassword } = company;
      return res.status(200).json(companyWithoutPassword);
    } catch (error) {
      console.error("Update profile error:", error);
      return res.status(500).json({ 
        error: "Erro ao atualizar perfil" 
        });
    }
  });

  // Update business hours endpoint
  app.put("/api/company/business-hours", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ 
          error: "Não autenticado" 
        });
      }

      const { businessHours } = req.body;

      if (!businessHours) {
        return res.status(400).json({ 
          error: "Horários de funcionamento são obrigatórios" 
        });
      }

      await storage.updateBusinessHours(req.session.companyId, businessHours);

      const company = await storage.getCompany(req.session.companyId);
      if (!company) {
        return res.status(404).json({ 
          error: "Usuário não encontrado" 
        });
      }

      const { password: _, ...companyWithoutPassword } = company;
      return res.status(200).json(companyWithoutPassword);
    } catch (error) {
      console.error("Update business hours error:", error);
      return res.status(500).json({ 
        error: "Erro ao atualizar horários" 
      });
    }
  });

  // Update appointment settings endpoint
  app.put("/api/company/appointment-settings", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ 
          error: "Não autenticado" 
        });
      }

      const settings = req.body;

      await storage.updateAppointmentSettings(req.session.companyId, settings);

      const company = await storage.getCompany(req.session.companyId);
      if (!company) {
        return res.status(404).json({ 
          error: "Usuário não encontrado" 
        });
      }

      const { password: _, ...companyWithoutPassword } = company;
      return res.status(200).json(companyWithoutPassword);
    } catch (error) {
      console.error("Update appointment settings error:", error);
      return res.status(500).json({ 
        error: "Erro ao atualizar configurações" 
      });
    }
  });

  // Forgot password endpoint - Request password reset
  app.post("/api/forgot-password", async (req: Request, res: Response) => {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ 
          error: "E-mail é obrigatório" 
        });
      }

      // Find company by email
      const company = await storage.getCompanyByEmail(email);
      
      // Always return success to prevent email enumeration
      if (!company) {
        return res.status(200).json({ 
          message: "Se o e-mail existir, um link de redefinição será enviado" 
        });
      }

      // Generate reset token
      const token = randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 3600000); // 1 hour from now

      // Save token to database
      await storage.createPasswordResetToken({
        companyId: company.id,
        token,
        expiresAt,
        used: false,
      });

      // TODO: Send email with reset link
      // For now, we'll just log it (email integration will be set up later)
      const resetLink = `${req.protocol}://${req.get('host')}/reset-password?token=${token}`;
      console.log("Password reset link:", resetLink);
      console.log("Email would be sent to:", email);

      return res.status(200).json({ 
        message: "Se o e-mail existir, um link de redefinição será enviado",
        // In development, include the link for testing
        ...(process.env.NODE_ENV === 'development' && { resetLink })
      });
    } catch (error) {
      console.error("Forgot password error:", error);
      return res.status(500).json({ 
        error: "Erro ao processar solicitação. Tente novamente." 
      });
    }
  });

  // Validate reset token endpoint
  app.post("/api/validate-reset-token", async (req: Request, res: Response) => {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ 
          error: "Token é obrigatório" 
        });
      }

      const resetToken = await storage.getPasswordResetToken(token);

      if (!resetToken) {
        return res.status(400).json({ 
          error: "Token inválido" 
        });
      }

      if (resetToken.used) {
        return res.status(400).json({ 
          error: "Token já foi utilizado" 
        });
      }

      if (new Date() > resetToken.expiresAt) {
        return res.status(400).json({ 
          error: "Token expirado" 
        });
      }

      return res.status(200).json({ 
        message: "Token válido" 
      });
    } catch (error) {
      console.error("Validate token error:", error);
      return res.status(500).json({ 
        error: "Erro ao validar token. Tente novamente." 
      });
    }
  });

  // Reset password endpoint
  app.post("/api/reset-password", async (req: Request, res: Response) => {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({ 
          error: "Token e nova senha são obrigatórios" 
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ 
          error: "A senha deve ter no mínimo 6 caracteres" 
        });
      }

      const resetToken = await storage.getPasswordResetToken(token);

      if (!resetToken) {
        return res.status(400).json({ 
          error: "Token inválido" 
        });
      }

      if (resetToken.used) {
        return res.status(400).json({ 
          error: "Token já foi utilizado" 
        });
      }

      if (new Date() > resetToken.expiresAt) {
        return res.status(400).json({ 
          error: "Token expirado" 
        });
      }

      // Update password
      await storage.updateCompanyPassword(resetToken.companyId, newPassword);

      // Mark token as used
      await storage.markTokenAsUsed(resetToken.id);

      return res.status(200).json({ 
        message: "Senha redefinida com sucesso" 
      });
    } catch (error) {
      console.error("Reset password error:", error);
      return res.status(500).json({ 
        error: "Erro ao redefinir senha. Tente novamente." 
      });
    }
  });

  // Logo/File upload routes - Referenced from blueprint:javascript_object_storage
  
  // Get upload URL for logo
  app.post("/api/objects/upload", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ 
          error: "Não autenticado" 
        });
      }

      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      return res.json({ uploadURL });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      return res.status(500).json({ 
        error: "Erro ao gerar URL de upload" 
      });
    }
  });

  // Update company logo after upload
  app.put("/api/company-logo", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ 
          error: "Não autenticado" 
        });
      }

      if (!req.body.logoURL) {
        return res.status(400).json({ 
          error: "logoURL é obrigatório" 
        });
      }

      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.logoURL,
        {
          owner: req.session.companyId,
          visibility: "public",
        },
      );

      // Update company logo in storage
      await storage.updateCompanyLogo(req.session.companyId, objectPath);

      return res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting company logo:", error);
      return res.status(500).json({ 
        error: "Erro ao atualizar logo" 
      });
    }
  });

  // Serve uploaded objects
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
