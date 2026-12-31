using Jellyfin.Plugin.Bacheca.Services;
using MediaBrowser.Controller;
using MediaBrowser.Controller.Plugins;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace Jellyfin.Plugin.Bacheca;

/// <summary>
/// Registra i servizi del plugin nel contenitore di Jellyfin.
/// </summary>
public class ServiceRegistrator : IPluginServiceRegistrator
{
    public void RegisterServices(IServiceCollection serviceCollection, IServerApplicationHost applicationHost)
    {
        serviceCollection.AddSingleton<AnnouncementStore>();
        serviceCollection.AddSingleton<WebClients>();
#if !TESTHOST
        serviceCollection.AddHostedService<TvNotifier>();
        serviceCollection.AddHostedService<LibraryWatcher>();
#endif
        serviceCollection.AddHostedService<WebInjection>();
        serviceCollection.AddTransient<IStartupFilter, ScriptInjectionStartupFilter>();
        serviceCollection.AddSingleton<JfaGoSync>();
        serviceCollection.AddHostedService(sp => sp.GetRequiredService<JfaGoSync>());
    }
}
