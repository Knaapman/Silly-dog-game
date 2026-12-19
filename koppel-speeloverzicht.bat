@echo off
setlocal
cd /d "%~dp0"
title Silly Park - speeloverzicht koppelen
echo Sluit het spel eerst. Deze spelmap kan daarna automatisch de gezamenlijke
echo tellingen delen met je eigen priveopslag Silly-Park-Playstats op GitHub.
echo Eerdere versies blijven in de Git-geschiedenis staan.
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo Installeer eerst Node.js LTS via https://nodejs.org/
  goto fout
)
where gh >nul 2>nul
if errorlevel 1 (
  echo Installeer eerst GitHub CLI via https://cli.github.com/ en open dit bestand opnieuw.
  goto fout
)
gh auth status --hostname github.com >nul 2>nul
if errorlevel 1 (
  echo Meld je aan met het GitHub-account van de eigenaar.
  gh auth login --hostname github.com --web --git-protocol https
  if errorlevel 1 goto fout
)
node scripts\link-play-stats.mjs
if errorlevel 1 goto fout
pause
exit /b 0
:fout
echo Je kunt gewoon lokaal blijven spelen.
pause
exit /b 1
