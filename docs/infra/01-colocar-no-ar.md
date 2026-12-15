# Colocar no ar

A VPS, o Caddy e o Docker Compose **já existem** (são os do sispersonal, em `/opt/sispersonal`). O Finanças entra como mais um site e mais um container. Faça uma vez, nesta ordem.

## 1. Firebase (console.firebase.google.com)

> **Feito em 2026-12-15:** projeto `sisfinancas-4439`, app web registrado e Firestore em `southamerica-east1` com as regras publicadas. A região do Firestore **não muda depois**: crie o banco já em `southamerica-east1` (a CLI cria em `nam5` se o banco não existir).

1. Criar o projeto (ex.: `sisfinancas`) — Firestore em `southamerica-east1`, modo produção.
2. **Authentication** → ativar o provedor **Google**. Em *Configurações → Domínios autorizados*, incluir `financas.sispersonal.training`.
   **Login com redirecionamento no próprio domínio:** o app usa `authDomain = financas.sispersonal.training`. No Google Cloud Console (APIs e serviços → Credenciais → *Web client (auto created by Google Service)*), cadastre:
   - *Origens JavaScript autorizadas:* `https://financas.sispersonal.training`
   - *URIs de redirecionamento autorizados:* `https://financas.sispersonal.training/__/auth/handler` (o **caminho inteiro**; só o domínio dá `Erro 400: redirect_uri_mismatch`).
   Não é preciso criar usuários no console: o usuário Google aparece em *Authentication → Usuários* no primeiro login. O provedor *E-mail/senha* pode ficar desativado.
3. **Configurações do projeto → Seus apps → Web**: registrar o app e copiar `apiKey`, `projectId` e `appId`.
4. **Contas de serviço → Gerar nova chave privada**: baixa um JSON. É a chave que a API usa para gravar; **não vai para o git**.
5. Em `.firebaserc`, trocar `SEU-PROJETO-FIREBASE` pelo id do projeto; publicar as regras: `firebase deploy --only firestore:rules`.
6. No Google Cloud Console (APIs e serviços → Credenciais), a chave de API do app web pode ser restrita ao domínio `financas.sispersonal.training`.

## 2. DNS

Registro `A` de `financas.sispersonal.training` apontando para o IP da VPS (o mesmo do `sispersonal.training`). O Caddy emite o certificado sozinho.

## 3. VPS

```bash
ssh sispersonal
mkdir -p /opt/sispersonal/financas/{site,api}
```

1. **`.env`**: copie `infra/env.exemplo` para `/opt/sispersonal/financas/.env` e preencha. `MCP_TOKEN`: `openssl rand -hex 32`. `MCP_UID`: uid do desenvolvedor (Firebase → Authentication → Usuários, depois do primeiro login no app). `chmod 600`.
2. **Chave da conta de serviço**: envie o JSON para `/opt/sispersonal/financas/firebase-admin.json` (`chmod 644`: o container roda como usuário `node`; o diretório continua restrito).
3. **Caddyfile**: acrescente o bloco de `infra/Caddyfile.trecho` ao `/opt/sispersonal/Caddyfile` (trocando `SEU-PROJETO` pelo id do Firebase). ⚠️ Esse arquivo é publicado pelo `scripts/deploy.sh` do **sispersonal**: acrescente o mesmo bloco lá também, senão o próximo deploy dele apaga o do Finanças.
4. **compose**: aplique `infra/compose.trecho.yml` ao `/opt/sispersonal/compose.yml` (mesmo cuidado: o arquivo é mantido no repo do sispersonal).
5. Do computador: `scripts/deploy.sh` (envia a API, sobe o container) e depois `ssh sispersonal 'cd /opt/sispersonal && docker compose up -d && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile'`.
6. Teste: `curl https://financas.sispersonal.training/api/saude` → `{"ok":true}`.

## 4. CI do app (GitHub)

No repositório `bernardozell/sisfinancas`, *Settings → Secrets and variables → Actions*:

| Tipo | Nome | Valor |
|---|---|---|
| Variável | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | do passo 1.3 |
| Variável | `VPS_HOST`, `VPS_KNOWN_HOSTS` | os mesmos do sispersonal |
| Segredo | `DEPLOY_SSH_KEY` | chave **nova** só deste repo |

**Atenção:** só `DEPLOY_SSH_KEY` vai em *Secrets*. As cinco outras vão em *Variables* (o workflow lê `vars.*`); em *Secrets* elas chegam vazias (o erro é `host ''` ou `chave inválida`). `DEPLOY_SSH_KEY` aceita a chave em texto (PEM) ou **em base64 numa linha** (`base64 -w0 chave`), que não se corrompe ao colar.

Chave nova: `ssh-keygen -t ed25519 -f deploy-financas -N ''`; na VPS, no `~/.ssh/authorized_keys` do usuário `zell`, acrescente a pública com o comando forçado deste projeto (assim a chave só publica o site do Finanças):

```
command="/opt/sispersonal/financas/receber-site.sh",no-port-forwarding,no-pty,no-agent-forwarding ssh-ed25519 AAAA... deploy-financas
```

O `receber-site.sh` é enviado pelo `scripts/deploy.sh`. Depois, cada push na `main` que mude `app/` publica em cerca de 30 s.

## 5. Conectar o Claude (MCP)

```bash
claude mcp add --transport http sisfinancas https://financas.sispersonal.training/mcp \
  --header "Authorization: Bearer <MCP_TOKEN>"
```

Uso: *"importe este extrato para o perfil eu"* (cole ou anexe o OFX/CSV) → *"liste o que ficou sem classificar"* → *"classifique tudo que for iFood e lembre a regra"*. Quem tem o `MCP_TOKEN` lê e grava os dados: trate como senha e gere outro (e atualize o `.env`) se vazar.
