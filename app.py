import base64
import os
import re
from pathlib import Path
from typing import Any, Optional

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from openai import OpenAI
from pydantic import BaseModel


BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
VECTOR_STORE_ID_FILE = BASE_DIR / ".vector_store_id"

APP_MEMORY_TAG = "pdf_voice_assistant"
BOOTSTRAP_MEMORY_ID = "acervo-principal"

TEXT_MODEL = os.getenv("OPENAI_TEXT_MODEL", "gpt-4.1-mini")
STT_MODEL = os.getenv("OPENAI_STT_MODEL", "gpt-4o-mini-transcribe")
TTS_MODEL = os.getenv("OPENAI_TTS_MODEL", "gpt-4o-mini-tts")
TTS_VOICE = os.getenv("OPENAI_TTS_VOICE", "alloy")
DEFAULT_MEMORY_ID_ENV = os.getenv("DEFAULT_MEMORY_ID", "").strip()
APP_ACCESS_PASSWORD = os.getenv("APP_ACCESS_PASSWORD", "").strip()

SYSTEM_PROMPT = (
    "Voce e um assistente que responde perguntas usando apenas a base de PDFs indexada. "
    "Se nao houver informacao suficiente, diga claramente que nao encontrou no acervo."
)

app = FastAPI(title="PDF Voice Assistant")
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


class TextQuery(BaseModel):
    question: str
    memory_id: Optional[str] = None


class ExistingMemoryPayload(BaseModel):
    name: str
    vector_store_id: str
    memory_id: Optional[str] = None


def require_api_password(header_password: Optional[str]) -> None:
    if not APP_ACCESS_PASSWORD:
        return
    if (header_password or "").strip() != APP_ACCESS_PASSWORD:
        raise HTTPException(status_code=401, detail="Senha de acesso invalida.")


def get_client() -> OpenAI:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY nao configurada no ambiente.",
        )
    return OpenAI(api_key=api_key)


def slugify(value: str) -> str:
    text = (value or "").lower().strip()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    text = re.sub(r"-+", "-", text).strip("-")
    return text or "memoria"


def normalize_snippet(text: str, max_len: int = 320) -> str:
    cleaned = re.sub(r"\s+", " ", text).strip()
    if len(cleaned) > max_len:
        return cleaned[:max_len].rstrip() + "..."
    return cleaned


def extract_output_text(response: Any) -> str:
    text = getattr(response, "output_text", None)
    if text:
        return text.strip()

    output = getattr(response, "output", None) or []
    chunks = []
    for item in output:
        content = getattr(item, "content", None) or []
        for part in content:
            part_text = getattr(part, "text", None)
            if part_text:
                chunks.append(part_text)
    return "\n".join(chunks).strip()


def extract_sources(response: Any) -> list[dict[str, Any]]:
    payload = response.model_dump() if hasattr(response, "model_dump") else {}
    output = payload.get("output") or []

    sources_by_file: dict[str, dict[str, Any]] = {}
    referenced_file_order: list[str] = []

    for item in output:
        if item.get("type") != "file_search_call":
            continue

        for result in item.get("results") or []:
            file_id = result.get("file_id")
            if not file_id:
                continue

            attrs = result.get("attributes") or {}
            page = None
            for key in ("page", "page_number", "page_index"):
                if key in attrs:
                    page = attrs[key]
                    break

            candidate = {
                "file_id": file_id,
                "filename": result.get("filename") or "arquivo_desconhecido.pdf",
                "snippet": normalize_snippet(result.get("text") or ""),
                "score": result.get("score"),
                "page": page,
            }

            previous = sources_by_file.get(file_id)
            prev_score = (previous or {}).get("score")
            curr_score = candidate.get("score")
            if previous is None or (curr_score is not None and (prev_score is None or curr_score > prev_score)):
                sources_by_file[file_id] = candidate

    for item in output:
        if item.get("type") != "message":
            continue

        for part in item.get("content") or []:
            for annotation in part.get("annotations") or []:
                if annotation.get("type") != "file_citation":
                    continue

                file_id = annotation.get("file_id")
                if not file_id:
                    continue

                if file_id not in referenced_file_order:
                    referenced_file_order.append(file_id)

                if file_id not in sources_by_file:
                    sources_by_file[file_id] = {
                        "file_id": file_id,
                        "filename": annotation.get("filename") or "arquivo_desconhecido.pdf",
                        "snippet": "",
                        "score": None,
                        "page": None,
                    }

    if referenced_file_order:
        ordered = [sources_by_file[file_id] for file_id in referenced_file_order if file_id in sources_by_file]
    else:
        ordered = sorted(
            sources_by_file.values(),
            key=lambda x: x.get("score") if x.get("score") is not None else -1,
            reverse=True,
        )

    return ordered[:8]


