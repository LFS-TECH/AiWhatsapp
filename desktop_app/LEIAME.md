# HelpZapAi - Aplicativo Desktop para Operadores (.EXE)

Este pacote contém o executável Windows nativo e instalador para os operadores utilizarem o sistema HelpZapAi como um aplicativo de desktop tradicional.

---

## 🎯 Arquitetura & Vantagens (Modelo Thin Client)
1. **Zero Manutenção de Código**: Atualizações, novos recursos, telas e correções aplicadas no servidor entram automaticamente para todos os operadores sem necessidade de atualizar o `.exe`.
2. **Perfil Isolado**: Salva o login, sessão e preferências em pasta própria (`%LOCALAPPDATA%\WhatsAppAI\Profile`), separado do navegador pessoal.
3. **Janela de App Nativa**: Sem barra de URLs, sem botões de navegação, com ícone próprio na barra de tarefas.
4. **Leve e Rápido**: O executável tem menos de **50 KB**.

---

## 📦 Como Distribuir para os Operadores

Você pode compactar a pasta `desktop_app` em um arquivo `.zip` ou enviar a pasta para a máquina do atendente:

1. O atendente dá dois cliques em **`Instalar_WhatsApp_AI.bat`**.
2. O atalho com o ícone do **HelpZapAi** será criado automaticamente:
   - Na **Área de Trabalho**
   - No **Menu Iniciar**
3. Pronto! Ao clicar no atalho ou direto no `WhatsAppAI.exe`, a tela de atendimento abrirá instantaneamente em modo de aplicativo.

---

## 🛠️ Como Recompilar (se mudar URL ou Ícone)

Caso no futuro altere o domínio do sistema ou o ícone, basta executar no PowerShell:

```powershell
& "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /target:winexe /win32icon:"app.ico" /out:"WhatsAppAI.exe" /reference:System.Windows.Forms.dll,System.dll /codepage:65001 "Program.cs"
```
