# Guia de Publicação do Aplicativo

Este é o guia para colocar seu aplicativo no ar.

---

### Passo 1: Configurar Regras de Segurança (ESSENCIAL)

1.  Acesse o **Console do Firebase**: [https://console.firebase.google.com/](https://console.firebase.google.com/)
2.  Selecione o seu projeto (`futebol-manager-su7td`).
3.  No menu à esquerda, clique em **Build** e depois em **Cloud Firestore**.
4.  Na parte superior da página, clique na aba **Regras**.
5.  Apague todo o conteúdo que estiver lá.
6.  Abra o arquivo `regras_firestore.txt` que está na lista de arquivos do projeto.
7.  Copie **TUDO** que está dentro de `regras_firestore.txt` e cole no editor de regras do Firebase.
8.  Clique em **Publicar**.

---

### Passo 2: Publicar o Aplicativo (Fazer o Deploy)

Depois de configurar as regras, siga os passos abaixo no seu computador.

**Pré-requisito:** Você precisa ter o [Node.js](https://nodejs.org/) instalado.

1.  **Baixe o código do projeto** usando o botão "Download ZIP" e descompacte o arquivo.
2.  Abra o **Prompt de Comando (cmd)** do seu computador.
3.  **Instale as ferramentas do Firebase** (só precisa fazer isso uma vez):
    ```
    npm install -g firebase-tools
    ```
4.  **Faça o login** na sua conta Google (a mesma do Firebase):
    ```
    firebase login
    ```
5.  **ENTRE NA PASTA DO PROJETO** que você descompactou. Este passo é muito importante. Use o comando `cd`:
    ```
    cd C:\Caminho\Para\Sua\Pasta\Do\Projeto
    ```
6.  **Publique o aplicativo:**
    ```
    firebase deploy --only hosting
    ```
7.  No final, a `Hosting URL` que aparecer será o link público do seu aplicativo.