def response_to_speech_base64(client: OpenAI, text: str) -> str:
    speech = client.audio.speech.create(
        model=TTS_MODEL,
        voice=TTS_VOICE,
        input=text,
        response_format="mp3",
    )

    if hasattr(speech, "read"):
        audio_bytes = speech.read()
    elif hasattr(speech, "content"):
        audio_bytes = speech.content
    elif isinstance(speech, (bytes, bytearray)):
        audio_bytes = bytes(speech)
    else:
        raise HTTPException(status_code=500, detail="Falha ao gerar audio de resposta.")

    return base64.b64encode(audio_bytes).decode("ascii")


def get_bootstrap_vector_store_id() -> Optional[str]:
    env_id = os.getenv("VECTOR_STORE_ID", "").strip()
    if env_id:
        return env_id

    if VECTOR_STORE_ID_FILE.exists():
        file_id = VECTOR_STORE_ID_FILE.read_text(encoding="utf-8").strip()
        if file_id:
            return file_id
    return None


def list_app_memories(client: OpenAI) -> list[dict[str, Any]]:
    memories: list[dict[str, Any]] = []
    listed = client.vector_stores.list(limit=100)

    for vs in listed.data:
        metadata = getattr(vs, "metadata", None) or {}
        if metadata.get("app") != APP_MEMORY_TAG:
            continue

        memory_id = metadata.get("memory_id") or vs.id
        file_counts = getattr(vs, "file_counts", None)
        completed = getattr(file_counts, "completed", None)
        total = getattr(file_counts, "total", None)

        memories.append(
            {
                "memory_id": memory_id,
                "name": getattr(vs, "name", "Memoria"),
                "vector_store_id": vs.id,
                "protected": memory_id == BOOTSTRAP_MEMORY_ID,
                "status": getattr(vs, "status", None),
                "created_at": getattr(vs, "created_at", None),
                "file_counts": {
                    "completed": completed,
                    "total": total,
                },
            }
        )

    memories.sort(key=lambda m: (m["name"] or "").lower())
    return memories


def ensure_bootstrap_memory(client: OpenAI) -> None:
    bootstrap_vs_id = get_bootstrap_vector_store_id()
    if not bootstrap_vs_id:
        return

    try:
        vs = client.vector_stores.retrieve(bootstrap_vs_id)
    except Exception:
        return

    metadata = dict(getattr(vs, "metadata", None) or {})
    needs_update = False

    if metadata.get("app") != APP_MEMORY_TAG:
        metadata["app"] = APP_MEMORY_TAG
        needs_update = True
    if not metadata.get("memory_id"):
        metadata["memory_id"] = BOOTSTRAP_MEMORY_ID
        needs_update = True

    if needs_update:
        client.vector_stores.update(vector_store_id=bootstrap_vs_id, metadata=metadata)


def choose_default_memory(memories: list[dict[str, Any]]) -> Optional[dict[str, Any]]:
    if not memories:
        return None

    if DEFAULT_MEMORY_ID_ENV:
        for memory in memories:
            if memory["memory_id"] == DEFAULT_MEMORY_ID_ENV:
                return memory

    for memory in memories:
        if memory["memory_id"] == BOOTSTRAP_MEMORY_ID:
            return memory

    return memories[0]


def find_memory(memories: list[dict[str, Any]], memory_id: str) -> Optional[dict[str, Any]]:
    for memory in memories:
        if memory["memory_id"] == memory_id:
            return memory
    return None


