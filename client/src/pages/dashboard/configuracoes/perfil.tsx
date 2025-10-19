import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Upload, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";

const timezones = [
  { value: "America/Sao_Paulo", label: "Brasília (GMT-3)" },
  { value: "America/Manaus", label: "Manaus (GMT-4)" },
  { value: "America/Rio_Branco", label: "Rio Branco (GMT-5)" },
  { value: "America/Noronha", label: "Fernando de Noronha (GMT-2)" },
];

const profileSchema = z.object({
  name: z.string().min(1, "Campo obrigatório"),
  phone: z.string().min(1, "Campo obrigatório"),
  timezone: z.string().min(1, "Campo obrigatório"),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function Perfil() {
  const { toast } = useToast();
  const { data: user, isLoading } = useQuery<any>({
    queryKey: ["/api/me"],
  });
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      phone: user?.phone || "",
      timezone: user?.timezone || "America/Sao_Paulo",
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      return apiRequest("PUT", "/api/company/profile", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      toast({
        title: "Perfil atualizado!",
        description: "As alterações foram salvas com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao atualizar perfil.",
      });
    },
  });

  const logoMutation = useMutation({
    mutationFn: async (logoURL: string) => {
      return apiRequest("PUT", "/api/company-logo", { logoURL });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      toast({
        title: "Logo atualizado!",
        description: "Seu logo foi atualizado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao atualizar logo.",
      });
    },
  });

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo de arquivo
    const allowedTypes = ["image/png", "image/jpeg", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      toast({
        variant: "destructive",
        title: "Tipo de arquivo inválido",
        description: "Aceita apenas PNG, JPG e JPEG",
      });
      return;
    }

    // Validar tamanho (5MB)
    if (file.size > 5242880) {
      toast({
        variant: "destructive",
        title: "Arquivo muito grande",
        description: "O tamanho máximo é 5MB",
      });
      return;
    }

    setIsUploadingLogo(true);

    try {
      // Obter URL de upload
      const uploadParams = await apiRequest("POST", "/api/objects/upload", {
        contentType: file.type,
      });

      // Fazer upload do arquivo
      const uploadResponse = await fetch(uploadParams.url, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error("Erro ao fazer upload");
      }

      // Atualizar logo na empresa
      logoMutation.mutate(uploadParams.url);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao fazer upload",
        description: "Tente novamente mais tarde",
      });
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const onSubmit = (data: ProfileFormData) => {
    updateProfileMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (user && form.formState.defaultValues?.name === "") {
    form.reset({
      name: user.name || "",
      phone: user.phone || "",
      timezone: user.timezone || "America/Sao_Paulo",
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Perfil da Empresa</h1>
        <p className="text-muted-foreground mt-2">
          Gerencie as informações do seu perfil e preferências
        </p>
      </div>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-6">Informações Gerais</h2>
        
        <div className="space-y-6">
          <div className="grid gap-2">
            <Label htmlFor="logo">Logo da Empresa</Label>
            <p className="text-sm text-muted-foreground">
              Aceita apenas PNG, JPG e JPEG. Tamanho máximo: 5MB
            </p>
            <div className="flex items-center gap-4">
              {user?.logoUrl && (
                <img
                  src={user.logoUrl}
                  alt="Logo"
                  className="w-20 h-20 object-cover rounded-md border"
                  data-testid="img-company-logo"
                />
              )}
              <div>
                <input
                  id="logo-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/jpg"
                  onChange={handleLogoUpload}
                  className="hidden"
                  data-testid="input-logo-file"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById("logo-upload")?.click()}
                  disabled={isUploadingLogo}
                  data-testid="button-upload-logo"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {isUploadingLogo ? "Enviando..." : user?.logoUrl ? "Alterar Logo" : "Upload Logo"}
                </Button>
              </div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome da Empresa</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Digite o nome da empresa"
                        data-testid="input-company-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Telefone</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="(11) 98765-4321"
                        data-testid="input-company-phone"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="timezone"
                render={({ field}) => (
                  <FormItem>
                    <FormLabel>Fuso Horário</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-timezone">
                          <SelectValue placeholder="Selecione o fuso horário" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {timezones.map((tz) => (
                          <SelectItem key={tz.value} value={tz.value}>
                            {tz.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  data-testid="button-save-profile"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {updateProfileMutation.isPending ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Informações da Conta</h2>
        <div className="space-y-2">
          <div className="grid gap-2">
            <Label className="text-muted-foreground">E-mail</Label>
            <p className="text-foreground">{user?.email}</p>
          </div>
          <div className="grid gap-2">
            <Label className="text-muted-foreground">CNPJ</Label>
            <p className="text-foreground">{user?.cnpj}</p>
          </div>
          <div className="grid gap-2">
            <Label className="text-muted-foreground">Segmento</Label>
            <p className="text-foreground">{user?.industry}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
