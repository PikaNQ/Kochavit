@echo off
cd /d "%~dp0"
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /codepage:65001 /nologo /target:winexe /out:Kochavit.exe /reference:System.Windows.Forms.dll /reference:System.Drawing.dll Launcher.cs
