export type Paisagem = 'praia' | 'campo' | 'cidade' | 'escritorio'

declare module 'claude-code' {
  interface PluginState {
    'dia-ensolarado': {
      /** Cena desenhada no fundo. */
      paisagem: Paisagem
      /** Percentual usado da janela de 5 horas (0 sem leitura). */
      uso5h: number
      /** true depois de /paisagem <nome>: o assunto deixa de trocar a cena. */
      manual: boolean
    }
  }
}
