import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { registerRequest, loginRequest, fetchMe } from "../api/auth";
import { useAuthStore } from "../store/authStore";
import GoogleSignIn from "../components/auth/GoogleSignIn";
import ThemeToggle from "../components/common/ThemeToggle";

const schema = z
  .object({
    email: z.string().email("Email inválido"),
    username: z.string().min(3, "Mínimo 3 caracteres"),
    password: z.string().min(6, "Mínimo 6 caracteres"),
    confirmPassword: z.string().min(6, "Mínimo 6 caracteres")
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"]
  });

function RegisterPage() {
  const navigate = useNavigate();
  const setToken = useAuthStore((s) => s.setToken);
  const setUser = useAuthStore((s) => s.setUser);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(schema)
  });

  const onSubmit = async (values) => {
    try {
      await registerRequest({
        email: values.email,
        username: values.username,
        password: values.password
      });

      const token = await loginRequest({ email: values.email, password: values.password });
      setToken(token.access_token);
      const me = await fetchMe();
      setUser(me);
      navigate("/onboarding", { replace: true });
    } catch (err) {
      console.error(err);
      alert("No se pudo crear la cuenta. Probá con otro email o username.");
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-950">
      <div className="absolute right-4 top-4">
        <ThemeToggle variant="icon" />
      </div>
      <div className="w-full max-w-md rounded-2xl bg-slate-900/70 p-8 shadow-xl shadow-slate-900/70 border border-slate-800">
        <h1 className="mb-2 text-2xl font-semibold text-slate-50">Crear cuenta</h1>
        <p className="mb-6 text-sm text-slate-400">
          Configurá Finview para empezar a analizar tus gastos.
        </p>
        <GoogleSignIn />
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-200">Email</label>
            <input
              type="email"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-50 placeholder-slate-500 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/40"
              placeholder="tu@email.com"
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-200">Nombre de usuario</label>
            <input
              type="text"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-50 placeholder-slate-500 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/40"
              placeholder="pepe"
              {...register("username")}
            />
            {errors.username && (
              <p className="mt-1 text-xs text-red-400">{errors.username.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-200">Contraseña</label>
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-50 placeholder-slate-500 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/40"
              placeholder="********"
              {...register("password")}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-200">
              Confirmar contraseña
            </label>
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-50 placeholder-slate-500 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/40"
              placeholder="********"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-400">{errors.confirmPassword.message}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-400 disabled:opacity-60"
          >
            {isSubmitting ? "Creando cuenta..." : "Crear cuenta"}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-400">
          ¿Ya tenés cuenta?{" "}
          <Link to="/login" className="font-medium text-indigo-400 hover:text-indigo-300">
            Iniciar sesión
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-500">
          Al crear tu cuenta aceptás la{" "}
          <Link to="/privacidad" className="text-slate-400 underline hover:text-slate-200">
            política de privacidad
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

export default RegisterPage;

