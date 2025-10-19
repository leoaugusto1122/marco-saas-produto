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
import { Plus, Edit, Trash2, Clock, DollarSign } from "lucide-react";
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

export default function Servicos() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceWithProfessionals | null>(null);
  const [selectedProfessionals, setSelectedProfessionals] = useState<string[]>([]);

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

  const handleOpenDialog = (service?: ServiceWithProfessionals) => {
    if (service) {
      setEditingService(service);
      setSelectedProfessionals(service.professionalIds || []);
      form.reset({
        name: service.name,
        description: service.description || "",
        durationMinutes: service.durationMinutes,
        price: Number(service.price),
        isActive: service.isActive,
        branchId: service.branchId || undefined,
        professionalIds: service.professionalIds || [],
      });
    } else {
      setEditingService(null);
      setSelectedProfessionals([]);
      form.reset({
        name: "",
        description: "",
        durationMinutes: 30,
        price: 0,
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
    const formData = {
      ...data,
      professionalIds: selectedProfessionals,
    };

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

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="durationMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duração (minutos) *</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          placeholder="30"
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
                      <FormLabel>Preço (R$) *</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          step="0.01"
                          placeholder="80.00"
                          data-testid="input-service-price"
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
