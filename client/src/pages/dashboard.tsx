import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Calendar, LogOut } from "lucide-react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type Company } from "@shared/schema";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: company, isLoading } = useQuery<Company>({
    queryKey: ["/api/me"],
  });

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/logout", {});
      await queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      toast({
        title: "Logout realizado",
        description: "Até logo!",
      });
      setLocation("/login");
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao fazer logout",
        description: "Tente novamente",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!company) {
    setLocation("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary">
                <Calendar className="w-6 h-6 text-primary-foreground" />
              </div>
              <span className="text-2xl font-bold text-foreground">Marcô</span>
            </div>
            <Button
              variant="outline"
              onClick={handleLogout}
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="space-y-8">
          {/* Welcome Section */}
          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-foreground" data-testid="dashboard-title">
              Bem-vindo, {company.name}!
            </h1>
            <p className="text-lg text-muted-foreground">
              Dashboard em desenvolvimento. Em breve você terá acesso a todas as funcionalidades.
            </p>
          </div>

          {/* Company Info Card */}
          <Card className="p-8">
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold text-foreground">
                Informações da Empresa
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-muted-foreground">Nome</p>
                  <p className="text-base font-medium text-foreground" data-testid="company-name">
                    {company.name}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">CNPJ</p>
                  <p className="text-base font-medium text-foreground" data-testid="company-cnpj">
                    {company.cnpj}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">E-mail</p>
                  <p className="text-base font-medium text-foreground" data-testid="company-email">
                    {company.email}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Telefone</p>
                  <p className="text-base font-medium text-foreground" data-testid="company-phone">
                    {company.phone}
                  </p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-sm text-muted-foreground">Endereço</p>
                  <p className="text-base font-medium text-foreground" data-testid="company-address">
                    {company.address}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Placeholder Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-foreground">Agendamentos</h3>
                <p className="text-3xl font-bold text-primary">-</p>
                <p className="text-sm text-muted-foreground">Em breve</p>
              </div>
            </Card>
            <Card className="p-6">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-foreground">Clientes</h3>
                <p className="text-3xl font-bold text-primary">-</p>
                <p className="text-sm text-muted-foreground">Em breve</p>
              </div>
            </Card>
            <Card className="p-6">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-foreground">Profissionais</h3>
                <p className="text-3xl font-bold text-primary">-</p>
                <p className="text-sm text-muted-foreground">Em breve</p>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
