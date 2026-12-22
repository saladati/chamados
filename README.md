
# Dashboard de Chamados de TI

Dashboard para acompanhamento dos indicadores operacionais das equipes de TI.

## Funcionalidades

- Visualização de chamados abertos.
- Visualização de chamados resolvidos.
- Total de chamados por equipe.
- Gráfico comparativo entre equipes.
- Ranking de chamados resolvidos.
- Cadastro de novas equipes.
- Edição dos nomes das equipes.
- Exclusão de equipes com confirmação.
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

## Como editar o nome de uma equipe

1. Acesse o dashboard.
2. Vá até Atualização dos indicadores.
3. Localize a seção Editar nomes das equipes.
4. Altere o nome no campo correspondente.
5. Clique em Salvar nome.

Os indicadores de chamados abertos e resolvidos serão preservados.

## Como excluir uma equipe

1. Acesse a seção Editar nomes das equipes.
2. Localize a equipe que deseja remover.
3. Clique em Excluir.
4. Confirme a operação.

A equipe será removida dos indicadores, gráfico, ranking e tabela. A última equipe cadastrada não poderá ser excluída.

## Backup dos dados

Use Exportar backup para salvar uma cópia dos dados em JSON.

Para recuperar os dados, utilize Importar backup e selecione o arquivo JSON anteriormente exportado.

## Armazenamento

Os indicadores são armazenados no localStorage do navegador.

Os dados ficam salvos no dispositivo e navegador utilizados para alimentar o painel.

Para compartilhar os mesmos dados entre computadores diferentes, será necessária uma integração com banco de dados ou serviço externo.

## Tecnologias

- HTML5
- CSS3
- JavaScript
- Chart.js
- GitHub Pages
