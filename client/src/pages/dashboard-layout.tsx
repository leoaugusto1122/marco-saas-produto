import { useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Switch, Route } from "wouter";
import Agendamentos from "@/pages/dashboard/agendamentos";
import Clientes from "@/pages/dashboard/clientes";
import Servicos from "@/pages/dashboard/servicos";
import Profissionais from "@/pages/dashboard/profissionais";
import Perfil from "@/pages/dashboard/configuracoes/perfil";
import Disponibilidade from "@/pages/dashboard/configuracoes/disponibilidade";
import ConfiguracaoAgendamento from "@/pages/dashboard/configuracoes/agendamento";
import Locais from "@/pages/dashboard/configuracoes/locais";
import Relatorios from "@/pages/dashboard/relatorios";
import DashboardHome from "@/pages/dashboard/home";

export default function DashboardLayout() {
  const [, setLocation] = useLocation();

  const { data: user, isLoading } = useQuery<any>({
    queryKey: ["/api/me"],
  });

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    }
  }, [user, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between p-4 border-b bg-background">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {user.name}
              </span>
            </div>
          </header>
          <main className="flex-1 overflow-auto p-6">
            <Switch>
              <Route path="/dashboard" component={DashboardHome} />
              <Route path="/dashboard/agendamentos" component={Agendamentos} />
              <Route path="/dashboard/clientes" component={Clientes} />
              <Route path="/dashboard/servicos" component={Servicos} />
              <Route path="/dashboard/profissionais" component={Profissionais} />
              <Route path="/dashboard/configuracoes/perfil" component={Perfil} />
              <Route path="/dashboard/configuracoes/disponibilidade" component={Disponibilidade} />
              <Route path="/dashboard/configuracoes/agendamento" component={ConfiguracaoAgendamento} />
              <Route path="/dashboard/configuracoes/locais" component={Locais} />
              <Route path="/dashboard/relatorios" component={Relatorios} />
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
