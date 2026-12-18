@echo off
setlocal
cd /d "%~dp0"
if exist "%LOCALAPPDATA%\Posterrr\dotnet\dotnet.exe" (
  set "DOTNET_ROOT=%LOCALAPPDATA%\Posterrr\dotnet"
  set "PATH=%LOCALAPPDATA%\Posterrr\dotnet;%PATH%"
)
if not exist "client\node_modules" (
  call npm.cmd --prefix client ci || exit /b 1
)
call npm.cmd --prefix client run build || exit /b 1
set "ASPNETCORE_ENVIRONMENT=Development"
dotnet run --project server --urls http://127.0.0.1:5270
