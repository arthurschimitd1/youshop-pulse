# YouShop Pulse

Protótipo independente de inteligência comercial para o Desafio de Inovação do Programa de Estágio YouShop 2027. Não é produto oficial da YouShop.

O Pulse estima o risco de saída de produtores nos próximos 30 dias e mostra os indicadores associados à previsão. A equipe comercial pode comparar períodos, revisar uma sugestão de ação e registrar acompanhamento. Toda a base é sintética.

## Demonstração pública

**[Abrir a demonstração](https://arthurschimitd1.github.io/youshop-pulse/)** · **[Código-fonte](https://github.com/arthurschimitd1/youshop-pulse)**

![Visão geral do Pulse com dados sintéticos](docs/imagens/visao-geral.jpeg)

A demonstração abre diretamente, sem cadastro ou login. A versão para GitHub Pages carrega uma base sintética e os coeficientes do modelo treinado em Node.js. O navegador recalcula previsões e explicações com as mesmas funções JavaScript do backend.

O GitHub Pages hospeda a interface estática; ele não executa o Express ou o PostgreSQL. As ações registradas na demonstração ficam apenas no navegador do visitante e não são enviadas à YouShop. Não insira dados pessoais.

A base pública está em `frontend/public/demo/snapshot.json`. Ela não contém dados internos da YouShop, credenciais, informações pessoais ou desfechos futuros individuais. Os dados de treinamento e avaliação são simulados. O histórico de referência termina em 01/10/2026.

## O que testar

1. **Visão geral:** confira a carteira prioritária e a evolução das probabilidades.
2. **Produtores:** busque um nome ou filtre por risco e segmento.
3. **Diagnóstico:** abra **Raiz Design 0337** e compare vendas, acessos e criadores ativos entre os períodos. O caso continua vendendo, mas outros sinais elevam a previsão.
4. **Acompanhamento:** use **Revisar ação**, edite a sugestão e registre responsável e observações. Depois, atualize a situação em **Intervenções**.
5. **Simulações:** altere um atributo e recalcule o cenário. O resultado demonstra como o modelo responde à hipótese, sem alterar o histórico.
6. **Laboratório:** confira a separação temporal, as métricas, a calibração e as limitações.

![Diagnóstico com comparação entre períodos](docs/imagens/diagnostico.jpeg)

## Como interpretar um alerta

No exemplo sintético Raiz Design 0337, as vendas em 30 dias caem de **R$ 35.912 para R$ 12.223**, os acessos passam de **28 para 9** e os criadores ativos de **6 para 1**. A regressão logística estima **97,5%** de probabilidade de saída no horizonte definido pelo protótipo.

O diagnóstico apresenta os valores observados e as contribuições que elevam ou reduzem a previsão. A sugestão comercial orienta o que investigar. Esses sinais não comprovam o motivo pessoal da saída, e a probabilidade sintética não deve orientar decisões sobre clientes reais.

## Arquitetura

| Parte | Responsabilidade |
| --- | --- |
| `frontend/` | Interface React, navegação, tabelas, gráficos e registro de ações na demonstração. |
| `server/src/services/` | Geração dos eventos sintéticos e preparação do ambiente local. |
| `server/src/ml/` | Atributos, regressão logística, Random Forest, avaliação e explicações. |
| `server/src/database/` | Conexão e migrações para a integração opcional com PostgreSQL. |
| `server/scripts/export-demo.js` | Exportação dos dados elegíveis e do modelo selecionado para a versão pública. |
| `.github/workflows/pages.yml` | Compilação e publicação da demonstração no GitHub Pages. |

O treinamento ocorre em Node.js. A versão pública utiliza as mesmas funções de previsão e explicação, com os parâmetros já treinados. Nenhuma chave de API ou serviço pago é necessária para explorar a demonstração.

## Executar a demonstração

Requer Node.js 22 ou superior. Execute em uma pasta local com espaço disponível.

```sh
git clone https://github.com/arthurschimitd1/youshop-pulse.git
cd youshop-pulse
```

```sh
npm ci --prefix frontend
VITE_DEMO_MODE=static npm run build --prefix frontend
npm run preview --prefix frontend -- --host 127.0.0.1
```

## Executar a API local

```sh
npm ci --prefix server
npm start --prefix server
```

Em outro terminal:

```sh
npm ci --prefix frontend
npm run dev --prefix frontend
```

A interface local usa `http://localhost:3001/api`. Configure `VITE_API_URL` para outro endereço.

## Como os dados e os modelos são construídos

- O gerador JavaScript acompanha aproximadamente 3.000 produtores por 18 meses, com variação entre perfis e eventos diários de vendas, acessos, criadores e atendimento.
- Episódios comerciais podem evoluir para recuperação ou afastamento. O rótulo deriva dos eventos futuros observados, não de uma fórmula fixa de pontuação.
- A hipótese de churn é encerramento da conta ou início de 30 dias consecutivos sem vendas e sem atividade relevante. Essa definição exige validação com a equipe comercial.
- As features usam somente dados disponíveis na data de referência. Há acompanhamento adicional de 60 dias e separação cronológica entre treino, validação e teste.
- O treinamento compara regressão logística L2, Random Forest, prevalência histórica e uma regra comercial. A seleção utiliza a validação, sem escolher pelo teste final.
- A regressão logística foi selecionada nesta execução. As explicações usam coeficiente vezes atributo padronizado, em log-odds. Esses valores não são pontos percentuais nem efeitos causais.
- As métricas de teste são calculadas a partir das previsões. Não representam redução de churn ou impacto empresarial comprovado.

## Avaliação do modelo nesta execução

| Modelo ou referência | Average Precision no teste |
| --- | ---: |
| Regressão logística | 0,623 |
| Random Forest | 0,581 |
| Regra comercial simples | 0,251 |
| Prevalência de saída | 0,040 |

Average Precision resume a qualidade da ordenação dos casos positivos e considera os empates de probabilidade. Maior é melhor. A escolha do modelo usa a validação; a tabela acima mostra o teste final separado.

| Etapa | Período de referência | Observações |
| --- | --- | ---: |
| Treinamento | 08/07/2025 a 03/02/2026 | 6.600 |
| Validação | 04/05/2026 a 03/06/2026 | 3.665 |
| Teste | 01/09/2026 a 01/10/2026 | 3.145 |

Há intervalo de 60 dias entre etapas para confirmar os desfechos. O mesmo produtor pode aparecer em mais de uma partição: a avaliação mede o futuro de produtores já observados, e não a generalização para novos produtores. A elegibilidade utiliza confirmação retrospectiva do evento e precisa ser redesenhada para um piloto prospectivo. Nenhum resultado desta tabela comprova desempenho com dados reais ou redução de abandono.

## Atualizar a base pública

```sh
npm ci --prefix server
node server/scripts/export-demo.js
```

O script só exporta uma demonstração logística quando esse modelo foi efetivamente selecionado na validação. O frontend reaproveita o cálculo e a explicação do servidor. Alterações no gerador exigem nova avaliação e revisão das métricas.

## Publicar no GitHub Pages

O workflow `.github/workflows/pages.yml` compila a interface e publica o artefato. Em **Settings > Pages**, selecione **GitHub Actions** como origem. O projeto usa URLs com hash para que rotas como diagnóstico e laboratório funcionem no Pages.

Somente a interface compilada e a base sintética vão para o site. A API Express, as migrações e os scripts de treinamento permanecem disponíveis no código-fonte.

## PostgreSQL

O schema está em `server/src/database/migrations/001_initial.sql`. Configure `DATABASE_URL` em `server/.env`, conforme `server/.env.example`, e rode `npm run db:migrate` e `npm run db:seed` dentro de `server`.

O banco não é necessário para a demonstração estática. Na API local, a ausência de DATABASE_URL deixa as intervenções em memória.

## Verificação

```sh
npm test --prefix server
npm test --prefix frontend
```

Os testes cobrem métricas, modelo, dados sintéticos, validação da API, coerência dos cenários e o contrato da demonstração publicada.

## Limites e cuidados

O projeto ainda não teve acesso aos dados internos da YouShop. Não confirma as fontes disponíveis nem mede retenção real. Antes de operação: validar o problema com a equipe comercial, avaliar a qualidade dos dados, medir calibração e erros por segmento, implementar controle de acesso, persistência e auditoria, e realizar um piloto prospectivo controlado.

O modelo não deve bloquear produtores nem executar contatos automaticamente. Uma recomendação exige revisão humana. O simulador mostra sensibilidade do modelo, sem provar que uma ação causaria a mesma mudança no risco.

## Referências do diagnóstico

- Documento oficial do Desafio de Inovação YouShop 2027, especialmente Comercial (página 9), entrega (página 12) e avaliação (página 13).
- [HubSpot: health scores](https://knowledge.hubspot.com/help-desk/customize-a-health-score-in-the-customer-success-workspace).
- [Microsoft: previsão de churn transacional](https://learn.microsoft.com/en-us/dynamics365/customer-insights/data/predict-transactional-churn).

Essas referências mostram que pontuação de saúde e previsão de churn já existem. A hipótese de diferenciação do Pulse é o recorte da relação entre produtores e criadores, ligado à investigação comercial e à avaliação de resultados.
