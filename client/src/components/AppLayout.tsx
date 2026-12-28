import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Home, Wallet, Tags, BarChart3, User } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button-variants";

const PAGE_TITLES: Record<string, string> = {
  "/": "Счёт",
  "/history": "История",
  "/accounts": "Счета",
  "/categories": "Категории",
  "/statistics": "Статистика",
  "/profile": "Профиль",
};

const NAV_ITEMS = [
  { to: "/", label: "Главная", icon: Home },
  { to: "/accounts", label: "Счета", icon: Wallet },
  { to: "/categories", label: "Категории", icon: Tags },
  { to: "/statistics", label: "Статистика", icon: BarChart3 },
];

export const AppLayout = () => {
  const { pathname } = useLocation();
  const title = PAGE_TITLES[pathname] ?? "Бюджет";

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
      isActive
        ? "bg-muted text-foreground"
        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
    );

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex items-center justify-center py-4 transition-colors",
      isActive ? "text-primary" : "text-muted-foreground",
    );

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="shrink-0 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
          <span className="text-base font-semibold">{title}</span>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={desktopLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Link
            to="/profile"
            aria-label="Профиль"
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <User className="size-5" />
          </Link>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pb-24 md:pb-0">
        <Outlet />
      </main>

      <nav className="fixed inset-x-3 bottom-5 z-40 rounded-3xl border bg-background/95 shadow-lg backdrop-blur md:hidden">
        <div className="grid grid-cols-4">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={mobileLinkClass}
              aria-label={item.label}
            >
              <item.icon className="size-5" />
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};
