import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertClientSchema, type InsertClient, type Client, type Branch, type Appointment } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Search, History, Pencil, Trash2, Calendar, User, Phone, Mail, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type PaginatedResponse<T> = {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export default function Clientes() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageLimit] = useState(10);
  const [clientDialogOpen, setClientDialogOpen] = useState(false);
  const [historySheetOpen, setHistorySheetOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [cpfSearching, setCpfSearching] = useState(false);

  // Fetch clients with pagination
  const { data: clientsResponse, isLoading } = useQuery<PaginatedResponse<Client>>({
    queryKey: ["/api/clients", { page: currentPage, limit: pageLimit }],
  });

  const clients = clientsResponse?.data ?? [];
  const pagination = clientsResponse?.pagination;

  // Fetch branches for dropdown
  const { data: branches = [] } = useQuery<Branch[]>({
    queryKey: ["/api/branches"],
  });

  // Fetch appointments for selected client (refetch on open to get latest data)
  const { data: clientAppointments = [] } = useQuery<Appointment[]>({
    queryKey: [`/api/clients/${selectedClient?.id}/appointments`],
    enabled: !!selectedClient && historySheetOpen,
    refetchOnMount: true,
  });

  // Form setup with optional email (preprocess empty string to undefined before validation)
  const clientFormSchema = insertClientSchema.extend({
    email: z.preprocess(
      (val) => (val === '' || val === null ? undefined : val),
      z.string().email().optional().nullable()
    ),
  });
  
  const form = useForm<InsertClient>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      name: "",
      cpfCnpj: "",
      phone: "",
      email: undefined,
      birthDate: null,
      notes: "",
      branchId: null,
    },
  });

  // Create client mutation
  const createClientMutation = useMutation({
    mutationFn: (data: InsertClient) => apiRequest("POST", "/api/clients", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Cliente cadastrado com sucesso!" });
      setClientDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Erro ao cadastrar cliente", description: error.message, variant: "destructive" });
    },
  });

  // Update client mutation
  const updateClientMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertClient> }) =>
      apiRequest("PUT", `/api/clients/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Dados atualizados com sucesso!" });
      setClientDialogOpen(false);
      setEditingClient(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Erro ao atualizar cliente", description: error.message, variant: "destructive" });
    },
  });

  // Inactivate client mutation
  const deleteClientMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/clients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Cliente inativado. Histórico preservado." });
      setDeleteDialogOpen(false);
      setSelectedClient(null);
    },
    onError: (error: Error) => {
      toast({ title: "Erro ao inativar cliente", description: error.message, variant: "destructive" });
    },
  });

  // Search client by CPF/CNPJ
  const searchByCpf = async (cpf: string) => {
    if (!cpf || cpf.length < 11) return;
    
    setCpfSearching(true);
    try {
      const response = await fetch(`/api/clients/by-cpf/${cpf}`);
      const existingClient = await response.json();
      
      if (existingClient && existingClient.id) {
        toast({ title: "Cliente já existe. Dados preenchidos automaticamente." });
        form.setValue("name", existingClient.name);
        form.setValue("email", existingClient.email || undefined);
        form.setValue("phone", existingClient.phone);
        form.setValue("branchId", existingClient.branchId);
        form.setValue("notes", existingClient.notes || "");
        form.setValue("birthDate", existingClient.birthDate);
      }
    } catch (error) {
      console.error("Error searching client:", error);
    } finally {
      setCpfSearching(false);
    }
  };

  // Filter clients by search term (client-side for current page)
  const filteredClients = useMemo(() => {
    if (!searchTerm) return clients;
    
    const search = searchTerm.toLowerCase();
    return clients.filter(client =>
      client.name.toLowerCase().includes(search) ||
      client.cpfCnpj.includes(search) ||
      client.phone.includes(search) ||
      (client.email && client.email.toLowerCase().includes(search))
    );
  }, [clients, searchTerm]);

  // Reset to page 1 when search changes
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  // Get last appointment date for client (to be implemented with actual data)
  const getLastAppointmentDate = (clientId: string) => {
    // TODO: Fetch actual appointments data for this client
    return "-";
  };

  const handleNewClient = () => {
    setEditingClient(null);
    form.reset();
    setClientDialogOpen(true);
  };

  const handleEditClient = (client: Client) => {
    setEditingClient(client);
    form.reset({
      name: client.name,
      cpfCnpj: client.cpfCnpj,
      phone: client.phone,
      email: client.email || undefined,
      birthDate: client.birthDate ? new Date(client.birthDate).toISOString().split('T')[0] : null,
      notes: client.notes || "",
      branchId: client.branchId || null,
    });
    setClientDialogOpen(true);
  };

  const handleViewHistory = (client: Client) => {
    setSelectedClient(client);
    setHistorySheetOpen(true);
  };

  const handleDeleteClient = (client: Client) => {
    setSelectedClient(client);
    setDeleteDialogOpen(true);
  };

  const onSubmit = (data: InsertClient) => {
    // Transform empty email to undefined, birthDate to ISO string, and branchId "none" to null
    const cleanedData = {
      ...data,
      email: data.email || undefined,
      birthDate: data.birthDate ? new Date(data.birthDate).toISOString() : null,
      branchId: data.branchId === "none" ? null : data.branchId,
    };
    
    if (editingClient) {
      updateClientMutation.mutate({ id: editingClient.id, data: cleanedData });
    } else {
      createClientMutation.mutate(cleanedData);
    }
  };

  const getStatusBadge = (client: Client) => {
    return client.isActive ? (
      <Badge variant="default" className="bg-green-500">Ativo</Badge>
    ) : (
      <Badge variant="secondary">Inativo</Badge>
    );
  };

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, string> = {
      pendente: "Pendente",
      confirmado: "Confirmado",
      reagendamento: "Reagendado",
      cancelado: "Cancelado",
      no_show: "Não compareceu",
    };
    return statusMap[status] || status;
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    const variantMap: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pendente: "outline",
      confirmado: "default",
      reagendamento: "secondary",
      cancelado: "destructive",
      no_show: "destructive",
    };
    return variantMap[status] || "outline";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Clientes</h1>
          <p className="text-muted-foreground mt-2">
            Cadastro e histórico de clientes
          </p>
        </div>
        <Button onClick={handleNewClient} data-testid="button-new-client">
          <Plus className="w-4 h-4 mr-2" />
          Novo Cliente
        </Button>
      </div>

      {/* Search */}
      <Card className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, CPF, telefone ou e-mail..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10"
            data-testid="input-search-client"
          />
        </div>
      </Card>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>CPF/CNPJ</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead>Último Agendamento</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  Carregando...
                </TableCell>
              </TableRow>
            ) : filteredClients.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  {searchTerm ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}
                </TableCell>
              </TableRow>
            ) : (
              filteredClients.map((client) => (
                <TableRow key={client.id} data-testid={`row-client-${client.id}`}>
                  <TableCell className="font-medium">{client.name}</TableCell>
                  <TableCell>{client.cpfCnpj}</TableCell>
                  <TableCell>{client.phone}</TableCell>
                  <TableCell>{client.email || "-"}</TableCell>
                  <TableCell>{getLastAppointmentDate(client.id)}</TableCell>
                  <TableCell>{getStatusBadge(client)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleViewHistory(client)}
                        data-testid={`button-history-${client.id}`}
                      >
                        <History className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEditClient(client)}
                        data-testid={`button-edit-${client.id}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      {client.isActive && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteClient(client)}
                          data-testid={`button-delete-${client.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination Controls */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-4 border-t">
            <div className="text-sm text-muted-foreground">
              Mostrando {((pagination.page - 1) * pagination.limit) + 1} a{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} de{' '}
              {pagination.total} clientes
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
                data-testid="button-prev-page"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Anterior
              </Button>
              <div className="text-sm text-muted-foreground">
                Página {pagination.page} de {pagination.totalPages}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage >= pagination.totalPages}
                data-testid="button-next-page"
              >
                Próximo
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Client Dialog (Create/Edit) */}
      <Dialog open={clientDialogOpen} onOpenChange={setClientDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingClient ? "Editar Cliente" : "Novo Cliente"}</DialogTitle>
            <DialogDescription>
              {editingClient 
                ? "Atualize os dados do cliente. CPF/CNPJ não pode ser alterado."
                : "Preencha os dados do novo cliente. Digite o CPF/CNPJ para buscar automaticamente."}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="cpfCnpj"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CPF/CNPJ *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="000.000.000-00 ou 00.000.000/0001-00"
                        disabled={!!editingClient}
                        onBlur={(e) => {
                          field.onBlur();
                          if (!editingClient) {
                            searchByCpf(e.target.value);
                          }
                        }}
                        data-testid="input-cpf-cnpj"
                      />
                    </FormControl>
                    {cpfSearching && <p className="text-sm text-muted-foreground">Buscando cliente...</p>}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome completo *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Ex: João da Silva" data-testid="input-name" />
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
                        <Input {...field} value={field.value || ""} type="email" placeholder="cliente@email.com" data-testid="input-email" />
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
                      <FormLabel>Telefone *</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="(11) 98888-7777" data-testid="input-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="birthDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data de nascimento</FormLabel>
                      <FormControl>
                        <Input
                          type="date"
                          value={field.value ? (typeof field.value === 'string' ? field.value.split('T')[0] : new Date(field.value).toISOString().split('T')[0]) : ''}
                          onChange={(e) => field.onChange(e.target.value || null)}
                          data-testid="input-birth-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {branches.length > 0 && (
                  <FormField
                    control={form.control}
                    name="branchId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Filial</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value || undefined}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-branch">
                              <SelectValue placeholder="Selecione a filial" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">Sem filial</SelectItem>
                            {branches.map((branch) => (
                              <SelectItem key={branch.id} value={branch.id}>
                                {branch.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value || ""}
                        placeholder="Ex: Prefere atendimento às segundas"
                        className="resize-none"
                        rows={3}
                        data-testid="input-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setClientDialogOpen(false)}
                  data-testid="button-cancel"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createClientMutation.isPending || updateClientMutation.isPending}
                  data-testid="button-save-client"
                >
                  {editingClient ? "Atualizar" : "Salvar"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* History Sheet */}
      <Sheet open={historySheetOpen} onOpenChange={setHistorySheetOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              {selectedClient?.name}
            </SheetTitle>
            <SheetDescription>
              {clientAppointments.length} agendamento{clientAppointments.length !== 1 ? "s" : ""}
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            {clientAppointments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Nenhum agendamento encontrado</p>
              </div>
            ) : (
              clientAppointments.map((appointment) => (
                <Card key={appointment.id} className="p-4" data-testid={`appointment-${appointment.id}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span className="font-medium">
                        {format(new Date(appointment.dateTime), "dd/MM/yyyy - HH:mm", { locale: ptBR })}
                      </span>
                    </div>
                    <Badge variant={getStatusVariant(appointment.status)}>
                      {getStatusLabel(appointment.status)}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <FileText className="w-4 h-4" />
                      <span>Serviço: {appointment.serviceId}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <User className="w-4 h-4" />
                      <span>Profissional: {appointment.professionalId}</span>
                    </div>
                    {appointment.observations && (
                      <div className="mt-2 p-2 bg-muted rounded text-muted-foreground">
                        <p className="text-xs font-medium mb-1">Observações:</p>
                        <p className="text-xs">{appointment.observations}</p>
                      </div>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deseja realmente inativar este cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Os históricos serão mantidos. O cliente não poderá mais ser selecionado para novos agendamentos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selectedClient && deleteClientMutation.mutate(selectedClient.id)}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Inativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
