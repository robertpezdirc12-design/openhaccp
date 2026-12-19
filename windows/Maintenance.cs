using System;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;

/// <summary>Launcher only. All validation and data operations remain in the existing commands.</summary>
internal static class Maintenance
{
    internal static void ShowMenu() { ShowMenu(Launch); }

    // Action injection lets the Windows smoke test exercise the real form without opening dialogs or touching data.
    internal static void ShowMenu(Action<string> launch)
    {
        Application.EnableVisualStyles();
        using (var form = new Form())
        {
            form.Text = "OpenHACCP – varnostne kopije";
            form.StartPosition = FormStartPosition.CenterScreen;
            form.MinimumSize = new Size(510, 490);
            form.Size = new Size(560, 540);
            var layout = new FlowLayoutPanel();
            layout.Dock = DockStyle.Fill;
            layout.FlowDirection = FlowDirection.TopDown;
            layout.WrapContents = false;
            layout.AutoScroll = true;
            layout.Padding = new Padding(18);
            form.Controls.Add(layout);
            AddText(layout, "Varnostne kopije OpenHACCP", true);
            AddText(layout, "Za izdelavo kopije najprej ustavi OpenHACCP s Ctrl+C in počakaj, da se ustavi PostgreSQL. Preverjanje kopije je mogoče tudi med delovanjem.", false);
            AddButton(form, layout, "Ustvari varnostno kopijo", "--backup", launch);
            AddButton(form, layout, "Preveri kopijo brez obnove", "--verify", launch);
            AddButton(form, layout, "Pripravi ločeno testno obnovo", "--restore", launch);
            AddText(layout, "Obnova ne prepiše namestitve. Stara kopija lahko vsebuje pozneje izbrisane osebne podatke; pred dejansko uporabo preveri novejši dnevnik izbrisov s strokovnjakom.", false);
            AddText(layout, "ZIP ni šifriran in vsebuje občutljive podatke in ključe. Preverjanje ne dokazuje izvora ali pravilnosti zbirke.", false);
            var close = new Button();
            close.Text = "Zapri";
            close.AutoSize = true;
            close.Click += delegate { form.Close(); };
            layout.Controls.Add(close);
            form.CancelButton = close;
            Application.Run(form);
        }
    }

    private static void AddText(FlowLayoutPanel panel, string text, bool heading)
    {
        var label = new Label();
        label.Text = text;
        label.AutoSize = true;
        label.MaximumSize = new Size(450, 0);
        label.Margin = new Padding(3, 4, 3, 12);
        if (heading) label.Font = new Font(label.Font, FontStyle.Bold);
        panel.Controls.Add(label);
    }

    private static void Launch(string command)
    {
        var start = new ProcessStartInfo(Application.ExecutablePath, command + " --keep-open");
        start.UseShellExecute = true;
        if (Process.Start(start) == null) throw new InvalidOperationException("Ukaza ni bilo mogoče zagnati.");
    }

    private static void AddButton(Form form, FlowLayoutPanel panel, string text, string command, Action<string> launch)
    {
        var button = new Button();
        button.Text = text;
        button.AutoSize = true;
        button.MinimumSize = new Size(300, 35);
        button.Margin = new Padding(3, 2, 3, 6);
        button.Click += delegate
        {
            try
            {
                launch(command);
                form.Close();
            }
            catch (Exception ex) { MessageBox.Show(form, ex.Message, "Ukaza ni bilo mogoče zagnati", MessageBoxButtons.OK, MessageBoxIcon.Error); }
        };
        panel.Controls.Add(button);
    }
}
