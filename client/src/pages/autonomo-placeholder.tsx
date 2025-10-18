import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Construction } from "lucide-react";
import { useLocation } from "wouter";

export default function AutonomoPlaceholder() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 py-12">
      <Card className="max-w-2xl w-full p-12">
        <div className="text-center space-y-6">
          {/* Logo */}
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-md bg-primary">
              <Calendar className="w-7 h-7 text-primary-foreground" />
            </div>
            <span className="text-3xl font-bold text-foreground">Marcô</span>
          </div>

          {/* Icon */}
          <div className="flex justify-center">
            <div className="w-24 h-24 rounded-lg bg-muted flex items-center justify-center">
              <Construction className="w-12 h-12 text-muted-foreground" />
            </div>
          </div>

          {/* Message */}
          <div className="space-y-3">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              Em Desenvolvimento
            </h1>
            <p className="text-lg text-muted-foreground max-w-lg mx-auto leading-relaxed">
              Estamos trabalhando para trazer a melhor experiência para profissionais autônomos. 
              Em breve você terá acesso a todas as funcionalidades!
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
            <Button
              variant="outline"
              onClick={() => setLocation("/user-type")}
              data-testid="button-back"
            >
              Voltar
            </Button>
            <Button
              onClick={() => setLocation("/register")}
              data-testid="button-empresa"
            >
              Testar versão para Empresas
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
