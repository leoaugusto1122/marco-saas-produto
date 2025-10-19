import { useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import Agendamentos from "@/pages/dashboard/agendamentos";
import Clientes from "@/pages/dashboard/clientes";
import Servicos from "@/pages/dashboard/gestao/servicos";
import Profissionais from "@/pages/dashboard/gestao/profissionais";
import Perfil from "@/pages/dashboard/configuracoes/perfil";
import Disponibilidade from "@/pages/dashboard/configuracoes/disponibilidade";
import ConfiguracaoAgendamento from "@/pages/dashboard/configuracoes/agendamento";
import Locais from "@/pages/dashboard/configuracoes/locais";
import Relatorios from "@/pages/dashboard/relatorios";
import DashboardHome from "@/pages/dashboard/home";

export default function DashboardLayout() {
  const [location, setLocation] = useLocation();
  
  const [matchPerfil] = useRoute("/dashboard/configuracoes/perfil");
  const [matchDisponibilidade] = useRoute("/dashboard/configuracoes/disponibilidade");
  const [matchAgendamento] = useRoute("/dashboard/configuracoes/agendamento");
  const [matchLocais] = useRoute("/dashboard/configuracoes/locais");
  const [matchServicos] = useRoute("/dashboard/gestao/servicos");
  const [matchProfissionais] = useRoute("/dashboard/gestao/profissionais");
  const [matchAgendamentos] = useRoute("/dashboard/agendamentos");
  const [matchClientes] = useRoute("/dashboard/clientes");
  const [matchRelatorios] = useRoute("/dashboard/relatorios");
  const [matchHome] = useRoute("/dashboard");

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
            {matchPerfil && <Perfil />}
            {matchDisponibilidade && <Disponibilidade />}
            {matchAgendamento && <ConfiguracaoAgendamento />}
            {matchLocais && <Locais />}
            {matchServicos && <Servicos />}
            {matchProfissionais && <Profissionais />}
            {matchAgendamentos && <Agendamentos />}
            {matchClientes && <Clientes />}
            {matchRelatorios && <Relatorios />}
            {matchHome && location === "/dashboard" && <DashboardHome />}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
