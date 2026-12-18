using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

public sealed class SocialDb(DbContextOptions<SocialDb> options) : IdentityDbContext<Member>(options)
{
    public DbSet<Post> Posts => Set<Post>();
    public DbSet<Vote> Votes => Set<Vote>();
    public DbSet<Bookmark> Bookmarks => Set<Bookmark>();
}

[Index(nameof(ParentId), nameof(Created))]
public sealed class Post
{
    public int Id { get; set; }
    public required Member Author { get; set; }
    public required string Text { get; set; }
    public long Created { get; set; } = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
    public string? Illustration { get; set; }
    public int? ParentId { get; set; }
    public Post? Parent { get; set; }
    public List<Post> Replies { get; } = [];
    public List<Vote> Votes { get; } = [];
    public List<Bookmark> Bookmarks { get; } = [];
}

[PrimaryKey(nameof(PostId), nameof(MemberId))]
public sealed class Vote
{
    public int PostId { get; set; }
    public required string MemberId { get; set; }
    public Member Member { get; set; } = null!;
    public int Value { get; set; }
}

[PrimaryKey(nameof(PostId), nameof(MemberId))]
public sealed class Bookmark
{
    public int PostId { get; set; }
    public required string MemberId { get; set; }
    public Member Member { get; set; } = null!;
}
