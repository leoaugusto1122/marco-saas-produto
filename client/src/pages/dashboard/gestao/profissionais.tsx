import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Plus, Edit, Trash2, Upload, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { Professional, Service } from "@shared/schema";
import { insertProfessionalSchema } from "@shared/schema";

const professionalFormSchema = insertProfessionalSchema.extend({
  serviceIds: z.array(z.string()).optional().default([]),
});

type ProfessionalFormData = z.infer<typeof professionalFormSchema>;

type ProfessionalWithServices = Professional & { serviceIds: string[] };

export default function Profissionais() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProfessional, setEditingProfessional] = useState<ProfessionalWithServices | null>(null);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);

  const { data: professionals = [], isLoading: professionalsLoading } = useQuery<ProfessionalWithServices[]>({
    queryKey: ["/api/professionals"],
  });

  const { data: services = [] } = useQuery<(Service & { professionalIds: string[] })[]>({
    queryKey: ["/api/services"],
  });

  const form = useForm<ProfessionalFormData>({
    resolver: zodResolver(professionalFormSchema),
    defaultValues: {
      name: "",
      specialty: "",
      email: "",
      phone: "",
      photoUrl: "",
      isActive: true,
      branchId: undefined,
      serviceIds: [],
    },
  });

  const createProfessionalMutation = useMutation({
    mutationFn: async (data: ProfessionalFormData) => {
      return apiRequest("POST", "/api/professionals", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/professionals"] });
      toast({
        title: "Profissional criado!",
        description: "O profissional foi criado com sucesso.",
      });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao criar profissional.",
      });
    },
  });

  const updateProfessionalMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ProfessionalFormData }) => {
      return apiRequest("PUT", `/api/professionals/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/professionals"] });
      toast({
        title: "Profissional atualizado!",
        description: "O profissional foi atualizado com sucesso.",
      });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao atualizar profissional.",
      });
    },
  });

  const deleteProfessionalMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/professionals/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/professionals"] });
      toast({
        title: "Profissional excluído!",
        description: "O profissional foi excluído com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao excluir profissional.",
      });
    },
  });

  const toggleProfessionalActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      // Get the current professional to preserve all its data
      const professional = professionals.find(p => p.id === id);
      if (!professional) throw new Error("Profissional não encontrado");
      
      // Send only the fields from insertProfessionalSchema (exclude id, createdAt, companyId)
      return apiRequest("PUT", `/api/professionals/${id}`, {
        name: professional.name,
        specialty: professional.specialty,
        email: professional.email,
        phone: professional.phone,
        photoUrl: professional.photoUrl,
        isActive,
        branchId: professional.branchId,
        serviceIds: professional.serviceIds || [],
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/professionals"] });
      toast({
        title: variables.isActive ? "Profissional ativado!" : "Profissional inativado!",
        description: variables.isActive 
          ? "O profissional está ativo e aparecerá no agendamento público." 
          : "O profissional foi inativado e não aparecerá no agendamento público.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao alterar status do profissional.",
      });
    },
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      toast({
        variant: "destructive",
        title: "Tipo de arquivo inválido",
        description: "Aceita apenas PNG, JPG e JPEG",
      });
      return;
    }

    if (file.size > 5242880) {
      toast({
        variant: "destructive",
        title: "Arquivo muito grande",
        description: "O tamanho máximo é 5MB",
      });
      return;
    }

    setIsUploadingPhoto(true);

    try {
      // Get upload URL
      const uploadParams = await apiRequest("POST", "/api/objects/upload", {
        contentType: file.type,
      }) as { url: string };

      // Upload file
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

      // Set ACL to public
      const aclResponse = await apiRequest("PUT", "/api/professional-photo", {
        photoURL: uploadParams.url,
      }) as unknown as { objectPath: string };

      setUploadedPhotoUrl(aclResponse.objectPath);
      form.setValue("photoUrl", aclResponse.objectPath);
      
      toast({
        title: "Foto carregada!",
        description: "A foto foi carregada com sucesso.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao fazer upload",
        description: "Tente novamente mais tarde",
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleOpenDialog = (professional?: ProfessionalWithServices) => {
    if (professional) {
      setEditingProfessional(professional);
      setSelectedServices(professional.serviceIds || []);
      setUploadedPhotoUrl(professional.photoUrl || null);
      form.reset({
        name: professional.name,
        specialty: professional.specialty,
        email: professional.email || "",
        phone: professional.phone || "",
        photoUrl: professional.photoUrl || "",
        isActive: professional.isActive,
        branchId: professional.branchId || undefined,
        serviceIds: professional.serviceIds || [],
      });
    } else {
      setEditingProfessional(null);
      setSelectedServices([]);
      setUploadedPhotoUrl(null);
      form.reset({
        name: "",
        specialty: "",
        email: "",
        phone: "",
        photoUrl: "",
        isActive: true,
        branchId: undefined,
        serviceIds: [],
      });
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingProfessional(null);
    setSelectedServices([]);
    setUploadedPhotoUrl(null);
    form.reset();
  };

  const handleToggleService = (serviceId: string) => {
    const newSelected = selectedServices.includes(serviceId)
      ? selectedServices.filter(id => id !== serviceId)
      : [...selectedServices, serviceId];
    setSelectedServices(newSelected);
    form.setValue("serviceIds", newSelected);
  };

  const onSubmit = (data: ProfessionalFormData) => {
    const formData = {
      ...data,
      serviceIds: selectedServices,
      photoUrl: uploadedPhotoUrl || data.photoUrl,
    };

    if (editingProfessional) {
      updateProfessionalMutation.mutate({ id: editingProfessional.id, data: formData });
    } else {
      createProfessionalMutation.mutate(formData);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que deseja excluir este profissional?")) {
      deleteProfessionalMutation.mutate(id);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(word => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (professionalsLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando profissionais...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Profissionais</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie os profissionais da sua empresa
          </p>
        </div>
        <Button
          onClick={() => handleOpenDialog()}
          data-testid="button-new-professional"
        >
          <Plus className="w-4 h-4 mr-2" />
          Novo Profissional
        </Button>
      </div>

      {professionals.length === 0 ? (
        <Card className="p-12">
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">Nenhum profissional cadastrado</h3>
            <p className="text-muted-foreground mb-4">
              Comece criando seu primeiro profissional
            </p>
            <Button onClick={() => handleOpenDialog()} data-testid="button-create-first-professional">
              <Plus className="w-4 h-4 mr-2" />
              Criar Primeiro Profissional
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {professionals.map((professional) => (
            <Card key={professional.id} className="p-6" data-testid={`card-professional-${professional.id}`}>
              <div className="flex items-start gap-4 mb-4">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={professional.photoUrl || undefined} />
                  <AvatarFallback>
                    {professional.photoUrl ? (
                      <User className="w-8 h-8" />
                    ) : (
                      getInitials(professional.name)
                    )}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg" data-testid={`text-professional-name-${professional.id}`}>
                    {professional.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">{professional.specialty}</p>
                  <span className={`text-xs px-2 py-1 rounded ${professional.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'} mt-2 inline-block`}>
                    {professional.isActive ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>

              {(professional.email || professional.phone) && (
                <div className="space-y-1 mb-4 text-sm">
                  {professional.email && (
                    <p className="text-muted-foreground">{professional.email}</p>
                  )}
                  {professional.phone && (
                    <p className="text-muted-foreground">{professional.phone}</p>
                  )}
                </div>
              )}

              {professional.serviceIds && professional.serviceIds.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-muted-foreground mb-2">Serviços oferecidos:</p>
                  <div className="flex flex-wrap gap-1">
                    {professional.serviceIds.map(serviceId => {
                      const service = services.find(s => s.id === serviceId);
                      return service ? (
                        <span key={serviceId} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {service.name}
                        </span>
                      ) : null;
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenDialog(professional)}
                  data-testid={`button-edit-professional-${professional.id}`}
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Editar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleProfessionalActiveMutation.mutate({ id: professional.id, isActive: !professional.isActive })}
                  disabled={toggleProfessionalActiveMutation.isPending}
                  data-testid={`button-toggle-professional-${professional.id}`}
                >
                  {professional.isActive ? 'Inativar' : 'Ativar'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(professional.id)}
                  data-testid={`button-delete-professional-${professional.id}`}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Excluir
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProfessional ? "Editar Profissional" : "Novo Profissional"}
            </DialogTitle>
            <DialogDescription>
              {editingProfessional
                ? "Atualize as informações do profissional"
                : "Preencha as informações para criar um novo profissional"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label>Foto do Profissional</Label>
                <p className="text-sm text-muted-foreground">
                  Aceita apenas PNG, JPG e JPEG. Tamanho máximo: 5MB
                </p>
                <div className="flex items-center gap-4">
                  {uploadedPhotoUrl && (
                    <Avatar className="w-20 h-20">
                      <AvatarImage src={uploadedPhotoUrl} />
                      <AvatarFallback>
                        <User className="w-10 h-10" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div>
                    <input
                      id="photo-upload"
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={handlePhotoUpload}
                      className="hidden"
                      data-testid="input-photo-file"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => document.getElementById("photo-upload")?.click()}
                      disabled={isUploadingPhoto}
                      data-testid="button-upload-photo"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {isUploadingPhoto ? "Enviando..." : uploadedPhotoUrl ? "Alterar Foto" : "Upload Foto"}
                    </Button>
                  </div>
                </div>
              </div>

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome Completo *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Ex: João Silva"
                        data-testid="input-professional-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="specialty"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Especialidade / Função *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Ex: Cabeleireiro, Psicóloga, Esteticista"
                        data-testid="input-professional-specialty"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          value={field.value || ""}
                          type="email"
                          placeholder="joao@email.com"
                          data-testid="input-professional-email"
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
                          value={field.value || ""}
                          placeholder="(11) 99999-9999"
                          data-testid="input-professional-phone"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Profissional Ativo</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Se desativado, não aparece no agendamento público
                      </p>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-professional-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <Label>Serviços Oferecidos</Label>
                <p className="text-sm text-muted-foreground">
                  Selecione os serviços que este profissional realiza
                </p>
                {services.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">
                    Nenhum serviço cadastrado ainda
                  </p>
                ) : (
                  <div className="border rounded-md p-4 space-y-2 max-h-48 overflow-y-auto">
                    {services.filter(s => s.isActive).map((service) => (
                      <div
                        key={service.id}
                        className="flex items-center space-x-2"
                      >
                        <input
                          type="checkbox"
                          id={`service-${service.id}`}
                          checked={selectedServices.includes(service.id)}
                          onChange={() => handleToggleService(service.id)}
                          className="w-4 h-4"
                          data-testid={`checkbox-service-${service.id}`}
                        />
                        <label
                          htmlFor={`service-${service.id}`}
                          className="text-sm cursor-pointer"
                        >
                          {service.name} - R$ {Number(service.price).toFixed(2)}
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseDialog}
                  data-testid="button-cancel-professional"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createProfessionalMutation.isPending || updateProfessionalMutation.isPending}
                  data-testid="button-save-professional"
                >
                  {(createProfessionalMutation.isPending || updateProfessionalMutation.isPending)
                    ? "Salvando..."
                    : editingProfessional
                    ? "Atualizar"
                    : "Criar Profissional"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
