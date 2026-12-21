# Cálculo de Pagamento

App mobile (PWA) para calcular pagamento por day rate.

**App ao vivo:** https://matheusai77.github.io/payment-calculator/

## O que faz
- **Perfis salvos:** guarde valor (day rate), moeda, tipo de pagamento (prazo), configuração de travel day e cotação manual com um nome. Selecione um perfil para aplicar tudo de uma vez e preencha apenas datas e work/travel. Perfis e último perfil ativo ficam no `localStorage` do dispositivo. O perfil também guarda o bloco "To:" e o logo do cliente.
- Datas de início e fim geram a lista de dias do período.
- Day rate + moeda (£ / $ / € / R$).
- Travel day ligado por padrão; percentual global de 50 / 70 / 100% aplicado a cada dia marcado como travel.
- Marcação work/travel por dia (primeiro e último dia entram como travel por padrão).
- Total geral e um pagamento separado por mês trabalhado: cada mês fecha um invoice no último dia do mês e paga no último dia útil do mês seguinte (feriados bancários do Reino Unido, Inglaterra e País de Gales).
- Botão de conversão para R$: tenta cotação ao vivo (open.er-api.com) e cai em cotação manual quando offline.
- **Trabalho atual salvo:** datas, work/travel por dia, project code, vessel, location, despesas e números de invoice continuam lá ao reabrir o app. "Novo trabalho" limpa.
- **Despesas:** digitadas na moeda original; o app converte para a moeda do invoice pela cotação do momento (open.er-api.com), com fallback para a última cotação salva ou taxa manual, e guarda o valor convertido. Entram no pagamento do mês da despesa.
- **Documentos em PDF por mês** (botão "Documentos" em cada pagamento): Invoice, Timesheet mensal e Refund of Expenses (quando há despesas), gerados no próprio aparelho com jsPDF. Botão de compartilhar quando o navegador suporta.

## Privacidade e backup
Este repositório é público e não contém dados pessoais. Nome, endereço, dados bancários, assinatura e logo do cliente são preenchidos em "Dados dos documentos" (ou importados de um arquivo `.json`) e ficam só no `localStorage` do aparelho. Use "Exportar backup" para guardar uma cópia fora do celular: limpar os dados do navegador apaga tudo. Nunca coloque o arquivo de backup no repositório.

## Offline
Progressive Web App: depois da primeira abertura online, o service worker (`sw.js`) mantém o app em cache e ele funciona sem internet. A cotação ao vivo depende de conexão; sem ela, usa-se o valor manual.

## Estrutura
- `index.html` — app (HTML/CSS/JS inline).
- `docs.js` — layouts dos PDFs (invoice, timesheet, refund).
- `vendor/jspdf.umd.min.js` — jsPDF 4.2.1 (MIT, licença em `vendor/jspdf.LICENSE`), servido localmente para funcionar offline.
- `manifest.webmanifest` — instalação como app.
- `sw.js` — cache offline.
- `icon.svg`, `icon-maskable.svg` — ícones.

Cálculo 100% local no dispositivo.
