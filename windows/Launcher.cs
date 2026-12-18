using System;
using System.Diagnostics;
using System.IO;
using System.Text;

// The executable is a launcher: node, the application and production dependencies are beside it in the ZIP.
internal static class Launcher
{
    private static int Main(string[] args)
    {
        Console.OutputEncoding = Encoding.UTF8;
        if (args.Length == 1 && args[0] == "--help")
        {
            Console.WriteLine("OpenHACCP: lokalni zagon brez Dockerja. Navodila: WINDOWS.md");
            return 0;
        }
        if (args.Length != 0)
        {
            Console.Error.WriteLine("Neznana možnost. Uporabi --help.");
            return 2;
        }
        string app = AppDomain.CurrentDomain.BaseDirectory;
        string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "OpenHACCP");
        string config = Path.Combine(data, "config.env");
        string node = Path.Combine(app, "runtime", "node.exe");
        string entry = Path.Combine(app, "src", "server", "windows-start.ts");
        try
        {
            Directory.CreateDirectory(data);
            if (!File.Exists(config))
            {
                Console.Error.WriteLine("Manjka konfiguracija: " + config);
                Console.Error.WriteLine("Upoštevaj navodila v WINDOWS.md in ustvari config.env. Potreben je PostgreSQL.");
                return Fail();
            }
            if (!File.Exists(node) || !File.Exists(entry))
            {
                Console.Error.WriteLine("Namestitev je nepopolna. Razširi celoten ZIP, ne samo datoteke EXE.");
                return Fail();
            }
            var start = new ProcessStartInfo(node);
            start.WorkingDirectory = app;
            start.UseShellExecute = false;
            start.Arguments = "--env-file=\"" + config + "\" \"" + entry + "\"";
            // Force local-only access, even when a machine environment variable or config file says otherwise.
            // The installation uses its own config rather than unrelated system-wide credentials.
            start.EnvironmentVariables.Remove("DATABASE_URL");
            start.EnvironmentVariables.Remove("DATA_KEY");
            start.EnvironmentVariables["HOST"] = "127.0.0.1";
            start.EnvironmentVariables["NODE_ENV"] = "production";
            start.EnvironmentVariables["FILES_DIR"] = Path.Combine(data, "files");
            Console.WriteLine("Podatki in konfiguracija: " + data);
            Console.WriteLine("Pusti to okno odprto. Za ustavitev pritisni Ctrl+C.");
            using (var child = Process.Start(start))
            {
                if (child == null) throw new InvalidOperationException("Node ni bilo mogoče zagnati.");
                child.WaitForExit();
                return child.ExitCode == 0 ? 0 : Fail();
            }
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine("Zagon ni uspel: " + ex.Message);
            return Fail();
        }
    }

    private static int Fail()
    {
        // Keep errors visible when launched by double-click; do not block redirected automation.
        if (!Console.IsInputRedirected)
        {
            Console.Error.WriteLine("Pritisni Enter za izhod.");
            Console.ReadLine();
        }
        return 1;
    }
}
