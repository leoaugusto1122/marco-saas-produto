import { Card } from "@/components/ui/card";

export default function ConfiguracaoAgendamento() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Configurações de Agendamento</h1>
        <p className="text-muted-foreground mt-2">
          Defina regras para agendamentos, notificações e reagendamentos
        </p>
      </div>

      <Card className="p-6">
        <p className="text-muted-foreground text-center py-8">
          Em breve: Configurações de agendamento (antecedência mínima, reagendamento, notificações)
        </p>
      </Card>
    </div>
  );
}
