import { 
  Calendar, 
  Users, 
  Briefcase, 
  Settings, 
  BarChart3,
  Package,
  UserCheck,
  Clock,
  MapPin,
  CalendarClock,
  User
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { useLocation, Link } from "wouter";

const menuItems = [
  {
    title: "Agendamentos",
    url: "/dashboard/agendamentos",
    icon: Calendar,
  },
  {
    title: "Clientes",
    url: "/dashboard/clientes",
    icon: Users,
  },
  {
    title: "Gestão",
    icon: Briefcase,
    items: [
      {
        title: "Serviços",
        url: "/dashboard/gestao/servicos",
        icon: Package,
      },
      {
        title: "Profissionais",
        url: "/dashboard/gestao/profissionais",
        icon: UserCheck,
      },
    ],
  },
  {
    title: "Configurações",
    icon: Settings,
    items: [
      {
        title: "Gerais & Perfil",
        url: "/dashboard/configuracoes/perfil",
        icon: User,
      },
      {
        title: "Disponibilidade",
        url: "/dashboard/configuracoes/disponibilidade",
        icon: Clock,
      },
      {
        title: "Agendamento",
        url: "/dashboard/configuracoes/agendamento",
        icon: CalendarClock,
      },
      {
        title: "Locais",
        url: "/dashboard/configuracoes/locais",
        icon: MapPin,
      },
    ],
  },
  {
    title: "Relatórios",
    url: "/dashboard/relatorios",
    icon: BarChart3,
  },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Marcô</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const isActive = item.url ? location === item.url : false;
                const hasSubItems = item.items && item.items.length > 0;

                if (hasSubItems) {
                  return (
                    <Collapsible key={item.title} defaultOpen className="group/collapsible">
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton data-testid={`button-menu-${item.title.toLowerCase()}`}>
                            <item.icon />
                            <span>{item.title}</span>
                            <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.items?.map((subItem) => {
                              const isSubActive = location === subItem.url;
                              return (
                                <SidebarMenuSubItem key={subItem.title}>
                                  <SidebarMenuSubButton
                                    asChild
                                    isActive={isSubActive}
                                    data-testid={`button-submenu-${subItem.title.toLowerCase().replace(/ /g, '-')}`}
                                  >
                                    <Link href={subItem.url}>
                                      <subItem.icon />
                                      <span>{subItem.title}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  );
                }

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      data-testid={`button-menu-${item.title.toLowerCase()}`}
                    >
                      <Link href={item.url!}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
