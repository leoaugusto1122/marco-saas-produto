import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function Profissionais() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Profissionais</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie os profissionais e colaboradores
          </p>
        </div>
        <Button data-testid="button-new-profissional">
          <Plus className="w-4 h-4 mr-2" />
          Novo Profissional
        </Button>
      </div>

      <Card className="p-6">
        <p className="text-muted-foreground text-center py-8">
          Em breve: Lista de profissionais
        </p>
      </Card>
    </div>
  );
}
