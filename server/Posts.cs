using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

public static class Posts
{
    public record Compose(string Text, int? ParentId);
    public record Rating(int Value);
    public record Save(bool Saved);

    public static void MapPosts(this RouteGroupBuilder api)
    {
        api.MapPost("/posts", async (Compose input, ClaimsPrincipal user, SocialDb db, UserManager<Member> users) =>
        {
            if (string.IsNullOrWhiteSpace(input.Text) || input.Text.Length > 280)
                return Results.BadRequest("Write a post between 1 and 280 characters.");
            if (input.ParentId is int parent && !await db.Posts.AnyAsync(p => p.Id == parent))
                return Results.NotFound("Post not found.");
            var member = await users.GetUserAsync(user);
            if (member is null) return Results.Unauthorized();
            var post = new Post { Text = input.Text.Trim(), Author = member, ParentId = input.ParentId };
            db.Posts.Add(post);
            await db.SaveChangesAsync();
            return Results.Ok(new { post.Id });
        }).RequireAuthorization();

        api.MapGet("/posts", Feed);
        api.MapGet("/discover", async (SocialDb db) =>
        {
            var recent = await db.Posts.OrderByDescending(p => p.Created).Take(500).Select(p => p.Text).ToListAsync();
            var topics = recent.SelectMany(text => Regex.Matches(text, @"#[a-zA-Z0-9_]+")
                    .Select(m => m.Value).Distinct(StringComparer.OrdinalIgnoreCase))
                .GroupBy(tag => tag, StringComparer.OrdinalIgnoreCase)
                .OrderByDescending(group => group.Count()).Take(4)
                .Select(group => new { tag = group.Key, count = group.Count() }).ToList();
            var people = await db.Posts.GroupBy(p => new { p.Author.UserName, p.Author.DisplayName })
                .OrderByDescending(group => group.Count()).ThenByDescending(group => group.Max(p => p.Created))
                .Take(3).Select(group => new { handle = group.Key.UserName, group.Key.DisplayName }).ToListAsync();
            return Results.Ok(new { topics, people });
        });

        api.MapPut("/posts/{id:int}/vote", async (int id, Rating input, ClaimsPrincipal user, SocialDb db) =>
        {
            if (input.Value is < -1 or > 1) return Results.BadRequest("Invalid vote.");
            if (!await db.Posts.AnyAsync(p => p.Id == id)) return Results.NotFound("Post not found.");
            var member = user.FindFirstValue(ClaimTypes.NameIdentifier)!;
            if (input.Value == 0)
                await db.Votes.Where(v => v.PostId == id && v.MemberId == member).ExecuteDeleteAsync();
            else
                await db.Database.ExecuteSqlAsync($"""
                    INSERT INTO Votes (PostId, MemberId, Value) VALUES ({id}, {member}, {input.Value})
                    ON CONFLICT(PostId, MemberId) DO UPDATE SET Value = excluded.Value
                    """);
            return Results.NoContent();
        }).RequireAuthorization();

        api.MapPut("/posts/{id:int}/bookmark", async (int id, Save input, ClaimsPrincipal user, SocialDb db) =>
        {
            if (!await db.Posts.AnyAsync(p => p.Id == id)) return Results.NotFound("Post not found.");
            var member = user.FindFirstValue(ClaimTypes.NameIdentifier)!;
            if (input.Saved)
                await db.Database.ExecuteSqlAsync($"""
                    INSERT INTO Bookmarks (PostId, MemberId) VALUES ({id}, {member})
                    ON CONFLICT(PostId, MemberId) DO NOTHING
                    """);
            else
                await db.Bookmarks.Where(b => b.PostId == id && b.MemberId == member).ExecuteDeleteAsync();
            return Results.NoContent();
        }).RequireAuthorization();
    }

    static async Task<IResult> Feed(SocialDb db, ClaimsPrincipal user, string? q, string? author,
        bool? saved, bool? top, int? thread, int offset = 0)
    {
        var member = user.FindFirstValue(ClaimTypes.NameIdentifier);
        var posts = db.Posts.AsNoTracking();
        if (saved == true)
        {
            if (member is null) return Results.Unauthorized();
            posts = posts.Where(p => p.Bookmarks.Any(b => b.MemberId == member));
        }
        else if (thread is int id)
            posts = posts.Where(p => p.Id == id || p.ParentId == id);
        else if (!string.IsNullOrWhiteSpace(author))
            posts = posts.Where(p => p.Author.NormalizedUserName == author.ToUpperInvariant());
        else if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLowerInvariant();
            posts = posts.Where(p => p.Text.ToLower().Contains(term) ||
                ("@" + p.Author.UserName).ToLower().Contains(term) || p.Author.DisplayName.ToLower().Contains(term));
        }
        else
            posts = posts.Where(p => p.ParentId == null);

        var ordered = thread.HasValue
            ? posts.OrderByDescending(p => p.Id == thread).ThenBy(p => p.Created).ThenBy(p => p.Id)
            : top == true
                ? posts.OrderByDescending(p => p.Votes.Sum(v => v.Value)).ThenByDescending(p => p.Id)
                : posts.OrderByDescending(p => p.Created).ThenByDescending(p => p.Id);
        var items = await ordered.Skip(Math.Max(offset, 0)).Take(21).Select(p => new
        {
            p.Id, p.Text, p.Created, p.ParentId, p.Illustration,
            handle = p.Author.UserName, p.Author.DisplayName,
            ups = p.Votes.Count(v => v.Value == 1),
            downs = p.Votes.Count(v => v.Value == -1),
            vote = p.Votes.Where(v => v.MemberId == member).Select(v => v.Value).FirstOrDefault(),
            bookmarked = p.Bookmarks.Any(b => b.MemberId == member),
            replies = p.Replies.Count
        }).ToListAsync();
        return Results.Ok(new { items = items.Take(20), more = items.Count > 20 });
    }
}
