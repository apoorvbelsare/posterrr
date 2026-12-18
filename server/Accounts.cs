using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Identity;

public sealed class Member : IdentityUser
{
    public required string DisplayName { get; set; }
    public string Bio { get; set; } = "";
}

public record Profile(string Handle, string DisplayName, string Bio)
{
    public static Profile From(Member member) =>
        new(member.UserName!, member.DisplayName, member.Bio);
}

public static class Accounts
{
    public record Credentials(string Handle, string Password);
    public record EditProfile(string DisplayName, string Bio);

    public static void MapAccounts(this RouteGroupBuilder api)
    {
        api.MapGet("/me", async (ClaimsPrincipal user, UserManager<Member> users) =>
            await users.GetUserAsync(user) is { } member ? Results.Ok(Profile.From(member)) : Results.NoContent());

        api.MapPost("/register", async (Credentials input, UserManager<Member> users, SignInManager<Member> auth) =>
        {
            if (!Regex.IsMatch(input.Handle, @"\A[a-zA-Z0-9_]{3,20}\z"))
                return Results.BadRequest("Use 3-20 letters, numbers or underscores for your handle.");
            if (input.Password.Length > 128) return Results.BadRequest("Password is too long.");
            var member = new Member { UserName = input.Handle, DisplayName = input.Handle };
            var result = await users.CreateAsync(member, input.Password);
            if (!result.Succeeded) return Results.BadRequest(string.Join(" ", result.Errors.Select(e => e.Description)));
            await auth.SignInAsync(member, isPersistent: true);
            return Results.Ok(Profile.From(member));
        });

        api.MapPost("/login", async (Credentials input, UserManager<Member> users, SignInManager<Member> auth) =>
        {
            var member = await users.FindByNameAsync(input.Handle);
            if (member is null || input.Password.Length > 128 ||
                !(await auth.PasswordSignInAsync(member, input.Password, true, lockoutOnFailure: true)).Succeeded)
                return Results.BadRequest("Couldn't sign in. Check your details or try again later.");
            return Results.Ok(Profile.From(member));
        });

        api.MapPost("/logout", async (SignInManager<Member> auth) =>
        {
            await auth.SignOutAsync();
            return Results.NoContent();
        }).RequireAuthorization();

        api.MapGet("/profiles/{handle}", async (string handle, UserManager<Member> users) =>
            await users.FindByNameAsync(handle) is { } member
                ? Results.Ok(Profile.From(member)) : Results.NotFound("Profile not found."));

        api.MapPut("/me", async (EditProfile input, ClaimsPrincipal user, UserManager<Member> users) =>
        {
            var member = await users.GetUserAsync(user);
            if (member is null) return Results.Unauthorized();
            if (input.DisplayName.Trim().Length is < 1 or > 40 || input.Bio.Length > 160)
                return Results.BadRequest("Enter a name up to 40 characters and a bio up to 160.");
            member.DisplayName = input.DisplayName.Trim();
            member.Bio = input.Bio.Trim();
            var result = await users.UpdateAsync(member);
            return result.Succeeded ? Results.Ok(Profile.From(member)) : Results.Conflict("Couldn't save profile. Please retry.");
        }).RequireAuthorization();
    }
}
