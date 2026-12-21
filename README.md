# Cálculo de Pagamento

App mobile (PWA) para calcular pagamento por day rate.

**App ao vivo:** https://matheusai77.github.io/payment-calculator/

## O que faz
- **Perfis salvos:** guarde valor (day rate), moeda, tipo de pagamento (prazo), configuração de travel day e cotação manual com um nome. Selecione um perfil para aplicar tudo de uma vez e preencha apenas datas e work/travel. Perfis e último perfil ativo ficam no `localStorage` do dispositivo; datas e marcações diárias não são salvas.
- Datas de início e fim geram a lista de dias do período.
- Day rate + moeda (£ / $ / € / R$).
- Travel day ligado por padrão; percentual global de 50 / 70 / 100% aplicado a cada dia marcado como travel.
- Marcação work/travel por dia (primeiro e último dia entram como travel por padrão).
- Total geral e um pagamento separado por mês trabalhado: cada mês fecha um invoice no último dia do mês e paga no último dia útil do mês seguinte (feriados bancários do Reino Unido, Inglaterra e País de Gales).
- Botão de conversão para R$: tenta cotação ao vivo (open.er-api.com) e cai em cotação manual quando offline.

## Offline
Progressive Web App: depois da primeira abertura online, o service worker (`sw.js`) mantém o app em cache e ele funciona sem internet. A cotação ao vivo depende de conexão; sem ela, usa-se o valor manual.

## Estrutura
- `index.html` — app completo (HTML/CSS/JS inline, sem dependências).
- `manifest.webmanifest` — instalação como app.
- `sw.js` — cache offline.
- `icon.svg`, `icon-maskable.svg` — ícones.

Cálculo 100% local no dispositivo.
