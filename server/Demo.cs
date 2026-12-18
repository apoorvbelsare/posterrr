public static class Demo
{
    public static async Task Seed(SocialDb db)
    {
        static Member Person(string name, string handle, string bio) => new()
        {
            DisplayName = name, UserName = handle, NormalizedUserName = handle.ToUpperInvariant(), Bio = bio
        };
        var mia = Person("Mia Chen", "miadraws", "Illustrator. Collecting colors on long walks.");
        var sam = Person("Sam Rivera", "samcodes", "Small tools, open source, good coffee.");
        var priya = Person("Priya Shah", "priyashah", "Designer and weekend cyclist.");
        var teo = Person("Theo Park", "theop", "Making records and taking photos.");
        var luca = Person("Luca Bell", "luca", "A notebook full of ideas.");
        Member[] people = [mia, sam, priya, teo, luca];
        var now = DateTimeOffset.UtcNow;
        Post Add(Member member, int minutes, string text, int ups, int downs = 0, Post? parent = null)
        {
            var post = new Post { Author = member, Created = now.AddMinutes(-minutes).ToUnixTimeMilliseconds(),
                Text = text, Parent = parent };
            foreach (var voter in people.Where(p => p != member).Take(ups + downs))
                post.Votes.Add(new Vote { MemberId = voter.Id, Value = ups-- > 0 ? 1 : -1 });
            db.Posts.Add(post);
            return post;
        }
        var print = Add(mia, 12, "Finished the first print in my coastal series. I wanted this one to feel like the last warm hour of the day. #Illustration", 3, 1);
        print.Illustration = "/coast.svg";
        Add(priya, 7, "That orange against the sea is perfect.", 2, parent: print);
        Add(teo, 4, "I'd hang this above my desk.", 1, parent: print);
        var tools = Add(sam, 35, "What's a tiny feature you wish every app had? Mine is an undo button on every notification I dismiss. #BuildInPublic", 4);
        Add(luca, 21, "A keyboard shortcut to get back to the thing I was reading.", 1, parent: tools);
        Add(priya, 68, "A good test for a new icon: print it at 16px, walk away for a minute, then try to name it. #Design", 2);
        Add(teo, 103, "Recording the sound of the city before sunrise this week. Mostly birds, one very loud bakery shutter. #FieldNotes", 3);
        Add(mia, 169, "Trying a three-color palette for the next month. Constraints make starting a little easier. #Illustration #Design", 2);
        Add(luca, 221, "I shipped my first little desktop app today. A whole week spent getting one button just right. #BuildInPublic", 3);
        await db.SaveChangesAsync();
    }
}
