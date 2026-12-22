
# Dashboard de Chamados de TI

Dashboard para acompanhamento dos indicadores operacionais de equipes de TI.

## Funcionalidades

- Visualização de chamados abertos.
- Visualização de chamados resolvidos.
- Total de chamados por equipe.
- Gráfico comparativo entre equipes.
- Ranking de chamados resolvidos.
- Cadastro de novas equipes.
- Atualização manual dos indicadores.
- Exportação de backup em JSON.
- Importação de backup em JSON.
- Armazenamento local no navegador.

## Estrutura

```text
chamados/
├── index.html
├── style.css
├── app.js
└── README.md
```

## Publicação no GitHub Pages

1. Acesse Settings no repositório.
2. Entre em Pages.
3. Em Build and deployment, selecione Deploy from a branch.
4. Escolha a branch main.
5. Selecione a pasta / (root).
6. Clique em Save.

O GitHub Pages publicará o dashboard.

## Armazenamento

Os indicadores são armazenados no localStorage do navegador.

Isso significa que os dados ficam salvos no dispositivo e navegador utilizados para alimentar o painel.

Para compartilhar os mesmos dados entre computadores diferentes, será necessária uma integração com banco de dados ou serviço externo.

## Tecnologias

- HTML5
- CSS3
- JavaScript
- Chart.js
- GitHub Pages
