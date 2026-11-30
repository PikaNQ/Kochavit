@echo off
cd /d "%~dp0"
node.exe migration-test.mjs && node.exe freeze-test.mjs && node.exe test.mjs && node.exe release-test.mjs && node.exe release073-test.mjs && node.exe release074-test.mjs && node.exe release075-test.mjs && node.exe release076-test.mjs && node.exe browser-test.mjs
if errorlevel 1 exit /b 1
set QA074=1
node.exe browser-test.mjs
if errorlevel 1 exit /b 1
set QA074=
set QA077=1
node.exe browser-test.mjs
if errorlevel 1 exit /b 1
pause
