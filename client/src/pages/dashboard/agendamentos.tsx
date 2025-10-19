import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function Agendamentos() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Agendamentos</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie todos os agendamentos da sua empresa
          </p>
        </div>
        <Button data-testid="button-new-agendamento">
          <Plus className="w-4 h-4 mr-2" />
          Novo Agendamento
        </Button>
      </div>

      <Card className="p-6">
        <p className="text-muted-foreground text-center py-8">
          Em breve: Calendário de agendamentos
        </p>
      </Card>
    </div>
  );
}
