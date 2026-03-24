import argparse
import os
import re
from pathlib import Path
from typing import Iterable

from openai import OpenAI


BASE_DIR = Path(__file__).resolve().parent
VECTOR_STORE_ID_FILE = BASE_DIR / ".vector_store_id"


def get_client() -> OpenAI:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY nao configurada.")
    return OpenAI(api_key=api_key)


def slugify(value: str) -> str:
    text = (value or "").lower().strip()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    text = re.sub(r"-+", "-", text).strip("-")
    return text or "memoria"


def list_pdfs(pdf_dir: Path, recursive: bool = True) -> list[Path]:
    if recursive:
        pdfs = sorted([p for p in pdf_dir.rglob("*.pdf") if p.is_file()])
    else:
        pdfs = sorted([p for p in pdf_dir.glob("*.pdf") if p.is_file()])
    return pdfs


def upload_files(client: OpenAI, pdf_paths: Iterable[Path]) -> list[str]:
    file_ids: list[str] = []
    for idx, pdf_path in enumerate(pdf_paths, start=1):
        with pdf_path.open("rb") as f:
            uploaded = client.files.create(file=f, purpose="assistants")
        file_ids.append(uploaded.id)
        print(f"[{idx}] Upload concluido: {pdf_path.name} -> {uploaded.id}")
    return file_ids


def main():
    parser = argparse.ArgumentParser(
        description="Cria um vector store e indexa todos os PDFs de uma pasta."
    )
    parser.add_argument("--pdf-dir", required=True, help="Pasta com PDFs")
    parser.add_argument(
        "--vector-store-name",
        default="Acervo PDFs",
        help="Nome do vector store",
    )
    parser.add_argument(
        "--memory-id",
        default=None,
        help="ID da memoria (tema). Ex: espiritismo, vendas, juridico",
    )
    parser.add_argument(
        "--no-recursive",
        action="store_true",
        help="Nao busca PDFs em subpastas.",
    )
    args = parser.parse_args()

    pdf_dir = Path(args.pdf_dir).expanduser().resolve()
    if not pdf_dir.exists() or not pdf_dir.is_dir():
        raise RuntimeError(f"Pasta invalida: {pdf_dir}")

    pdf_paths = list_pdfs(pdf_dir, recursive=not args.no_recursive)
    if not pdf_paths:
        raise RuntimeError(f"Nenhum PDF encontrado em: {pdf_dir}")

    print(f"PDFs encontrados: {len(pdf_paths)}")
    client = get_client()

    memory_id = slugify(args.memory_id or args.vector_store_name)

    vector_store = client.vector_stores.create(
        name=args.vector_store_name,
        metadata={"app": "pdf_voice_assistant", "memory_id": memory_id},
    )
    vector_store_id = vector_store.id
    print(f"Vector store criado: {vector_store_id}")
    print(f"Memoria registrada: {memory_id}")

    file_ids = upload_files(client, pdf_paths)

    print("Criando lote de indexacao...")
    batch = client.vector_stores.file_batches.create_and_poll(
        vector_store_id=vector_store_id,
        file_ids=file_ids,
    )

    print(f"Status do lote: {batch.status}")
    file_counts = getattr(batch, "file_counts", None)
    if file_counts:
        print(f"Resumo: {file_counts}")

    VECTOR_STORE_ID_FILE.write_text(vector_store_id, encoding="utf-8")
    print(f"Vector store salvo em {VECTOR_STORE_ID_FILE}")
    print("Indexacao finalizada.")


if __name__ == "__main__":
    main()
