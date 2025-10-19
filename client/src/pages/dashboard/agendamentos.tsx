import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Calendar, Clock, User, Scissors, MapPin, CheckCircle, XCircle, RotateCw } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Appointment, Client, Service, Professional, Branch } from "@shared/schema";
import { NewAppointmentWizard } from "@/components/new-appointment-wizard.tsx";

type AppointmentWithDetails = Appointment & {
  client?: Client;
  service?: Service;
  professional?: Professional;
  branch?: Branch;
};

const statusConfig = {
  pendente: { label: "Pendente", color: "bg-yellow-500", icon: Clock },
  confirmado: { label: "Confirmado", color: "bg-green-500", icon: CheckCircle },
  reagendamento: { label: "Reagendamento", color: "bg-blue-500", icon: RotateCw },
  cancelado: { label: "Cancelado", color: "bg-red-500", icon: XCircle },
  no_show: { label: "Não Compareceu", color: "bg-gray-500", icon: XCircle },
};

export default function Agendamentos() {
  const { toast } = useToast();
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [appointmentToDelete, setAppointmentToDelete] = useState<string | null>(null);

  const { data: appointments = [], isLoading: appointmentsLoading } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: services = [] } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  const { data: professionals = [] } = useQuery<Professional[]>({
    queryKey: ["/api/professionals"],
  });

  const { data: branches = [] } = useQuery<Branch[]>({
    queryKey: ["/api/branches"],
  });

  // Enrich appointments with related data
  const enrichedAppointments: AppointmentWithDetails[] = appointments.map((apt) => ({
    ...apt,
    client: clients.find((c) => c.id === apt.clientId),
    service: services.find((s) => s.id === apt.serviceId),
    professional: professionals.find((p) => p.id === apt.professionalId),
    branch: apt.branchId ? branches.find((b) => b.id === apt.branchId) : undefined,
  }));

  // Filter appointments
  const filteredAppointments = enrichedAppointments.filter((apt) => {
    if (statusFilter === "all") return true;
    return apt.status === statusFilter;
  });

  // Sort by date (newest first)
  const sortedAppointments = [...filteredAppointments].sort((a, b) => {
    return new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime();
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return apiRequest("PUT", `/api/appointments/${id}/status`, { status });
    },
    onSuccess: () => {
      // Invalidate appointments and client history
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      
      toast({
        title: "Status atualizado!",
        description: "O status do agendamento foi atualizado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao atualizar status.",
      });
    },
  });

  const deleteAppointmentMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/appointments/${id}`);
    },
    onSuccess: () => {
      // Invalidate appointments and client history
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      
      toast({
        title: "Agendamento excluído!",
        description: "O agendamento foi excluído com sucesso.",
      });
      setDeleteDialogOpen(false);
      setAppointmentToDelete(null);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao excluir agendamento.",
      });
    },
  });

  const handleConfirm = (id: string) => {
    updateStatusMutation.mutate({ id, status: "confirmado" });
  };

  const handleCancel = (id: string) => {
    updateStatusMutation.mutate({ id, status: "cancelado" });
  };

  const handleDelete = (id: string) => {
    setAppointmentToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (appointmentToDelete) {
      deleteAppointmentMutation.mutate(appointmentToDelete);
    }
  };

  const handleEdit = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    setIsWizardOpen(true);
  };

  const handleCloseWizard = () => {
    setIsWizardOpen(false);
    setEditingAppointment(null);
  };

  if (appointmentsLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Agendamentos</h1>
            <p className="text-muted-foreground mt-2">
              Gerencie todos os agendamentos da sua empresa
            </p>
          </div>
        </div>
        <Card className="p-6">
          <p className="text-muted-foreground text-center py-8">Carregando agendamentos...</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Agendamentos</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie todos os agendamentos da sua empresa
          </p>
        </div>
        <Button data-testid="button-new-agendamento" onClick={() => setIsWizardOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Agendamento
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger data-testid="select-status-filter">
                <SelectValue placeholder="Filtrar por status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="confirmado">Confirmado</SelectItem>
                <SelectItem value="reagendamento">Reagendamento</SelectItem>
                <SelectItem value="cancelado">Cancelado</SelectItem>
                <SelectItem value="no_show">Não Compareceu</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="text-sm text-muted-foreground">
            {sortedAppointments.length} agendamento{sortedAppointments.length !== 1 ? "s" : ""}
          </div>
        </div>
      </Card>

      {/* Appointments List */}
      {sortedAppointments.length === 0 ? (
        <Card className="p-12">
          <div className="text-center">
            <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum agendamento encontrado</h3>
            <p className="text-muted-foreground mb-4">
              {statusFilter === "all"
                ? "Comece criando seu primeiro agendamento"
                : "Nenhum agendamento com este status"}
            </p>
            {statusFilter === "all" && (
              <Button onClick={() => setIsWizardOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Criar Agendamento
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid gap-4">
          {sortedAppointments.map((appointment) => {
            const statusInfo = statusConfig[appointment.status as keyof typeof statusConfig];
            const StatusIcon = statusInfo.icon;
            const appointmentDate = new Date(appointment.dateTime);

            return (
              <Card key={appointment.id} className="p-6 hover-elevate" data-testid={`card-appointment-${appointment.id}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-3">
                    {/* Date and Time */}
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <span className="font-semibold">
                          {format(appointmentDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <span className="font-semibold">{format(appointmentDate, "HH:mm")}</span>
                      </div>
                    </div>

                    {/* Client */}
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">
                        {appointment.client?.name || "Cliente não encontrado"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({appointment.client?.cpfCnpj})
                      </span>
                    </div>

                    {/* Service and Professional */}
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Scissors className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">
                          {appointment.service?.name || "Serviço não encontrado"}
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        com {appointment.professional?.name || "Profissional não encontrado"}
                      </div>
                    </div>

                    {/* Branch */}
                    {appointment.branch && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">{appointment.branch.name}</span>
                      </div>
                    )}

                    {/* Observations */}
                    {appointment.observations && (
                      <div className="text-sm text-muted-foreground italic">
                        "{appointment.observations}"
                      </div>
                    )}
                  </div>

                  {/* Status and Actions */}
                  <div className="flex flex-col items-end gap-3">
                    <Badge className={`${statusInfo.color} text-white`} data-testid={`badge-status-${appointment.id}`}>
                      <StatusIcon className="w-3 h-3 mr-1" />
                      {statusInfo.label}
                    </Badge>

                    <div className="flex gap-2">
                      {appointment.status === "pendente" && (
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleConfirm(appointment.id)}
                          data-testid={`button-confirm-${appointment.id}`}
                        >
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Confirmar
                        </Button>
                      )}
                      
                      {(appointment.status === "pendente" || appointment.status === "confirmado") && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(appointment)}
                          data-testid={`button-edit-${appointment.id}`}
                        >
                          Reagendar
                        </Button>
                      )}

                      {appointment.status !== "cancelado" && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleCancel(appointment.id)}
                          data-testid={`button-cancel-${appointment.id}`}
                        >
                          Cancelar
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(appointment.id)}
                        data-testid={`button-delete-${appointment.id}`}
                      >
                        <XCircle className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* New/Edit Appointment Wizard Dialog */}
      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editingAppointment ? "Reagendar Agendamento" : "Novo Agendamento"}
            </DialogTitle>
            <DialogDescription>
              {editingAppointment
                ? "Altere os dados do agendamento conforme necessário"
                : "Preencha os dados para criar um novo agendamento"}
            </DialogDescription>
          </DialogHeader>
          <NewAppointmentWizard
            appointment={editingAppointment}
            onClose={handleCloseWizard}
            onSuccess={() => {
              handleCloseWizard();
              queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir agendamento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este agendamento? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
