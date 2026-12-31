// Imitazione minima di File Transformation per le prove: filtro = regex, callback via reflection.
using System.Reflection; using System.Text; using System.Text.Json; using System.Text.RegularExpressions; using Microsoft.AspNetCore.Http;
namespace Jellyfin.Plugin.FileTransformation;
public class JObj { public Dictionary<string,string> D = new(); public static JObj Parse(string s) => new() { D = JsonSerializer.Deserialize<Dictionary<string,string>>(s)! }; }
public static class PluginInterface { public static List<JObj> All = new(); public static void RegisterTransformation(JObj p) => All.Add(p); }
public class FtMiddleware(RequestDelegate next) {
  public async Task InvokeAsync(HttpContext c) {
    var p = c.Request.Path.Value ?? ""; var i = p.IndexOf("/web/"); var rel = i < 0 ? "" : p[(i+5)..]; if (i >= 0 && rel == "") rel = "index.html";
    var m = i < 0 ? new List<JObj>() : PluginInterface.All.Where(x => Regex.IsMatch(rel, x.D["fileNamePattern"])).ToList();
    if (m.Count == 0) { await next(c); return; }
    c.Request.Headers.Remove("Accept-Encoding"); var o = c.Response.Body; var b = new MemoryStream(); c.Response.Body = b; await next(c); c.Response.Body = o;
    var s = Encoding.UTF8.GetString(b.ToArray());
    foreach (var x in m) { var a = AppDomain.CurrentDomain.GetAssemblies().First(y => y.FullName == x.D["callbackAssembly"]); var me = a.GetType(x.D["callbackClass"])!.GetMethod(x.D["callbackMethod"])!; var arg = Activator.CreateInstance(me.GetParameters()[0].ParameterType)!; arg.GetType().GetProperty("Contents")!.SetValue(arg, s); s = (string)me.Invoke(null, new[] { arg })!; }
    var r = Encoding.UTF8.GetBytes(s); c.Response.ContentLength = r.Length; await o.WriteAsync(r); } }
