using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

internal static class Launcher
{
    private static bool keepOpen;

    [STAThread]
    private static int Main(string[] args)
    {
        Console.OutputEncoding = Encoding.UTF8;
        if (args.Length > 1 && args[args.Length - 1] == "--keep-open" &&
            (args[0] == "--backup" || args[0] == "--verify" || args[0] == "--restore" || args[0] == "--restore-legacy" || args[0] == "--restore-with-log"))
        {
            keepOpen = true;
            var shortened = new string[args.Length - 1];
            Array.Copy(args, shortened, shortened.Length);
            args = shortened;
        }
        int result = Run(args);
        if (keepOpen && !Console.IsInputRedirected) { Console.WriteLine("Pritisni Enter za izhod."); Console.ReadLine(); }
        return result;
    }

    private static int Run(string[] args)
    {
        if (args.Length == 1 && args[0] == "--maintenance")
        {
            try { Maintenance.ShowMenu(); return 0; }
            catch (Exception ex) { Console.Error.WriteLine("Menija ni bilo mogoče odpreti: " + ex.Message); return Fail(); }
        }
        if (args.Length == 1 && args[0] == "--help")
        {
            Console.WriteLine("OpenHACCP: samodejna lokalna namestitev brez Dockerja in ločene namestitve PostgreSQL.\n\n--backup [pot.zip]  Ob ustavljeni aplikaciji ustvari nešifrirano varnostno kopijo.\nBrez poti odpre okno za izbiro datoteke.\n\n--restore [pot.zip prazna-mapa]  Pripravi kopijo v novi ločeni mapi OpenHACCP; ničesar ne prepiše.\nBrez poti odpre izbirni okni.\n--restore-legacy pot.zip prazna-mapa  Izrecna obnova stare kopije brez preverjanja kontrolnih vsot.\n\n--verify [pot.zip]  Preveri novo varnostno kopijo brez obnove.\n--maintenance  Odpri meni za kopije in testno obnovo.\n--restore-with-log pot.zip prazna-mapa dnevnik.jsonl  Dodaj izbrani novejši dnevnik iste namestitve.");
            return 0;
        }
        bool backup = args.Length > 0 && args[0] == "--backup";
        bool verify = args.Length > 0 && args[0] == "--verify";
        bool restoreWithLog = args.Length > 0 && args[0] == "--restore-with-log";
        bool legacyRestore = args.Length > 0 && args[0] == "--restore-legacy";
        bool restore = args.Length > 0 && (args[0] == "--restore" || legacyRestore || restoreWithLog);
        if ((!backup && !restore && !verify && args.Length != 0) || ((backup || verify) && args.Length > 2) || (restore && !restoreWithLog && args.Length != 1 && args.Length != 3) || (legacyRestore && args.Length != 3) || (restoreWithLog && args.Length != 4)) { Console.Error.WriteLine("Neznana možnost. Uporabi --help."); return 2; }
        string local = Environment.GetEnvironmentVariable("LOCALAPPDATA");
        if (String.IsNullOrWhiteSpace(local)) local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string data = Path.Combine(local, "OpenHACCP");
        bool hasMutex = false;
        Mutex mutex = null;
        try
        {
            if (verify)
            {
                string source = args.Length == 2 ? args[1] : Restore.ChooseSource();
                if (source == null) { Console.WriteLine("Preverjanje preklicano; kopija ni bila preverjena."); return 0; }
                Restore.Verify(source);
                Console.WriteLine("Kontrolni seznam in datoteke se ujemajo. Kopija ni obnovljena.");
                Console.WriteLine("To ne potrjuje izvora, pravilnosti zbirke ali poznejših izbrisov osebnih podatkov. Potreben je tudi ločen preizkus obnove.");
                return 0;
            }
            if (restore)
            {
                string source = args.Length >= 3 ? args[1] : Restore.ChooseSource();
                if (source == null) { Console.WriteLine("Obnova preklicana."); return 0; }
                string parent = args.Length >= 3 ? args[2] : Restore.ChooseParent();
                if (parent == null) { Console.WriteLine("Obnova preklicana."); return 0; }
                string journal = restoreWithLog ? args[3] : null;
                if (args.Length == 1 && !Restore.ChooseNewerJournal(out journal)) { Console.WriteLine("Obnova preklicana."); return 0; }
                string target = Restore.ToNewDirectory(source, parent, data, legacyRestore, args.Length == 1, journal);
                if (journal != null) Console.WriteLine("Priložen je izbrani novejši dnevnik. Ob zagonu se poskusijo ponoviti izbrisi; njegovega izvora in popolnosti ni mogoče samodejno potrditi.");
                Console.WriteLine("Kopija je pripravljena v novi mapi: " + target);
                Console.WriteLine("Kontrolne vsote ne dokazujejo izvora ali pravilnosti zbirke. Preizkusi jo ločeno.");
                Console.WriteLine("Za preizkus nastavi LOCALAPPDATA na " + Path.GetFullPath(parent) + " in nato zaženi OpenHACCP.exe.");
                Console.WriteLine("Ne prepisuj obstoječih podatkov; preveri tudi novejši dnevnik izbrisov osebnih podatkov.");
                return 0;
            }
            if (backup && !Directory.Exists(data)) throw new IOException("Namestitev še ne obstaja; varnostne kopije ni mogoče ustvariti.");
            Directory.CreateDirectory(data);
            // One launcher per user's data directory, including during the first extraction.
            string id;
            using (var sha = SHA256.Create()) id = BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(data.ToUpperInvariant()))).Replace("-", "");
            mutex = new Mutex(false, "Local\\OpenHACCP-" + id);
            try { hasMutex = mutex.WaitOne(0); } catch (AbandonedMutexException) { hasMutex = true; }
            if (!hasMutex) { Console.Error.WriteLine("OpenHACCP je že zagnan."); return Fail(); }
            if (backup)
            {
                string destination = args.Length == 2 ? args[1] : ChooseBackup();
                if (destination == null) { Console.WriteLine("Varnostna kopija preklicana."); return 0; }
                CreateBackup(data, destination);
                Console.WriteLine("Varnostna kopija je ustvarjena in kontrolne vsote so preverjene: " + Path.GetFullPath(destination));
                Console.WriteLine("Preverjanje ne dokazuje izvora ali pravilnosti zbirke; preizkusi tudi obnovo v ločenem okolju.");
                Console.WriteLine("Vsebuje osebne podatke in skrivne ključe ter ni šifrirana. Shrani jo na varno mesto.");
                return 0;
            }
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
    private static string ChooseBackup()
    {
        using (var dialog = new SaveFileDialog())
        {
            dialog.Title = "Kam shraniš varnostno kopijo OpenHACCP?";
            dialog.Filter = "ZIP varnostna kopija (*.zip)|*.zip";
            dialog.FileName = "OpenHACCP-kopija-" + DateTime.Now.ToString("yyyy-MM-dd-HHmmss") + ".zip";
            dialog.AddExtension = true;
            dialog.DefaultExt = "zip";
            dialog.OverwritePrompt = false; // FileMode.CreateNew below is the final guard.
            return dialog.ShowDialog() == DialogResult.OK ? dialog.FileName : null;
        }
    }

