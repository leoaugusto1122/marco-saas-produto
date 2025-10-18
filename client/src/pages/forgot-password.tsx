import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Calendar } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

export default function ForgotPassword() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [resetLink, setResetLink] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      toast({
        variant: "destructive",
        title: "E-mail obrigatório",
        description: "Por favor, informe seu e-mail",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({
        variant: "destructive",
        title: "E-mail inválido",
        description: "Por favor, informe um e-mail válido",
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiRequest("POST", "/api/forgot-password", { email }) as any;

      // In development, the API may return the reset link
      if (response?.resetLink) {
        setResetLink(response.resetLink);
      }

      setIsSubmitted(true);
      toast({
        title: "E-mail enviado!",
        description: "Verifique sua caixa de entrada para redefinir sua senha",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao enviar e-mail. Tente novamente.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="max-w-md w-full space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-md bg-primary">
                <Calendar className="w-7 h-7 text-primary-foreground" />
              </div>
              <span className="text-3xl font-bold text-foreground">Marcô</span>
            </div>
            <h1 className="text-3xl font-bold text-foreground">
              E-mail Enviado!
            </h1>
            <p className="text-muted-foreground">
              Enviamos um link de redefinição de senha para{" "}
              <strong>{email}</strong>
            </p>
          </div>

          {/* Instructions Card */}
          <Card className="p-6 space-y-4">
            <div className="space-y-2">
              <h2 className="font-semibold text-foreground">Próximos passos:</h2>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Verifique sua caixa de entrada</li>
                <li>Clique no link que enviamos</li>
                <li>Defina sua nova senha</li>
              </ol>
            </div>

            {resetLink && (
              <div className="p-4 bg-muted rounded-md space-y-2">
                <p className="text-sm font-semibold text-foreground">
                  Link de teste (apenas desenvolvimento):
                </p>
                <a
                  href={resetLink}
                  className="text-sm text-primary hover:underline break-all block"
                  data-testid="link-reset-dev"
                >
                  {resetLink}
                </a>
              </div>
            )}

            <p className="text-sm text-muted-foreground">
              Não recebeu o e-mail? Verifique sua pasta de spam ou{" "}
              <button
                onClick={() => {
                  setIsSubmitted(false);
                  setResetLink(null);
                }}
                className="text-primary font-semibold hover:underline"
                data-testid="link-resend"
              >
                tente novamente
              </button>
            </p>
          </Card>

          {/* Back to Login */}
          <div className="text-center">
            <button
              onClick={() => setLocation("/login")}
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="link-back-login"
            >
              ← Voltar para login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-md bg-primary">
              <Calendar className="w-7 h-7 text-primary-foreground" />
            </div>
            <span className="text-3xl font-bold text-foreground">Marcô</span>
          </div>
          <h1 className="text-3xl font-bold text-foreground">
            Esqueci minha senha
          </h1>
          <p className="text-muted-foreground">
            Informe seu e-mail e enviaremos um link para redefinir sua senha
          </p>
        </div>

        {/* Form */}
        <Card className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                data-testid="input-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoFocus
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              data-testid="button-submit"
            >
              {isLoading ? "Enviando..." : "Enviar link de redefinição"}
            </Button>
          </form>
        </Card>

        {/* Back to Login */}
        <div className="text-center">
          <button
            onClick={() => setLocation("/login")}
            className="text-muted-foreground hover:text-foreground transition-colors"
            data-testid="link-back-login"
          >
            ← Voltar para login
          </button>
        </div>
      </div>
    </div>
  );
}