def resolve_memory(client: OpenAI, memory_id: Optional[str]) -> dict[str, Any]:
    ensure_bootstrap_memory(client)
    memories = list_app_memories(client)
    if not memories:
        raise HTTPException(
            status_code=500,
            detail=(
                "Nenhuma memoria disponivel. Cadastre uma memoria nova em /api/memories/upload "
                "ou vincule um vector store existente em /api/memories/from-existing."
            ),
        )

    if memory_id:
        memory = find_memory(memories, memory_id)
        if memory:
            return memory
        raise HTTPException(status_code=404, detail=f"Memoria '{memory_id}' nao encontrada.")

    default_memory = choose_default_memory(memories)
    if not default_memory:
        raise HTTPException(status_code=500, detail="Nao foi possivel resolver memoria padrao.")
    return default_memory


def run_file_search_question(client: OpenAI, question: str, vector_store_id: str) -> dict[str, Any]:
    response = client.responses.create(
        model=TEXT_MODEL,
        instructions=SYSTEM_PROMPT,
        input=question,
        tools=[
            {
                "type": "file_search",
                "vector_store_ids": [vector_store_id],
                "max_num_results": 8,
            }
        ],
        include=["file_search_call.results"],
    )

    answer = extract_output_text(response)
    if not answer:
        answer = "Nao consegui gerar uma resposta com base nos PDFs."
    sources = extract_sources(response)
    return {"answer": answer, "sources": sources}


@app.get("/", response_class=HTMLResponse)
def root() -> HTMLResponse:
    html = (STATIC_DIR / "index.html").read_text(encoding="utf-8")
    return HTMLResponse(content=html)


@app.get("/api/health")
def api_health():
    return {"ok": True}


@app.get("/api/config")
def api_config(x_app_password: Optional[str] = Header(default=None, alias="X-App-Password")):
    require_api_password(x_app_password)
    client = get_client()
    ensure_bootstrap_memory(client)
    memories = list_app_memories(client)
    default_memory = choose_default_memory(memories)

    return {
        "ok": True,
        "default_memory_id": default_memory["memory_id"] if default_memory else None,
        "models": {
            "text": TEXT_MODEL,
            "stt": STT_MODEL,
            "tts": TTS_MODEL,
            "voice": TTS_VOICE,
        },
        "memories": memories,
    }


@app.get("/api/memories")
def api_memories(x_app_password: Optional[str] = Header(default=None, alias="X-App-Password")):
    require_api_password(x_app_password)
    client = get_client()
    ensure_bootstrap_memory(client)
    memories = list_app_memories(client)
    default_memory = choose_default_memory(memories)

    return {
        "memories": memories,
        "default_memory_id": default_memory["memory_id"] if default_memory else None,
    }


@app.delete("/api/memories/{memory_id}")
def memory_delete(
    memory_id: str,
    x_app_password: Optional[str] = Header(default=None, alias="X-App-Password"),
):
    require_api_password(x_app_password)
    client = get_client()
    ensure_bootstrap_memory(client)
    memories = list_app_memories(client)
    memory = find_memory(memories, memory_id)

    if not memory:
        raise HTTPException(status_code=404, detail=f"Memoria '{memory_id}' nao encontrada.")

    if memory_id == BOOTSTRAP_MEMORY_ID:
        raise HTTPException(
            status_code=400,
            detail=(
                "A memoria principal 'acervo-principal' nao pode ser excluida pela interface. "
                "Use o painel OpenAI apenas se realmente quiser remover esse acervo."
            ),
        )

    delete_result = client.vector_stores.delete(memory["vector_store_id"])
    remaining = [m for m in memories if m["memory_id"] != memory_id]
    new_default = choose_default_memory(remaining)

    return {
        "deleted": getattr(delete_result, "deleted", True),
        "memory_id": memory_id,
        "vector_store_id": memory["vector_store_id"],
        "default_memory_id": new_default["memory_id"] if new_default else None,
    }


@app.post("/api/memories/from-existing")
def memory_from_existing(
    payload: ExistingMemoryPayload,
    x_app_password: Optional[str] = Header(default=None, alias="X-App-Password"),
):
    require_api_password(x_app_password)
    client = get_client()
    memory_id = slugify(payload.memory_id or payload.name)

    vs = client.vector_stores.retrieve(payload.vector_store_id)
    metadata = dict(getattr(vs, "metadata", None) or {})
    metadata.update({"app": APP_MEMORY_TAG, "memory_id": memory_id})

    updated = client.vector_stores.update(
        vector_store_id=payload.vector_store_id,
        name=payload.name.strip(),
        metadata=metadata,
    )

    file_counts = getattr(updated, "file_counts", None)
    return {
        "memory_id": memory_id,
        "name": updated.name,
        "vector_store_id": updated.id,
        "status": getattr(updated, "status", None),
        "file_counts": {
            "completed": getattr(file_counts, "completed", None),
            "total": getattr(file_counts, "total", None),
        },
    }


