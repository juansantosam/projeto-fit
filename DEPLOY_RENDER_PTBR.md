# Deploy No Render (Passo a Passo)

## 1) Subir projeto para GitHub

1. Crie um repositorio novo no GitHub (publico ou privado).
2. Envie a pasta `pdf_voice_assistant` para esse repositorio.

## 2) Criar servico no Render

1. Entre em https://render.com e faca login.
2. Clique em `New` -> `Web Service`.
3. Conecte sua conta GitHub e selecione o repositorio.
4. Render vai detectar o `render.yaml`.
5. Confirme criacao do servico `pdf-voice-assistant`.

## 3) Configurar variaveis de ambiente

No painel do servico, em `Environment`:

1. Adicione `OPENAI_API_KEY` com sua chave atual.
2. Recomendada: adicione `APP_ACCESS_PASSWORD` para proteger uso publico.
3. Opcional: `DEFAULT_MEMORY_ID` para forcar tema padrao.
4. Clique em `Save Changes`.

## 4) Fazer o primeiro deploy

1. Clique em `Manual Deploy` -> `Deploy latest commit`.
2. Aguarde o status `Live`.
3. Abra a URL publica do Render.

## 5) Teste rapido em producao

1. Acesse `https://SUA-URL.onrender.com/api/health` e confirme `ok: true`.
2. Acesse `https://SUA-URL.onrender.com/api/config` e confirme `ok: true`.
3. Abra a home e teste:
   - Pergunta por texto
   - Pergunta por voz
   - Criacao de nova memoria por upload

## 6) Manter online sem surpresa

1. Configure limite de gasto na OpenAI.
2. Monitore logs no Render (`Logs` tab).
3. Sempre que alterar codigo, faca push no GitHub para novo deploy.
