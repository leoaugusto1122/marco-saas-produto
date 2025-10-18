import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, Building2, Calendar } from "lucide-react";
import { useLocation } from "wouter";

export default function UserTypeSelection() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 py-12">
      <div className="max-w-4xl w-full space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="flex items-center justify-center w-12 h-12 rounded-md bg-primary">
              <Calendar className="w-7 h-7 text-primary-foreground" />
            </div>
            <span className="text-3xl font-bold text-foreground">Marcô</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground">
            Bem-vindo ao Marcô
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Como você deseja usar o sistema?
          </p>
        </div>

        {/* User Type Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Autonomous Professional */}
          <Card className="p-8 hover:border-primary transition-all cursor-pointer group">
            <div className="space-y-6">
              <div className="w-16 h-16 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <User className="w-8 h-8" />
              </div>
              <div className="space-y-3">
                <h2 className="text-2xl font-semibold text-foreground">
                  Profissional Autônomo
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  Gerencie seus atendimentos de forma independente com ferramentas pensadas para você.
                </p>
              </div>
              <Button
                className="w-full"
                variant="outline"
                data-testid="button-select-autonomo"
                onClick={() => setLocation("/autonomo-placeholder")}
              >
                Selecionar
              </Button>
            </div>
          </Card>

          {/* Company/Clinic */}
          <Card className="p-8 hover:border-primary transition-all cursor-pointer group">
            <div className="space-y-6">
              <div className="w-16 h-16 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <Building2 className="w-8 h-8" />
              </div>
              <div className="space-y-3">
                <h2 className="text-2xl font-semibold text-foreground">
                  Empresa / Clínica
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  Gerencie múltiplos profissionais, filiais e agendamentos em um só lugar.
                </p>
              </div>
              <Button
                className="w-full"
                data-testid="button-select-empresa"
                onClick={() => setLocation("/register")}
              >
                Selecionar
              </Button>
            </div>
          </Card>
        </div>

        {/* Login Link */}
        <div className="text-center">
          <p className="text-muted-foreground">
            Já tem uma conta?{" "}
            <button
              onClick={() => setLocation("/login")}
              className="text-primary font-semibold hover:underline"
              data-testid="link-login"
            >
              Fazer login
            </button>
          </p>
        </div>

        {/* Back to Home */}
        <div className="text-center">
          <button
            onClick={() => setLocation("/")}
            className="text-muted-foreground hover:text-foreground transition-colors"
            data-testid="link-home"
          >
            ← Voltar para página inicial
          </button>
        </div>
      </div>
    </div>
  );
}
