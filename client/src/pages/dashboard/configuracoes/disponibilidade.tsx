import { Card } from "@/components/ui/card";

export default function Disponibilidade() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Disponibilidade</h1>
        <p className="text-muted-foreground mt-2">
          Configure o horário de funcionamento da sua empresa
        </p>
      </div>

      <Card className="p-6">
        <p className="text-muted-foreground text-center py-8">
          Em breve: Configuração de horários de funcionamento
        </p>
      </Card>
    </div>
  );
}
