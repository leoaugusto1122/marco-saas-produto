import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Save, Bell, Mail, MessageSquare } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect } from "react";

const appointmentSchema = z.object({
  minLeadTimeMinutes: z.coerce.number().min(0, "Deve ser maior ou igual a 0"),
  allowRescheduling: z.boolean(),
  reschedulingLimitHours: z.coerce.number().min(0, "Deve ser maior ou igual a 0"),
  emailNotificationsEnabled: z.boolean(),
  emailNotificationMinutes: z.coerce.number().min(0, "Deve ser maior ou igual a 0"),
  whatsappNotificationsEnabled: z.boolean(),
  whatsappNotificationMinutes: z.coerce.number().min(0, "Deve ser maior ou igual a 0"),
});

type AppointmentFormData = z.infer<typeof appointmentSchema>;

export default function ConfiguracaoAgendamento() {
  const { toast } = useToast();
  const { data: user, isLoading } = useQuery<any>({
    queryKey: ["/api/me"],
  });

  const form = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      minLeadTimeMinutes: 30,
      allowRescheduling: true,
      reschedulingLimitHours: 24,
      emailNotificationsEnabled: true,
      emailNotificationMinutes: 60,
      whatsappNotificationsEnabled: false,
      whatsappNotificationMinutes: 60,
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: AppointmentFormData) => {
      return apiRequest("PUT", "/api/company/appointment-settings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      toast({
        title: "Configurações atualizadas!",
        description: "As alterações foram salvas com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao atualizar configurações.",
      });
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        minLeadTimeMinutes: user.minLeadTimeMinutes ?? 30,
        allowRescheduling: user.allowRescheduling ?? true,
        reschedulingLimitHours: user.reschedulingLimitHours ?? 24,
        emailNotificationsEnabled: user.emailNotificationsEnabled ?? true,
        emailNotificationMinutes: user.emailNotificationMinutes ?? 60,
        whatsappNotificationsEnabled: user.whatsappNotificationsEnabled ?? false,
        whatsappNotificationMinutes: user.whatsappNotificationMinutes ?? 60,
      });
    }
  }, [user, form]);

  const onSubmit = (data: AppointmentFormData) => {
    updateSettingsMutation.mutate(data);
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
        <h1 className="text-3xl font-bold text-foreground">Configurações de Agendamento</h1>
        <p className="text-muted-foreground mt-2">
          Defina regras para agendamentos, notificações e reagendamentos
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Regras de Agendamento
            </h2>
            
            <div className="space-y-6">
              <FormField
                control={form.control}
                name="minLeadTimeMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Antecedência Mínima (minutos)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={(e) => field.onChange(e.target.value)}
                        placeholder="30"
                        data-testid="input-min-lead-time"
                      />
                    </FormControl>
                    <FormDescription>
                      Tempo mínimo necessário entre o agendamento e o horário marcado
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="allowRescheduling"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Permitir Reagendamento</FormLabel>
                      <FormDescription>
                        Clientes podem reagendar seus horários
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-allow-rescheduling"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {form.watch("allowRescheduling") && (
                <FormField
                  control={form.control}
                  name="reschedulingLimitHours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Limite para Reagendamento (horas)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value)}
                          placeholder="24"
                          data-testid="input-rescheduling-limit"
                        />
                      </FormControl>
                      <FormDescription>
                        Quantas horas antes do horário os clientes podem reagendar
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Notificações por E-mail
            </h2>
            
            <div className="space-y-6">
              <FormField
                control={form.control}
                name="emailNotificationsEnabled"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Ativar Notificações por E-mail</FormLabel>
                      <FormDescription>
                        Enviar lembretes automáticos por e-mail
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-email-notifications"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {form.watch("emailNotificationsEnabled") && (
                <FormField
                  control={form.control}
                  name="emailNotificationMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Enviar com Antecedência de (minutos)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value)}
                          placeholder="60"
                          data-testid="input-email-minutes"
                        />
                      </FormControl>
                      <FormDescription>
                        Notificação será enviada X minutos antes do horário
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Notificações por WhatsApp
            </h2>
            
            <div className="space-y-6">
              <FormField
                control={form.control}
                name="whatsappNotificationsEnabled"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Ativar Notificações por WhatsApp</FormLabel>
                      <FormDescription>
                        Enviar lembretes automáticos por WhatsApp
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-whatsapp-notifications"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {form.watch("whatsappNotificationsEnabled") && (
                <FormField
                  control={form.control}
                  name="whatsappNotificationMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Enviar com Antecedência de (minutos)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value)}
                          placeholder="60"
                          data-testid="input-whatsapp-minutes"
                        />
                      </FormControl>
                      <FormDescription>
                        Notificação será enviada X minutos antes do horário
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </Card>

          <div className="flex justify-end gap-3">
            <Button
              type="submit"
              disabled={updateSettingsMutation.isPending}
              data-testid="button-save-settings"
            >
              <Save className="w-4 h-4 mr-2" />
              {updateSettingsMutation.isPending ? "Salvando..." : "Salvar Configurações"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
