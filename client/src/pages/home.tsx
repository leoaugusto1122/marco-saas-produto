import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { industries, benefits } from "@shared/schema";
import { 
  Scissors, 
  Sparkles, 
  Brain, 
  PawPrint, 
  Wrench, 
  Briefcase,
  Calendar,
  Clock,
  Bell,
  RefreshCw,
  Users,
  Mail,
  Phone,
  MapPin,
  Facebook,
  Twitter,
  Instagram,
  Linkedin
} from "lucide-react";
import { useState } from "react";

const iconMap: Record<string, any> = {
  Scissors,
  Sparkles,
  Brain,
  PawPrint,
  Wrench,
  Briefcase,
  Calendar,
  Clock,
  Bell,
  RefreshCw,
  Users,
};

export default function Home() {
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(null);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary">
                <Calendar className="w-6 h-6 text-primary-foreground" />
              </div>
              <span className="text-2xl font-bold text-foreground">Marcô</span>
            </div>
            
            <nav className="hidden md:flex items-center gap-8">
              <button
                onClick={() => scrollToSection("home")}
                className="text-base text-foreground hover-elevate active-elevate-2 px-3 py-2 rounded-md transition-all"
                data-testid="nav-home"
              >
                Home
              </button>
              <button
                onClick={() => scrollToSection("sobre")}
                className="text-base text-foreground hover-elevate active-elevate-2 px-3 py-2 rounded-md transition-all"
                data-testid="nav-sobre"
              >
                Sobre
              </button>
              <button
                onClick={() => scrollToSection("funcionalidades")}
                className="text-base text-foreground hover-elevate active-elevate-2 px-3 py-2 rounded-md transition-all"
                data-testid="nav-funcionalidades"
              >
                Funcionalidades
              </button>
              <button
                onClick={() => scrollToSection("contato")}
                className="text-base text-foreground hover-elevate active-elevate-2 px-3 py-2 rounded-md transition-all"
                data-testid="nav-contato"
              >
                Contato
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto space-y-8">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-foreground leading-tight" data-testid="hero-title">
              Simplifique seus agendamentos com o Marcô
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed" data-testid="hero-subtitle">
              Sistema profissional de gestão de agendamentos para profissionais autônomos e empresas. 
              Controle total, notificações automáticas e reagendamentos inteligentes.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
              <Button 
                size="lg" 
                className="px-8 py-6 text-lg w-full sm:w-auto"
                data-testid="button-autonomo"
                onClick={() => window.location.href = "/autonomo-placeholder"}
              >
                Sou Profissional Autônomo
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="px-8 py-6 text-lg w-full sm:w-auto"
                data-testid="button-empresa"
                onClick={() => window.location.href = "/register"}
              >
                Sou Empresa / Clínica
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Industry Selection Section */}
      <section id="sobre" className="py-20 px-6 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-4xl md:text-5xl font-bold text-foreground" data-testid="section-title-industry">
              Escolha sua área de atuação
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Adapte o sistema às necessidades específicas do seu negócio
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {industries.map((industry) => {
              const Icon = iconMap[industry.icon];
              const isSelected = selectedIndustry === industry.id;
              
              return (
                <Card
                  key={industry.id}
                  className={`group p-8 cursor-pointer transition-all duration-300 hover:border-chart-2 hover:shadow-lg ${
                    isSelected ? 'ring-2 ring-chart-2 border-chart-2' : ''
                  }`}
                  onClick={() => setSelectedIndustry(industry.id)}
                  data-testid={`card-industry-${industry.id}`}
                >
                  <div className="flex flex-col items-center text-center gap-4">
                    <div className={`w-16 h-16 rounded-lg flex items-center justify-center transition-all duration-300 ${
                      isSelected 
                        ? 'bg-chart-2 text-white' 
                        : 'bg-primary/10 text-primary group-hover:bg-chart-2 group-hover:text-white'
                    }`}>
                      <Icon className="w-8 h-8" />
                    </div>
                    <h3 className={`text-lg font-semibold transition-colors duration-300 ${
                      isSelected ? 'text-chart-2' : 'text-foreground group-hover:text-chart-2'
                    }`}>
                      {industry.name}
                    </h3>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="funcionalidades" className="py-20 px-6 bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-4xl md:text-5xl font-bold" data-testid="section-title-benefits">
              Benefícios do Marcô
            </h2>
            <p className="text-lg text-primary-foreground/80 max-w-2xl mx-auto">
              Tudo que você precisa para gerenciar seus agendamentos de forma profissional
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {benefits.map((benefit) => {
              const Icon = iconMap[benefit.icon];
              
              return (
                <div 
                  key={benefit.id} 
                  className="flex flex-col items-start gap-4"
                  data-testid={`benefit-${benefit.id}`}
                >
                  <div className="w-14 h-14 rounded-lg bg-primary-foreground/10 flex items-center justify-center">
                    <Icon className="w-7 h-7 text-primary-foreground" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-semibold">
                      {benefit.title}
                    </h3>
                    <p className="text-primary-foreground/80 leading-relaxed">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground" data-testid="cta-title">
            Pronto para transformar seus agendamentos?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Junte-se a milhares de profissionais que já simplificaram sua gestão de agendamentos
          </p>
          <Button 
            size="lg" 
            className="px-10 py-6 text-lg"
            data-testid="button-start-free"
          >
            Comece gratuitamente
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer id="contato" className="bg-muted/30 py-16 px-6 border-t">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            {/* Brand */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary">
                  <Calendar className="w-6 h-6 text-primary-foreground" />
                </div>
                <span className="text-2xl font-bold text-foreground">Marcô</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Sistema profissional de gestão de agendamentos para profissionais e empresas.
              </p>
            </div>

            {/* Quick Links */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">Links Rápidos</h3>
              <nav className="flex flex-col gap-3">
                <button
                  onClick={() => scrollToSection("home")}
                  className="text-muted-foreground hover:text-foreground transition-colors text-left"
                  data-testid="footer-link-home"
                >
                  Home
                </button>
                <button
                  onClick={() => scrollToSection("sobre")}
                  className="text-muted-foreground hover:text-foreground transition-colors text-left"
                  data-testid="footer-link-sobre"
                >
                  Sobre
                </button>
                <button
                  onClick={() => scrollToSection("funcionalidades")}
                  className="text-muted-foreground hover:text-foreground transition-colors text-left"
                  data-testid="footer-link-funcionalidades"
                >
                  Funcionalidades
                </button>
                <button
                  onClick={() => scrollToSection("contato")}
                  className="text-muted-foreground hover:text-foreground transition-colors text-left"
                  data-testid="footer-link-contato"
                >
                  Contato
                </button>
              </nav>
            </div>

            {/* Contact */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">Contato</h3>
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Mail className="w-5 h-5" />
                  <span>contato@marco.com.br</span>
                </div>
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Phone className="w-5 h-5" />
                  <span>(11) 99999-9999</span>
                </div>
                <div className="flex items-center gap-3 text-muted-foreground">
                  <MapPin className="w-5 h-5" />
                  <span>São Paulo, SP</span>
                </div>
              </div>
            </div>

            {/* Social */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">Redes Sociais</h3>
              <div className="flex gap-3">
                <button
                  className="w-10 h-10 rounded-md bg-primary/10 text-primary flex items-center justify-center hover-elevate active-elevate-2 transition-all"
                  data-testid="social-facebook"
                  aria-label="Facebook"
                >
                  <Facebook className="w-5 h-5" />
                </button>
                <button
                  className="w-10 h-10 rounded-md bg-primary/10 text-primary flex items-center justify-center hover-elevate active-elevate-2 transition-all"
                  data-testid="social-twitter"
                  aria-label="Twitter"
                >
                  <Twitter className="w-5 h-5" />
                </button>
                <button
                  className="w-10 h-10 rounded-md bg-primary/10 text-primary flex items-center justify-center hover-elevate active-elevate-2 transition-all"
                  data-testid="social-instagram"
                  aria-label="Instagram"
                >
                  <Instagram className="w-5 h-5" />
                </button>
                <button
                  className="w-10 h-10 rounded-md bg-primary/10 text-primary flex items-center justify-center hover-elevate active-elevate-2 transition-all"
                  data-testid="social-linkedin"
                  aria-label="LinkedIn"
                >
                  <Linkedin className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Copyright */}
          <div className="pt-8 border-t text-center text-muted-foreground">
            <p>&copy; {new Date().getFullYear()} Marcô. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
