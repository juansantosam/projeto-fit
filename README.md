# PDF Voice Assistant (OpenAI)

Assistente por voz para conversar com PDFs, agora com suporte a multiplas memorias por tema.

Cada memoria = 1 vector store separado (ex.: `espiritismo`, `vendas`, `juridico`).

## Recursos

- Voz -> transcricao -> busca em PDFs -> resposta em audio
- Resposta com fontes citadas (arquivo + trecho)
- Seletor de memoria (tema) na interface
- Criacao de nova memoria por upload de PDFs na propria tela
- Exclusao de memoria (com protecao da memoria principal)
- Pronto para deploy online com Docker/Render

## Requisitos

- Python 3.10+
- Chave OpenAI em `OPENAI_API_KEY`

## Projeto independente

Esta copia foi organizada para ficar independente de outros repositorios/projetos.

- Pasta: `C:\Users\admin\Documents\pdf_voice_assistant_standalone`
- Git local proprio (sem remote configurado por padrao)
- Arquivo de exemplo de ambiente: `.env.example`
- Scripts de inicio que usam caminhos relativos (sem depender de outra pasta)

## Rodar local

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:OPENAI_API_KEY="sua_chave_aqui"
uvicorn app:app --reload
```

Abra `http://127.0.0.1:8000`.

## Criar memoria por script (lote local)

Exemplo:

```powershell
python .\index_pdfs.py --pdf-dir "C:\CAMINHO\DOS\PDFS" --vector-store-name "Livros Espiritas" --memory-id espiritismo
```

## Criar memoria por upload (na interface)

Na tela:

1. Preencha o nome do tema
2. Selecione os PDFs
3. Clique em `Criar Memoria por Upload`

Depois escolha o tema no seletor e converse normalmente.

## Atalho de 1 clique

- `start_assistant.ps1`
- `start_assistant.bat`
- `start_public_link.ps1`
- `start_public_link.bat`
- Atalho desktop: `Assistente PDFs por Voz.lnk`

Um clique sobe o servidor e abre o navegador.

Observacao: `start_assistant.ps1` agora cria `.venv` e instala dependencias na primeira execucao, se necessario.

## Deixar online (Render)

Arquivos de deploy incluidos:

- `Dockerfile`
- `render.yaml`

Passos:

1. Suba esta pasta para um repositorio GitHub.
2. No Render, crie um `Web Service` a partir do repo.
3. Use Docker (`render.yaml` ja ajuda no setup).
4. Configure a env var `OPENAI_API_KEY`.
5. Recomendada: configure `APP_ACCESS_PASSWORD` para proteger acesso publico.
6. Deploy.

Depois o app fica online em uma URL publica do Render.

Guia detalhado:

- `DEPLOY_RENDER_PTBR.md`

## Variaveis opcionais

- `DEFAULT_MEMORY_ID` (forcar memoria padrao)
- `APP_ACCESS_PASSWORD` (senha de acesso exigida nas APIs do app)
- `OPENAI_TEXT_MODEL` (padrao: `gpt-4.1-mini`)
- `OPENAI_STT_MODEL` (padrao: `gpt-4o-mini-transcribe`)
- `OPENAI_TTS_MODEL` (padrao: `gpt-4o-mini-tts`)
- `OPENAI_TTS_VOICE` (padrao: `alloy`)
