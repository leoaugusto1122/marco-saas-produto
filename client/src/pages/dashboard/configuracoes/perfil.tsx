import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ObjectUploader } from "@/components/ObjectUploader";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { UploadResult } from "@uppy/core";
import { Upload } from "lucide-react";

export default function Perfil() {
  const { toast } = useToast();
  const { data: user } = useQuery<any>({
    queryKey: ["/api/me"],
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

  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload", {}) as any;
    return {
      method: "PUT" as const,
      url: response.uploadURL,
    };
  };

  const handleUploadComplete = (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      const uploadURL = result.successful[0].uploadURL;
      if (uploadURL) {
        logoMutation.mutate(uploadURL);
      }
    }
  };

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
        <div className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="logo">Logo da Empresa</Label>
            <div className="flex items-center gap-4">
              {user?.logoUrl && (
                <img
                  src={user.logoUrl}
                  alt="Logo"
                  className="w-20 h-20 object-cover rounded-md border"
                  data-testid="img-company-logo"
                />
              )}
              <ObjectUploader
                maxNumberOfFiles={1}
                maxFileSize={5242880}
                onGetUploadParameters={handleGetUploadParameters}
                onComplete={handleUploadComplete}
              >
                <Upload className="w-4 h-4 mr-2" />
                {user?.logoUrl ? "Alterar Logo" : "Upload Logo"}
              </ObjectUploader>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="name">Nome da Empresa</Label>
            <Input
              id="name"
              defaultValue={user?.name || ""}
              data-testid="input-company-name"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              defaultValue={user?.email || ""}
              data-testid="input-email"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="phone">Telefone</Label>
            <Input
              id="phone"
              defaultValue={user?.phone || ""}
              data-testid="input-phone"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="address">Endereço</Label>
            <Input
              id="address"
              defaultValue={user?.address || ""}
              data-testid="input-address"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="timezone">Fuso Horário</Label>
            <Input
              id="timezone"
              defaultValue="America/Sao_Paulo"
              data-testid="input-timezone"
            />
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <Button variant="outline">Cancelar</Button>
            <Button data-testid="button-save">Salvar Alterações</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
