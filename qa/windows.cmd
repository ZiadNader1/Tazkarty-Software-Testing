@echo off
cd /d "%~dp0.."
where node >nul || (echo Install Node 24 first & exit /b 1)
where docker >nul || (echo Install Docker Desktop first & exit /b 1)
set "BASH=%ProgramFiles%\Git\bin\bash.exe"
if not exist "%BASH%" (echo Install Git for Windows first & exit /b 1)
docker run --rm -d --name taz-qa-%RANDOM% -p 127.0.0.1:27017:27017 --cidfile qa-tmp.cid mongo:7.0.14 --replSet qa --bind_ip_all
if errorlevel 1 exit /b 1
set /p DBID=<qa-tmp.cid
del qa-tmp.cid
"%BASH%" qa/ci.sh
set "RESULT=%ERRORLEVEL%"
docker stop "%DBID%"
exit /b %RESULT%
