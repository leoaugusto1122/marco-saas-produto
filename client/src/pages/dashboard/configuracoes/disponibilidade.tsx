import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Save, Clock } from "lucide-react";
import { useState, useEffect } from "react";

const daysOfWeek = [
  { key: "monday", label: "Segunda-feira" },
  { key: "tuesday", label: "Terça-feira" },
  { key: "wednesday", label: "Quarta-feira" },
  { key: "thursday", label: "Quinta-feira" },
  { key: "friday", label: "Sexta-feira" },
  { key: "saturday", label: "Sábado" },
  { key: "sunday", label: "Domingo" },
];

type BusinessHours = {
  [key: string]: { enabled: boolean; start: string; end: string; }
};

export default function Disponibilidade() {
  const { toast } = useToast();
  const { data: user, isLoading } = useQuery<any>({
    queryKey: ["/api/me"],
  });

  const [businessHours, setBusinessHours] = useState<BusinessHours>({});
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (user?.businessHours) {
      setBusinessHours(user.businessHours);
    } else {
      const defaultHours: BusinessHours = {};
      daysOfWeek.forEach((day) => {
        defaultHours[day.key] = {
          enabled: false,
          start: "09:00",
          end: "18:00",
        };
      });
      setBusinessHours(defaultHours);
    }
  }, [user]);

  const updateHoursMutation = useMutation({
    mutationFn: async (hours: BusinessHours) => {
      return apiRequest("PUT", "/api/company/business-hours", { businessHours: hours });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      toast({
        title: "Horários atualizados!",
        description: "Seu horário de funcionamento foi salvo com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao atualizar horários.",
      });
    },
  });

  const handleDayToggle = (dayKey: string, enabled: boolean) => {
    setBusinessHours(prev => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        enabled,
      },
    }));
    if (errors[dayKey]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[dayKey];
        return newErrors;
      });
    }
  };

  const handleTimeChange = (dayKey: string, field: 'start' | 'end', value: string) => {
    setBusinessHours(prev => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        [field]: value,
      },
    }));
    if (errors[dayKey]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[dayKey];
        return newErrors;
      });
    }
  };

  const validateHours = (): boolean => {
    const newErrors: { [key: string]: string } = {};
    let isValid = true;

    Object.entries(businessHours).forEach(([dayKey, hours]) => {
      if (hours.enabled) {
        if (!hours.start || !hours.end) {
          newErrors[dayKey] = "Horários são obrigatórios";
          isValid = false;
        } else if (hours.start >= hours.end) {
          newErrors[dayKey] = "Horário inválido";
          isValid = false;
        }
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleSave = () => {
    if (validateHours()) {
      updateHoursMutation.mutate(businessHours);
    } else {
      toast({
        variant: "destructive",
        title: "Erro de validação",
        description: "Corrija os horários inválidos antes de salvar.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Horário de Funcionamento</h1>
        <p className="text-muted-foreground mt-2">
          Defina os dias e horários em que sua empresa funciona
        </p>
      </div>

      <Card className="p-6">
        <div className="space-y-4">
          {daysOfWeek.map((day) => {
            const dayHours = businessHours[day.key] || { enabled: false, start: "09:00", end: "18:00" };
            const hasError = !!errors[day.key];

            return (
              <div
                key={day.key}
                className={`p-4 border rounded-md ${hasError ? "border-destructive" : "border-border"}`}
                data-testid={`day-${day.key}`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex items-center space-x-2 min-w-[180px]">
                    <Checkbox
                      id={`${day.key}-enabled`}
                      checked={dayHours.enabled}
                      onCheckedChange={(checked) => handleDayToggle(day.key, checked as boolean)}
                      data-testid={`checkbox-${day.key}`}
                    />
                    <label
                      htmlFor={`${day.key}-enabled`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {day.label}
                    </label>
                  </div>

                  {dayHours.enabled && (
                    <div className="flex items-center gap-3 flex-1">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <Input
                          type="time"
                          value={dayHours.start}
                          onChange={(e) => handleTimeChange(day.key, 'start', e.target.value)}
                          className="w-32"
                          data-testid={`input-${day.key}-start`}
                        />
                      </div>
                      <span className="text-muted-foreground">até</span>
                      <Input
                        type="time"
                        value={dayHours.end}
                        onChange={(e) => handleTimeChange(day.key, 'end', e.target.value)}
                        className="w-32"
                        data-testid={`input-${day.key}-end`}
                      />
                    </div>
                  )}

                  {!dayHours.enabled && (
                    <div className="flex-1">
                      <span className="text-sm text-muted-foreground">Fechado</span>
                    </div>
                  )}
                </div>

                {hasError && (
                  <p className="text-sm text-destructive mt-2">{errors[day.key]}</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-3 pt-6 mt-6 border-t">
          <Button
            onClick={handleSave}
            disabled={updateHoursMutation.isPending}
            data-testid="button-save-hours"
          >
            <Save className="w-4 h-4 mr-2" />
            {updateHoursMutation.isPending ? "Salvando..." : "Salvar Horários"}
          </Button>
        </div>
      </Card>

      <Card className="p-6 bg-muted/50">
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-primary mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium">Dica</p>
            <p className="text-sm text-muted-foreground">
              Os dias sem horário definido aparecerão como "fechado" para os clientes.
              Certifique-se de que o horário de início seja menor que o horário de término.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
