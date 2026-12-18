using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var connection = builder.Configuration.GetConnectionString("Posterrr") ?? "Data Source=posterrr.db";
builder.Services.AddDbContext<SocialDb>(options => options.UseSqlite(connection));
builder.Services.AddIdentity<Member, IdentityRole>()
    .AddEntityFrameworkStores<SocialDb>();
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "Posterrr.Auth";
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
});
builder.Services.AddAuthorization();

var app = builder.Build();
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<SocialDb>();
    if (await db.Database.EnsureCreatedAsync() && app.Environment.IsDevelopment())
        await Demo.Seed(db);
}

app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();
var api = app.MapGroup("/api");
// The app is same-origin only: cross-site forms can't add this header, and CORS is disabled.
api.AddEndpointFilter(async (context, next) =>
{
    var request = context.HttpContext.Request;
    if (!HttpMethods.IsGet(request.Method) && request.Headers["X-Posterrr"] != "1")
        return Results.BadRequest("Missing app header.");
    context.HttpContext.Response.Headers.CacheControl = "no-store";
    return await next(context);
});
api.MapAccounts();
api.MapPosts();
app.MapFallbackToFile("index.html");
app.Run();
