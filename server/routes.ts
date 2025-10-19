import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCompanySchema, insertServiceSchema, insertProfessionalSchema, type InsertService, type InsertProfessional } from "@shared/schema";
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
      // Validate company data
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

      // Create company (branches will be managed later in dashboard)
      const { company } = await storage.createCompany(validatedData);

      // Set session
      req.session.companyId = company.id;
      req.session.userType = 'company';

      // Return company without password
      const { password: _, ...companyWithoutPassword } = company;
      return res.status(201).json({ company: companyWithoutPassword });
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

  // Enable branches for company
  app.put("/api/company/enable-branches", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ 
          error: "Não autenticado" 
        });
      }

      await storage.enableBranches(req.session.companyId);

      const company = await storage.getCompany(req.session.companyId);
      if (!company) {
        return res.status(404).json({ 
          error: "Usuário não encontrado" 
        });
      }

      const { password: _, ...companyWithoutPassword } = company;
      return res.status(200).json(companyWithoutPassword);
    } catch (error) {
      console.error("Enable branches error:", error);
      return res.status(500).json({ 
        error: "Erro ao habilitar filiais" 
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

      // Send email with reset link
      const { sendPasswordResetEmail } = await import("./emailService");
      try {
        await sendPasswordResetEmail(company.email, token);
      } catch (emailError) {
        console.error("Failed to send reset email:", emailError);
        // In development, still log the link for testing
        if (process.env.NODE_ENV === 'development') {
          const resetLink = `${req.protocol}://${req.get('host')}/reset-password?token=${token}`;
          console.log("Password reset link (dev mode):", resetLink);
        }
      }

      return res.status(200).json({ 
        message: "Se o e-mail existir, um link de redefinição será enviado"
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

  // ========== SERVICE ROUTES ==========
  
  // Get all services for authenticated company
  app.get("/api/services", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const services = await storage.getServicesByCompanyId(req.session.companyId);
      
      // Get professionals for each service
      const servicesWithProfessionals = await Promise.all(
        services.map(async (service) => {
          const professionalIds = await storage.getServiceProfessionals(service.id);
          return { ...service, professionalIds };
        })
      );

      return res.status(200).json(servicesWithProfessionals);
    } catch (error) {
      console.error("Error fetching services:", error);
      return res.status(500).json({ error: "Erro ao buscar serviços" });
    }
  });

  // Create service
  app.post("/api/services", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const { professionalIds, ...serviceData } = req.body;
      const validatedData = insertServiceSchema.parse(serviceData);

      const serviceWithCompany = {
        ...validatedData,
        companyId: req.session.companyId,
      } as InsertService;

      const service = await storage.createService(serviceWithCompany, professionalIds);
      const professionalIdsResult = await storage.getServiceProfessionals(service.id);

      return res.status(201).json({ ...service, professionalIds: professionalIdsResult });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const validationError = fromZodError(error);
        return res.status(400).json({ error: validationError.message });
      }
      console.error("Error creating service:", error);
      return res.status(500).json({ error: "Erro ao criar serviço" });
    }
  });

  // Update service
  app.put("/api/services/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const service = await storage.getService(req.params.id);
      if (!service || service.companyId !== req.session.companyId) {
        return res.status(404).json({ error: "Serviço não encontrado" });
      }

      const { professionalIds, ...serviceData } = req.body;
      await storage.updateService(req.params.id, serviceData, professionalIds);

      const updatedService = await storage.getService(req.params.id);
      const professionalIdsResult = await storage.getServiceProfessionals(req.params.id);

      return res.status(200).json({ ...updatedService, professionalIds: professionalIdsResult });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const validationError = fromZodError(error);
        return res.status(400).json({ error: validationError.message });
      }
      console.error("Error updating service:", error);
      return res.status(500).json({ error: "Erro ao atualizar serviço" });
    }
  });

  // Delete service
  app.delete("/api/services/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const service = await storage.getService(req.params.id);
      if (!service || service.companyId !== req.session.companyId) {
        return res.status(404).json({ error: "Serviço não encontrado" });
      }

      await storage.deleteService(req.params.id);
      return res.status(200).json({ message: "Serviço excluído com sucesso" });
    } catch (error) {
      console.error("Error deleting service:", error);
      return res.status(500).json({ error: "Erro ao excluir serviço" });
    }
  });

  // ========== PROFESSIONAL ROUTES ==========
  
  // Get all professionals for authenticated company
  app.get("/api/professionals", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const professionals = await storage.getProfessionalsByCompanyId(req.session.companyId);
      
      // Get services for each professional
      const professionalsWithServices = await Promise.all(
        professionals.map(async (professional) => {
          const serviceIds = await storage.getProfessionalServices(professional.id);
          return { ...professional, serviceIds };
        })
      );

      return res.status(200).json(professionalsWithServices);
    } catch (error) {
      console.error("Error fetching professionals:", error);
      return res.status(500).json({ error: "Erro ao buscar profissionais" });
    }
  });

  // Create professional
  app.post("/api/professionals", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const { serviceIds, ...professionalData } = req.body;
      const validatedData = insertProfessionalSchema.parse(professionalData);

      const professionalWithCompany = {
        ...validatedData,
        companyId: req.session.companyId,
      } as InsertProfessional;

      const professional = await storage.createProfessional(professionalWithCompany, serviceIds);
      const serviceIdsResult = await storage.getProfessionalServices(professional.id);

      return res.status(201).json({ ...professional, serviceIds: serviceIdsResult });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const validationError = fromZodError(error);
        return res.status(400).json({ error: validationError.message });
      }
      console.error("Error creating professional:", error);
      return res.status(500).json({ error: "Erro ao criar profissional" });
    }
  });

  // Update professional
  app.put("/api/professionals/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const professional = await storage.getProfessional(req.params.id);
      if (!professional || professional.companyId !== req.session.companyId) {
        return res.status(404).json({ error: "Profissional não encontrado" });
      }

      const { serviceIds, ...professionalData } = req.body;
      await storage.updateProfessional(req.params.id, professionalData, serviceIds);

      const updatedProfessional = await storage.getProfessional(req.params.id);
      const serviceIdsResult = await storage.getProfessionalServices(req.params.id);

      return res.status(200).json({ ...updatedProfessional, serviceIds: serviceIdsResult });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const validationError = fromZodError(error);
        return res.status(400).json({ error: validationError.message });
      }
      console.error("Error updating professional:", error);
      return res.status(500).json({ error: "Erro ao atualizar profissional" });
    }
  });

  // Delete professional
  app.delete("/api/professionals/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const professional = await storage.getProfessional(req.params.id);
      if (!professional || professional.companyId !== req.session.companyId) {
        return res.status(404).json({ error: "Profissional não encontrado" });
      }

      await storage.deleteProfessional(req.params.id);
      return res.status(200).json({ message: "Profissional excluído com sucesso" });
    } catch (error) {
      console.error("Error deleting professional:", error);
      return res.status(500).json({ error: "Erro ao excluir profissional" });
    }
  });

  // Update professional photo with ACL
  app.put("/api/professional-photo", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ 
          error: "Não autenticado" 
        });
      }

      if (!req.body.photoURL) {
        return res.status(400).json({ 
          error: "photoURL é obrigatório" 
        });
      }

      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.photoURL,
        {
          owner: req.session.companyId,
          visibility: "public",
        },
      );

      return res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting professional photo:", error);
      return res.status(500).json({ 
        error: "Erro ao atualizar foto" 
      });
    }
  });

  // Update service image with ACL
  app.put("/api/service-image", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ 
          error: "Não autenticado" 
        });
      }

      if (!req.body.imageURL) {
        return res.status(400).json({ 
          error: "imageURL é obrigatório" 
        });
      }

      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: req.session.companyId,
          visibility: "public",
        },
      );

      return res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting service image:", error);
      return res.status(500).json({ 
        error: "Erro ao atualizar imagem" 
      });
    }
  });

  // Branch (Filiais) Routes
  app.get("/api/branches", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const branches = await storage.getBranchesByCompanyId(req.session.companyId);
      return res.status(200).json(branches);
    } catch (error) {
      console.error("Error fetching branches:", error);
      return res.status(500).json({ error: "Erro ao buscar filiais" });
    }
  });

  app.post("/api/branches", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const branch = await storage.createBranch({
        ...req.body,
        companyId: req.session.companyId,
      });
      
      return res.status(201).json(branch);
    } catch (error) {
      console.error("Error creating branch:", error);
      return res.status(500).json({ error: "Erro ao criar filial" });
    }
  });

  app.put("/api/branches/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const branch = await storage.updateBranch(req.params.id, req.body);
      if (!branch) {
        return res.status(404).json({ error: "Filial não encontrada" });
      }
      return res.status(200).json(branch);
    } catch (error) {
      console.error("Error updating branch:", error);
      return res.status(500).json({ error: "Erro ao atualizar filial" });
    }
  });

  app.delete("/api/branches/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const success = await storage.deleteBranch(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Filial não encontrada" });
      }
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting branch:", error);
      return res.status(500).json({ error: "Erro ao excluir filial" });
    }
  });

  // Client Routes
  app.get("/api/clients", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const { includeInactive, page = '1', limit = '10' } = req.query;
      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const offset = (pageNum - 1) * limitNum;

      const clients = await storage.getClientsByCompanyId(req.session.companyId);
      
      // Filter out inactive clients unless explicitly requested
      const filteredClients = includeInactive === 'true' 
        ? clients 
        : clients.filter(c => c.isActive);
      
      // Apply pagination
      const paginatedClients = filteredClients.slice(offset, offset + limitNum);
      
      return res.status(200).json({
        data: paginatedClients,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: filteredClients.length,
          totalPages: Math.ceil(filteredClients.length / limitNum)
        }
      });
    } catch (error) {
      console.error("Error fetching clients:", error);
      return res.status(500).json({ error: "Erro ao buscar clientes" });
    }
  });

  app.get("/api/clients/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const client = await storage.getClient(req.params.id);
      if (!client || client.companyId !== req.session.companyId) {
        return res.status(404).json({ error: "Cliente não encontrado" });
      }
      return res.status(200).json(client);
    } catch (error) {
      console.error("Error fetching client:", error);
      return res.status(500).json({ error: "Erro ao buscar cliente" });
    }
  });

  app.get("/api/clients/by-cpf/:cpfCnpj", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const client = await storage.getClientByCpfCnpj(req.session.companyId, req.params.cpfCnpj);
      return res.status(200).json(client || null);
    } catch (error) {
      console.error("Error fetching client by CPF/CNPJ:", error);
      return res.status(500).json({ error: "Erro ao buscar cliente" });
    }
  });

  app.post("/api/clients", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      // Check if client with this CPF/CNPJ already exists
      const existingClient = await storage.getClientByCpfCnpj(req.session.companyId, req.body.cpfCnpj);
      if (existingClient) {
        return res.status(400).json({ error: "Cliente com este CPF/CNPJ já cadastrado" });
      }

      const client = await storage.createClient({
        ...req.body,
        companyId: req.session.companyId,
      });
      
      return res.status(201).json(client);
    } catch (error) {
      console.error("Error creating client:", error);
      return res.status(500).json({ error: "Erro ao criar cliente" });
    }
  });

  app.put("/api/clients/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      await storage.updateClient(req.params.id, req.body);
      const updatedClient = await storage.getClient(req.params.id);
      
      if (!updatedClient) {
        return res.status(404).json({ error: "Cliente não encontrado" });
      }
      
      return res.status(200).json(updatedClient);
    } catch (error) {
      console.error("Error updating client:", error);
      return res.status(500).json({ error: "Erro ao atualizar cliente" });
    }
  });

  app.delete("/api/clients/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      // Logical deletion: set isActive to false
      await storage.updateClient(req.params.id, { isActive: false });
      const updatedClient = await storage.getClient(req.params.id);
      
      return res.status(200).json(updatedClient);
    } catch (error) {
      console.error("Error inactivating client:", error);
      return res.status(500).json({ error: "Erro ao inativar cliente" });
    }
  });

  // Get client appointment history
  app.get("/api/clients/:id/appointments", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const client = await storage.getClient(req.params.id);
      if (!client || client.companyId !== req.session.companyId) {
        return res.status(404).json({ error: "Cliente não encontrado" });
      }

      // Get all appointments for this client
      const allAppointments = await storage.getAppointmentsByCompanyId(req.session.companyId);
      const clientAppointments = allAppointments.filter(apt => apt.clientId === req.params.id);
      
      // Sort by date descending (most recent first)
      clientAppointments.sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
      
      return res.status(200).json(clientAppointments);
    } catch (error) {
      console.error("Error fetching client appointments:", error);
      return res.status(500).json({ error: "Erro ao buscar histórico de agendamentos" });
    }
  });

  // Appointment Routes
  app.get("/api/appointments", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const appointments = await storage.getAppointmentsByCompanyId(req.session.companyId);
      return res.status(200).json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      return res.status(500).json({ error: "Erro ao buscar agendamentos" });
    }
  });

  app.post("/api/appointments", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const dateTime = new Date(req.body.dateTime);
      const { professionalId, serviceId } = req.body;

      // Get company configuration
      const company = await storage.getCompany(req.session.companyId);
      if (!company) {
        return res.status(404).json({ error: "Empresa não encontrada" });
      }

      // Get service
      const service = await storage.getService(serviceId);
      if (!service) {
        return res.status(404).json({ error: "Serviço não encontrado" });
      }

      // Validate day of week
      const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const dayOfWeek = dayNames[dateTime.getDay()];
      const businessHours = company.businessHours as { [key: string]: { enabled: boolean; start: string; end: string; } } | null;
      
      if (!businessHours || !businessHours[dayOfWeek] || !businessHours[dayOfWeek].enabled) {
        return res.status(400).json({ error: "O estabelecimento não atende neste dia." });
      }

      // Validate time within business hours
      const { start, end } = businessHours[dayOfWeek];
      const [startHour, startMinute] = start.split(':').map(Number);
      const [endHour, endMinute] = end.split(':').map(Number);
      
      const appointmentHour = dateTime.getHours();
      const appointmentMinute = dateTime.getMinutes();
      const appointmentMinutes = appointmentHour * 60 + appointmentMinute;
      const startMinutes = startHour * 60 + startMinute;
      const endMinutes = endHour * 60 + endMinute;
      const appointmentEndMinutes = appointmentMinutes + service.durationMinutes;

      if (appointmentMinutes < startMinutes || appointmentEndMinutes > endMinutes) {
        return res.status(400).json({ error: "Horário fora do expediente." });
      }

      // Validate minimum lead time
      const now = new Date();
      const minLeadTimeMinutes = company.minLeadTimeMinutes || 30;
      const diffMinutes = (dateTime.getTime() - now.getTime()) / (1000 * 60);
      
      if (diffMinutes < minLeadTimeMinutes) {
        return res.status(400).json({ 
          error: "Horário indisponível. Respeite o tempo mínimo de antecedência." 
        });
      }

      // Check for conflicts (same professional, same time)
      const existingAppointments = await storage.getAppointmentsByCompanyId(req.session.companyId);
      const hasConflict = existingAppointments.some(apt => {
        const aptDate = new Date(apt.dateTime);
        return (
          apt.professionalId === professionalId &&
          aptDate.getTime() === dateTime.getTime() &&
          apt.status !== 'cancelado' &&
          apt.status !== 'no_show'
        );
      });

      if (hasConflict) {
        return res.status(400).json({ error: "Horário já reservado. Escolha outro." });
      }

      const appointment = await storage.createAppointment({
        ...req.body,
        companyId: req.session.companyId,
        dateTime,
        status: req.body.status || 'pendente',
      });
      
      return res.status(201).json(appointment);
    } catch (error) {
      console.error("Error creating appointment:", error);
      return res.status(500).json({ error: "Erro ao criar agendamento" });
    }
  });

  app.put("/api/appointments/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      // Get existing appointment
      const existingAppointment = await storage.getAppointment(req.params.id);
      if (!existingAppointment) {
        return res.status(404).json({ error: "Agendamento não encontrado" });
      }

      // Get company configuration
      const company = await storage.getCompany(req.session.companyId);
      if (!company) {
        return res.status(404).json({ error: "Empresa não encontrada" });
      }

      // If dateTime is being changed, validate rescheduling rules
      if (req.body.dateTime) {
        const newDateTime = new Date(req.body.dateTime);
        const oldDateTime = new Date(existingAppointment.dateTime);

        // Check if rescheduling is allowed
        if (!company.allowRescheduling) {
          return res.status(400).json({ 
            error: "Reagendamento não permitido." 
          });
        }

        // Check if within rescheduling limit
        const now = new Date();
        const reschedulingLimitHours = company.reschedulingLimitHours || 24;
        const hoursUntilAppointment = (oldDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

        if (hoursUntilAppointment < reschedulingLimitHours) {
          return res.status(400).json({ 
            error: "Não é possível reagendar. O prazo limite para reagendamento expirou." 
          });
        }

        // Validate new date/time (same as POST validations)
        const { professionalId, serviceId } = req.body.professionalId ? req.body : existingAppointment;
        
        const service = await storage.getService(serviceId);
        if (!service) {
          return res.status(404).json({ error: "Serviço não encontrado" });
        }

        // Validate day of week
        const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const dayOfWeek = dayNames[newDateTime.getDay()];
        const businessHours = company.businessHours as { [key: string]: { enabled: boolean; start: string; end: string; } } | null;
        
        if (!businessHours || !businessHours[dayOfWeek] || !businessHours[dayOfWeek].enabled) {
          return res.status(400).json({ error: "O estabelecimento não atende neste dia." });
        }

        // Validate time within business hours
        const { start, end } = businessHours[dayOfWeek];
        const [startHour, startMinute] = start.split(':').map(Number);
        const [endHour, endMinute] = end.split(':').map(Number);
        
        const appointmentHour = newDateTime.getHours();
        const appointmentMinute = newDateTime.getMinutes();
        const appointmentMinutes = appointmentHour * 60 + appointmentMinute;
        const startMinutes = startHour * 60 + startMinute;
        const endMinutes = endHour * 60 + endMinute;
        const appointmentEndMinutes = appointmentMinutes + service.durationMinutes;

        if (appointmentMinutes < startMinutes || appointmentEndMinutes > endMinutes) {
          return res.status(400).json({ error: "Horário fora do expediente." });
        }

        // Validate minimum lead time
        const minLeadTimeMinutes = company.minLeadTimeMinutes || 30;
        const diffMinutes = (newDateTime.getTime() - now.getTime()) / (1000 * 60);
        
        if (diffMinutes < minLeadTimeMinutes) {
          return res.status(400).json({ 
            error: "Horário indisponível. Respeite o tempo mínimo de antecedência." 
          });
        }

        // Check for conflicts (exclude current appointment)
        const existingAppointments = await storage.getAppointmentsByCompanyId(req.session.companyId);
        const hasConflict = existingAppointments.some(apt => {
          const aptDate = new Date(apt.dateTime);
          return (
            apt.id !== req.params.id &&
            apt.professionalId === professionalId &&
            aptDate.getTime() === newDateTime.getTime() &&
            apt.status !== 'cancelado' &&
            apt.status !== 'no_show'
          );
        });

        if (hasConflict) {
          return res.status(400).json({ error: "Horário já reservado. Escolha outro." });
        }
      }

      // Convert dateTime string to Date object if present
      const updateData = {
        ...req.body,
        ...(req.body.dateTime && { dateTime: new Date(req.body.dateTime) }),
      };

      await storage.updateAppointment(req.params.id, updateData);
      const updatedAppointment = await storage.getAppointment(req.params.id);
      
      if (!updatedAppointment) {
        return res.status(404).json({ error: "Agendamento não encontrado" });
      }
      
      return res.status(200).json(updatedAppointment);
    } catch (error) {
      console.error("Error updating appointment:", error);
      return res.status(500).json({ error: "Erro ao atualizar agendamento" });
    }
  });

  app.put("/api/appointments/:id/status", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const { status } = req.body;
      
      if (!['pendente', 'confirmado', 'reagendamento', 'cancelado', 'no_show'].includes(status)) {
        return res.status(400).json({ error: "Status inválido" });
      }

      await storage.updateAppointmentStatus(req.params.id, status);
      const updatedAppointment = await storage.getAppointment(req.params.id);
      
      if (!updatedAppointment) {
        return res.status(404).json({ error: "Agendamento não encontrado" });
      }
      
      return res.status(200).json(updatedAppointment);
    } catch (error) {
      console.error("Error updating appointment status:", error);
      return res.status(500).json({ error: "Erro ao atualizar status do agendamento" });
    }
  });

  app.delete("/api/appointments/:id", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      await storage.deleteAppointment(req.params.id);
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting appointment:", error);
      return res.status(500).json({ error: "Erro ao excluir agendamento" });
    }
  });

  // Get available time slots for appointments
  app.get("/api/appointments/available-slots", async (req: Request, res: Response) => {
    try {
      if (!req.session.companyId) {
        return res.status(401).json({ error: "Não autenticado" });
      }

      const { date, professionalId, serviceId, branchId, appointmentId } = req.query;

      if (!date || !professionalId || !serviceId) {
        return res.status(400).json({ 
          error: "Parâmetros obrigatórios: date, professionalId, serviceId" 
        });
      }

      // Get company configuration
      const company = await storage.getCompany(req.session.companyId);
      if (!company) {
        return res.status(404).json({ error: "Empresa não encontrada" });
      }

      // Get service to know duration
      const service = await storage.getService(serviceId as string);
      if (!service) {
        return res.status(404).json({ error: "Serviço não encontrado" });
      }

      const selectedDate = new Date(date as string);
      const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const dayOfWeek = dayNames[selectedDate.getDay()];
      
      // Check if day is enabled in business hours
      const businessHours = company.businessHours as { [key: string]: { enabled: boolean; start: string; end: string; } } | null;
      
      if (!businessHours || !businessHours[dayOfWeek] || !businessHours[dayOfWeek].enabled) {
        return res.status(200).json({ 
          slots: [],
          message: "O estabelecimento não atende neste dia." 
        });
      }

      const { start, end } = businessHours[dayOfWeek];
      const [startHour, startMinute] = start.split(':').map(Number);
      const [endHour, endMinute] = end.split(':').map(Number);

      // Generate time slots (every 30 minutes)
      const slots: string[] = [];
      const serviceDuration = service.durationMinutes;
      
      for (let hour = startHour; hour <= endHour; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
          if (hour === endHour && minute >= endMinute) break;
          
          // Check if slot + service duration fits within business hours
          const slotEndMinutes = hour * 60 + minute + serviceDuration;
          const endTimeMinutes = endHour * 60 + endMinute;
          
          if (slotEndMinutes <= endTimeMinutes) {
            const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
            slots.push(timeStr);
          }
        }
      }

      // Filter by minimum lead time
      const now = new Date();
      const minLeadTimeMinutes = company.minLeadTimeMinutes || 30;
      
      const availableSlots = slots.filter(timeStr => {
        const [hour, minute] = timeStr.split(':').map(Number);
        const slotDateTime = new Date(selectedDate);
        slotDateTime.setHours(hour, minute, 0, 0);
        
        const diffMinutes = (slotDateTime.getTime() - now.getTime()) / (1000 * 60);
        return diffMinutes >= minLeadTimeMinutes;
      });

      // Filter out occupied slots
      const appointments = await storage.getAppointmentsByCompanyId(req.session.companyId);
      
      const occupiedSlots = appointments
        .filter(apt => {
          const aptDate = new Date(apt.dateTime);
          return (
            apt.professionalId === professionalId &&
            aptDate.toDateString() === selectedDate.toDateString() &&
            apt.status !== 'cancelado' &&
            apt.status !== 'no_show' &&
            // Exclude current appointment when editing
            (!appointmentId || apt.id !== appointmentId)
          );
        })
        .map(apt => {
          const aptDate = new Date(apt.dateTime);
          return `${String(aptDate.getHours()).padStart(2, '0')}:${String(aptDate.getMinutes()).padStart(2, '0')}`;
        });

      const finalSlots = availableSlots.filter(slot => !occupiedSlots.includes(slot));

      return res.status(200).json({ 
        slots: finalSlots,
        businessHours: { start, end },
        minLeadTimeMinutes
      });
    } catch (error) {
      console.error("Error fetching available slots:", error);
      return res.status(500).json({ error: "Erro ao buscar horários disponíveis" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