@app.post("/api/memories/upload")
async def memory_upload(
    name: str = Form(...),
    memory_id: Optional[str] = Form(None),
    files: list[UploadFile] = File(...),
    x_app_password: Optional[str] = Header(default=None, alias="X-App-Password"),
):
    require_api_password(x_app_password)
    clean_name = name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Nome da memoria e obrigatorio.")
    if not files:
        raise HTTPException(status_code=400, detail="Envie ao menos 1 arquivo PDF.")

    client = get_client()
    chosen_memory_id = slugify(memory_id or clean_name)

    current_memories = list_app_memories(client)
    existing_ids = {m["memory_id"] for m in current_memories}
    if chosen_memory_id in existing_ids:
        raise HTTPException(
            status_code=409,
            detail=f"Ja existe uma memoria com id '{chosen_memory_id}'. Escolha outro nome.",
        )

    vector_store = client.vector_stores.create(
        name=clean_name,
        metadata={"app": APP_MEMORY_TAG, "memory_id": chosen_memory_id},
    )

    file_ids: list[str] = []
    uploaded_files = 0

    for upload in files:
        content = await upload.read()
        if not content:
            continue

        uploaded = client.files.create(
            file=(upload.filename, content, upload.content_type or "application/pdf"),
            purpose="assistants",
        )
        file_ids.append(uploaded.id)
        uploaded_files += 1

    if not file_ids:
        raise HTTPException(status_code=400, detail="Nenhum arquivo valido foi enviado.")

    batch = client.vector_stores.file_batches.create_and_poll(
        vector_store_id=vector_store.id,
        file_ids=file_ids,
    )

    batch_counts = getattr(batch, "file_counts", None)
    return {
        "memory_id": chosen_memory_id,
        "name": clean_name,
        "vector_store_id": vector_store.id,
        "batch_status": getattr(batch, "status", None),
        "uploaded_files": uploaded_files,
        "file_counts": {
            "completed": getattr(batch_counts, "completed", None),
            "failed": getattr(batch_counts, "failed", None),
            "total": getattr(batch_counts, "total", None),
        },
    }


@app.post("/api/text-query")
def text_query(
    payload: TextQuery,
    x_app_password: Optional[str] = Header(default=None, alias="X-App-Password"),
):
    require_api_password(x_app_password)
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Pergunta vazia.")

    client = get_client()
    memory = resolve_memory(client, payload.memory_id)

    result = run_file_search_question(client, question, memory["vector_store_id"])
    answer = result["answer"]
    sources = result["sources"]
    audio_base64 = response_to_speech_base64(client, answer)

    return {
        "memory_id": memory["memory_id"],
        "memory_name": memory["name"],
        "question": question,
        "answer": answer,
        "sources": sources,
        "audio_base64": audio_base64,
    }


@app.post("/api/voice-query")
async def voice_query(
    audio: UploadFile = File(...),
    memory_id: Optional[str] = Form(None),
    x_app_password: Optional[str] = Header(default=None, alias="X-App-Password"),
):
    require_api_password(x_app_password)
    if not audio.filename:
        raise HTTPException(status_code=400, detail="Arquivo de audio ausente.")

    audio_bytes = await audio.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Arquivo de audio vazio.")

    client = get_client()
    memory = resolve_memory(client, memory_id)

    transcription = client.audio.transcriptions.create(
        model=STT_MODEL,
        file=(audio.filename, audio_bytes, audio.content_type or "audio/webm"),
    )
    question = getattr(transcription, "text", "").strip()

    if not question:
        raise HTTPException(status_code=400, detail="Nao foi possivel transcrever o audio.")

    result = run_file_search_question(client, question, memory["vector_store_id"])
    answer = result["answer"]
    sources = result["sources"]
    audio_base64 = response_to_speech_base64(client, answer)

    return {
        "memory_id": memory["memory_id"],
        "memory_name": memory["name"],
        "question": question,
        "answer": answer,
        "sources": sources,
        "audio_base64": audio_base64,
    }
