import Link from "next/link";

export default function NotFound() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h2 className="text-2xl font-bold text-slate-900">Participante não encontrado</h2>
      <p className="mt-2 text-sm text-slate-600">Verifique o link ou volte para a listagem de participantes.</p>
      <Link
        href="/participants"
        className="mt-4 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
      >
        Voltar para participantes
      </Link>
    </div>
  );
}
