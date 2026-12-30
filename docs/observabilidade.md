# Laboratório de observabilidade — Portfolio Curricular

Este documento é o runbook do laboratório. A ideia é operar este sistema como um engenheiro de plantão faria numa fábrica como a Printi: primeiro o sinal, depois a causa, depois a correção.

Conta de referência: GitHub ligado a `rubensffjunior@gmail.com`.

- Sentry: `personalorganization-yq`
- Grafana Cloud: stack `tealsorbet2979.grafana.net`, usuário `rubensjunior95`
- Datadog: `app.datadoghq.com`, identidade Rubens Junior

O passo a passo ilustrado está no canvas do laboratório, ao lado do chat.

## 1. O que está quebrando de verdade

O site na Vercel **não chama a API**. O conteúdo vai embutido no build. Por isso o portfólio abre mesmo com a Render dormindo.

A API em `https://portfolio-curricular-api.onrender.com` responde:

| Rota | Resultado observado |
|---|---|
| `GET /api/health` | 200 depois do cold start |
| `GET /api/portfolio/locales` | 200 |
| `GET /api/portfolio/pt-BR` | 200 |
| `GET /api/portfolio/xx-INVALID` | 404, comportamento esperado |
| `GET /actuator/health` | 404 enquanto o código instrumentado não estiver na main |

O erro operacional não é um bug de código na API. São três falhas de plataforma:

1. **Render Free dorme após 15 minutos sem tráfego.**
2. **O keep-alive do GitHub Actions não roda a cada 5 minutos.** O cron está escrito `*/5`, mas as execuções reais ficam horas apartadas.
3. **Os e-mails de falha antigos eram HTTP 429.** O workflow atual já espera o 429, mas isso não resolve o sono da instância nem o atraso do cron.

## 2. Arquitetura do laboratório

Pense em quatro sinais, nesta ordem:

1. **Disponibilidade** — o serviço responde?
2. **Erros** — o que quebrou, em qual release, em qual request?
3. **Latência** — o p95 subiu no cold start ou numa rota específica?
4. **Saturação** — memória, CPU, fila, quota da Render.

| Ferramenta | Papel neste laboratório | Papel numa fábrica como a Printi |
|---|---|---|
| Sentry | Erros, traces, replay, uptime | Issue tracking, release health, plantão |
| Grafana Cloud | Synthetics, métricas Prometheus, dashboards, SLO | Fonte única de verdade operacional |
| Datadog | Synthetics e, depois, APM | Padronização enterprise, on-call |
| Actuator + Prometheus | `/actuator/prometheus` e health probes | Scrape interno, nunca público sem controle |
| OpenTelemetry | Contrato neutro de traces e métricas | Evita lock-in entre Grafana e Datadog |
| GitHub Actions | Sinal de CI, não de disponibilidade | Pipeline, não monitoramento |

Na Printi, Datadog Agent ou Grafana Alloy rodariam ao lado do serviço. Na Render Free isso não cabe: 512 MB, sleep e sem sidecar. Por isso o laboratório usa SDK dentro do processo e monitores externos.

## 3. O que já foi instrumentado no código

Backend:

- Spring Boot Actuator: `/actuator/health`, `/actuator/info`, `/actuator/metrics`, `/actuator/prometheus`
- probes `liveness` e `readiness`
- filtro `X-Request-Id` + log de método, rota, status e duração
- Sentry Spring Boot (`sentry-spring-boot-starter-jakarta` 8.69.1), DSN via `SENTRY_DSN`

Frontend:

- `@sentry/angular` com tracing e Session Replay mascarado
- DSN público do projeto `portfolio-web`

O DSN do Sentry é chave de cliente, não senha. Mesmo assim, o DSN da API fica só em variável de ambiente na Render.

Esse código ainda está no working tree. Produção só passa a expor Actuator depois do deploy na `main`.

## 4. Monitores externos já ativos

Todos batem a cada 5 minutos. Timeout da API: 60 segundos, para absorver cold start.

