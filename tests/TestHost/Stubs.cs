// Stub minimi delle API Jellyfin 12.4 (firme copiate dal sorgente v12.4) per compilare/testare offline.
using System.Runtime.InteropServices;
namespace MediaBrowser.Model.Plugins
{
    public class BasePluginConfiguration { }
    public class PluginPageInfo
    {
        public string Name { get; set; } = string.Empty;
        public string? DisplayName { get; set; }
        public string EmbeddedResourcePath { get; set; } = string.Empty;
        public bool EnableInMainMenu { get; set; }
        public string? MenuSection { get; set; }
        public string? MenuIcon { get; set; }
    }
    public interface IHasWebPages { IEnumerable<PluginPageInfo> GetPages(); }
}
namespace MediaBrowser.Model.Serialization { public interface IXmlSerializer { } }
namespace MediaBrowser.Common.Configuration
{
    public interface IApplicationPaths
    {
        string ProgramDataPath { get; } string WebPath { get; } string PluginsPath { get; } string PluginConfigurationsPath { get; }
    }
}
namespace MediaBrowser.Common.Api { public static class Policies { public const string RequiresElevation = "RequiresElevation"; } }
namespace MediaBrowser.Controller { public interface IServerApplicationHost { } }
namespace MediaBrowser.Controller.Entities
{
    public class BaseItem { public virtual string Name { get; set; } = string.Empty; }
    public interface IHasSeries { string SeriesName { get; set; } }
}
namespace MediaBrowser.Controller.Library { public interface ILibraryManager { MediaBrowser.Controller.Entities.BaseItem? GetItemById(Guid id); } }
namespace MediaBrowser.Controller.Plugins
{
    public interface IPluginServiceRegistrator
    {
        void RegisterServices(Microsoft.Extensions.DependencyInjection.IServiceCollection serviceCollection, MediaBrowser.Controller.IServerApplicationHost applicationHost);
    }
}
namespace MediaBrowser.Common.Plugins
{
    using MediaBrowser.Common.Configuration;
    using MediaBrowser.Model.Plugins;
    using MediaBrowser.Model.Serialization;
    public abstract class BasePlugin
    {
        public abstract string Name { get; }
        public virtual string Description => string.Empty;
        public virtual Guid Id { get; private set; }
        public virtual void OnUninstalling() { }
    }
    public abstract class BasePlugin<T> : BasePlugin where T : BasePluginConfiguration, new()
    {
        protected BasePlugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer) { ApplicationPaths = applicationPaths; }
        protected IApplicationPaths ApplicationPaths { get; }
        public T Configuration { get; protected set; } = new T();
        public int SaveCount;
        public virtual void SaveConfiguration() { SaveCount++; }
    }
}
