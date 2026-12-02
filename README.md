# HelpZapAi - Chat WhatsApp Inteligente para Helpdesk

**HelpZapAi** é uma plataforma completa de atendimento **helpdesk via WhatsApp com Inteligência Artificial**, criada para centralizar, automatizar e organizar o suporte técnico e o atendimento ao cliente em um único painel web multiagente.

---

## 🎯 Função do Sistema

O sistema foi desenvolvido para eliminar o atendimento disperso em aparelhos celulares ou ferramentas fragmentadas, oferecendo um ambiente corporativo único onde:

- **Um único número de WhatsApp** atende múltiplos setores e atendentes simultaneamente;
- **A Inteligência Artificial realiza a triagem inicial**, responde dúvidas com base nos documentos internos da empresa, interpreta áudios e imagens enviadas pelo usuário e direciona casos complexos para o atendente humano;
- **Todo atendimento gera histórico, protocolo e métricas**, garantindo rastreabilidade e qualidade no suporte.

---

## ✅ Principais Benefícios

- **Atendimento contínuo (24/7) e ágil:** reduz o tempo de primeira resposta e filtra demandas repetitivas automaticamente antes de chegar à equipe.
- **Privacidade ou flexibilidade de IA:** opere 100% offline/local com **Ollama** (sem custos por mensagem e sem expor dados da empresa) ou conecte **OpenAI**, **Google Gemini** ou **Claude**.
- **Compreensão multimodal:** transcreve mensagens de áudio em português (Whisper) e lê textos de fotos/prints de erro enviados no chat (OCR).
- **Gestão completa de Helpdesk:** filas por setor, quadro Kanban, histórico de protocolos exportável, pesquisa de satisfação (CSAT) e auditoria de ações.
- **Sem dependência de ferramentas externas:** motor visual de fluxos conversacionais integrado nativamente (dispensa n8n ou plataformas pagas de terceiros).
- **Instalação guiada em minutos:** assistente web visual em Docker que provisiona banco de dados PostgreSQL, Redis, proxy seguro HTTPS (Nginx), API, painel web e gateway WhatsApp.

---

## 🚀 Instalação Básica

### Pré-requisitos
- Windows 10 / 11 ou Windows Server (x64)
- **Docker Desktop** instalado e em execução

### Passo a passo
1. Baixe ou extraia a pasta do projeto.
2. Abra a pasta `🛠️ INSTALL E MANUTENÇÃO`, clique com o **botão direito** em `1_INSTALAR_OU_ATUALIZAR.bat` e selecione **Executar como administrador**.
3. O assistente abrirá automaticamente em `http://localhost:5000` para você escolher portas, link/HTTPS, banco de dados, motor de IA e usuário administrador.
4. Ao finalizar, acesse o painel pelo endereço HTTPS configurado (ex.: `https://localhost`).

---

## 🛠️ Utilitários de Gerenciamento (`🛠️ INSTALL E MANUTENÇÃO`)

| Script | Finalidade |
| --- | --- |
| `1_INSTALAR_OU_ATUALIZAR.bat` | Abre o assistente web de instalação ou atualização |
| `2_INICIAR_SISTEMA.bat` | Inicia todos os contêineres Docker do sistema |
| `3_PARAR_SISTEMA.bat` | Pausa os serviços de forma segura |
| `4_STATUS_E_LOGS.bat` | Verifica saúde dos serviços e logs |
| `5_REMOVER_TUDO.bat` | Remove os contêineres e dados para limpeza completa |
| `6_CONFIGURAR_NGINX_HTTPS.bat` | Configura domínio, certificado SSL, arquivo `hosts` e HTTPS |

---

## 📚 Documentação Adicional

- [Guia de Instalação](docs/INSTALACAO.md)
- [Arquitetura do Sistema](docs/ARQUITETURA.md)
- [Guia de HTTPS, Certificado SSL e DNS](docs/GUIA_HTTPS_CERTIFICADO_E_DNS.md)
