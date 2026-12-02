# sunnyday ☀

Mod do Claude (app desktop e mobile) que abre cada conversa com um fundo de **dia ensolarado**.

- **Sol atrelado ao limite de 5 horas**: o sol percorre o céu conforme o uso da janela `five_hour`
  (0% = manhã, ~45% = meio-dia, ~85% = pôr do sol, 100% = crepúsculo com estrelas). A partir de 75% chegam nuvens como alerta,
  até cobrirem o sol perto de 100%. Quando a janela reinicia, amanhece de novo.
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

## Licença

MIT — veja [LICENSE](LICENSE).
