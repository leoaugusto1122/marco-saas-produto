import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function Clientes() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Clientes</h1>
          <p className="text-muted-foreground mt-2">
            Cadastro e histórico de clientes
          </p>
        </div>
        <Button data-testid="button-new-cliente">
          <Plus className="w-4 h-4 mr-2" />
          Novo Cliente
        </Button>
      </div>

      <Card className="p-6">
        <p className="text-muted-foreground text-center py-8">
          Em breve: Lista de clientes
        </p>
      </Card>
    </div>
  );
}
