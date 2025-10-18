import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Calendar } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";

export default function ResetPassword() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [isValidToken, setIsValidToken] = useState(false);
  const [isCheckingToken, setIsCheckingToken] = useState(true);

  useEffect(() => {
    // Extract token from URL query parameter
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get("token");

    if (!tokenParam) {
      toast({
        variant: "destructive",
        title: "Token inválido",
        description: "Link de redefinição de senha inválido",
      });
      setIsCheckingToken(false);
      return;
    }

    setToken(tokenParam);

    // Validate token
    const validateToken = async () => {
      try {
        await apiRequest("POST", "/api/validate-reset-token", { token: tokenParam });
        setIsValidToken(true);
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Token inválido",
          description: error.message || "Este link expirou ou já foi usado",
        });
        setIsValidToken(false);
      } finally {
        setIsCheckingToken(false);
      }
    };

    validateToken();
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!password) {
      toast({
        variant: "destructive",
        title: "Senha obrigatória",
        description: "Por favor, informe uma senha",
      });
      return;
    }

    if (password.length < 6) {
      toast({
        variant: "destructive",
        title: "Senha muito curta",
        description: "A senha deve ter no mínimo 6 caracteres",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Senhas não coincidem",
        description: "As senhas devem ser iguais",
      });
      return;
    }

    setIsLoading(true);

    try {
      await apiRequest("POST", "/api/reset-password", {
        token,
        newPassword: password,
      });

      toast({
        title: "Senha redefinida!",
        description: "Sua senha foi alterada com sucesso",
      });

      setTimeout(() => {
        setLocation("/login");
      }, 1500);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao redefinir senha. Tente novamente.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isCheckingToken) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-muted-foreground">Validando link...</p>
        </div>
      </div>
    );
  }

  if (!isValidToken) {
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
            <h1 className="text-3xl font-bold text-foreground">Link Inválido</h1>
            <p className="text-muted-foreground">
              Este link de redefinição de senha expirou ou já foi usado
            </p>
          </div>

          {/* Actions */}
          <div className="space-y-4">
            <Button
              className="w-full"
              onClick={() => setLocation("/forgot-password")}
              data-testid="button-request-new"
            >
              Solicitar novo link
            </Button>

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
          <h1 className="text-3xl font-bold text-foreground">Nova Senha</h1>
          <p className="text-muted-foreground">Defina sua nova senha de acesso</p>
        </div>

        {/* Form */}
        <Card className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="password">Nova Senha</Label>
              <Input
                id="password"
                type="password"
                data-testid="input-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Senha</Label>
              <Input
                id="confirmPassword"
                type="password"
                data-testid="input-confirm-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a senha"
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              data-testid="button-submit"
            >
              {isLoading ? "Salvando..." : "Redefinir Senha"}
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
