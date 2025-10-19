import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { industries } from "@shared/schema";
import { Calendar, Plus, X, Upload } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

interface BranchFormData {
  name: string;
  address: string;
  cnpj: string;
  phone: string;
}

export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    cnpj: "",
    email: "",
    password: "",
    confirmPassword: "",
    industry: "",
    phone: "",
    address: "",
  });
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [hasBranches, setHasBranches] = useState(false);
  const [branches, setBranches] = useState<BranchFormData[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload", {
      contentType: "image/png",
    });
    return {
      method: "PUT" as const,
      url: response.url,
    };
  };

  const handleUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful[0]) {
      const file = result.successful[0];
      const uploadedUrl = file.uploadURL;
      
      if (uploadedUrl) {
        const objectPath = new URL(uploadedUrl).pathname;
        const publicUrl = `/objects${objectPath}`;
        setLogoUrl(publicUrl);
        
        toast({
          title: "Logo carregado!",
          description: "A logo foi enviada com sucesso.",
        });
      }
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Nome da empresa é obrigatório";
    }

    if (!formData.cnpj.trim()) {
      newErrors.cnpj = "CNPJ é obrigatório";
    } else if (formData.cnpj.replace(/\D/g, "").length !== 14) {
      newErrors.cnpj = "CNPJ deve conter 14 dígitos";
    }

    if (!formData.email.trim()) {
      newErrors.email = "E-mail é obrigatório";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "E-mail inválido";
    }

    if (!formData.password) {
      newErrors.password = "Senha é obrigatória";
    } else if (formData.password.length < 6) {
      newErrors.password = "Senha deve ter no mínimo 6 caracteres";
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "As senhas não coincidem";
    }

    if (!formData.industry) {
      newErrors.industry = "Área de atuação é obrigatória";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Telefone é obrigatório";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Endereço é obrigatório";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const formatCNPJ = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 14) {
      return numbers
        .replace(/(\d{2})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1/$2")
        .replace(/(\d{4})(\d)/, "$1-$2");
    }
    return value;
  };

  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 11) {
      return numbers
        .replace(/(\d{2})(\d)/, "($1) $2")
        .replace(/(\d{5})(\d)/, "$1-$2");
    }
    return value;
  };

  const addBranch = () => {
    setBranches([...branches, { name: "", address: "", cnpj: "", phone: "" }]);
  };

  const removeBranch = (index: number) => {
    const newBranches = branches.filter((_, i) => i !== index);
    setBranches(newBranches);
  };

  const updateBranch = (index: number, field: keyof BranchFormData, value: string) => {
    const newBranches = [...branches];
    newBranches[index] = { ...newBranches[index], [field]: value };
    setBranches(newBranches);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast({
        variant: "destructive",
        title: "Erro de validação",
        description: "Por favor, corrija os erros no formulário",
      });
      return;
    }

    setIsLoading(true);

    try {
      const { confirmPassword, ...registerData } = formData;
      
      // Prepare data with branches if they exist
      const submissionData = {
        ...registerData,
        logoUrl: logoUrl || undefined,
        branches: hasBranches && branches.length > 0 
          ? branches.filter(b => b.name.trim() && b.address.trim() && b.phone.trim())
          : undefined
      };

      const response = await apiRequest("POST", "/api/register", submissionData);

      toast({
        title: "Conta criada com sucesso!",
        description: hasBranches && branches.length > 0 
          ? `Empresa e ${branches.length} filial(is) cadastradas!`
          : "Você será redirecionado para o dashboard.",
      });

      // Invalidate queries and redirect
      await queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      setTimeout(() => {
        setLocation("/dashboard");
      }, 1000);
    } catch (error: any) {
      const errorMessage = error.message || "Erro ao criar conta. Tente novamente.";
      toast({
        variant: "destructive",
        title: "Erro ao criar conta",
        description: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-12 px-6">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-md bg-primary">
              <Calendar className="w-7 h-7 text-primary-foreground" />
            </div>
            <span className="text-3xl font-bold text-foreground">Marcô</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">
            Cadastro de Empresa
          </h1>
          <p className="text-muted-foreground">
            Preencha os dados para criar sua conta
          </p>
        </div>

        {/* Form */}
        <Card className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Company Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Nome da Empresa *</Label>
              <Input
                id="name"
                data-testid="input-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Barbearia Central"
                className={errors.name ? "border-destructive" : ""}
              />
              {errors.name && (
                <p className="text-sm text-destructive" data-testid="error-name">
                  {errors.name}
                </p>
              )}
            </div>

            {/* CNPJ */}
            <div className="space-y-2">
              <Label htmlFor="cnpj">CNPJ *</Label>
              <Input
                id="cnpj"
                data-testid="input-cnpj"
                value={formData.cnpj}
                onChange={(e) =>
                  setFormData({ ...formData, cnpj: formatCNPJ(e.target.value) })
                }
                placeholder="00.000.000/0000-00"
                maxLength={18}
                className={errors.cnpj ? "border-destructive" : ""}
              />
              {errors.cnpj && (
                <p className="text-sm text-destructive" data-testid="error-cnpj">
                  {errors.cnpj}
                </p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">E-mail *</Label>
              <Input
                id="email"
                type="email"
                data-testid="input-email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="contato@empresa.com.br"
                className={errors.email ? "border-destructive" : ""}
              />
              {errors.email && (
                <p className="text-sm text-destructive" data-testid="error-email">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="password">Senha *</Label>
                <Input
                  id="password"
                  type="password"
                  data-testid="input-password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder="Mínimo 6 caracteres"
                  className={errors.password ? "border-destructive" : ""}
                />
                {errors.password && (
                  <p className="text-sm text-destructive" data-testid="error-password">
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar Senha *</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  data-testid="input-confirm-password"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, confirmPassword: e.target.value })
                  }
                  placeholder="Repita a senha"
                  className={errors.confirmPassword ? "border-destructive" : ""}
                />
                {errors.confirmPassword && (
                  <p className="text-sm text-destructive" data-testid="error-confirm-password">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            {/* Industry */}
            <div className="space-y-2">
              <Label htmlFor="industry">Área de Atuação *</Label>
              <Select
                value={formData.industry}
                onValueChange={(value) =>
                  setFormData({ ...formData, industry: value })
                }
              >
                <SelectTrigger
                  id="industry"
                  data-testid="select-industry"
                  className={errors.industry ? "border-destructive" : ""}
                >
                  <SelectValue placeholder="Selecione sua área" />
                </SelectTrigger>
                <SelectContent>
                  {industries.map((industry) => (
                    <SelectItem
                      key={industry.id}
                      value={industry.id}
                      data-testid={`industry-option-${industry.id}`}
                    >
                      {industry.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.industry && (
                <p className="text-sm text-destructive" data-testid="error-industry">
                  {errors.industry}
                </p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone">Telefone *</Label>
              <Input
                id="phone"
                data-testid="input-phone"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: formatPhone(e.target.value) })
                }
                placeholder="(11) 99999-9999"
                maxLength={15}
                className={errors.phone ? "border-destructive" : ""}
              />
              {errors.phone && (
                <p className="text-sm text-destructive" data-testid="error-phone">
                  {errors.phone}
                </p>
              )}
            </div>

            {/* Address */}
            <div className="space-y-2">
              <Label htmlFor="address">Endereço Principal *</Label>
              <Input
                id="address"
                data-testid="input-address"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                placeholder="Rua, número, bairro, cidade - UF"
                className={errors.address ? "border-destructive" : ""}
              />
              {errors.address && (
                <p className="text-sm text-destructive" data-testid="error-address">
                  {errors.address}
                </p>
              )}
            </div>

            {/* Branches Toggle */}
            <div className="space-y-4 border-t pt-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="has-branches">Possui filiais?</Label>
                  <p className="text-sm text-muted-foreground">
                    Cadastre suas filiais agora (opcional)
                  </p>
                </div>
                <Switch
                  id="has-branches"
                  data-testid="switch-has-branches"
                  checked={hasBranches}
                  onCheckedChange={(checked) => {
                    setHasBranches(checked);
                    if (!checked) setBranches([]);
                  }}
                />
              </div>

              {hasBranches && (
                <div className="space-y-4">
                  {branches.map((branch, index) => (
                    <Card key={index} className="p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-foreground">
                          Filial {index + 1}
                        </h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeBranch(index)}
                          data-testid={`button-remove-branch-${index}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-2">
                          <Label htmlFor={`branch-name-${index}`}>Nome da Filial *</Label>
                          <Input
                            id={`branch-name-${index}`}
                            data-testid={`input-branch-name-${index}`}
                            value={branch.name}
                            onChange={(e) => updateBranch(index, "name", e.target.value)}
                            placeholder="Ex: Unidade Centro"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`branch-address-${index}`}>Endereço *</Label>
                          <Input
                            id={`branch-address-${index}`}
                            data-testid={`input-branch-address-${index}`}
                            value={branch.address}
                            onChange={(e) => updateBranch(index, "address", e.target.value)}
                            placeholder="Rua, número, bairro, cidade - UF"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label htmlFor={`branch-cnpj-${index}`}>CNPJ (opcional)</Label>
                            <Input
                              id={`branch-cnpj-${index}`}
                              data-testid={`input-branch-cnpj-${index}`}
                              value={branch.cnpj}
                              onChange={(e) =>
                                updateBranch(index, "cnpj", formatCNPJ(e.target.value))
                              }
                              placeholder="00.000.000/0000-00"
                              maxLength={18}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`branch-phone-${index}`}>Telefone *</Label>
                            <Input
                              id={`branch-phone-${index}`}
                              data-testid={`input-branch-phone-${index}`}
                              value={branch.phone}
                              onChange={(e) =>
                                updateBranch(index, "phone", formatPhone(e.target.value))
                              }
                              placeholder="(11) 99999-9999"
                              maxLength={15}
                            />
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={addBranch}
                    data-testid="button-add-branch"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Filial
                  </Button>
                </div>
              )}
            </div>

            {/* Logo Upload (Optional) */}
            <div className="space-y-2">
              <Label>Logo da Empresa (opcional)</Label>
              <p className="text-sm text-muted-foreground mb-2">
                Aceita apenas PNG, JPG e JPEG. Tamanho máximo: 5MB
              </p>
              <div className="flex items-center gap-4">
                {logoUrl && (
                  <img
                    src={logoUrl}
                    alt="Logo preview"
                    className="w-20 h-20 object-cover rounded-md border"
                    data-testid="img-logo-preview"
                  />
                )}
                <ObjectUploader
                  maxNumberOfFiles={1}
                  maxFileSize={5242880}
                  onGetUploadParameters={handleGetUploadParameters}
                  onComplete={handleUploadComplete}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {logoUrl ? "Alterar Logo" : "Upload Logo"}
                </ObjectUploader>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              data-testid="button-register"
            >
              {isLoading ? "Criando conta..." : "Criar Conta"}
            </Button>
          </form>
        </Card>

        {/* Login Link */}
        <div className="text-center">
          <p className="text-muted-foreground">
            Já tem uma conta?{" "}
            <button
              onClick={() => setLocation("/login")}
              className="text-primary font-semibold hover:underline"
              data-testid="link-login"
            >
              Fazer login
            </button>
          </p>
        </div>

        {/* Back Link */}
        <div className="text-center">
          <button
            onClick={() => setLocation("/user-type")}
            className="text-muted-foreground hover:text-foreground transition-colors"
            data-testid="link-back"
          >
            ← Voltar
          </button>
        </div>
      </div>
    </div>
  );
}
