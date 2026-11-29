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
import { register } from "@/api/auth";
import { ApiError } from "@/api/types";
import { setTokens } from "@/auth/tokenStore";

const CURRENCIES = ["RUB", "USD", "EUR", "KZT", "BYN", "UZS"];

export const RegisterPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [baseCurrency, setBaseCurrency] = useState("RUB");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // 1. Валидация до отправки
    if (!email.trim() || !password || !displayName.trim()) {
      setError("Заполните все поля");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Введите корректный email");
      return;
    }
    if (password.length < 6) {
      setError("Пароль должен быть не короче 6 символов");
      return;
    }

    // 2. Запрос на сервер
    try {
      const { tokens } = await register(
        apiClient,
        email,
        password,
        displayName,
        baseCurrency,
      );
      setTokens(tokens.access_token, tokens.refresh_token);
      navigate("/");
    } catch (err) {
      // 3. Обработка ошибок
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setError("Такой email уже зарегистрирован");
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
            <CardTitle>Регистрация</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="displayName">Имя</Label>
              <Input
                id="displayName"
                type="text"
                placeholder="Как вас зовут?"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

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

            <div className="flex flex-col gap-2">
              <Label htmlFor="baseCurrency">Базовая валюта</Label>
              <select
                id="baseCurrency"
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                value={baseCurrency}
                onChange={(e) => setBaseCurrency(e.target.value)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>

          <CardFooter>
            <Button type="submit" className="w-full">
              Зарегистрироваться
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};