    private static void RejectReparse(string path)
    {
        if ((File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
            throw new IOException("Simbolične povezave in preusmerjene mape niso podprte: " + path);
    }

    private static void RejectReparseAncestors(string path)
    {
        var d = new DirectoryInfo(path);
        while (d != null) { RejectReparse(d.FullName); d = d.Parent; }
    }

    // Offline only: no snapshots of a running PostgreSQL cluster or changing attachments.
    private static void CreateBackup(string data, string destination)
    {
        string root = Path.GetFullPath(data).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
        string target = Path.GetFullPath(destination);
        if (!target.EndsWith(".zip", StringComparison.OrdinalIgnoreCase)) throw new IOException("Varnostna kopija mora biti datoteka .zip.");
        if (target.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) || target.Equals(root, StringComparison.OrdinalIgnoreCase))
            throw new IOException("Izberi mesto zunaj podatkovne mape OpenHACCP.");
        string parent = Path.GetDirectoryName(target);
        if (String.IsNullOrEmpty(parent) || !Directory.Exists(parent)) throw new IOException("Izbrana mapa ne obstaja.");
        RejectReparseAncestors(root);
        RejectReparseAncestors(parent);
        string database = Path.Combine(root, "postgres");
        string secrets = Path.Combine(root, "secrets.json");
        if (!File.Exists(Path.Combine(database, "PG_VERSION")) || !File.Exists(secrets))
            throw new IOException("Podatkovna zbirka ali ključi manjkajo. Najprej preveri namestitev.");
        if (File.Exists(Path.Combine(root, BackupIntegrity.ManifestName)) || Directory.Exists(Path.Combine(root, BackupIntegrity.ManifestName)))
            throw new IOException("Rezervirano ime kontrolnega seznama že obstaja v podatkovni mapi.");
        if (File.Exists(Path.Combine(database, "postmaster.pid")))
            throw new IOException("PostgreSQL se morda še izvaja ali ni bil pravilno ustavljen. Kopija ni ustvarjena; preveri stanje zbirke.");
        string pending = Path.Combine(root, "files", ".erasure-pending");
        try
        {
            var attributes = File.GetAttributes(pending);
            if ((attributes & FileAttributes.ReparsePoint) != 0 || (attributes & FileAttributes.Directory) == 0)
                throw new IOException("Oznake izbrisov niso v varni mapi. Kopiranje je ustavljeno.");
            using (var entries = Directory.EnumerateFileSystemEntries(pending).GetEnumerator())
                if (entries.MoveNext()) throw new IOException("Dnevnik izbrisov ima nerešeno oznako. Kopiranje je ustavljeno; zavaruj trenutno zbirko in poišči strokovno pomoč.");
        }
        catch (FileNotFoundException) { /* Older or new installations may not have the directory yet. */ }
        catch (DirectoryNotFoundException) { }
        bool created = false;
        try
        {
            using (var output = new FileStream(target, FileMode.CreateNew, FileAccess.ReadWrite, FileShare.None))
            {
                created = true;
                using (var archive = new ZipArchive(output, ZipArchiveMode.Create, true))
                {
                    var manifest = new BackupIntegrity.Writer();
                    AddDirectory(archive, root, "", manifest);
                    manifest.Finish(archive);
                }
                output.Flush(true);
                Console.WriteLine("Preverjam zapisano varnostno kopijo; to lahko traja nekaj časa.");
                Restore.VerifyStream(output);
            }
        }
        catch
        {
            if (created) { try { File.Delete(target); } catch { Console.Error.WriteLine("Nepopolne kopije ni bilo mogoče izbrisati: " + target); } }
            throw;
        }
    }

    private static void AddDirectory(ZipArchive archive, string dir, string relative, BackupIntegrity.Writer manifest)
    {
        RejectReparse(dir);
        foreach (string child in Directory.GetDirectories(dir))
        {
            string name = Path.GetFileName(child);
            if (relative == "" && name.Equals("versions", StringComparison.OrdinalIgnoreCase)) continue;
            string entry = relative + name + "/";
            archive.CreateEntry(entry);
            manifest.Directory(entry);
            AddDirectory(archive, child, entry, manifest);
        }
        foreach (string file in Directory.GetFiles(dir))
        {
            string name = Path.GetFileName(file);
            if (relative == "" && (name.Equals("postgres.log", StringComparison.OrdinalIgnoreCase) || name.Equals("initdb-password.tmp", StringComparison.OrdinalIgnoreCase))) continue;
            RejectReparse(file);
            string entryName = relative + name;
            var entry = archive.CreateEntry(entryName, CompressionLevel.Optimal);
            using (var input = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.Read))
            using (var output = entry.Open())
            using (var hash = SHA256.Create())
            {
                var buffer = new byte[81920];
                long length = 0;
                int read;
                while ((read = input.Read(buffer, 0, buffer.Length)) > 0)
                {
                    hash.TransformBlock(buffer, 0, read, buffer, 0);
                    output.Write(buffer, 0, read);
                    length += read;
                }
                hash.TransformFinalBlock(new byte[0], 0, 0);
                if (length != input.Length) throw new IOException("Datoteka se je med kopiranjem spremenila: " + file);
                manifest.File(entryName, length, hash.Hash);
            }
        }
    }

    private static int Fail()
    {
        if (!keepOpen && !Console.IsInputRedirected) { Console.Error.WriteLine("Pritisni Enter za izhod."); Console.ReadLine(); }
        return 1;
    }
}
