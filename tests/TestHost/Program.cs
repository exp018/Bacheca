using System.Security.Claims;
using System.Text.Encodings.Web;
using Jellyfin.Plugin.Bacheca;
using MediaBrowser.Common.Configuration;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

var dir = Environment.GetEnvironmentVariable("BACHECA_TEST_DATA") ?? Path.Combine(Path.GetTempPath(), "bacheca-test-data");
Directory.CreateDirectory(Path.Combine(dir, "web"));
File.WriteAllText(Path.Combine(dir, "web", "index.html"), "<html><body><div id=app></div></body></html>");
var paths = new TestPaths(dir);
var plugin = new Plugin(paths, null!);
plugin.Configuration.WebhookKey = "chiave123";
// jfa-go finto (tests/fake_jfago.py): BACHECA_JFAGO_URL=http://127.0.0.1:5098
if (Environment.GetEnvironmentVariable("BACHECA_JFAGO_URL") is { Length: > 0 } jfa)
{
    plugin.Configuration.JfaGoEnabled = true;
    plugin.Configuration.JfaGoUrl = jfa;
    plugin.Configuration.JfaGoUsername = "admin";
    plugin.Configuration.JfaGoPassword = "segreta";
}

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls(Environment.GetEnvironmentVariable("BACHECA_TEST_URL") ?? "http://127.0.0.1:5099");
builder.Services.AddSingleton<IApplicationPaths>(paths);
builder.Services.AddSingleton<MediaBrowser.Controller.Library.ILibraryManager, TestLibrary>();
new ServiceRegistrator().RegisterServices(builder.Services, null!);
builder.Services.AddControllers().AddApplicationPart(typeof(Plugin).Assembly);
builder.Services.AddAuthentication("Test").AddScheme<AuthenticationSchemeOptions, TestAuth>("Test", null);
builder.Services.AddAuthorization(o =>
{
    o.AddPolicy("RequiresElevation", p => p.RequireClaim("admin", "1"));
    o.DefaultPolicy = new Microsoft.AspNetCore.Authorization.AuthorizationPolicyBuilder("Test").RequireAuthenticatedUser().Build();
});
var app = builder.Build();
app.UseMiddleware<Jellyfin.Plugin.FileTransformation.FtMiddleware>(); // come sul server vero, vedi tests/web-test.mjs
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions{ServeUnknownFileTypes=true});
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
// Pagina della dashboard, per wwwroot/mockconfig.html
app.MapGet("/config.html", () => Results.Stream(typeof(Plugin).Assembly.GetManifestResourceStream("Jellyfin.Plugin.Bacheca.Configuration.config.html")!, "text/html; charset=utf-8"));
app.Run();

// Libreria finta, per tests/maintainerr-test.mjs
class TestLibrary : MediaBrowser.Controller.Library.ILibraryManager
{
    private class Season : MediaBrowser.Controller.Entities.BaseItem, MediaBrowser.Controller.Entities.IHasSeries { public string SeriesName { get; set; } = ""; }
    public MediaBrowser.Controller.Entities.BaseItem? GetItemById(Guid id) => id.ToString("N")[..2] switch
    {
        "aa" => new() { Name = "Dark" },
        "bb" => new Season { Name = "Stagione 2", SeriesName = "The Boys" },
        _ => null
    };
}

record TestPaths(string Dir) : IApplicationPaths
{
    public string ProgramDataPath => Dir;
    public string WebPath => Path.Combine(Dir, "web");
    public string PluginsPath => Dir;
    public string PluginConfigurationsPath => Dir;
}

class TestAuth : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public TestAuth(IOptionsMonitor<AuthenticationSchemeOptions> o, ILoggerFactory l, UrlEncoder e) : base(o, l, e) { }
    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var user = Request.Headers["X-Test-User"].FirstOrDefault();
        if (string.IsNullOrEmpty(user)) return Task.FromResult(AuthenticateResult.NoResult());
        var claims = new List<Claim> { new("Jellyfin-UserId", user) };
        if (Request.Headers["X-Test-Admin"] == "1") claims.Add(new("admin", "1"));
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(new ClaimsIdentity(claims, "Test")), "Test")));
    }
}
