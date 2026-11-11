using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

namespace WhatsAppAI.Desktop
{
    static class Program
    {
        private const string AppTitle = "WhatsApp AI - Painel de Atendimento";
        private const string TargetUrl = "https://aiwatsapp.tocantins.ind.br";

        [STAThread]
        static void Main(string[] args)
        {
            try
            {
                // Localizar o executavel do Microsoft Edge
                string edgePath = FindEdgeExecutable();

                if (string.IsNullOrEmpty(edgePath) || !File.Exists(edgePath))
                {
                    // Fallback para abrir no navegador padrao
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = TargetUrl,
                        UseShellExecute = true
                    });
                    return;
                }

                // Diretorio de dados dedicado para o perfil isolado da aplicacao
                string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                string userDataDir = Path.Combine(localAppData, "WhatsAppAI", "Profile");

                if (!Directory.Exists(userDataDir))
                {
                    Directory.CreateDirectory(userDataDir);
                }

                // Argumentos para rodar em modo Application Window nativa
                string arguments = string.Format(
                    "--app=\"{0}\" --user-data-dir=\"{1}\" --no-first-run --no-default-browser-check --disable-features=Translate,InterestFeedContentSuggestions",
                    TargetUrl,
                    userDataDir
                );

                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = edgePath,
                    Arguments = arguments,
                    UseShellExecute = false,
                    WindowStyle = ProcessWindowStyle.Normal
                };

                Process.Start(psi);
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Não foi possível iniciar o WhatsApp AI:\n" + ex.Message,
                    AppTitle,
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private static string FindEdgeExecutable()
        {
            string[] possiblePaths = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Microsoft\Edge\Application\msedge.exe")
            };

            foreach (string path in possiblePaths)
            {
                if (File.Exists(path))
                {
                    return path;
                }
            }

            return null;
        }
    }
}
