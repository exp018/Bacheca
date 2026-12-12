using System.Security.Cryptography;
using Jellyfin.Plugin.Bacheca.Configuration;
using Jellyfin.Plugin.Bacheca.Services;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyfin.Plugin.Bacheca;

/// <summary>
/// Bacheca: annunci e notifiche per tutti gli utenti di Jellyfin.
/// </summary>
public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    public const string PluginGuid = "ec0cbbdf-34b0-4f5f-a488-0f284dc0752e";

    private readonly IApplicationPaths _paths;

    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
        _paths = applicationPaths;
        Instance = this;

        if (string.IsNullOrWhiteSpace(Configuration.WebhookKey))
        {
            Configuration.WebhookKey = NewKey();
            SaveConfiguration();
        }
    }

    public static Plugin? Instance { get; private set; }

    public override string Name => "Bacheca";

    public override Guid Id => Guid.Parse(PluginGuid);

    public override string Description =>
        "A bell with announcements for your users: your own messages plus automatic notifications from Seerr, Maintainerr and jfa-go.";

    public static string NewKey()
    {
        return Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
    }

    public IEnumerable<PluginPageInfo> GetPages()
    {
        return new[]
        {
            new PluginPageInfo
            {
                Name = "Bacheca",
                DisplayName = "Bacheca",
                EmbeddedResourcePath = GetType().Namespace + ".Configuration.config.html",
                EnableInMainMenu = true,
                MenuIcon = "notifications"
            }
        };
    }

    public override void OnUninstalling()
    {
        // Se avevamo modificato index.html a mano (senza File Transformation), togliamo lo script.
        WebInjection.RemoveFromIndexFile(_paths.WebPath);
        base.OnUninstalling();
    }
}