| Ferramenta | Nome | Alvo | Resultado inicial |
|---|---|---|---|
| Sentry | API health Render | `/api/health` | ok — [monitor 11435333](https://personalorganization-yq.sentry.io/monitors/11435333/) |
| Sentry | Portfolio web Vercel | `/pt` | ok — [monitor 11435334](https://personalorganization-yq.sentry.io/monitors/11435334/) |
| Grafana | portfolio-api-health | `/api/health` | HTTP 200 em 79 ms — [check 9525](https://tealsorbet2979.grafana.net/a/grafana-synthetic-monitoring-app/checks/9525) |
| Grafana | portfolio-web | `/pt` | uptime 100% — [check 9526](https://tealsorbet2979.grafana.net/a/grafana-synthetic-monitoring-app/checks/9526) |
| Datadog | portfolio-api-health | `/api/health` | Passed em 250 ms, São Paulo — [dv6-3be-y9p](https://app.datadoghq.com/synthetics/details/dv6-3be-y9p) |
| Datadog | portfolio-web | `/pt` | Passed em 63 ms, São Paulo — [dij-6p5-3me](https://app.datadoghq.com/synthetics/details/dij-6p5-3me) |

Três fornecedores no mesmo alvo ensinam correlação: se só um falhar, suspeite do probe. Se os três falharem juntos, a API ou a rede estão fora.

## 5. Passo a passo — Sentry

1. Entrar em https://sentry.io com GitHub da conta `rubensffjunior@gmail.com`.
2. Organização: `personalorganization-yq`.
3. Projetos: `portfolio-api` e `portfolio-web`.
4. Em **Monitors → Uptime**, confirmar os dois checks de 5 minutos.
5. Na Render, abrir o serviço `portfolio-curricular-api` → **Environment** e criar:
   - `SENTRY_DSN` = DSN do projeto `portfolio-api`
   - `SENTRY_ENVIRONMENT` = `production`
   - `SENTRY_TRACES_SAMPLE_RATE` = `0.2`
6. Fazer deploy do backend.
7. Gerar um erro controlado só em ambiente local, nunca com botão no site público.
8. Ligar o GitHub em **Settings → Integrations → GitHub** para correlacionar release e commit.

O valor do DSN da API está no Sentry em **Project Settings → Client Keys (DSN)** do `portfolio-api`. Não coloque esse DSN no frontend.

## 6. Passo a passo — Grafana Cloud

Já feito neste laboratório:

1. Login com GitHub em https://tealsorbet2979.grafana.net
2. Onboarding: projeto pessoal, monitoramento de site/API
3. Synthetic Monitoring inicializado
4. Check HTTP `portfolio-api-health` com timeout de 60 s e frequência de 5 min
5. Check HTTP `portfolio-web` com frequência de 5 min

Já feito depois do login:

6. Contact point `portfolio-lab-email` para `rubensffjunior@gmail.com`
7. Política padrão de notificação apontando para esse contact point
8. Dashboard [Portfolio Lab](https://tealsorbet2979.grafana.net/d/portfolio-lab/portfolio-lab) com uptime e latência dos checks. Os painéis de taxa HTTP, p95, 5xx e heap da JVM passam a ter dado depois do deploy e do scrape de `/actuator/prometheus`

Ainda falta, depois do deploy:

1. Em **Connections**, apontar scrape ou Grafana Alloy para `/actuator/prometheus`
2. Criar alertas: API indisponível por 10 minutos; p95 acima de 2 s por 15 minutos, lendo cold start à parte
3. Definir SLO de 99% de sucesso em `/api/health` numa janela de 30 dias

OTLP entra quando formos exportar traces:

- `OTEL_EXPORTER_OTLP_ENDPOINT`
- `OTEL_EXPORTER_OTLP_HEADERS=Authorization=Basic ...`

## 7. Passo a passo — Datadog

Já feito neste laboratório:

1. Login em https://app.datadoghq.com
2. HTTP test `portfolio-api-health`: status 200, timeout 60 s, São Paulo, 5 min
3. HTTP test `portfolio-web`: status 200, São Paulo, 5 min

Ainda falta:

1. Criar dashboard `portfolio-lab` com RED: Rate, Errors, Duration
2. Criar monitor: synthetic falhou 2 vezes seguidas
3. Ligar GitHub em **Integrations → GitHub** para deploy tracking
4. APM e Agent só entram quando o serviço sair do plano Free ou for para um host com sidecar

## 8. Outros recursos viáveis

- **Render logs**: Dashboard → serviço → Logs. Hoje é o único histórico da API.
- **Vercel Analytics / Speed Insights**: experiência real do site, separado da API.
- **Better Stack** ou **UptimeRobot**: segundo monitor externo, útil se um fornecedor cair.
- **OpenTelemetry Collector**: próximo passo do laboratório, um único exporter para Grafana e Datadog.
- **k6** ou **Grafana Cloud k6**: teste de carga do cold start e do p95.

## 9. Como um plantão investiga

1. Os três fornecedores falharam no mesmo alvo?
   - Se só a API falhou: Render dormindo, 429, deploy quebrado ou quota de 750 h.
   - Se só o site falhou: Vercel, DNS ou build.
   - Se só um fornecedor falhou: probe ou cota daquela ferramenta.
2. Abrir o issue no Sentry. Ver release, request, `X-Request-Id`.
3. Cruzar o mesmo `requestId` no log da Render.
4. Olhar duração nos synthetics. Cold start da Render passa de 30 s; isso não é lentidão de código.
5. Só então mudar código.

## 10. O que ainda falta depois do deploy

1. Confirmar `/actuator/health` e `/actuator/prometheus` em produção.
2. Ligar o scrape Prometheus no Grafana Cloud.
3. Confirmar no Sentry que a API passou a enviar evento com o DSN já colado na Render.

O DSN da API já foi informado na Render. O contact point e o dashboard já estão no Grafana.
