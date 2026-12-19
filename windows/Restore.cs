using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Security.AccessControl;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using System.Windows.Forms;

/// <summary>Restores into a newly created, separate directory only; never into an existing installation.</summary>
internal static class Restore
{
    private const int MaxEntries = 200000;
    private const long MaxBytes = 1024L * 1024 * 1024 * 1024; // 1 TiB, total expanded size

    internal static string ChooseSource()
    {
        using (var dialog = new OpenFileDialog())
        {
            dialog.Title = "Izberi varnostno kopijo OpenHACCP";
            dialog.Filter = "ZIP varnostna kopija (*.zip)|*.zip";
            dialog.CheckFileExists = true;
            return dialog.ShowDialog() == DialogResult.OK ? dialog.FileName : null;
        }
    }

    internal static string ChooseParent()
    {
        MessageBox.Show("Obnova ustvari novo ločeno mapo OpenHACCP in ne prepiše obstoječih podatkov. Stare kopije lahko vsebujejo pozneje izbrisane osebne podatke; pred uporabo preveri dnevnik izbrisov. Izberi obstoječo mapo, v kateri še ni mape OpenHACCP.", "Varna testna obnova", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        using (var dialog = new FolderBrowserDialog())
        {
            dialog.Description = "Izberi mapo za novo ločeno obnovo";
            dialog.ShowNewFolderButton = true;
            return dialog.ShowDialog() == DialogResult.OK ? dialog.SelectedPath : null;
        }
    }

    // The operator must identify a complete newer journal from the same installation.
    internal static bool ChooseNewerJournal(out string journal)
    {
        journal = null;
        var answer = MessageBox.Show("Ali je izvorna namestitev ustavljena in imaš novejši popoln dnevnik izbrisov iz ISTE namestitve? Če ga nimaš, obnova lahko vrne pozneje izbrisane osebne podatke. Da: izberi dnevnik. Ne: samo izolirana testna obnova. Prekliči: brez obnove.", "Novejši dnevnik izbrisov", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Warning);
        if (answer == DialogResult.Cancel) return false;
        if (answer == DialogResult.No) return true;
        using (var dialog = new OpenFileDialog())
        {
            dialog.Title = "Izberi novejši popolni erasure-log.jsonl iz iste namestitve";
            dialog.Filter = "Dnevnik izbrisov (*.jsonl)|*.jsonl|Vse datoteke (*.*)|*.*";
            dialog.CheckFileExists = true;
            if (dialog.ShowDialog() != DialogResult.OK) return false;
            journal = dialog.FileName;
            return true;
        }
    }

    private const int MaxJournalBytes = 64 * 1024 * 1024;
    private static string ReadJournal(string path)
    {
        RejectReparseAncestors(Path.GetDirectoryName(path));
        RejectReparse(path);
        using (var input = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read))
        {
            if (input.Length > MaxJournalBytes) throw new IOException("Dnevnik izbrisov je prevelik.");
            using (var reader = new StreamReader(input, new UTF8Encoding(false, true), false))
            {
                string text = reader.ReadToEnd();
                ValidateJournalText(text);
                return text;
            }
        }
    }

    // Match the server's fail-closed line validation; this does not establish origin or completeness.
    private static void ValidateJournalText(string text)
    {
        if (text.Length != 0 && !text.EndsWith("\n", StringComparison.Ordinal)) throw new IOException("Dnevnik izbrisov je morda prekinjen.");
        var json = new JavaScriptSerializer();
        var uuid = new Regex(@"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$");
        foreach (string line in text.Split('\n'))
        {
            if (String.IsNullOrWhiteSpace(line)) continue;
            try
            {
                var obj = json.Deserialize<Dictionary<string, object>>(line);
                object o, p, purge;
                if (obj == null || !obj.TryGetValue("o", out o) || !(o is string) || !uuid.IsMatch((string)o)) throw new FormatException();
                if (obj.TryGetValue("purge", out purge) && purge is bool) continue;
                if (!obj.TryGetValue("p", out p) || !(p is string) || !uuid.IsMatch((string)p)) throw new FormatException();
            }
            catch (Exception ex) { throw new IOException("Dnevnik izbrisov vsebuje neveljavno vrstico.", ex); }
        }
    }

