import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export default function Locais() {
  const { data: user } = useQuery<any>({
    queryKey: ["/api/me"],
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Locais / Filiais</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie as filiais da sua empresa
          </p>
        </div>
        {user?.hasBranches && (
          <Button data-testid="button-new-filial">
            <Plus className="w-4 h-4 mr-2" />
            Nova Filial
          </Button>
        )}
      </div>

      <Card className="p-6">
        {user?.hasBranches ? (
          <p className="text-muted-foreground text-center py-8">
            Em breve: Lista de filiais cadastradas
          </p>
        ) : (
          <p className="text-muted-foreground text-center py-8">
            Você não possui filiais cadastradas
          </p>
        )}
      </Card>
    </div>
  );
}
