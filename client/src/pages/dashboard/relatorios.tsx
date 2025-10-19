import { Card } from "@/components/ui/card";

export default function Relatorios() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Relatórios</h1>
        <p className="text-muted-foreground mt-2">
          Métricas e análises do seu negócio
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="p-6">
          <h3 className="font-semibold mb-2">Agendamentos</h3>
          <p className="text-muted-foreground text-sm">
            Análise de agendamentos por período
          </p>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-2">Receita</h3>
          <p className="text-muted-foreground text-sm">
            Faturamento e tendências financeiras
          </p>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-2">Clientes</h3>
          <p className="text-muted-foreground text-sm">
            Estatísticas de clientes e retenção
          </p>
        </Card>
      </div>
    </div>
  );
}