    private static void AppendNewerJournal(string stage, string newerJournal)
    {
        string source = Path.GetFullPath(newerJournal);
        string newer = ReadJournal(source);
        string dir = Path.Combine(stage, "files");
        Directory.CreateDirectory(dir);
        string target = Path.Combine(dir, "erasure-log.jsonl");
        string earlier = File.Exists(target) ? ReadJournal(target) : "";
        if (Encoding.UTF8.GetByteCount(earlier) + (long)Encoding.UTF8.GetByteCount(newer) > MaxJournalBytes)
            throw new IOException("Združeni dnevnik izbrisov je prevelik.");
        using (var output = new FileStream(target, FileMode.Append, FileAccess.Write, FileShare.None))
        using (var writer = new StreamWriter(output, new UTF8Encoding(false, true))) writer.Write(newer);
    }

    private static void RejectReparse(string path)
    {
        if ((File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
            throw new IOException("Simbolične povezave in preusmerjene mape niso podprte: " + path);
    }

    private static void RejectReparseAncestors(string path)
    {
        var dir = new DirectoryInfo(path);
        while (dir != null) { RejectReparse(dir.FullName); dir = dir.Parent; }
    }

    private static bool Inside(string path, string parent)
    {
        string root = Path.GetFullPath(parent).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
        string full = Path.GetFullPath(path).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
        return full.Equals(root, StringComparison.OrdinalIgnoreCase) || full.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);
    }

    // ZIP names are treated as regular files only, never links. Reject Windows aliases, ADS and traversal.
    private static string SafeName(string name)
    {
        if (String.IsNullOrEmpty(name) || name.StartsWith("/") || name.IndexOf('\\') >= 0) throw new IOException("Neveljavna pot v ZIP arhivu.");
        string trimmed = name.EndsWith("/", StringComparison.Ordinal) ? name.Substring(0, name.Length - 1) : name;
        foreach (string part in trimmed.Split('/'))
        {
            if (part.Length == 0 || part == "." || part == ".." || part.EndsWith(".") || part.EndsWith(" ") || part.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0 || part.IndexOf(':') >= 0 || Regex.IsMatch(part, @"^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)", RegexOptions.IgnoreCase))
                throw new IOException("Nevarna pot v ZIP arhivu: " + name);
        }
        return trimmed;
    }

    private static string ReadSmall(ZipArchiveEntry entry, int max) { return ReadSmall(entry, max, false); }

    private static string ReadSmall(ZipArchiveEntry entry, int max, bool strictUtf8)
    {
        if (entry.Length < 0 || entry.Length > max) throw new IOException("Podatki v kopiji niso veljavni.");
        using (var input = entry.Open())
        using (var memory = new MemoryStream())
        {
            var buffer = new byte[1024];
            int count;
            while ((count = input.Read(buffer, 0, buffer.Length)) > 0)
            {
                if (memory.Length + count > max || memory.Length + count > entry.Length) throw new IOException("Podatki v kopiji niso veljavni.");
                memory.Write(buffer, 0, count);
            }
            if (memory.Length != entry.Length) throw new IOException("Podatki v kopiji so nepopolni.");
            memory.Position = 0;
            using (var reader = new StreamReader(memory, strictUtf8 ? new UTF8Encoding(false, true) : Encoding.UTF8, !strictUtf8)) return reader.ReadToEnd();
        }
    }

    private static long Validate(ZipArchive zip)
    {
        if (zip.Entries.Count > MaxEntries) throw new IOException("Kopija vsebuje preveč datotek.");
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var files = new Dictionary<string, ZipArchiveEntry>(StringComparer.OrdinalIgnoreCase);
        long total = 0;
        foreach (var entry in zip.Entries)
        {
            string name = SafeName(entry.FullName);
            if (!seen.Add(name)) throw new IOException("Podvojena pot v ZIP arhivu: " + name);
            if (InsideZip(name, "versions") || name.Equals("postgres/postmaster.pid", StringComparison.OrdinalIgnoreCase)) throw new IOException("Kopija vsebuje neveljavne zagonske podatke.");
            if (entry.Length < 0 || entry.Length > MaxBytes - total) throw new IOException("Kopija je prevelika.");
            total += entry.Length;
            if (!entry.FullName.EndsWith("/", StringComparison.Ordinal)) files.Add(name, entry);
        }
        if (!files.ContainsKey("secrets.json") || !files.ContainsKey("postgres/PG_VERSION") || !files.ContainsKey("postgres/global/pg_control"))
            throw new IOException("Kopija ne vsebuje zbirke in ključev OpenHACCP.");
        if (ReadSmall(files["postgres/PG_VERSION"], 64).Trim() != "18") throw new IOException("Podprta je samo zbirka PostgreSQL 18.");
        const string journal = "files/erasure-log.jsonl";
        if (seen.Contains(journal) && !files.ContainsKey(journal)) throw new IOException("Dnevnik izbrisov ni datoteka.");
        if (files.ContainsKey(journal)) ValidateJournalText(ReadSmall(files[journal], MaxJournalBytes, true));
        try
        {
            var secrets = new JavaScriptSerializer().Deserialize<Dictionary<string, string>>(ReadSmall(files["secrets.json"], 4096));
            if (secrets == null || !secrets.ContainsKey("databasePassword") || !Regex.IsMatch(secrets["databasePassword"], "^[a-f0-9]{64}$") || !secrets.ContainsKey("dataKey") || Convert.FromBase64String(secrets["dataKey"]).Length != 32)
                throw new FormatException();
        }
        catch (Exception ex) { throw new IOException("Ključi v kopiji niso veljavni.", ex); }
        return total;
    }

    private static bool InsideZip(string name, string root)
    {
        return name.Equals(root, StringComparison.OrdinalIgnoreCase) || name.StartsWith(root + "/", StringComparison.OrdinalIgnoreCase);
    }

    private static void SecureDirectory(string path)
    {
        var directory = new DirectoryInfo(path);
        var security = directory.GetAccessControl();
        security.SetAccessRuleProtection(true, false);
        var inheritance = InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit;
        var user = WindowsIdentity.GetCurrent().User;
        foreach (var sid in new[] { user, new SecurityIdentifier(WellKnownSidType.LocalSystemSid, null), new SecurityIdentifier(WellKnownSidType.BuiltinAdministratorsSid, null) })
            security.AddAccessRule(new FileSystemAccessRule(sid, FileSystemRights.FullControl, inheritance, PropagationFlags.None, AccessControlType.Allow));
        directory.SetAccessControl(security);
    }

    // Read-only: do not extract or touch the current installation. A valid manifest is mandatory.
    internal static void Verify(string source)
    {
        string archivePath = Path.GetFullPath(source);
        RejectReparseAncestors(Path.GetDirectoryName(archivePath));
        RejectReparse(archivePath);
        using (var input = new FileStream(archivePath, FileMode.Open, FileAccess.Read, FileShare.Read))
            VerifyStream(input);
    }

    // The caller owns the stream, so backup creation can retain its exclusive file handle.
    internal static void VerifyStream(Stream input)
    {
        input.Position = 0;
        using (var zip = new ZipArchive(input, ZipArchiveMode.Read, true))
        {
            Validate(zip);
            var hashes = BackupIntegrity.ReadAndValidate(zip);
            if (hashes == null) throw new IOException("Stara kopija nima kontrolnega seznama; celovitosti ni mogoče preveriti.");
            foreach (var entry in zip.Entries)
            {
                if (entry.FullName == BackupIntegrity.ManifestName || entry.FullName.EndsWith("/", StringComparison.Ordinal)) continue;
                using (var data = entry.Open())
                using (var hash = SHA256.Create())
                {
                    var buffer = new byte[81920];
                    long written = 0;
                    int count;
                    while ((count = data.Read(buffer, 0, buffer.Length)) > 0)
                    {
                        written += count;
                        if (written > entry.Length) throw new IOException("Datoteka v kopiji presega navedeno velikost.");
                        hash.TransformBlock(buffer, 0, count, buffer, 0);
                    }
                    if (written != entry.Length) throw new IOException("Datoteka v kopiji je nepopolna.");
                    hash.TransformFinalBlock(new byte[0], 0, 0);
                    if (BackupIntegrity.Hex(hash.Hash) != hashes[entry.FullName]) throw new IOException("Kontrolna vsota se ne ujema: " + entry.FullName);
                }
            }
        }
    }

    internal static string ToNewDirectory(string source, string parent, string activeData, bool allowLegacy, bool askLegacy, string newerJournal)
    {
        string archivePath = Path.GetFullPath(source);
        string baseDir = Path.GetFullPath(parent);
        if (!Directory.Exists(baseDir)) throw new IOException("Izbrana mapa ne obstaja.");
        RejectReparseAncestors(baseDir);
        RejectReparseAncestors(Path.GetDirectoryName(archivePath));
        RejectReparse(archivePath);
        if (Inside(baseDir, activeData)) throw new IOException("Izberi mapo zunaj trenutne namestitve.");
        string target = Path.Combine(baseDir, "OpenHACCP");
        if (Directory.Exists(target) || File.Exists(target)) throw new IOException("Cilj OpenHACCP že obstaja. Izberi drugo mapo; nič ne bo prepisano.");
        string stage = Path.Combine(baseDir, ".openhaccp-restore-" + Guid.NewGuid().ToString("N"));
        bool created = false;
        try
        {
            using (var input = new FileStream(archivePath, FileMode.Open, FileAccess.Read, FileShare.Read))
            using (var zip = new ZipArchive(input, ZipArchiveMode.Read))
            {
                long total = Validate(zip);
                Dictionary<string, string> hashes = BackupIntegrity.ReadAndValidate(zip);
                if (hashes == null)
                {
                    if (askLegacy) allowLegacy = MessageBox.Show("Ta starejša kopija nima kontrolnega seznama, zato poškodb datotek ni mogoče preveriti. Uporabi samo zaupanja vredno kopijo in jo preizkusi ločeno. Nadaljujem?", "Kopija brez kontrolnih vsot", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) == DialogResult.Yes;
                    if (!allowLegacy) throw new IOException("Kopija nima kontrolnega seznama. Za znano starejšo kopijo uporabi izrecno možnost --restore-legacy.");
                    Console.Error.WriteLine("Opozorilo: stare kopije brez kontrolnega seznama ni mogoče preveriti.");
                }
                string volume = Path.GetPathRoot(baseDir);
                if (!String.IsNullOrEmpty(volume) && volume.Length >= 2 && volume[1] == ':')
                {
                    long free = new DriveInfo(volume).AvailableFreeSpace;
                    if (free < total + 256L * 1024 * 1024) throw new IOException("Ni dovolj prostega prostora za obnovo in varnostno rezervo.");
                }
                Directory.CreateDirectory(stage);
                created = true;
                RejectReparse(stage);
                SecureDirectory(stage);
                foreach (var entry in zip.Entries)
                {
                    if (entry.FullName == BackupIntegrity.ManifestName) continue;
                    string relative = SafeName(entry.FullName).Replace('/', Path.DirectorySeparatorChar);
                    string dest = Path.GetFullPath(Path.Combine(stage, relative));
                    if (!Inside(dest, stage) || dest.Equals(stage, StringComparison.OrdinalIgnoreCase)) throw new IOException("Nevarna pot v ZIP arhivu.");
                    if (entry.FullName.EndsWith("/", StringComparison.Ordinal)) { Directory.CreateDirectory(dest); continue; }
                    Directory.CreateDirectory(Path.GetDirectoryName(dest));
                    using (var data = entry.Open())
                    using (var output = new FileStream(dest, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                    using (var hash = hashes == null ? null : SHA256.Create())
                    {
                        var buffer = new byte[81920];
                        long written = 0;
                        int count;
                        while ((count = data.Read(buffer, 0, buffer.Length)) > 0)
                        {
                            written += count;
                            if (written > entry.Length) throw new IOException("Datoteka v kopiji presega navedeno velikost.");
                            if (hash != null) hash.TransformBlock(buffer, 0, count, buffer, 0);
                            output.Write(buffer, 0, count);
                        }
                        if (output.Length != entry.Length) throw new IOException("Datoteka v kopiji je nepopolna.");
                        if (hash != null)
                        {
                            hash.TransformFinalBlock(new byte[0], 0, 0);
                            if (BackupIntegrity.Hex(hash.Hash) != hashes[entry.FullName]) throw new IOException("Kontrolna vsota se ne ujema: " + entry.FullName);
                        }
                    }
                }
            }
            if (newerJournal != null) AppendNewerJournal(stage, newerJournal);
            Directory.Move(stage, target); // Fails if a target appeared in the meantime.
            created = false;
            return target;
        }
        finally
        {
            if (created && Directory.Exists(stage))
            {
                try { Directory.Delete(stage, true); }
                catch { Console.Error.WriteLine("Začasne mape z osebnimi podatki ni bilo mogoče izbrisati: " + stage); }
            }
        }
    }
}
