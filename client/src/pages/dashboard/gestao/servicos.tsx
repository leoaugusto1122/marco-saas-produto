import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Plus, Edit, Trash2, Clock, DollarSign, Upload, X, Image as ImageIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { Service, Professional } from "@shared/schema";
import { insertServiceSchema } from "@shared/schema";

const serviceFormSchema = insertServiceSchema.extend({
  professionalIds: z.array(z.string()).optional().default([]),
});

type ServiceFormData = z.infer<typeof serviceFormSchema>;

type ServiceWithProfessionals = Service & { professionalIds: string[] };

// Helper function to format currency
const formatCurrency = (value: number | string): string => {
  const numValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
  return numValue.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
};

// Helper function to parse currency string to number
const parseCurrency = (value: string): number => {
  const cleanValue = value.replace(/[^\d,]/g, '').replace(',', '.');
  return parseFloat(cleanValue) || 0;
};

export default function Servicos() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceWithProfessionals | null>(null);
  const [selectedProfessionals, setSelectedProfessionals] = useState<string[]>([]);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const { data: services = [], isLoading: servicesLoading } = useQuery<ServiceWithProfessionals[]>({
    queryKey: ["/api/services"],
  });

  const { data: professionals = [] } = useQuery<(Professional & { serviceIds: string[] })[]>({
    queryKey: ["/api/professionals"],
  });

  // TODO: Implement branch fetching when multi-branch support is added

  const form = useForm<ServiceFormData>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: "",
      description: "",
      durationMinutes: 30,
      price: 0,
      isActive: true,
      branchId: undefined,
      professionalIds: [],
    },
  });

  const createServiceMutation = useMutation({
    mutationFn: async (data: ServiceFormData) => {
      return apiRequest("POST", "/api/services", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      toast({
        title: "Serviço criado!",
        description: "O serviço foi criado com sucesso.",
      });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao criar serviço.",
      });
    },
  });

  const updateServiceMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ServiceFormData }) => {
      return apiRequest("PUT", `/api/services/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      toast({
        title: "Serviço atualizado!",
        description: "O serviço foi atualizado com sucesso.",
      });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao atualizar serviço.",
      });
    },
  });

  const deleteServiceMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/services/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      toast({
        title: "Serviço excluído!",
        description: "O serviço foi excluído com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao excluir serviço.",
      });
    },
  });

  const toggleServiceActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      // Get the current service to preserve all its data
      const service = services.find(s => s.id === id);
      if (!service) throw new Error("Serviço não encontrado");
      
      // Send only the fields from insertServiceSchema (exclude id, createdAt, companyId)
      return apiRequest("PUT", `/api/services/${id}`, {
        name: service.name,
        description: service.description,
        durationMinutes: service.durationMinutes,
        price: service.price,
        imageUrl: service.imageUrl,
        isActive,
        branchId: service.branchId,
        professionalIds: service.professionalIds || [],
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      toast({
        title: variables.isActive ? "Serviço ativado!" : "Serviço inativado!",
        description: variables.isActive 
          ? "O serviço está ativo e aparecerá no agendamento público." 
          : "O serviço foi inativado e não aparecerá no agendamento público.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao alterar status do serviço.",
      });
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

    setIsUploadingImage(true);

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
      const aclResponse = await apiRequest("PUT", "/api/service-image", {
        imageURL: uploadParams.url,
      }) as unknown as { objectPath: string };

      setUploadedImageUrl(aclResponse.objectPath);
      form.setValue("imageUrl", aclResponse.objectPath);
      
      toast({
        title: "Imagem carregada!",
        description: "A imagem foi carregada com sucesso.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao fazer upload",
        description: "Tente novamente mais tarde",
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleOpenDialog = (service?: ServiceWithProfessionals) => {
    if (service) {
      setEditingService(service);
      setSelectedProfessionals(service.professionalIds || []);
      setUploadedImageUrl(service.imageUrl || "");
      form.reset({
        name: service.name,
        description: service.description || "",
        durationMinutes: service.durationMinutes,
        price: Number(service.price),
        imageUrl: service.imageUrl || undefined,
        isActive: service.isActive,
        branchId: service.branchId || undefined,
        professionalIds: service.professionalIds || [],
      });
    } else {
      setEditingService(null);
      setSelectedProfessionals([]);
      setUploadedImageUrl("");
      form.reset({
        name: "",
        description: "",
        durationMinutes: 30,
        price: 0,
        imageUrl: undefined,
        isActive: true,
        branchId: undefined,
        professionalIds: [],
      });
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingService(null);
    setSelectedProfessionals([]);
    setUploadedImageUrl("");
    form.reset();
  };

  const handleToggleProfessional = (professionalId: string) => {
    const newSelected = selectedProfessionals.includes(professionalId)
      ? selectedProfessionals.filter(id => id !== professionalId)
      : [...selectedProfessionals, professionalId];
    setSelectedProfessionals(newSelected);
    form.setValue("professionalIds", newSelected);
  };

  const onSubmit = (data: ServiceFormData) => {
    console.log("Form submitted with data:", data);
    console.log("Form errors:", form.formState.errors);
    
    const formData = {
      ...data,
      professionalIds: selectedProfessionals,
    };

    console.log("Sending to API:", formData);

    if (editingService) {
      updateServiceMutation.mutate({ id: editingService.id, data: formData });
    } else {
      createServiceMutation.mutate(formData);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que deseja excluir este serviço?")) {
      deleteServiceMutation.mutate(id);
    }
  };

  if (servicesLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando serviços...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Serviços</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie os serviços oferecidos pela sua empresa
          </p>
        </div>
        <Button
          onClick={() => handleOpenDialog()}
          data-testid="button-new-service"
        >
          <Plus className="w-4 h-4 mr-2" />
          Novo Serviço
        </Button>
      </div>

      {services.length === 0 ? (
        <Card className="p-12">
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">Nenhum serviço cadastrado</h3>
            <p className="text-muted-foreground mb-4">
              Comece criando seu primeiro serviço
            </p>
            <Button onClick={() => handleOpenDialog()} data-testid="button-create-first-service">
              <Plus className="w-4 h-4 mr-2" />
              Criar Primeiro Serviço
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((service) => (
            <Card key={service.id} className="p-6" data-testid={`card-service-${service.id}`}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg" data-testid={`text-service-name-${service.id}`}>
                    {service.name}
                  </h3>
                  {service.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {service.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 ml-2">
                  <span className={`text-xs px-2 py-1 rounded ${service.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {service.isActive ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-muted-foreground">
                  <Clock className="w-4 h-4 mr-2" />
                  <span>{service.durationMinutes} minutos</span>
                </div>
                <div className="flex items-center text-sm font-semibold text-foreground">
                  <DollarSign className="w-4 h-4 mr-2" />
                  <span>R$ {Number(service.price).toFixed(2)}</span>
                </div>
              </div>

              {service.professionalIds && service.professionalIds.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-muted-foreground mb-2">Profissionais:</p>
                  <div className="flex flex-wrap gap-1">
                    {service.professionalIds.map(profId => {
                      const prof = professionals.find(p => p.id === profId);
                      return prof ? (
                        <span key={profId} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {prof.name}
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
                  onClick={() => handleOpenDialog(service)}
                  data-testid={`button-edit-service-${service.id}`}
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Editar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleServiceActiveMutation.mutate({ id: service.id, isActive: !service.isActive })}
                  disabled={toggleServiceActiveMutation.isPending}
                  data-testid={`button-toggle-service-${service.id}`}
                >
                  {service.isActive ? 'Inativar' : 'Ativar'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(service.id)}
                  data-testid={`button-delete-service-${service.id}`}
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
              {editingService ? "Editar Serviço" : "Novo Serviço"}
            </DialogTitle>
            <DialogDescription>
              {editingService
                ? "Atualize as informações do serviço"
                : "Preencha as informações para criar um novo serviço"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Serviço *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Ex: Corte masculino, Massagem relaxante"
                        data-testid="input-service-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value || ""}
                        placeholder="Breve explicação sobre o serviço"
                        rows={3}
                        data-testid="input-service-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div>
                <Label htmlFor="service-image">Imagem do Serviço</Label>
                <div className="mt-2 flex items-center gap-4">
                  {uploadedImageUrl ? (
                    <div className="relative">
                      <img
                        src={uploadedImageUrl}
                        alt="Service preview"
                        className="w-32 h-32 rounded-md object-cover"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                        onClick={() => {
                          setUploadedImageUrl("");
                          form.setValue("imageUrl", undefined);
                        }}
                        data-testid="button-remove-service-image"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="w-32 h-32 border-2 border-dashed rounded-md flex items-center justify-center bg-muted">
                      <ImageIcon className="h-12 w-12 text-muted-foreground" />
                    </div>
                  )}
                  <div>
                    <Input
                      id="service-image"
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={handleImageUpload}
                      disabled={isUploadingImage}
                      className="max-w-xs"
                      data-testid="input-service-image"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      PNG, JPG ou JPEG (máx. 5MB)
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="durationMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duração (minutos) *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="30"
                          value={field.value || ''}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-service-duration"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preço *</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                            R$
                          </span>
                          <Input
                            {...field}
                            type="text"
                            placeholder="0,00"
                            className="pl-10"
                            value={field.value ? field.value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\D/g, '');
                              const numValue = parseInt(value || '0') / 100;
                              field.onChange(numValue);
                            }}
                            data-testid="input-service-price"
                          />
                        </div>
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
                      <FormLabel className="text-base">Serviço Ativo</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        Se desativado, não aparece no agendamento público
                      </p>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-service-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <Label>Profissionais Associados</Label>
                <p className="text-sm text-muted-foreground">
                  Selecione os profissionais que realizam este serviço
                </p>
                {professionals.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">
                    Nenhum profissional cadastrado ainda
                  </p>
                ) : (
                  <div className="border rounded-md p-4 space-y-2 max-h-48 overflow-y-auto">
                    {professionals.filter(p => p.isActive).map((professional) => (
                      <div
                        key={professional.id}
                        className="flex items-center space-x-2"
                      >
                        <input
                          type="checkbox"
                          id={`prof-${professional.id}`}
                          checked={selectedProfessionals.includes(professional.id)}
                          onChange={() => handleToggleProfessional(professional.id)}
                          className="w-4 h-4"
                          data-testid={`checkbox-professional-${professional.id}`}
                        />
                        <label
                          htmlFor={`prof-${professional.id}`}
                          className="text-sm cursor-pointer"
                        >
                          {professional.name} - {professional.specialty}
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
                  data-testid="button-cancel-service"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createServiceMutation.isPending || updateServiceMutation.isPending}
                  data-testid="button-save-service"
                >
                  {(createServiceMutation.isPending || updateServiceMutation.isPending)
                    ? "Salvando..."
                    : editingService
                    ? "Atualizar"
                    : "Criar Serviço"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
