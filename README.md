# sunnyday ☀

**Your Claude 5-hour usage limit, as weather.** · **O limite de 5 horas do Claude, como clima.**

![sunnyday: the countryside going from sun to thunderstorm as the 5-hour limit goes from 0% to 100%](assets/demo.gif)

![sunnyday: four landscapes going from sun to storm as the 5-hour limit is used](assets/preview.png)

[English](#english) · [Português](#português)

---

## English

A mod for Claude (desktop and mobile apps) that opens every conversation on a **sunny day** backdrop,
and lets the weather tell you how much of the 5-hour usage window (`five_hour`) is left.

- **Weather tied to the 5-hour limit.** The sun sits on the right side of the sky (away from the
  conversation) and sinks slowly:
  - up to 15%: sunny · 15–30%: clouds rolling in
  - 30–45%: drizzle · 45–60%: light rain · 60–75%: rain · 75–85%: heavy rain with wind
  - 85–100%: thunderstorm with lightning

  The landscape darkens from 30% on. When the window resets, the sun comes back.
- **Light follows the sun.** Building faces and treetops are brighter on the sun's side, and ground
  shadows grow longer as it sets.
- **Reading column.** A subtle light veil sits in the center, behind the conversation.
- **Landscape from the topic.** Keyword matching, so it costs no usage. The first prompt with a clear
  topic picks the scene, which then stays for the whole conversation: work → city skyline or office
  window; leisure → beach or countryside. It opens on the countryside.
- **`/paisagem praia|campo|cidade|escritorio`** pins a scene (beach, countryside, city, office);
  **`/paisagem auto`** goes back to automatic.
- Status line: `☀ 42% de 5h · praia`.
- Respects reduced motion: animations and lightning stop.

The terminal has no backdrop; only the status line shows there.

### Install

At the prompt of a Claude Code session in the terminal:

```
/plugin install sunnyday --marketplace fabiotsouza72/sunnyday
```

Answer `y` to add the marketplace and pick the user scope so it works in every conversation.

From a shell:

```
claude plugin install sunnyday --marketplace fabiotsouza72/sunnyday
```

In the desktop app, where `/plugin` doesn't run: click + next to the message box, then Plugins,
Add marketplace with `fabiotsouza72/sunnyday`, then Add plugin.

---

## Português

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
- **Paisagem pelo assunto** (palavras-chave, sem gastar limite; o primeiro prompt com assunto claro
  escolhe a cena, que fica até o fim da conversa): trabalho → cidade com prédios ou janela de
  escritório; lazer → praia ou campo. Ao abrir, começa no campo.
- **`/paisagem praia|campo|cidade|escritorio`** fixa a cena; **`/paisagem auto`** volta ao automático.
- Barra de status: `☀ 42% de 5h · praia`.
- Respeita "reduzir movimento": animações e relâmpagos param.

No terminal não há fundo; só a linha de status aparece.

### Instalação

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

---

## Credits · Créditos

Improvement ideas inspired by · Ideias de melhoria inspiradas em
[claude-backdrops](https://github.com/AkkiCode06/claude-backdrops) (MIT) and
[snowfall-theme](https://github.com/Brezn610/snowfall-theme): radial-gradient clouds instead of blur,
reading column, directional light. No code was copied · Nenhum código deles foi copiado.

## License · Licença

MIT — see [LICENSE](LICENSE).
