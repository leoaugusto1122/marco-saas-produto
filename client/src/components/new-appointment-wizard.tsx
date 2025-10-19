import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Search, User, Scissors, Calendar as CalendarIcon, Clock, Check } from "lucide-react";
import type { Appointment, Client, Service, Professional, Branch, InsertAppointment } from "@shared/schema";
import { ptBR } from "date-fns/locale";
import { format } from "date-fns";

interface NewAppointmentWizardProps {
  appointment?: Appointment | null;
  preselectedClient?: Client | null;
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 1 | 2 | 3 | 4;

export function NewAppointmentWizard({ appointment, preselectedClient, onClose, onSuccess }: NewAppointmentWizardProps) {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<Step>(preselectedClient ? 2 : 1);
  
  // Step 1: Client identification
  const [cpfCnpj, setCpfCnpj] = useState(preselectedClient?.cpfCnpj || "");
  const [selectedClient, setSelectedClient] = useState<Client | null>(preselectedClient || null);
  const [isNewClient, setIsNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");

  // Step 2: Service, Professional, Branch selection
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedProfessionalId, setSelectedProfessionalId] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState("");

  // Step 3: Date and Time
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState("");

  // Step 4: Observations
  const [observations, setObservations] = useState("");

  const { data: services = [] } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  const { data: professionals = [] } = useQuery<Professional[]>({
    queryKey: ["/api/professionals"],
  });

  const { data: branches = [] } = useQuery<Branch[]>({
    queryKey: ["/api/branches"],
  });

  // Fetch client when editing appointment
  const { data: clientData } = useQuery<Client | null>({
    queryKey: ["/api/clients", appointment?.clientId],
    enabled: !!appointment?.clientId,
    queryFn: async () => {
      if (!appointment?.clientId) return null;
      const response = await fetch(`/api/clients/${appointment.clientId}`);
      if (!response.ok) return null;
      return response.json() as Promise<Client>;
    },
  });

  // Fetch available time slots
  const { data: availableSlots, isLoading: isLoadingSlots, error: slotsError } = useQuery<{ 
    slots: string[]; 
    businessHours: { start: string; end: string }; 
    minLeadTimeMinutes: number;
    message?: string;
  }>({
    queryKey: ["/api/appointments/available-slots", selectedDate?.toISOString(), selectedProfessionalId, selectedServiceId, selectedBranchId, appointment?.id],
    enabled: !!selectedDate && !!selectedProfessionalId && !!selectedServiceId,
    queryFn: async () => {
      if (!selectedDate || !selectedProfessionalId || !selectedServiceId) {
        return { slots: [], businessHours: { start: "08:00", end: "18:00" }, minLeadTimeMinutes: 30 };
      }
      const params = new URLSearchParams({
        date: selectedDate.toISOString().split('T')[0],
        professionalId: selectedProfessionalId,
        serviceId: selectedServiceId,
      });
      
      // Add branchId if selected
      if (selectedBranchId) {
        params.append('branchId', selectedBranchId);
      }
      
      // Add appointmentId when editing (to exclude current appointment from conflict check)
      if (appointment?.id) {
        params.append('appointmentId', appointment.id);
      }
      
      const response = await fetch(`/api/appointments/available-slots?${params}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Erro ao buscar horários");
      }
      return response.json();
    },
  });

  // Load appointment data if editing
  useEffect(() => {
    if (appointment) {
      setSelectedServiceId(appointment.serviceId);
      setSelectedProfessionalId(appointment.professionalId);
      setSelectedBranchId(appointment.branchId || "");
      setObservations(appointment.observations || "");
      
      const aptDate = new Date(appointment.dateTime);
      setSelectedDate(aptDate);
      setSelectedTime(format(aptDate, "HH:mm"));
    }
  }, [appointment]);

  // Set client when editing and client data is loaded
  useEffect(() => {
    if (appointment && clientData) {
      setSelectedClient(clientData);
      setCpfCnpj(clientData.cpfCnpj);
    }
  }, [appointment, clientData]);

  const searchClientMutation = useMutation({
    mutationFn: async (cpfCnpj: string): Promise<Client | null> => {
      const response = await fetch(`/api/clients/by-cpf/${cpfCnpj}`);
      if (!response.ok) throw new Error("Erro ao buscar cliente");
      return response.json() as Promise<Client | null>;
    },
    onSuccess: (data) => {
      if (data) {
        setSelectedClient(data);
        setIsNewClient(false);
      } else {
        setIsNewClient(true);
        setSelectedClient(null);
      }
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Erro ao buscar cliente.",
      });
    },
  });

  const createClientMutation = useMutation({
    mutationFn: async (clientData: { name: string; cpfCnpj: string; phone: string; email?: string }): Promise<Client> => {
      const response = await apiRequest("POST", "/api/clients", clientData);
      return response.json();
    },
    onSuccess: (newClient: Client) => {
      setSelectedClient(newClient);
      setIsNewClient(false);
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Cliente criado!",
        description: "Cliente cadastrado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao criar cliente.",
      });
    },
  });

  const createAppointmentMutation = useMutation({
    mutationFn: async (appointmentData: Partial<InsertAppointment>): Promise<Appointment> => {
      const response = appointment
        ? await apiRequest("PUT", `/api/appointments/${appointment.id}`, appointmentData)
        : await apiRequest("POST", "/api/appointments", appointmentData);
      return response.json() as Promise<Appointment>;
    },
    onSuccess: () => {
      // Invalidate appointments and client history
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      
      toast({
        title: appointment ? "Agendamento atualizado!" : "Agendamento criado!",
        description: appointment 
          ? "O agendamento foi reagendado com sucesso."
          : "O agendamento foi criado com sucesso.",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao salvar agendamento.",
      });
    },
  });

  const handleSearchClient = () => {
    if (!cpfCnpj.trim()) {
      toast({
        variant: "destructive",
        title: "CPF/CNPJ obrigatório",
        description: "Digite o CPF ou CNPJ do cliente.",
      });
      return;
    }
    searchClientMutation.mutate(cpfCnpj);
  };

  const handleCreateClient = () => {
    if (!newClientName.trim() || !newClientPhone.trim()) {
      toast({
        variant: "destructive",
        title: "Dados incompletos",
        description: "Preencha nome e telefone do cliente.",
      });
      return;
    }

    createClientMutation.mutate({
      name: newClientName,
      cpfCnpj,
      phone: newClientPhone,
      email: newClientEmail || undefined,
    });
  };

  const handleNext = () => {
    // Validate current step before proceeding
    if (currentStep === 1) {
      if (!selectedClient) {
        toast({
          variant: "destructive",
          title: "Cliente não selecionado",
          description: "Busque ou cadastre um cliente antes de continuar.",
        });
        return;
      }
    } else if (currentStep === 2) {
      if (!selectedServiceId || !selectedProfessionalId) {
        toast({
          variant: "destructive",
          title: "Dados incompletos",
          description: "Selecione um serviço e um profissional.",
        });
        return;
      }
    } else if (currentStep === 3) {
      if (!selectedDate || !selectedTime) {
        toast({
          variant: "destructive",
          title: "Data/hora não selecionada",
          description: "Selecione uma data e horário.",
        });
        return;
      }
    }

    setCurrentStep((prev) => Math.min(prev + 1, 4) as Step);
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1) as Step);
  };

  const handleSubmit = () => {
    if (!selectedClient || !selectedServiceId || !selectedProfessionalId || !selectedDate || !selectedTime) {
      toast({
        variant: "destructive",
        title: "Dados incompletos",
        description: "Preencha todos os campos obrigatórios.",
      });
      return;
    }

    // Combine date and time
    const [hours, minutes] = selectedTime.split(":").map(Number);
    const dateTime = new Date(selectedDate);
    dateTime.setHours(hours, minutes, 0, 0);

    const appointmentData: Partial<InsertAppointment> = {
      clientId: selectedClient.id,
      serviceId: selectedServiceId,
      professionalId: selectedProfessionalId,
      branchId: selectedBranchId || undefined,
      dateTime: dateTime,
      observations: observations || undefined,
      status: (appointment?.status || "pendente") as "pendente" | "confirmado" | "reagendamento" | "cancelado" | "no_show",
    };

    createAppointmentMutation.mutate(appointmentData);
  };

  // Use available slots from API
  const timeSlots = availableSlots?.slots || [];

  const filteredProfessionals = selectedServiceId
    ? professionals.filter((p) => p.isActive)
    : professionals.filter((p) => p.isActive);

  return (
    <div className="space-y-6">
      {/* Progress Steps */}
      <div className="flex items-center justify-between">
        {[1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center flex-1">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
              currentStep >= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}>
              {currentStep > step ? <Check className="w-4 h-4" /> : step}
            </div>
            {step < 4 && (
              <div className={`flex-1 h-0.5 mx-2 ${
                currentStep > step ? "bg-primary" : "bg-muted"
              }`} />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className="min-h-[400px]">
        {/* Step 1: Client Identification */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-5 h-5" />
              <h3 className="text-lg font-semibold">Identificação do Cliente</h3>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="cpfCnpj">CPF ou CNPJ</Label>
                <div className="flex gap-2">
                  <Input
                    id="cpfCnpj"
                    placeholder="Digite o CPF ou CNPJ"
                    value={cpfCnpj}
                    onChange={(e) => setCpfCnpj(e.target.value)}
                    disabled={!!selectedClient}
                    data-testid="input-cpf-cnpj"
                  />
                  <Button
                    onClick={handleSearchClient}
                    disabled={searchClientMutation.isPending || !!selectedClient}
                    data-testid="button-search-client"
                  >
                    <Search className="w-4 h-4 mr-2" />
                    Buscar
                  </Button>
                </div>
              </div>

              {selectedClient && (
                <div className="p-4 border rounded-lg bg-muted">
                  <h4 className="font-semibold mb-2">Cliente Encontrado</h4>
                  <p className="text-sm"><strong>Nome:</strong> {selectedClient.name}</p>
                  <p className="text-sm"><strong>Telefone:</strong> {selectedClient.phone}</p>
                  {selectedClient.email && (
                    <p className="text-sm"><strong>Email:</strong> {selectedClient.email}</p>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    onClick={() => {
                      setSelectedClient(null);
                      setIsNewClient(false);
                      setCpfCnpj("");
                    }}
                    data-testid="button-change-client"
                  >
                    Trocar Cliente
                  </Button>
                </div>
              )}

              {isNewClient && !selectedClient && (
                <div className="p-4 border rounded-lg space-y-4">
                  <h4 className="font-semibold">Cadastrar Novo Cliente</h4>
                  <div>
                    <Label htmlFor="newClientName">Nome *</Label>
                    <Input
                      id="newClientName"
                      placeholder="Nome completo"
                      value={newClientName}
                      onChange={(e) => setNewClientName(e.target.value)}
                      data-testid="input-new-client-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="newClientPhone">Telefone *</Label>
                    <Input
                      id="newClientPhone"
                      placeholder="(00) 00000-0000"
                      value={newClientPhone}
                      onChange={(e) => setNewClientPhone(e.target.value)}
                      data-testid="input-new-client-phone"
                    />
                  </div>
                  <div>
                    <Label htmlFor="newClientEmail">Email</Label>
                    <Input
                      id="newClientEmail"
                      type="email"
                      placeholder="email@exemplo.com"
                      value={newClientEmail}
                      onChange={(e) => setNewClientEmail(e.target.value)}
                      data-testid="input-new-client-email"
                    />
                  </div>
                  <Button
                    onClick={handleCreateClient}
                    disabled={createClientMutation.isPending}
                    data-testid="button-create-client"
                  >
                    Cadastrar Cliente
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Service, Professional, Branch */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Scissors className="w-5 h-5" />
              <h3 className="text-lg font-semibold">Serviço e Profissional</h3>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="service">Serviço *</Label>
                <Select value={selectedServiceId} onValueChange={setSelectedServiceId}>
                  <SelectTrigger id="service" data-testid="select-service">
                    <SelectValue placeholder="Selecione um serviço" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.filter((s) => s.isActive).map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.name} - {service.durationMinutes}min - R$ {Number(service.price).toFixed(2)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="professional">Profissional *</Label>
                <Select value={selectedProfessionalId} onValueChange={setSelectedProfessionalId}>
                  <SelectTrigger id="professional" data-testid="select-professional">
                    <SelectValue placeholder="Selecione um profissional" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredProfessionals.map((professional) => (
                      <SelectItem key={professional.id} value={professional.id}>
                        {professional.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {branches.length > 0 && (
                <div>
                  <Label htmlFor="branch">Local (opcional)</Label>
                  <Select value={selectedBranchId} onValueChange={setSelectedBranchId}>
                    <SelectTrigger id="branch" data-testid="select-branch">
                      <SelectValue placeholder="Selecione um local" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Nenhum local específico</SelectItem>
                      {branches.map((branch) => (
                        <SelectItem key={branch.id} value={branch.id}>
                          {branch.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Date and Time */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <CalendarIcon className="w-5 h-5" />
              <h3 className="text-lg font-semibold">Data e Horário</h3>
            </div>

            <div className="space-y-4">
              <div>
                <Label>Data *</Label>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  locale={ptBR}
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                  className="rounded-md border"
                  data-testid="calendar-date"
                />
              </div>

              <div>
                <Label htmlFor="time">Horário *</Label>
                {slotsError ? (
                  <div className="p-4 text-sm text-destructive text-center border border-destructive rounded-md">
                    {(slotsError as Error).message || "Erro ao buscar horários disponíveis."}
                  </div>
                ) : isLoadingSlots ? (
                  <div className="p-4 text-sm text-muted-foreground text-center border rounded-md">
                    Carregando horários disponíveis...
                  </div>
                ) : timeSlots.length === 0 ? (
                  <div className="p-4 text-sm text-muted-foreground text-center border rounded-md">
                    {availableSlots?.message || "Nenhum horário disponível para esta data. Selecione outra data ou verifique os horários de funcionamento."}
                  </div>
                ) : (
                  <Select value={selectedTime} onValueChange={setSelectedTime}>
                    <SelectTrigger id="time" data-testid="select-time">
                      <SelectValue placeholder="Selecione um horário" />
                    </SelectTrigger>
                    <SelectContent>
                      {timeSlots.map((time) => (
                        <SelectItem key={time} value={time}>
                          {time}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Observations and Confirmation */}
        {currentStep === 4 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Check className="w-5 h-5" />
              <h3 className="text-lg font-semibold">Observações e Confirmação</h3>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="observations">Observações</Label>
                <Textarea
                  id="observations"
                  placeholder="Observações adicionais sobre o agendamento"
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  rows={4}
                  data-testid="textarea-observations"
                />
              </div>

              {/* Summary */}
              <div className="p-4 border rounded-lg bg-muted space-y-2">
                <h4 className="font-semibold mb-2">Resumo do Agendamento</h4>
                <p className="text-sm"><strong>Cliente:</strong> {selectedClient?.name}</p>
                <p className="text-sm">
                  <strong>Serviço:</strong> {services.find((s) => s.id === selectedServiceId)?.name}
                </p>
                <p className="text-sm">
                  <strong>Profissional:</strong> {professionals.find((p) => p.id === selectedProfessionalId)?.name}
                </p>
                {selectedBranchId && (
                  <p className="text-sm">
                    <strong>Local:</strong> {branches.find((b) => b.id === selectedBranchId)?.name}
                  </p>
                )}
                <p className="text-sm">
                  <strong>Data:</strong> {selectedDate ? format(selectedDate, "dd/MM/yyyy") : "-"}
                </p>
                <p className="text-sm"><strong>Horário:</strong> {selectedTime}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between pt-4 border-t">
        <div>
          {currentStep > 1 && (
            <Button variant="outline" onClick={handleBack} data-testid="button-back">
              Voltar
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose} data-testid="button-cancel">
            Cancelar
          </Button>
          {currentStep < 4 ? (
            <Button onClick={handleNext} data-testid="button-next">
              Próximo
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={createAppointmentMutation.isPending}
              data-testid="button-submit"
            >
              {appointment ? "Salvar Alterações" : "Criar Agendamento"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
