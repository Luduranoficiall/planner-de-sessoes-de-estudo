# Arquitetura: Planner de Sessões de Estudo

## Decisão principal

Eu construí o produto com HTML, CSS e JavaScript puros, sem framework, sem fonte externa e sem chamada de rede. Eu separo o cálculo da tela para testar a regra no Node e rodar a mesma regra no navegador.

## Camadas

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Estrutura semântica, formulários, preço nos três idiomas, limites do produto e política de segurança de conteúdo em meta |
| `assets/styles.css` | Visual responsivo, foco visível, tabela com rolagem própria e folha de impressão |
| `assets/core.js` | Regras puras, sem DOM e sem armazenamento: datas em UTC, semana, validações, progresso, sequência, revisões, resumo, CSV e escape |
| `assets/app.js` | Estado, armazenamento local, eventos e desenho da tela com texto escapado |
| `tests/test.js` | Testes do núcleo com o módulo de assert do Node |

## Modelo de dados

Eu guardo um objeto só na chave `luduran-planner-sessoes-estudo-v1`:

```json
{
  "subjects": [{ "id": "texto", "name": "Matemática", "weeklyGoal": 300 }],
  "sessions": [{
    "id": "texto", "date": "2026-12-10", "subjectId": "texto", "topic": "Funções",
    "status": "realizada", "planned": 60, "actual": 75, "technique": "Questões",
    "focus": 4, "nextReview": "2026-12-17", "reviewDone": false
  }],
  "intervals": [1, 7, 15, 30]
}
```

Eu uso datas no formato ano, mês e dia e faço a conta em UTC, para o fuso do aparelho não empurrar a revisão para o dia anterior. A semana vai de segunda a domingo.

## Regras que eu aplico

1. Matéria precisa de nome e meta semanal de pelo menos 1 minuto. Eu recuso nome repetido na tela.
2. Sessão realizada precisa de minutos reais. Sessão planejada zera minutos reais e foco, para o plano não virar estudo feito.
3. Foco autoavaliado aceita só número inteiro de 1 a 5, ou campo vazio.
4. Intervalos de revisão aceitam de 1 a 365 dias, sem repetição, no máximo oito valores. A sugestão é a data da sessão somada a cada intervalo.
5. Progresso semanal soma só minutos reais de sessões realizadas dentro da semana e trava a barra em 100 por cento, sem esconder os minutos feitos.
6. Sequência conta dias seguidos com sessão realizada. Se hoje ainda não tem registro, eu conto a partir de ontem, para não zerar a sequência no começo do dia.
7. Revisão vencida é revisão marcada, não feita, com data anterior a hoje.

## Segurança e honestidade

Eu escapo todo texto digitado antes de desenhar a tela, eu bloqueio script e estilo de fora com a política de segurança de conteúdo e eu neutralizo célula de CSV que começa como fórmula. Eu não afirmo criptografia, conta, cópia em nuvem ou servidor, porque nada disso existe neste produto. O armazenamento local é do navegador e some se a pessoa limpar os dados.

## Acessibilidade e tela pequena

Eu uso rótulo em cada campo, link para pular ao conteúdo, foco visível, área de aviso para erro, barra de progresso com valor anunciado e tabela dentro de caixa com rolagem horizontal própria. Assim a página não sobrepõe texto no celular.

## Limites conhecidos

Eu não sincronizo aparelhos, eu não mando lembrete, eu não importo edital e eu não calculo desempenho em questões. Se um cliente pedir isso, eu trato como escopo novo, com preço próprio, sem fingir que já existe aqui.
