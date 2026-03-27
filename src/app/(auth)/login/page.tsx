"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Compass, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const translations = {
  en: {
    title: "Sign in to your account",
    subtitle: "Enter your credentials to continue",
    email: "Email address",
    password: "Password",
    signIn: "Sign in",
    forgotPassword: "Forgot Password?",
    signingIn: "Signing in...",
    errorDefault: "An unexpected error occurred. Please try again.",
  },
  es: {
    title: "Iniciar sesion",
    subtitle: "Ingresa tus credenciales para continuar",
    email: "Correo electronico",
    password: "Contrasena",
    signIn: "Iniciar sesion",
    forgotPassword: "Olvidaste tu contrasena?",
    signingIn: "Iniciando sesion...",
    errorDefault: "Ocurrio un error inesperado. Intentalo de nuevo.",
  },
  pt: {
    title: "Entrar na sua conta",
    subtitle: "Insira suas credenciais para continuar",
    email: "Endereco de e-mail",
    password: "Senha",
    signIn: "Entrar",
    forgotPassword: "Esqueceu a senha?",
    signingIn: "Entrando...",
    errorDefault: "Ocorreu um erro inesperado. Tente novamente.",
  },
} as const;

type Language = keyof typeof translations;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState<Language>("en");

  const t = translations[lang];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || t.errorDefault);
        return;
      }

      router.push("/");
    } catch {
      setError(t.errorDefault);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left brand panel */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] bg-gradient-brand relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-white/5" />
        <div className="absolute bottom-32 right-16 h-64 w-64 rounded-full bg-white/5" />
        <div className="absolute top-1/3 right-1/4 h-48 w-48 rounded-full bg-white/10" />
        <div className="absolute bottom-16 left-24 h-32 w-32 rounded-full border border-white/10" />

        <div className="relative z-10 flex flex-col justify-center px-16 xl:px-24">
          <div className="flex items-center gap-3 mb-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
              <Compass className="h-7 w-7 text-white" />
            </div>
            <span className="text-3xl font-bold tracking-tight text-white">
              Horizon
            </span>
          </div>
          <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-4">
            Property Management,{" "}
            <span className="text-white/80">Simplified.</span>
          </h1>
          <p className="text-lg text-white/70 max-w-md leading-relaxed">
            Streamline your vacation rental operations with powerful tools for
            reservations, maintenance, accounting, and guest management.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 mt-10">
            {["Reservations", "Calendar", "Reports", "Work Orders"].map(
              (feature) => (
                <span
                  key={feature}
                  className="rounded-full bg-white/10 px-4 py-1.5 text-sm text-white/80 backdrop-blur-sm border border-white/10"
                >
                  {feature}
                </span>
              )
            )}
          </div>
        </div>
      </div>

      {/* Right login panel */}
      <div className="flex w-full flex-col lg:w-1/2 xl:w-[45%]">
        {/* Mobile gradient header */}
        <div className="bg-gradient-brand px-6 py-8 lg:hidden">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
              <Compass className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">
              Horizon PMS
            </span>
          </div>
        </div>

        {/* Language toggle */}
        <div className="flex justify-end px-6 pt-6 lg:pt-8">
          <div className="flex gap-1 rounded-lg bg-muted p-1">
            {(["en", "es", "pt"] as Language[]).map((code) => (
              <button
                key={code}
                onClick={() => setLang(code)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-all duration-200 ${
                  lang === code
                    ? "bg-white text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        {/* Login form */}
        <div className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-sm">
            {/* Header (desktop only, mobile has gradient) */}
            <div className="hidden lg:block mb-8">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                {t.title}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {t.subtitle}
              </p>
            </div>
            <div className="lg:hidden mb-8">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                {t.title}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {t.subtitle}
              </p>
            </div>

            {/* Error display */}
            {error && (
              <div className="mb-6 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">{t.email}</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">{t.password}</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11"
                />
              </div>

              <div className="flex items-center justify-end">
                <a
                  href="/forgot-password"
                  className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                >
                  {t.forgotPassword}
                </a>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 text-sm font-semibold"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t.signingIn}
                  </>
                ) : (
                  t.signIn
                )}
              </Button>
            </form>

            <p className="mt-8 text-center text-xs text-muted-foreground">
              Horizon PMS &copy; {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
