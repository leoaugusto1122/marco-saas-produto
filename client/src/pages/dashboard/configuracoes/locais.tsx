import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Building2, Pencil, Trash2 } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertBranchSchema, type Branch, type InsertBranch } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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
import { Input } from "@/components/ui/input";

export default function Locais() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const { toast } = useToast();

  const { data: user } = useQuery<any>({
    queryKey: ["/api/me"],
  });

  const { data: branches = [], isLoading } = useQuery<Branch[]>({
    queryKey: ["/api/branches"],
    enabled: !!user?.hasBranches,
  });

  const form = useForm<InsertBranch>({
    resolver: zodResolver(insertBranchSchema.omit({ companyId: true })),
    defaultValues: {
      name: "",
      address: "",
      cnpj: "",
      phone: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertBranch) => {
      return await apiRequest("POST", "/api/branches", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/branches"] });
      toast({
        title: "Filial criada com sucesso!",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar filial",
        description: error?.message || "Ocorreu um erro ao criar a filial",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertBranch> }) => {
      return await apiRequest("PUT", `/api/branches/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/branches"] });
      toast({
        title: "Filial atualizada com sucesso!",
      });
      setIsDialogOpen(false);
      setEditingBranch(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar filial",
        description: error?.message || "Ocorreu um erro ao atualizar a filial",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/branches/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/branches"] });
      toast({
        title: "Filial excluída com sucesso!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao excluir filial",
        description: error?.message || "Ocorreu um erro ao excluir a filial",
        variant: "destructive",
      });
    },
  });

  const enableBranchesMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("PUT", "/api/company/enable-branches");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/branches"] });
      toast({
        title: "Filiais habilitadas com sucesso!",
        description: "Agora você pode gerenciar suas filiais",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao habilitar filiais",
        description: error?.message || "Ocorreu um erro ao habilitar filiais",
        variant: "destructive",
      });
    },
  });

  const handleOpenDialog = (branch?: Branch) => {
    if (branch) {
      setEditingBranch(branch);
      form.reset({
        name: branch.name,
        address: branch.address,
        cnpj: branch.cnpj || "",
        phone: branch.phone,
      });
    } else {
      setEditingBranch(null);
      form.reset({
        name: "",
        address: "",
        cnpj: "",
        phone: "",
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = (data: InsertBranch) => {
    if (editingBranch) {
      updateMutation.mutate({ id: editingBranch.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que deseja excluir esta filial?")) {
      deleteMutation.mutate(id);
    }
  };

  if (!user?.hasBranches) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Locais / Filiais</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie as filiais da sua empresa
          </p>
        </div>

        <Card className="p-6">
          <div className="text-center py-12">
            <Building2 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-lg mb-2">
              Gerenciamento de filiais não habilitado
            </p>
            <p className="text-muted-foreground text-sm mb-6">
              Habilite o gerenciamento de filiais para cadastrar e gerenciar múltiplos locais da sua empresa
            </p>
            <Button 
              onClick={() => enableBranchesMutation.mutate()}
              disabled={enableBranchesMutation.isPending}
              data-testid="button-enable-branches"
            >
              {enableBranchesMutation.isPending ? "Habilitando..." : "Habilitar Filiais"}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Locais / Filiais</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie as filiais da sua empresa
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()} data-testid="button-new-filial">
          <Plus className="w-4 h-4 mr-2" />
          Nova Filial
        </Button>
      </div>

      {isLoading ? (
        <Card className="p-6">
          <p className="text-muted-foreground text-center py-8">Carregando...</p>
        </Card>
      ) : branches.length === 0 ? (
        <Card className="p-6">
          <div className="text-center py-12">
            <Building2 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-lg mb-2">
              Nenhuma filial cadastrada
            </p>
            <p className="text-muted-foreground text-sm mb-4">
              Comece adicionando sua primeira filial
            </p>
            <Button onClick={() => handleOpenDialog()} data-testid="button-add-first-filial">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Filial
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {branches.map((branch) => (
            <Card key={branch.id} className="p-6" data-testid={`card-branch-${branch.id}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Building2 className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground text-lg" data-testid={`text-branch-name-${branch.id}`}>
                      {branch.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1" data-testid={`text-branch-address-${branch.id}`}>
                      {branch.address}
                    </p>
                    <div className="mt-3 space-y-1">
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">Telefone:</span> {branch.phone}
                      </p>
                      {branch.cnpj && (
                        <p className="text-sm text-muted-foreground">
                          <span className="font-medium">CNPJ:</span> {branch.cnpj}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleOpenDialog(branch)}
                    data-testid={`button-edit-branch-${branch.id}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(branch.id)}
                    data-testid={`button-delete-branch-${branch.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]" data-testid="dialog-branch-form">
          <DialogHeader>
            <DialogTitle>
              {editingBranch ? "Editar Filial" : "Nova Filial"}
            </DialogTitle>
            <DialogDescription>
              {editingBranch 
                ? "Atualize as informações da filial" 
                : "Adicione uma nova filial da sua empresa"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome da Filial</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Ex: Centro" 
                        {...field} 
                        data-testid="input-branch-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Endereço</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Rua, Número, Bairro, Cidade - Estado" 
                        {...field} 
                        data-testid="input-branch-address"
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
                        placeholder="(00) 0000-0000" 
                        {...field} 
                        data-testid="input-branch-phone"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="cnpj"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CNPJ (Opcional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="00.000.000/0000-00" 
                        {...field}
                        value={field.value || ""}
                        data-testid="input-branch-cnpj"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                  data-testid="button-cancel-branch"
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-branch"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? "Salvando..."
                    : editingBranch
                    ? "Atualizar"
                    : "Criar"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
