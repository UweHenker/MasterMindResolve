using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

namespace FarbcodeLoeser;

// Native Hülle: zeigt den unveränderten Web-Build neben der .exe im WebView2
// des Systems. Netzwerkzugriffe sind nicht vorgesehen.
//
// `--smoke-test <skript.js>` führt ein Skript in der geladenen Seite aus und
// beendet die App mit 0 oder 1. So lässt sich genau das installierte Paket prüfen.
internal static class Program
{
    public const string AppName = "Farbcode-Löser";

    [STAThread]
    private static int Main(string[] arguments)
    {
        string? smokeTest = null;
        var flag = Array.IndexOf(arguments, "--smoke-test");
        if (flag >= 0)
        {
            if (flag + 1 >= arguments.Length || !File.Exists(arguments[flag + 1]))
            {
                Print("--smoke-test benötigt ein lesbares Skript.");
                return 1;
            }
            smokeTest = File.ReadAllText(arguments[flag + 1], Encoding.UTF8);
        }

        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        using var window = new MainWindow(smokeTest);
        Application.Run(window);
        return window.ExitCode;
    }

    /// <summary>Schreibt UTF-8 auf die umgeleitete Ausgabe; ohne Konsole geht der Text verloren.</summary>
    public static void Print(string message)
    {
        using var output = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false));
        output.WriteLine(message);
    }
}

internal sealed class MainWindow : Form
{
    private readonly WebView2 webView = new() { Dock = DockStyle.Fill };
    private readonly string? smokeTest;

    public int ExitCode { get; private set; }

    public MainWindow(string? smokeTest)
    {
        this.smokeTest = smokeTest;
        AutoScaleDimensions = new SizeF(96, 96);
        AutoScaleMode = AutoScaleMode.Dpi;
        ClientSize = new Size(1120, 780);
        MinimumSize = new Size(400, 520);
        StartPosition = FormStartPosition.CenterScreen;
        Text = Program.AppName;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Controls.Add(webView);
        SystemEvents.UserPreferenceChanged += OnUserPreferenceChanged;
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        ApplyTitleBarTheme();
    }

    protected override async void OnLoad(EventArgs e)
    {
        base.OnLoad(e);
        // Auf kleinen oder stark vergrößerten Bildschirmen nicht über den Rand ragen.
        var area = Screen.FromControl(this).WorkingArea;
        Size = new Size(Math.Min(Width, area.Width), Math.Min(Height, area.Height));
        Location = new Point(area.X + (area.Width - Width) / 2, area.Y + (area.Height - Height) / 2);
        try
        {
            await ShowPage();
        }
        catch (WebView2RuntimeNotFoundException)
        {
            Fail(
                "Es fehlt die „Microsoft Edge WebView2-Laufzeit“, die normalerweise zu Windows 11 gehört. " +
                "Installiere sie von https://developer.microsoft.com/microsoft-edge/webview2/ und starte die App neu.");
        }
        catch (Exception error)
        {
            Fail($"Die App konnte nicht gestartet werden: {error.Message}");
        }
    }

    protected override void Dispose(bool disposing)
    {
        // Statisches Ereignis: Ohne Abmelden bliebe das Fenster referenziert.
        if (disposing) SystemEvents.UserPreferenceChanged -= OnUserPreferenceChanged;
        base.Dispose(disposing);
    }

    private async Task ShowPage()
    {
        var page = new Uri(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "index.html"));
        // Hier liegen auch Erscheinungsbild und Symboloption (localStorage).
        var data = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Farbcode-Loeser");
        await webView.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, data));

        var core = webView.CoreWebView2;
        core.Settings.AreDevToolsEnabled = false;
        core.Settings.AreDefaultContextMenusEnabled = false;
        core.Settings.IsStatusBarEnabled = false;
        core.NavigationStarting += (_, e) => e.Cancel = !e.Uri.StartsWith("file:", StringComparison.OrdinalIgnoreCase);
        core.NewWindowRequested += (_, e) => e.Handled = true;
        // Nach einem Absturz des Anzeigeprozesses bliebe das Fenster sonst leer.
        core.ProcessFailed += (_, e) =>
        {
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) core.Reload();
        };
        if (smokeTest != null) PrepareSmokeTest(core, smokeTest);
        core.Navigate(page.AbsoluteUri);
    }

    private void PrepareSmokeTest(CoreWebView2 core, string script)
    {
        const string passed = "ok:";
        core.WebMessageReceived += (_, e) =>
        {
            var message = e.TryGetWebMessageAsString();
            if (message.StartsWith(passed, StringComparison.Ordinal))
            {
                Program.Print($"Smoke-Test bestanden: {message.Substring(passed.Length)}");
                Close();
            }
            else
            {
                Fail($"Smoke-Test fehlgeschlagen: {message}");
            }
        };
        core.NavigationCompleted += async (_, e) =>
        {
            if (!e.IsSuccess)
            {
                Fail($"Seite nicht geladen: {e.WebErrorStatus}");
                return;
            }
            await core.ExecuteScriptAsync(
                "(async () => {\n" + script + "\n})().then(" +
                "(value) => chrome.webview.postMessage('ok:' + value)," +
                "(error) => chrome.webview.postMessage('Fehler: ' + error));");
        };
        var timeout = new Timer { Interval = 60_000, Enabled = true };
        timeout.Tick += (_, _) => Fail("Smoke-Test: Zeitüberschreitung.");
    }

    private void Fail(string message)
    {
        ExitCode = 1;
        if (smokeTest != null) Program.Print(message);
        else MessageBox.Show(this, message, Program.AppName, MessageBoxButtons.OK, MessageBoxIcon.Error);
        Close();
    }

    private void OnUserPreferenceChanged(object sender, UserPreferenceChangedEventArgs e)
    {
        if (e.Category == UserPreferenceCategory.General && IsHandleCreated) ApplyTitleBarTheme();
    }

    /// <summary>Titelleiste hell oder dunkel wie das System; WinForms macht das nicht selbst.</summary>
    private void ApplyTitleBarTheme()
    {
        const int useImmersiveDarkMode = 20;
        var light = Registry.GetValue(
            @"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "AppsUseLightTheme", 1);
        var dark = light is 0 ? 1 : 0;
        _ = DwmSetWindowAttribute(Handle, useImmersiveDarkMode, ref dark, sizeof(int));
    }

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);
}
