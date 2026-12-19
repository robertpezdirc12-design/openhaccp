using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

/// <summary>Detects accidental changes, not a signature or proof of origin.</summary>
internal static class BackupIntegrity
{
    internal const string ManifestName = "__openhaccp_backup_manifest_v1.txt";
    private const string Header = "OpenHACCP-Backup-1";
    private const int MaxManifestBytes = 32 * 1024 * 1024;
    private const int MaxItems = 199999; // The manifest itself is one additional ZIP entry.

    internal sealed class Writer
    {
        private readonly StringBuilder text = new StringBuilder(Header + "\n");
        private int count;
        private void Add(string line)
        {
            if (++count > MaxItems || text.Length + line.Length + 1 > MaxManifestBytes) throw new IOException("Varnostna kopija vsebuje preveč datotek ali predolge poti.");
            text.Append(line).Append('\n');
        }
        private static string Name(string value) { return Convert.ToBase64String(Encoding.UTF8.GetBytes(value)); }
        internal void Directory(string name) { Add("D\t" + Name(name)); }
        internal void File(string name, long size, byte[] hash)
        {
            Add("F\t" + size.ToString(CultureInfo.InvariantCulture) + "\t" + Hex(hash) + "\t" + Name(name));
        }
        internal void Finish(ZipArchive archive)
        {
            var entry = archive.CreateEntry(ManifestName, CompressionLevel.Optimal);
            using (var writer = new StreamWriter(entry.Open(), new UTF8Encoding(false))) writer.Write(text.ToString());
        }
    }

    internal static string Hex(byte[] hash) { return BitConverter.ToString(hash).Replace("-", "").ToLowerInvariant(); }

    /// <summary>Null means legacy backup; malformed manifests always fail, never downgrade.</summary>
    internal static Dictionary<string, string> ReadAndValidate(ZipArchive archive)
    {
        ZipArchiveEntry manifest = archive.GetEntry(ManifestName);
        if (manifest == null) return null;
        if (manifest.Length < 0 || manifest.Length > MaxManifestBytes) throw new IOException("Kontrolni seznam kopije je prevelik.");
        var actual = new Dictionary<string, ZipArchiveEntry>(StringComparer.Ordinal);
        foreach (var entry in archive.Entries) if (entry.FullName != ManifestName) actual.Add(entry.FullName, entry);
        var hashes = new Dictionary<string, string>(StringComparer.Ordinal);
        var listed = new HashSet<string>(StringComparer.Ordinal);
        using (var input = manifest.Open())
        using (var bounded = new MemoryStream())
        {
            var buffer = new byte[8192];
            int read;
            while ((read = input.Read(buffer, 0, buffer.Length)) > 0)
            {
                if (bounded.Length + read > MaxManifestBytes || bounded.Length + read > manifest.Length) throw new IOException("Kontrolni seznam kopije ni veljaven.");
                bounded.Write(buffer, 0, read);
            }
            if (bounded.Length != manifest.Length) throw new IOException("Kontrolni seznam kopije je nepopoln.");
            bounded.Position = 0;
            using (var reader = new StreamReader(bounded, new UTF8Encoding(false, true), false))
            {
                if (reader.ReadLine() != Header) throw new IOException("Različica kontrolnega seznama ni podprta.");
                string line;
                while ((line = reader.ReadLine()) != null)
                {
                    string[] parts = line.Split('\t');
                    bool dir = parts.Length == 2 && parts[0] == "D";
                    bool file = parts.Length == 4 && parts[0] == "F";
                    if (!dir && !file) throw new IOException("Kontrolni seznam kopije ni veljaven.");
                    string name;
                    try { name = new UTF8Encoding(false, true).GetString(Convert.FromBase64String(parts[dir ? 1 : 3])); }
                    catch (Exception ex) { throw new IOException("Pot v kontrolnem seznamu ni veljavna.", ex); }
                    ZipArchiveEntry entry;
                    if (!listed.Add(name) || !actual.TryGetValue(name, out entry) || dir != name.EndsWith("/", StringComparison.Ordinal))
                        throw new IOException("Vsebina kopije se ne ujema s kontrolnim seznamom.");
                    if (file)
                    {
                        long size;
                        if (!Int64.TryParse(parts[1], NumberStyles.None, CultureInfo.InvariantCulture, out size) || size != entry.Length || !Regex.IsMatch(parts[2], "^[a-f0-9]{64}$"))
                            throw new IOException("Velikost ali kontrolna vsota v kopiji ni veljavna.");
                        hashes.Add(name, parts[2]);
                    }
                }
            }
        }
        if (listed.Count != actual.Count) throw new IOException("Vsebina kopije se ne ujema s kontrolnim seznamom.");
        return hashes;
    }
}
