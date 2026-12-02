# sunnyday ☀

Mod do Claude (app desktop e mobile) que abre cada conversa com um fundo de **dia ensolarado**.

- **Tempo atrelado ao limite de 5 horas** (janela `five_hour`), com o sol no lado direito do céu
  (fora da área da conversa) descendo aos poucos:
  - até 15%: dia de sol · 15–30%: nuvens chegando
  - 30–45%: chuvisco · 45–60%: chuva fina · 60–75%: chuva · 75–85%: chuva forte com vento
  - 85–100%: tempestade com relâmpagos
  A paisagem escurece a partir de 30%. Quando a janela reinicia, volta o sol.
- **Luz que segue o sol**: faces de prédios e copas mais claras do lado do sol, sombras projetadas
  no chão que se alongam conforme ele desce.
- **Faixa de leitura**: um véu claro e sutil no centro, atrás da conversa.
- **Paisagem pelo assunto** (palavras-chave, sem gastar limite; o primeiro prompt com assunto claro escolhe a cena, que fica até o fim da conversa): trabalho → cidade com
  prédios ou janela de escritório; lazer → praia ou campo. Ao abrir, começa no campo.
- **`/paisagem praia|campo|cidade|escritorio`** fixa a cena; **`/paisagem auto`** volta ao automático.
- Barra de status: `☀ 42% de 5h · praia`.

No terminal não há fundo; só a linha de status aparece.

## Instalação

No prompt de uma sessão do Claude Code no terminal:

```
/plugin install sunnyday --marketplace fabiotsouza72/sunnyday
```

Responda `y` para adicionar o marketplace e escolha o escopo (usuário, para valer em todas as conversas).

Pelo shell:

```
claude plugin install sunnyday --marketplace fabiotsouza72/sunnyday
```

No app desktop, onde `/plugin` não roda: clique em + ao lado da caixa de mensagem, depois Plugins,
Add marketplace com `fabiotsouza72/sunnyday`, e então Add plugin.

## Créditos

Ideias de melhoria inspiradas em [claude-backdrops](https://github.com/AkkiCode06/claude-backdrops) (MIT)
e [snowfall-theme](https://github.com/Brezn610/snowfall-theme): nuvens com gradiente radial em vez de
desfoque, faixa de leitura e iluminação direcional. Nenhum código deles foi copiado.

## Licença

MIT — veja [LICENSE](LICENSE).
