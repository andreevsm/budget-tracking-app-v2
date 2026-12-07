import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "cn";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { apiClient } from "@/api/client";
import { login } from "@/api/auth";
import { ApiError } from "@/api/types";
import { setAccessToken } from "@/auth/tokenStore";

export const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      setError("Заполните email и пароль");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Введите корректный email");
      return;
    }

    try {
      const { access_token } = await login(apiClient, email, password);
      setAccessToken(access_token);
      navigate("/");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError("Неверный email или пароль");
        } else {
          setError(err.message);
        }
      } else {
        setError("Сервер недоступен. Попробуйте позже");
      }
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center overflow-hidden p-4">
      <Card className="w-full max-w-sm">
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle>Вход</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Пароль</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>

          <CardFooter className="flex-col gap-3">
            <Button type="submit" className="w-full">
              Войти
            </Button>
            <Link
              to="/register"
              className={cn(buttonVariants({ variant: "outline" }), "w-full")}
            >
              Зарегистрироваться
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};
