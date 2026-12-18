using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Threading;

internal static class Launcher
{
    private static int Main(string[] args)
    {
        Console.OutputEncoding = Encoding.UTF8;
        if (args.Length == 1 && args[0] == "--help")
        {
            Console.WriteLine("OpenHACCP: samodejna lokalna namestitev brez Dockerja in ločene namestitve PostgreSQL.");
            return 0;
        }
        if (args.Length != 0) { Console.Error.WriteLine("Neznana možnost. Uporabi --help."); return 2; }
        string local = Environment.GetEnvironmentVariable("LOCALAPPDATA");
        if (String.IsNullOrWhiteSpace(local)) local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string data = Path.Combine(local, "OpenHACCP");
        bool hasMutex = false;
        Mutex mutex = null;
        try
        {
            Directory.CreateDirectory(data);
            // One launcher per user's data directory, including during the first extraction.
            string id;
            using (var sha = SHA256.Create()) id = BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(data.ToUpperInvariant()))).Replace("-", "");
            mutex = new Mutex(false, "Local\\OpenHACCP-" + id);
            try { hasMutex = mutex.WaitOne(0); } catch (AbandonedMutexException) { hasMutex = true; }
            if (!hasMutex) { Console.Error.WriteLine("OpenHACCP je že zagnan."); return Fail(); }
            var assembly = typeof(Launcher).Assembly;
            string hash;
            using (var payload = assembly.GetManifestResourceStream("payload.zip"))
            using (var sha = SHA256.Create())
            {
                if (payload == null) throw new InvalidOperationException("Namestitveni podatki manjkajo.");
                hash = BitConverter.ToString(sha.ComputeHash(payload)).Replace("-", "").Substring(0, 24);
            }
            string app = Path.Combine(data, "versions", hash);
            string marker = Path.Combine(app, ".complete");
            if (!File.Exists(marker))
            {
                // This directory only contains replaceable program files, never user data.
                if (Directory.Exists(app)) Directory.Delete(app, true);
                Directory.CreateDirectory(app);
                string archive = Path.Combine(app, "payload.zip");
                Console.WriteLine("Pripravljam OpenHACCP; ob prvem zagonu lahko traja nekaj minut.");
                using (var payload = assembly.GetManifestResourceStream("payload.zip"))
                using (var output = File.Create(archive)) payload.CopyTo(output);
                ZipFile.ExtractToDirectory(archive, app);
                File.Delete(archive);
                File.WriteAllText(marker, hash);
            }
            string node = Path.Combine(app, "runtime", "node.exe");
            string entry = Path.Combine(app, "src", "server", "windows-local.ts");
            if (!File.Exists(node) || !File.Exists(entry)) throw new InvalidOperationException("Namestitev je nepopolna.");
            var start = new ProcessStartInfo(node);
            start.WorkingDirectory = app;
            start.UseShellExecute = false;
            start.Arguments = "\"" + entry + "\"";
            start.EnvironmentVariables["OPENHACCP_DATA_DIR"] = data;
            Console.WriteLine("Podatki: " + data);
            Console.WriteLine("Pusti okno odprto. Za varen izhod pritisni Ctrl+C.");
            Console.CancelKeyPress += delegate(object sender, ConsoleCancelEventArgs e) { e.Cancel = true; };
            using (var child = Process.Start(start))
            {
                if (child == null) throw new InvalidOperationException("Node ni bilo mogoče zagnati.");
                child.WaitForExit();
                return child.ExitCode == 0 ? 0 : Fail();
            }
        }
        catch (Exception ex) { Console.Error.WriteLine("Zagon ni uspel: " + ex.Message); return Fail(); }
        finally { if (hasMutex) mutex.ReleaseMutex(); if (mutex != null) mutex.Dispose(); }
    }
    private static int Fail()
    {
        if (!Console.IsInputRedirected) { Console.Error.WriteLine("Pritisni Enter za izhod."); Console.ReadLine(); }
        return 1;
    }
}
