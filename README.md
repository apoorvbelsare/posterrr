# Posterrr

A small social feed built with ASP.NET Core 10, React, TypeScript and SQLite.
ASP.NET Core serves both the JSON API and the Vite build. Accounts use
ASP.NET Core Identity and same-origin cookies.

## Run on Windows

Install the .NET 10 SDK and Node.js 24 or newer. From PowerShell in the project
directory, run `.\start.cmd` and open <http://127.0.0.1:5270>. No WSL, Docker
or separate database server is required. The launcher also recognizes the
optional user-local SDK at `%LOCALAPPDATA%\Posterrr\dotnet`.

The first run installs frontend dependencies and creates `server\posterrr.db`.
Development mode adds fictional posts to a newly created database. Demo
authors have no passwords; select **Sign in > New to Posterrr? Create account**
to participate. Stop the server with Ctrl+C. Run `npm.cmd --prefix client ci`
after pulling changes to the lockfile.

## Features

- Register, sign in and edit a public display name and bio.
- Publish text posts of up to 280 characters with hashtags and emoji.
- Browse Latest or Top, open reply threads and copy links to posts.
- Upvote or downvote once per account per post. Click the same arrow to
  withdraw your vote or the other arrow to switch. Top sorts by upvotes
  minus downvotes; Latest ignores votes.
- Keep private bookmarks and search post text, hashtags, names and handles.
- Discover active authors and trending hashtags from recent posts.

## Browser tests

With Microsoft Edge installed and the .NET 10 SDK on PATH, run from the repo root:

```powershell
npm.cmd --prefix client ci
npm.cmd --prefix client run build
dotnet build .\server
npm.cmd --prefix client test
```

Playwright starts its own loopback server on port 5268 with an isolated database
under `server\obj`. The tests exercise two independent accounts, voting,
bookmarks and a mobile profile/search/reply flow.

This is a local MVP, not a public deployment. Schema creation uses EF Core
`EnsureCreated` rather than migrations. Plan migrations, backups, HTTPS,
account recovery, rate limits and moderation before a public launch.
