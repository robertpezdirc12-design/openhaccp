using System;
using System.Collections.Generic;
using System.Reflection;
using System.Windows.Forms;

// Runs against the compiled launcher on the Windows runner. No production data or external process is opened.
internal static class MenuSmoke
{
    private static IEnumerable<Control> Descendants(Control root)
    {
        foreach (Control child in root.Controls)
        {
            yield return child;
            foreach (Control descendant in Descendants(child)) yield return descendant;
        }
    }

    [STAThread]
    private static int Main()
    {
        try
        {
            var assembly = Assembly.LoadFrom("OpenHACCP.exe");
            var type = assembly.GetType("Maintenance", true);
            var show = type.GetMethod("ShowMenu", BindingFlags.NonPublic | BindingFlags.Static, null, new[] { typeof(Action<string>) }, null);
            if (show == null) throw new Exception("Maintenance entry point missing");
            foreach (var scenario in new[] {
                new[] { "Ustvari varnostno kopijo", "--backup" },
                new[] { "Preveri kopijo brez obnove", "--verify" },
                new[] { "Pripravi ločeno testno obnovo", "--restore" },
                new[] { "Zapri", "" }
            })
            {
                string chosen = null;
                Exception failure = null;
                using (var timer = new Timer())
                {
                    timer.Interval = 50;
                    timer.Tick += delegate {
                        if (Application.OpenForms.Count == 0) return;
                        timer.Stop();
                        Form form = Application.OpenForms[0];
                        try
                        {
                            Button selected = null;
                            bool warnDeletions = false;
                            bool warnSecrets = false;
                            foreach (Control control in Descendants(form))
                            {
                                if (control is Button && control.Text == scenario[0]) selected = (Button)control;
                                if (control is Label && control.Text.Contains("izbrisane osebne podatke")) warnDeletions = true;
                                if (control is Label && control.Text.Contains("ni šifriran")) warnSecrets = true;
                            }
                            if (selected == null || !warnDeletions || !warnSecrets) throw new Exception("Missing menu button or warning");
                            var scroll = selected.Parent as ScrollableControl;
                            if (scroll != null) scroll.ScrollControlIntoView(selected);
                            selected.PerformClick();
                        }
                        catch (Exception ex) { failure = ex; form.Close(); }
                    };
                    timer.Start();
                    show.Invoke(null, new object[] { new Action<string>(command => chosen = command) });
                    timer.Stop();
                }
                if (failure != null) throw failure;
                if ((chosen ?? "") != scenario[1]) throw new Exception("Wrong action for " + scenario[0]);
            }
            Console.WriteLine("Maintenance menu buttons, close action and warnings passed.");
            return 0;
        }
        catch (Exception ex) { Console.Error.WriteLine(ex); return 1; }
    }
}
