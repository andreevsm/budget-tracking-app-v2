import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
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
import { apiClient } from "@/api/client";
import { login } from "@/api/auth";
import { ApiError } from "@/api/types";
import { setTokens } from "@/auth/tokenStore";

export const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // 1. Валидация до отправки
    if (!email.trim() || !password) {
      setError("Заполните email и пароль");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Введите корректный email");
      return;
    }

    // 2. Запрос на сервер
    try {
      const { tokens } = await login(apiClient, email, password);
      setTokens(tokens.access_token, tokens.refresh_token);
      navigate("/");
    } catch (err) {
      // 3. Обработка ошибок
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
    <div className="flex min-h-screen items-center justify-center p-4">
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

          <CardFooter>
            <Button type="submit" className="w-full">
              Войти
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};
