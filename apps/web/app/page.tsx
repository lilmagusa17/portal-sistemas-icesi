const API_URL = process.env.API_URL ?? 'http://localhost:3001/api/v1';

type ApiHealth = {
  estado: string;
  baseDeDatos: string;
  version: string;
  marcaDeTiempo: string;
};

async function obtenerEstadoApi(): Promise<ApiHealth | null> {
  try {
    const respuesta = await fetch(`${API_URL}/health`, { cache: 'no-store' });
    if (!respuesta.ok) return null;
    return (await respuesta.json()) as ApiHealth;
  } catch {
    return null;
  }
}

export default async function PaginaInicio() {
  const salud = await obtenerEstadoApi();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 p-8">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-semibold tracking-wide text-neutral-500">Universidad Icesi</p>
        <h1 className="text-4xl font-extrabold">Ingeniería de Sistemas</h1>
        <p className="text-lg text-neutral-600">
          Plataforma en construcción. Fase 2: fundación técnica.
        </p>
      </header>

      <section className="flex flex-col gap-3 rounded-lg border border-neutral-200 p-6">
        <h2 className="text-xl font-bold">Estado del entorno</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="font-semibold">Web</dt>
          <dd>Next.js 15 · en línea</dd>
          <dt className="font-semibold">API</dt>
          <dd>{salud ? `NestJS · ${salud.estado}` : 'sin conexión'}</dd>
          <dt className="font-semibold">Base de datos</dt>
          <dd>{salud?.baseDeDatos ?? 'sin conexión'}</dd>
        </dl>
        {!salud && (
          <p className="text-sm text-neutral-500">
            Levanta la API con <code className="font-mono">pnpm dev</code> y la base de datos con{' '}
            <code className="font-mono">pnpm db:up</code>.
          </p>
        )}
      </section>
    </main>
  );
}
