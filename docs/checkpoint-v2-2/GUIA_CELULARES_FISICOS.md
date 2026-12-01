# Guia Rápido — Executar o DuChef V2.2 em Celulares Físicos (iOS e Android)

Este guia permite abrir o protótipo certificado (`duchef-v2.2-demo-certified`) diretamente no seu **iPhone** ou **Android** usando o aplicativo gratuito **Expo Go**, sem precisar compilar nativamente via Xcode ou Android Studio.

---

## 1. Pré-requisitos (uma única vez)

1. **No celular iPhone (iOS):** instale **Expo Go** pela App Store.
2. **No celular Android:** instale **Expo Go** pela Google Play Store.
3. **No Mac (onde está o projeto):** certifique-se de estar com o repositório em `~/Downloads/DuChef-V2` e as dependências instaladas (`npm install` já concluído).
4. Conecte o Mac e o celular na **mesma rede Wi-Fi**.

---

## 2. Iniciar o Servidor Local no Mac

Abra o Terminal no Mac e execute:

```bash
cd ~/Downloads/DuChef-V2
npx expo start
```

Um **QR Code** grande aparecerá no terminal junto com o endereço `exp://...`.

---

## 3. Abrir no Celular

### No iPhone (iOS)
1. Abra o app **Câmera** padrão do iPhone.
2. Aponte para o QR Code exibido no terminal.
3. Toque na notificação amarela **"Abrir no Expo Go"**.
4. Aguarde alguns segundos o carregamento inicial do bundle.

### No Android
1. Abra o aplicativo **Expo Go** no celular.
2. Toque em **"Scan QR code"**.
3. Aponte a câmera para o QR Code do terminal.
4. O DuChef abrirá automaticamente no dispositivo.

---

## 4. Alternativa se o Wi-Fi Bloquear Conexão Direta (Modo Túnel)

Se o celular e o Mac estiverem em redes diferentes ou em Wi-Fi corporativo/isolado que impeça conexão local:

```bash
cd ~/Downloads/DuChef-V2
npx expo start --tunnel
```

Em seguida, escaneie o novo QR Code normalmente pela Câmera (iOS) ou pelo Expo Go (Android).

---

## 5. Alternativa Direta no Navegador do Computador

Para avaliação rápida no computador (já configurada na porta `8086`):

- Abra `http://localhost:8086` no navegador (ou `/client`, `/pro`, `/admin`).
- Caso o servidor web local tenha sido fechado em outro momento, suba novamente com:

```bash
cd ~/Downloads/DuChef-V2
npx expo start --web --port 8086
```

---

## 6. Dicas Rápidas de Demonstração no Dispositivo

- **Trocar entre Cliente, Profissional e Admin:** use o seletor inicial (`/`) ou o botão **Demo** no cabeçalho para alternar perfis a qualquer momento.
- **Restaurar dados iniciais:** na tela de perfil ou pelo botão **Demo**, use a opção de restaurar dados demonstrativos caso queira repetir testes de orçamento, pagamento simulado ou cancelamento.
- **Limitações esperadas desta fase:** todas as cobranças, saques, repasses e respostas automáticas no chat são simulados localmente (`AsyncStorage`), sem transações financeiras reais.
